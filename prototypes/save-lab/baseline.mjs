// Generated from src/sim/save.ts by build.mjs. Do not edit.
// Save data (PDD §8.3) with validation, a backup slot and corrupt-save handling.
                                                                                                                           

export const SAVE_KEY = 'bon3dr.save.v1';
export const BACKUP_KEY = 'bon3dr.save.bak';
export const CORRUPT_KEY = 'bon3dr.save.corrupt';
export const SCHEMA = 1;

                           
                        
                       
                                                                                                 
                                                                                    
                                                                                         
 

export class MemoryKV               {
  m = new Map                ();
  getItem(k        ) { return this.m.has(k) ? this.m.get(k)  : null; }
  setItem(k        , v        ) { this.m.set(k, v); }
  removeItem(k        ) { this.m.delete(k); }
}

const strArr = (v         )                => Array.isArray(v) && v.every(x => typeof x === 'string');

export function validate(d     )                {
  return !!d && typeof d === 'object' && d.schemaVersion === SCHEMA && typeof d.checkpointId === 'string'
    && strArr(d.boneIds) && strArr(d.skillIds) && strArr(d.defeatedBossIds) && strArr(d.unlockedStationIds)
    && strArr(d.collectedIds) && strArr(d.loreIds) && strArr(d.tutorialIds) && strArr(d.flags)
    && typeof d.sliceComplete === 'boolean' && (d.form === 'torso' || d.form === 'upright')
    && typeof d.maxHealth === 'number' && d.maxHealth >= 1 && d.maxHealth <= 9
    && (d.playTime === undefined || (typeof d.playTime === 'number' && isFinite(d.playTime) && d.playTime >= 0));
}

                                                                 

function parse(raw               )                  {
  if (!raw) return null;
  try { const d = JSON.parse(raw); return validate(d) ? d : null; } catch { return null; }
}

/** Reads the save. A broken main slot falls back to the backup; a broken everything is kept aside, never silently erased. */
export function loadSave(kv    )                                                {
  let raw                = null, bak                = null;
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
export function writeSave(kv    , d          )          {
  try {
    const next = JSON.stringify(d);
    const prev = kv.getItem(SAVE_KEY);
    if (prev && parse(prev)) kv.setItem(BACKUP_KEY, prev);
    kv.setItem(SAVE_KEY, next);
    return true;
  } catch { return false; }
}

export function clearSave(kv    ) {
  try { kv.removeItem(SAVE_KEY); kv.removeItem(BACKUP_KEY); } catch { /* ignore */ }
}
