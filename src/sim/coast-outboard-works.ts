import { makeTerrain } from './colliders';
import type { DiveVolume } from './dive';
import type { Builder, Level } from './level';
import { v3 } from './math';
import { createTerrain, terrainFace } from './terrain';

export const SALVAGE_EXPANSION = {
  flag: 'ck_outboard_gangway_fitted',
  carrying: 'ck_outboard_sheave_carried',
  volume: { id: 'ck_outboard_wreck', surfaceY: -2.35, bottomY: -7.6 },
  bounds: { west: 1092.9, east: 1110.75, south: 201, north: 232 },
  deck: { west: 1092.9, east: 1112.03, south: 231.98, north: 244, top: -2 },
  entry: v3(1096.55, -2, 233.5),
  shoreView: v3(1107.95, .16, 246.55),
  firstRoom: v3(1097.8, -7.6, 207.4),
  sideDoor: v3(1101.18, -7.6, 206.9),
  secondRoom: v3(1106.1, -7.6, 205.1),
  part: v3(1107.5, -7.6, 207.1),
  eastExit: v3(1107.1, -7.2535, 213.65),
  rise: v3(1107.2, -3.35, 227),
  dryExit: v3(1107.2, -2, 233.1),
  inlandReturn: v3(1144, -2, 238), // Existing tide walk-out begins here.
  pedestal: v3(1102.25, -2, 238.0),
  ramp: { from: v3(1102.4, -2, 239.65), to: v3(1102.4, .16, 245.35), width: 2.7, thickness: .34 },
} as const;

const xLines = [SALVAGE_EXPANSION.bounds.west, 1100, 1103, SALVAGE_EXPANSION.bounds.east] as const;
const bedY = SALVAGE_EXPANSION.volume.bottomY;
const rows = [
  [201, bedY, bedY], [207, bedY, bedY], [212, bedY, bedY], [217, -6.7, -6.55],
  [222, -5.3, -4.95], [227, -3.8, -3.35], [232, -2, -2],
] as const;

// Lane edges and the gradual rise are shared by terrain collision and visible floor guides.
export const OUTBOARD_SECTION_ROWS = rows.map(([z, west, east]) =>
  xLines.map((x, i) => v3(x, i < 2 ? west : east, z)));

export function outboardVolumeAt(x: number, z: number): DiveVolume | null {
  const b = SALVAGE_EXPANSION.bounds;
  return x >= b.west && x <= b.east && z >= b.south && z <= b.north ? SALVAGE_EXPANSION.volume : null;
}

export function outboardWithBaselineVolumeAt(
  level: Level, baseline: (x: number, z: number) => DiveVolume | null | undefined,
) {
  if (!hasOutboardWorks(level)) return baseline;
  return (x: number, z: number) => baseline(x, z) ?? outboardVolumeAt(x, z);
}

const { bounds, deck } = SALVAGE_EXPANSION;
export const OUTBOARD_SCENIC_OPENING = {
  west: bounds.west - .42, east: bounds.east + .37, south: bounds.south - .42, north: deck.north,
};

function floorMesh() {
  const t = createTerrain(-8.8);
  for (let zi = 1; zi < OUTBOARD_SECTION_ROWS.length; zi++) {
    const a = OUTBOARD_SECTION_ROWS[zi - 1], b = OUTBOARD_SECTION_ROWS[zi];
    for (let xi = 1; xi < xLines.length; xi++) {
      const mat = zi <= 2 ? 'ck_cave' : 'cobble';
      terrainFace(t, a[xi - 1], b[xi - 1], b[xi], mat);
      terrainFace(t, a[xi - 1], b[xi], a[xi], mat);
    }
  }
  return t;
}

type Bounds = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
type Solid = readonly [id: string, bounds: Bounds, mat: string];

const scenic = OUTBOARD_SCENIC_OPENING;
const solids: readonly Solid[] = [
  ['west_retainer', [scenic.west, -8.7, scenic.south, bounds.west, -.7, bounds.north + .02], 'ck_cave'],
  ['east_retainer', [bounds.east, -8.7, scenic.south, scenic.east, -.7, bounds.north + .02], 'ck_cave'],
  ['sea_retainer', [bounds.west, -8.7, scenic.south, bounds.east, -.65, bounds.south], 'ck_cave'],
  ['dry_service_apron', [deck.west, -3.6, deck.south, deck.east, deck.top, deck.north], 'stone'],
  ['apron_west_curb', [1092.9, -2, 232.1, 1093.15, -.98, 244], 'stone'],
  ['covered descent roof', [1094.18, -3.95, 217.1, 1099.24, -3.59, 221.92], 'plank'],
  ['covered descent outer post', [1094.34, -6.8, 219.5, 1094.62, -3.81, 219.81], 'iron'],
  ['covered descent inner post', [1098.88, -6.8, 220.25, 1099.13, -3.81, 220.51], 'iron'],
  ['spine', [1101.36, -8.05, 214.0, 1102.35, -.60, 229.0], 'ck_cave'],
  ['fore roof', [1094.12, -4.19, 204.9, 1099.65, -3.81, 211.28], 'plank'],
  ['fore lintel', [1093.13, -4.19, 210.91, 1101.32, -3.88, 211.25], 'iron'],
  ['fore frame west', [1093.13, -7.72, 210.91, 1096.22, -4.11, 211.25], 'plank'],
  ['fore frame east', [1099.7, -7.72, 210.91, 1101.42, -4.11, 211.25], 'plank'],
  ['internal wale south', [1100.98, -7.72, 201.26, 1101.36, -2.0, 205.35], 'plank'],
  ['internal wale north', [1100.98, -7.72, 208.85, 1101.36, -1.9, 214.04], 'plank'],
  ['aft roof lee strip', [1102.25, -4.04, 203.8, 1104.6, -3.7, 209.9], 'plank'],
  ['aft exit west frame', [1101.19, -7.7, 213.49, 1105.23, -1.55, 213.82], 'plank'],
  ['aft exit east frame', [1109.04, -7.7, 213.49, 1110.75, -1.55, 213.82], 'plank'],
  ['aft stowage', [1107.08, -7.61, 206.78, 1107.95, -6.92, 207.46], 'iron'],
  ['apron winch plinth', [1101.77, -2, 237.61, 1102.64, -1.13, 238.37], 'iron'],
  ['shore through-post', [1109.22, -2, 232, 1109.51, .36, 232.27], 'iron'],
  ['descent through-post', [1093.87, -2.6, 231.23, 1094.16, .45, 231.51], 'iron'],
];

type Moveables = { crossing: readonly ReturnType<Builder['ramp']>[]; closed: readonly ReturnType<Builder['box']>[] };
const moveables = new WeakMap<Level, Moveables>();

export function hasOutboardWorks(level: Level): boolean {
  return moveables.has(level);
}

export function restoreOutboardWorks(level: Level, flags: ReadonlySet<string>) {
  const work = moveables.get(level);
  if (!work) return;
  const fitted = flags.has(SALVAGE_EXPANSION.flag);
  for (const c of work.crossing) c.on = fitted;
  for (const c of work.closed) c.on = !fitted;
}

/** Install after the existing tide shelf, Receiving boardwalk, and practice cut. */
export function appendOutboardWorks(level: Level, b: Builder) {
  if (moveables.has(level)) return;
  level.colliders.push(makeTerrain('ck_outboard_terrain', floorMesh()));
  for (const [id, [x0, y0, z0, x1, y1, z1], mat] of solids) {
    b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2,
      (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, mat, 0, 'ck_outboard_' + id.replaceAll(' ', '_'));
  }
  const { from, to, width, thickness } = SALVAGE_EXPANSION.ramp;
  const ramp = b.ramp(from.x, from.y, from.z, to.x, to.y, to.z, width, 'plank', thickness);
  ramp.id = 'ck_outboard_return_ramp';
  const sides = [-1, 1].map(side => {
    const x = from.x + side * (width / 2 - .07);
    const c = b.ramp(x, from.y + .87, from.z, x, to.y + .87, to.z, .14, 'iron', .87);
    c.id = 'ck_outboard_side_' + side;
    return c;
  });
  const crossing = [ramp, ...sides];
  for (const c of crossing) { c.hidden = true; c.on = false; }
  const closed = [from, to].map((p, i) => {
    const rail = b.box(p.x, p.y + .68, p.z, width / 2, .68, .115, 'iron', 0, 'ck_outboard_return_bar_' + i);
    rail.hidden = true;
    return rail;
  });
  moveables.set(level, { crossing, closed });
}

export function outboardCrossingColliders(level: Level) {
  return moveables.get(level);
}
