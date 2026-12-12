// Save data (PDD §8.3) with validation, a backup slot and corrupt-save handling.
export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export const SAVE_KEY = 'bon3dr.save.v1';
export const BACKUP_KEY = 'bon3dr.save.bak';
export const CORRUPT_KEY = 'bon3dr.save.corrupt';
/** Bytes of a save written by a newer build. Kept aside so this older build never erases them. */
export const NEWER_KEY = 'bon3dr.save.newer';
export const SCHEMA = 1;
export const SAVE_SLOTS = [1, 2, 3] as const;
export type SaveSlot = typeof SAVE_SLOTS[number];
const RESET_KEY = 'profile.reset';

/** Upgrade steps keyed by the schema version they upgrade from (PDD 8.3 "save version migration").
 * Before raising SCHEMA, add the step for the old version here. Never change a released step. */
export const MIGRATIONS: Record<number, (d: any) => any> = {};

/** Brings an older parsed save up to SCHEMA. Anything it cannot upgrade is returned unchanged and fails validation. */
export function migrate(d: any): any {
  if (!d || typeof d !== 'object' || !Number.isInteger(d.schemaVersion) || d.schemaVersion >= SCHEMA) return d;
  let out = d;
  for (let v = d.schemaVersion; v < SCHEMA; v++) {
    const step = MIGRATIONS[v];
    if (!step) return d;
    out = { ...step(out), schemaVersion: v + 1 };
  }
  return out;
}

function newerSchema(raw: string | null): boolean {
  if (!raw) return false;
  try { const d = JSON.parse(raw); return !!d && typeof d === 'object' && Number.isInteger(d.schemaVersion) && d.schemaVersion > SCHEMA; } catch { return false; }
}

export interface SaveData {
  schemaVersion: number;
  checkpointId: string;
  boneIds: string[]; skillIds: string[]; defeatedBossIds: string[]; unlockedStationIds: string[];
  collectedIds: string[]; loreIds: string[]; tutorialIds: string[]; flags: string[];
  sliceComplete: boolean; form: 'torso' | 'upright'; maxHealth: number; playTime: number;
}

export class MemoryKV implements KV {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

/** One game's optimistic save ownership. Reads never adopt another tab's writes.
 * A detected conflict stays read-only until a fresh page/session loads the save. */
export class SaveSession implements KV {
  conflicted = false;
  private expected: (string | null)[] = [];
  private unavailable = false;
  constructor(private source: KV) {
    try { this.expected = [source.getItem(SAVE_KEY), source.getItem(BACKUP_KEY)]; }
    catch { this.unavailable = true; }
  }
  getItem(key: string) { return this.source.getItem(key); }
  private check(key: string) {
    if (key !== SAVE_KEY && key !== BACKUP_KEY && key !== RESET_KEY) return;
    if (this.unavailable) throw new Error('Save storage unavailable');
    if (this.source.getItem(SAVE_KEY) !== this.expected[0] || this.source.getItem(BACKUP_KEY) !== this.expected[1]) this.conflicted = true;
    if (this.conflicted) throw new Error('Save changed in another session');
  }
  setItem(key: string, value: string) {
    this.check(key); this.source.setItem(key, value);
    if (key === SAVE_KEY) this.expected[0] = value;
    if (key === BACKUP_KEY) this.expected[1] = value;
  }
  removeItem(key: string) {
    this.check(key); this.source.removeItem(key);
    if (key === SAVE_KEY) this.expected[0] = null;
    if (key === BACKUP_KEY) this.expected[1] = null;
  }
}

export function prefixedStorage(source: KV, prefix: string): KV {
  return {
    getItem: key => source.getItem(prefix + key),
    setItem: (key, value) => source.setItem(prefix + key, value),
    removeItem: key => source.removeItem(prefix + key),
  };
}

/** Copy compatible legacy progress into a separate namespace on the same origin. */
export function tributaryStorage(source: KV, prefix = 'tributary.', importPrefix: string | readonly string[] = ''): KV {
  const local = prefixedStorage(source, prefix);
  try {
    // Old profile.ready markers may predate any save. Either valid local slot owns
    // this profile; otherwise retry import on boot, even after an empty first visit.
    if (local.getItem(RESET_KEY) === null && !parse(local.getItem(SAVE_KEY)) && !parse(local.getItem(BACKUP_KEY))) {
      const preferred = typeof importPrefix === 'string' ? [importPrefix] : importPrefix;
      const origin = [...preferred, ''].find(p =>
        parse(source.getItem(p + SAVE_KEY)) || parse(source.getItem(p + BACKUP_KEY)));
      if (origin === undefined) return local;
      // Keep damaged local bytes for recovery before replacing them. Never mix
      // valid progress from different source profiles.
      for (const key of [SAVE_KEY, BACKUP_KEY]) {
        const legacy = source.getItem(origin + key);
        if (!parse(legacy)) continue;
        const previous = local.getItem(key);
        const archive = 'profile.preimport.' + key;
        if (previous && local.getItem(archive) === null) local.setItem(archive, previous);
        local.setItem(key, legacy!);
      }
    }
  } catch { /* The usual save/load status still reports unavailable persistence. */ }
  return local;
}

const strArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string');

export function validate(d: any): d is SaveData {
  return !!d && typeof d === 'object' && d.schemaVersion === SCHEMA && typeof d.checkpointId === 'string'
    && strArr(d.boneIds) && strArr(d.skillIds) && strArr(d.defeatedBossIds) && strArr(d.unlockedStationIds)
    && strArr(d.collectedIds) && strArr(d.loreIds) && strArr(d.tutorialIds) && strArr(d.flags)
    && typeof d.sliceComplete === 'boolean' && (d.form === 'torso' || d.form === 'upright')
    && typeof d.maxHealth === 'number' && d.maxHealth >= 1 && d.maxHealth <= 9
    && (d.playTime === undefined || (typeof d.playTime === 'number' && isFinite(d.playTime) && d.playTime >= 0));
}

export type LoadStatus = 'none' | 'ok' | 'recovered' | 'corrupt' | 'newer';

function parse(raw: string | null): SaveData | null {
  if (!raw) return null;
  try { const d = migrate(JSON.parse(raw)); return validate(d) ? d : null; } catch { return null; }
}

/** Reads the save. A broken main slot falls back to the backup; a broken everything is kept aside, never silently erased.
 * A save from a newer build is kept aside under NEWER_KEY instead, so starting a game here cannot destroy it. */
export function loadSave(kv: KV, archive = true): { data: SaveData | null; status: LoadStatus } {
  let raw: string | null = null, bak: string | null = null;
  try { raw = kv.getItem(SAVE_KEY); bak = kv.getItem(BACKUP_KEY); } catch { return { data: null, status: 'none' }; }
  if (!raw && !bak) return { data: null, status: 'none' };
  const main = parse(raw);
  if (main) return { data: main, status: 'ok' };
  const newer = newerSchema(raw);
  if (newer && archive) { try { kv.setItem(NEWER_KEY, raw!); } catch { /* ignore */ } }
  const b = parse(bak);
  if (b) return { data: b, status: 'recovered' };
  if (newer) return { data: null, status: 'newer' };
  try { if (archive && raw) kv.setItem(CORRUPT_KEY, raw); } catch { /* ignore */ }
  return { data: null, status: 'corrupt' };
}

/** Writes the save, first copying the previous valid save into the backup slot. Returns false on failure. */
export function writeSave(kv: KV, d: SaveData, replace = false): boolean {
  try {
    const next = JSON.stringify(d);
    const prev = kv.getItem(SAVE_KEY);
    if (replace) {
      kv.setItem(RESET_KEY, '1');
      kv.setItem(BACKUP_KEY, next);
    } else if (prev && parse(prev)) kv.setItem(BACKUP_KEY, prev);
    kv.setItem(SAVE_KEY, next);
    return true;
  } catch { return false; }
}

export function clearSave(kv: KV) {
  try { kv.setItem(RESET_KEY, '1'); kv.removeItem(SAVE_KEY); kv.removeItem(BACKUP_KEY); } catch { /* ignore */ }
}
