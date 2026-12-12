import { v3 } from './math';

// Opening, title shots and the homecoming all use this same world origin.
export const OPENING_IMPACT_TIME = .15;
export const BIG_FINISH = v3(-188, 0, 60);
export const arenaAt = (x: number, y: number, z: number) => v3(BIG_FINISH.x + x, BIG_FINISH.y + y, BIG_FINISH.z + z);
