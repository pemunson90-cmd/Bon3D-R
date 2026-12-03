// Save data (PDD §8.3) with validation, a backup slot and corrupt-save handling.
export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export const SAVE_KEY = 'bon3dr.save.v1';
export const BACKUP_KEY = 'bon3dr.save.bak';
export const CORRUPT_KEY = 'bon3dr.save.corrupt';
export const SCHEMA = 1;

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
    if (key !== SAVE_KEY && key !== BACKUP_KEY) return;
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

/** The tributary may share an origin with the pinned campaign. Give it private progress slots. */
export function tributaryStorage(source: KV, prefix = 'tributary.', importPrefix: string | readonly string[] = ''): KV {
  const local: KV = {
    getItem: key => source.getItem(prefix + key),
    setItem: (key, value) => source.setItem(prefix + key, value),
    removeItem: key => source.removeItem(prefix + key),
  };
  try {
    // Old profile.ready markers may predate any save. Either valid local slot owns
    // this profile; otherwise retry import on boot, even after an empty first visit.
    if (!parse(local.getItem(SAVE_KEY)) && !parse(local.getItem(BACKUP_KEY))) {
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

export type LoadStatus = 'none' | 'ok' | 'recovered' | 'corrupt';

function parse(raw: string | null): SaveData | null {
  if (!raw) return null;
  try { const d = JSON.parse(raw); return validate(d) ? d : null; } catch { return null; }
}

/** Reads the save. A broken main slot falls back to the backup; a broken everything is kept aside, never silently erased. */
export function loadSave(kv: KV): { data: SaveData | null; status: LoadStatus } {
  let raw: string | null = null, bak: string | null = null;
  try { raw = kv.getItem(SAVE_KEY); bak = kv.getItem(BACKUP_KEY); } catch { return { data: null, status: 'none' }; }
  if (!raw && !bak) return { data: null, status: 'none' };
  const main = parse(raw);
  if (main) return { data: main, status: 'ok' };
  const b = parse(bak);
  if (b) return { data: b, status: 'recovered' };
  try { if (raw) kv.setItem(CORRUPT_KEY, raw); } catch { /* ignore */ }
  return { data: null, status: 'corrupt' };
}

/** Writes the save, first copying the previous valid save into the backup slot. Returns false on failure. */
export function writeSave(kv: KV, d: SaveData): boolean {
  try {
    const next = JSON.stringify(d);
    const prev = kv.getItem(SAVE_KEY);
    if (prev && parse(prev)) kv.setItem(BACKUP_KEY, prev);
    kv.setItem(SAVE_KEY, next);
    return true;
  } catch { return false; }
}

export function clearSave(kv: KV) {
  try { kv.removeItem(SAVE_KEY); kv.removeItem(BACKUP_KEY); } catch { /* ignore */ }
}
