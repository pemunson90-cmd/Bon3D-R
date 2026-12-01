import type { KV } from '../sim/save';

// Every key, including settings, backup and corrupt-save slots, stays in this lane.
export const CANDIDATE_PREFIX = 'bon3dr.orientation-candidate.v1:';
export function candidateStorage(base: KV): KV {
  return {
    getItem: key => base.getItem(CANDIDATE_PREFIX + key),
    setItem: (key, value) => base.setItem(CANDIDATE_PREFIX + key, value),
    removeItem: key => base.removeItem(CANDIDATE_PREFIX + key),
  };
}
