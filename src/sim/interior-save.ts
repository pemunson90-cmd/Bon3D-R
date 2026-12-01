// Isolated candidate storage. Existing v1 saves are read for first import only.
import { KV, SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, loadSave, writeSave } from './save';

export const INTERIOR_SAVE_PREFIX = 'bon3dr.b2-interiors.';
export function interiorStorage(source: KV): KV {
  const key = (k: string) => INTERIOR_SAVE_PREFIX + k;
  const candidate: KV = {
    getItem: k => source.getItem(key(k)),
    setItem: (k, v) => source.setItem(key(k), v),
    removeItem: k => source.removeItem(key(k)),
  };
  try {
    // Do not replace a damaged candidate slot or resurrect it after an explicit wipe.
    if (!candidate.getItem('initialized') && !candidate.getItem(SAVE_KEY) && !candidate.getItem(BACKUP_KEY) && !candidate.getItem(CORRUPT_KEY)) {
      // loadSave can quarantine corrupt data; importing must not write even that old slot.
      const old = loadSave({ getItem: k => source.getItem(k), setItem: () => {}, removeItem: () => {} }).data;
      if (old && !writeSave(candidate, old)) return candidate;
      candidate.setItem('initialized', '1');
    }
  } catch { /* Game.save reports unavailable storage through the existing UI. */ }
  return candidate;
}
