import type { LoreDef } from '../data/defs';
import { sphereBlocked, surfaceBelow } from './colliders';
import type { DiveVolume } from './dive';
import type { Builder, CollectibleDef, Level } from './level';
import { v3 } from './math';

const ID = 'ck_drain_shelf_';
const dryY = .10;
const bedY = -4.85;

export const COAST_SHELF_KEEPSAKE_SITE = {
  bounds: { west: 1224.25, east: 1234.70, south: 222.50, north: 243.95 },
  water: { id: 'ck_luggage_drain_shelf', surfaceY: -1.50, bottomY: bedY },
  grade: { low: v3(1231.92, bedY, 229.38), high: v3(1231.92, dryY, 244.17), width: 4.55 },
  approach: v3(1221.05, dryY, 252.38),
  clue: v3(1226.78, dryY, 245.46),
  dryReturn: v3(1231.92, dryY, 245.23),
  fork: v3(1226.95, .65, 222.33),
  pickup: v3(1226.95, bedY + .56, 225.25),
  fallback: v3(1228.55, bedY + .56, 227.25),
} as const;
const S = COAST_SHELF_KEEPSAKE_SITE;
export const COAST_SHELF_KEEPSAKE_MEMO: CollectibleDef = {
  id: 'memo_ck_ferry_tally',
  type: 'memo',
  ref: 'lore_ck_ferry_tally',
  pos: S.pickup,
  zone: 'ck_pair',
  optional: true,
};

export const COAST_SHELF_KEEPSAKE_LORE: LoreDef = {
  id: 'lore_ck_ferry_tally',
  title: 'Notched Ferry Tally',
  text: 'One brass half went with the case and the other with its owner. A notch meant the case was on the draining ledge. At Receiving, you could claim your luggage once it stopped making a puddle.',
};

const installed = new WeakSet<Level>();
export const hasCoastShelfKeepsake = (level: Level) => installed.has(level);

export function coastShelfKeepsakeVolumeAt(x: number, z: number): DiveVolume | null {
  const { west, east, south, north } = S.bounds;
  return x >= west && x <= east && z >= south && z <= north ? S.water : null;
}

export function withCoastShelfKeepsakeDive(
  level: Level, baseline: (x: number, z: number) => DiveVolume | null | undefined,
) {
  return (x: number, z: number) => baseline(x, z)
    ?? (hasCoastShelfKeepsake(level) ? coastShelfKeepsakeVolumeAt(x, z) : null);
}

export function appendCoastShelfKeepsake(level: Level, b: Builder) {
  if (hasCoastShelfKeepsake(level)) return;
  const { west, east, south, north } = S.bounds;
  const { low, high, width } = S.grade;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number,
    y: number, thick: number, mat: string) => {
    b.floor(x0, z0, x1, z1, y, thick, mat).id = ID + id;
  };
  const wall = (id: string, x0: number, z0: number, x1: number, z1: number, top: number) =>
    floor(id, x0, z0, x1, z1, top, top - bedY + .32, 'stone');

  // The cliff underpass deck at y .08 meets this dry shelf with a two-centimetre lip.
  floor('shore_join', 1219.85, 250.70, east + .33, 254.55, dryY, .52, 'plank');
  floor('upper_walk', west - .06, north, east + .33, 251.02, dryY, .58, 'cobble');
  floor('drain_bed', west, south, east, north + .12, bedY, .76, 'ck_sand');
  b.ramp(low.x, low.y, low.z, high.x, high.y, high.z, width, 'stone', .52).id = ID + 'walkout';

  wall('west_retainer', west - .48, south - .36, west, north, .54);
  wall('east_retainer', east, south - .36, east + .36, north, .54);
  wall('drain_headwall', west, south - .48, east, south, .65);
  wall('overlook_wall', west, north - .02, low.x - width / 2 - .07, north + .17, .57);
  wall('north_join_cheek', high.x + width / 2 + .08, north - .02, east, north + .17, .57);
  floor('approach_back_kerb', 1222.24, 254.40, east + .34, 254.57, .55, .64, 'stone');
  floor('approach_east_kerb', east + .18, north, east + .36, 254.57, .55, .64, 'stone');
  floor('above_water_fork_plinth', S.fork.x - .64, south - .48, S.fork.x + .64, south, .79, .14, 'stone');

  const routeHint = {
    id: ID + 'clue', pos: S.clue, yaw: 0, title: 'FERRY DRAINING LEDGE',
    text: [
      'The brass luggage checks used to hang under the white fork at the far wall.',
      'Take the pale stone slope beside this rail. If you float up too soon, walk out and go back down with the weights.',
    ],
  };
  level.signs.push(routeHint);
  b.prop('sign', S.clue.x, S.clue.y, S.clue.z, 0, .82, { text: routeHint.title });

  // Pick one reachable position on the bed even if the receiving branch adds a small fixture.
  // Leaving the memo absent is preferable to registering an inaccessible completion item.
  const pos = [S.pickup, S.fallback].find(p => {
    const floorY = surfaceBelow(level.colliders, p.x, p.y, p.z, .82);
    return floorY !== null && Math.abs(floorY - bedY) < .06
      && !sphereBlocked(level.colliders, p.x, p.y, p.z, .50)
      && !sphereBlocked(level.colliders, p.x, p.y + 1, p.z, .40);
  });
  if (pos) level.collectibles.push({ ...COAST_SHELF_KEEPSAKE_MEMO, pos });
  installed.add(level);
}
