// Isolated candidate persistence. Existing game keys are never read or written here.
import { REGIONS } from './regions.ts';
import { CHUNK_SIZE } from './contracts.ts';
export const SAVE_KEY = 'bon3dr.regionengine.candidate.v3';
export const BACKUP_KEY = `${SAVE_KEY}.backup`;
export const CORRUPT_KEY = `${SAVE_KEY}.quarantine`;
export const MAX_SAVE_BYTES = 262144;
export const SCHEMA = 3;

export interface KV { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
export class MemoryKV implements KV {
  readonly m = new Map<string, string>();
  getItem(key: string) { return this.m.get(key) ?? null; }
  setItem(key: string, value: string) { this.m.set(key, value); }
  removeItem(key: string) { this.m.delete(key); }
}
export interface CandidateSave {
  schemaVersion: 3;
  regionId: string;
  position: { x: number; z: number };
  form: 'torso' | 'upright';
  collectedIds: string[];
  visitedRegions: string[];
  flags: string[];
  elapsedTicks: number;
  legacy?: unknown;
}
export interface SaveResult { data: CandidateSave | null; status: string; notes: string[] }
const REGION_IDS = new Set(REGIONS.map(region => region.id));
const REGION_ALIASES: Record<string, string> = { deadend: 'dead-end', city: 'necropolis', wood: 'mourning-wood', forest: 'mourning-wood', stacks: 'archive', sea: 'coast', treetop: 'canopy' };
const MAX_IDS = 4096;
const MAX_ID_LENGTH = 128;
const MAX_TICKS = 9_000_000_000_000;
const encoder = new TextEncoder();
type RecordValue = Record<string, unknown>;
const record = (value: unknown): value is RecordValue => value !== null && typeof value === 'object' && !Array.isArray(value);
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.length <= MAX_IDS && value.every(id => typeof id === 'string' && id.length > 0 && id.length <= MAX_ID_LENGTH);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const fail = (status: string, note: string): SaveResult => ({ data: null, status, notes: [note] });
const alias = (id: string) => Object.prototype.hasOwnProperty.call(REGION_ALIASES, id) ? REGION_ALIASES[id] : id;
const pickupAlias = (id: string) => {
  const split = id.indexOf(':');
  return split < 0 ? id : `${alias(id.slice(0, split))}${id.slice(split)}`;
};
const unique = (ids: string[]) => [...new Set(ids)];

export function freshSave(): CandidateSave {
  return { schemaVersion: 3, regionId: 'dead-end', position: { x: 0, z: 0 }, form: 'torso', collectedIds: [], visitedRegions: ['dead-end'], flags: [], elapsedTicks: 0 };
}

function jsonCopy(value: unknown): unknown {
  const text = JSON.stringify(value);
  if (typeof text !== 'string' || text.length > MAX_SAVE_BYTES || encoder.encode(text).byteLength > MAX_SAVE_BYTES) throw new Error('Save exceeds the 256 KiB bound or is not JSON data.');
  return JSON.parse(text) as unknown;
}

function isGameSave(data: RecordValue): boolean {
  const arrays = ['boneIds', 'skillIds', 'defeatedBossIds', 'unlockedStationIds', 'collectedIds', 'loreIds', 'tutorialIds', 'flags'];
  return data.schemaVersion === 1 && typeof data.checkpointId === 'string' && data.checkpointId.length <= MAX_ID_LENGTH
    && arrays.every(key => strings(data[key])) && typeof data.sliceComplete === 'boolean'
    && (data.form === 'torso' || data.form === 'upright') && finite(data.maxHealth) && data.maxHealth >= 1 && data.maxHealth <= 9
    && (data.playTime === undefined || (finite(data.playTime) && data.playTime >= 0));
}

/** v1/v2 fixtures describe candidate history, not historical shipped game formats. */
export function migrateSave(input: unknown): SaveResult {
  let data: unknown;
  try { data = jsonCopy(input); } catch { return fail('invalid', 'Save is not bounded JSON data.'); }
  if (!record(data) || !Number.isInteger(data.schemaVersion)) return fail('invalid', 'Save has no integer schemaVersion.');
  if ((data.schemaVersion as number) > SCHEMA) return fail('future', 'This save belongs to a newer candidate. It has been left untouched.');
  if (isGameSave(data)) {
    const result = freshSave();
    result.form = data.form as CandidateSave['form'];
    result.legacy = data;
    return { data: result, status: 'imported-game', notes: ['Original game progress is preserved verbatim in the legacy envelope. Candidate travel starts safely in Dead End; the source save is untouched.'] };
  }
  const version = data.schemaVersion;
  if (version !== 1 && version !== 2 && version !== 3) return fail('invalid', 'Unsupported older save schema.');
  // A checkpoint-bearing v1 payload must pass the complete game format validator.
  if (version === 1 && 'checkpointId' in data) return fail('invalid', 'Original game save validation failed.');
  const sourceRegion = version === 1 ? data.region : data.regionId;
  const sourcePosition = version === 1 ? { x: data.x, z: data.z } : data.position;
  const sourceCollected = version === 1 ? data.collected : data.collectedIds;
  const sourceVisited = version === 1 ? data.visited : data.visitedRegions;
  const sourceTicks = version === 1 ? data.ticks : data.elapsedTicks;
  if (typeof sourceRegion !== 'string' || sourceRegion.length > MAX_ID_LENGTH
      || !strings(sourceCollected) || !strings(sourceVisited) || !strings(data.flags)
      || (data.form !== 'torso' && data.form !== 'upright')
      || !finite(sourceTicks) || !Number.isSafeInteger(sourceTicks) || sourceTicks < 0 || sourceTicks > MAX_TICKS) {
    return fail('invalid', 'Save fields are malformed or exceed candidate limits.');
  }
  const notes: string[] = [];
  let regionId = version < 3 ? alias(sourceRegion) : sourceRegion;
  let position = { x: 0, z: 0 };
  const knownRegion = REGION_IDS.has(regionId);
  if (!knownRegion) {
    regionId = 'dead-end';
    notes.push('Unknown region resumed at the safe Dead End spawn.');
  }
  const bound = REGIONS.find(region => region.id === regionId)!.radius * CHUNK_SIZE + CHUNK_SIZE / 2 - 2;
  if (knownRegion && record(sourcePosition) && finite(sourcePosition.x) && finite(sourcePosition.z)
      && Math.abs(sourcePosition.x) <= bound && Math.abs(sourcePosition.z) <= bound) {
    position = { x: sourcePosition.x, z: sourcePosition.z };
  } else {
    notes.push('Unsafe saved coordinates replaced by the region spawn.');
  }
  const visitedRegions = unique(sourceVisited.map(id => version < 3 ? alias(id) : id).filter(id => REGION_IDS.has(id)));
  if (!visitedRegions.includes(regionId)) visitedRegions.push(regionId);
  const result: CandidateSave = {
    schemaVersion: 3, regionId, position, form: data.form,
    collectedIds: unique(sourceCollected.map(id => version < 3 ? pickupAlias(id) : id)),
    visitedRegions, flags: unique(data.flags), elapsedTicks: sourceTicks,
  };
  if ('legacy' in data) result.legacy = data.legacy;
  if (version < 3) notes.unshift(`Candidate v${version} migrated to v3 with stable region and pickup aliases.`);
  return { data: result, status: version === 3 ? 'ok' : `migrated-v${version}`, notes };
}

function parse(raw: string): SaveResult {
  if (raw.length > MAX_SAVE_BYTES || encoder.encode(raw).byteLength > MAX_SAVE_BYTES) return fail('oversized', 'Save exceeds the 256 KiB bound and was left in its original slot.');
  try { return migrateSave(JSON.parse(raw)); } catch { return fail('invalid', 'Save contains invalid JSON.'); }
}

// Preserve up to four distinct corrupt payloads. A full archive blocks replacement;
// it never silently overwrites the oldest evidence or removes the original slot.
function quarantine(kv: KV, raw: string): boolean {
  if (raw.length > MAX_SAVE_BYTES || encoder.encode(raw).byteLength > MAX_SAVE_BYTES) return false;
  let free: string | undefined;
  for (let index = 0; index < 4; index++) {
    const key = index === 0 ? CORRUPT_KEY : `${CORRUPT_KEY}.${index}`;
    const existing = kv.getItem(key);
    if (existing === raw) return true;
    if (existing === null && free === undefined) free = key;
  }
  if (free === undefined) return false;
  kv.setItem(free, raw);
  return true;
}

export function loadSave(kv: KV): SaveResult {
  let raw: string | null, backup: string | null;
  try { raw = kv.getItem(SAVE_KEY); backup = kv.getItem(BACKUP_KEY); }
  catch { return fail('storage-unavailable', 'Storage could not be read. Progress remains in memory until export succeeds.'); }
  if (raw === null && backup === null) return { data: null, status: 'none', notes: [] };
  const main = raw === null ? null : parse(raw);
  if (main?.data || main?.status === 'future') return main;
  const archived: string[] = [];
  if (raw !== null) {
    try { archived.push(quarantine(kv, raw) ? 'Damaged primary preserved in quarantine.' : 'Damaged primary retained in place; quarantine unavailable or full.'); }
    catch { archived.push('Damaged primary retained in place; quarantine write was denied.'); }
  }
  const fallback = backup === null ? null : parse(backup);
  if (fallback?.status === 'future') return { ...fallback, notes: [...fallback.notes, ...archived] };
  if (fallback?.data) return { data: fallback.data, status: 'recovered', notes: [...archived, ...fallback.notes, 'Recovered the backup; the primary was not overwritten.'] };
  return { data: null, status: 'corrupt', notes: [...archived, ...(main?.notes ?? []), ...(fallback?.notes ?? [])] };
}

export function writeSave(kv: KV, data: CandidateSave): { ok: boolean; message: string } {
  if (data.schemaVersion !== SCHEMA) return { ok: false, message: 'Only candidate v3 data may be written.' };
  const validated = migrateSave(data);
  if (!validated.data) return { ok: false, message: validated.notes.join(' ') };
  try {
    const next = JSON.stringify(validated.data);
    const raw = kv.getItem(SAVE_KEY);
    const backup = kv.getItem(BACKUP_KEY);
    const previous = raw === null ? null : parse(raw);
    const previousBackup = backup === null ? null : parse(backup);
    if (previous?.status === 'future' || previousBackup?.status === 'future') return { ok: false, message: 'A newer candidate save exists. No slots were changed.' };
    if (raw !== null && !previous?.data && !quarantine(kv, raw)) return { ok: false, message: 'Cannot preserve the damaged primary. Save was not replaced; export progress instead.' };
    if (previous?.data && raw !== null && raw !== next) {
      if (backup !== null && !previousBackup?.data && !quarantine(kv, backup)) return { ok: false, message: 'Cannot preserve the damaged backup. Save was not replaced; export progress instead.' };
      kv.setItem(BACKUP_KEY, raw);
    }
    kv.setItem(SAVE_KEY, next);
    return { ok: true, message: 'Candidate progress saved.' };
  } catch {
    return { ok: false, message: 'Storage write failed. Progress remains in memory; export a save file.' };
  }
}
