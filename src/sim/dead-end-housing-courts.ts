import { makeTerrain } from './colliders';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';
import { createTerrain, terrainFace, terrainHeight } from './terrain';

type Plan = readonly [east: number, south: number];
type Rect = readonly [west: number, north: number, east: number, south: number];
type Court = 'pegCourt' | 'mangleCourt' | 'sumpCourt';
type StreetPoint = readonly [plan: Plan, court?: Court, bank?: number];

export const HOUSING_WASH_ROUND = 'dead_end_housing_wash_round';
export const HOUSING_WASH_CHECKED = 'dead_end_housing_wash_checked';

// Survey coordinates east and south of Residential Ridge (147, 14, 91). The survey
// axes follow the compass even though the existing ridge lot faces along the street.
const ridge = deadEndAt('residentialRidge');
const COURTS: Record<Court, { bounds: Rect; material: string }> = {
  pegCourt: { bounds: [3, 12, 18, 21], material: 'cobble' },
  mangleCourt: { bounds: [-2, 25, 10, 34], material: 'stone' },
  sumpCourt: { bounds: [-6, 40, 7, 51], material: 'cobble' },
};

const POSTS = {
  pegCourt: [6, 16],
  mangleCourt: [6, 31],
  sumpCourt: [4, 46],
  pegRoom: [13.5, 16.7],
  washRoom: [-1.1, 46.3],
  ridgeMouth: [6, 4],
  cartMouth: [-10, 32.5],
  weirMouth: [18, 42.9],
} as const satisfies Record<string, Plan>;

export type DeadEndHousingAnchor = keyof typeof POSTS;

const postCourt: Partial<Record<DeadEndHousingAnchor, Court>> = {
  pegCourt: 'pegCourt', mangleCourt: 'mangleCourt', sumpCourt: 'sumpCourt',
  pegRoom: 'pegCourt', washRoom: 'sumpCourt',
};

const STREETS = [
  { id: 'ridge_apron', width: 3.6, material: 'stone', points: [
    [POSTS.ridgeMouth], [[5.3, 8.4]], [[6, 12.6], 'pegCourt'],
  ] },
  { id: 'barrow_walk', width: 3.35, material: 'stone', points: [
    [[4.7, 18], 'pegCourt'], [[-.2, 19.5]], [[-4.5, 22]], [[-5.5, 25.5]],
    [[-3.8, 27.1]], [[-1.1, 28], 'mangleCourt'],
  ] },
  { id: 'roller_run', width: 3.3, material: 'dirt', points: [
    [[13.5, 20.25], 'pegCourt'], [[12.7, 22.15], undefined, -.16],
    [[9.9, 23.4], undefined, -.24], [[7.35, 25.55], undefined, .16], [[7.05, 28.1], 'mangleCourt'],
  ] },
  { id: 'mangle_walk', width: 3.1, material: 'stone', points: [
    [[-1.15, 32], 'mangleCourt'], [[-4.2, 30.3]], [[-8, 29.85]], [POSTS.cartMouth],
  ] },
  { id: 'wash_lane', width: 3.2, material: 'cobble', points: [
    [POSTS.cartMouth], [[-12.2, 37.2]], [[-10.4, 41.45]], [[-5.35, 44.7], 'sumpCourt'],
  ] },
  { id: 'weir_walk', width: 3.35, material: 'stone', points: [
    [[5.45, 48.3], 'sumpCourt'], [[10.3, 49.8]], [[15.2, 46.3]], [POSTS.weirMouth],
  ] },
] as const satisfies readonly { id: string; width: number; material: string; points: readonly StreetPoint[] }[];

type Grade = { ground: (east: number, south: number) => number; floors: Record<Court, number> };
const installed = new WeakMap<Level, Grade>();
const prefix = 'de_housing_';

function world([east, south]: Plan, y: number): V3 {
  return v3(ridge.x + east, y, ridge.z + south);
}

export const HOUSING_PLAN = {
  upperRoom: world(POSTS.pegRoom, 0),
  roads: STREETS.map(street => street.points.map(([plan]) => world(plan, 0))),
};

function gradeFor(level: Level): Grade {
  const ground = (east: number, south: number) => {
    const y = deadEndTerrainHeight(ridge.x + east, ridge.z + south, level);
    if (y === null) throw new Error('Housing court is outside Dead End backing at ' + east + ', ' + south);
    return y;
  };
  const floor = ([west, north, east, south]: Rect) => {
    let highest = -Infinity;
    const nx = Math.ceil(east - west), nz = Math.ceil(south - north);
    for (let x = 0; x <= nx; x++) {
      for (let z = 0; z <= nz; z++) {
        highest = Math.max(highest, ground(west + (east - west) * x / nx, north + (south - north) * z / nz));
      }
    }
    return Math.ceil((highest + .24) * 10) / 10;
  };
  return { ground, floors: {
    pegCourt: floor(COURTS.pegCourt.bounds),
    mangleCourt: floor(COURTS.mangleCourt.bounds),
    sumpCourt: floor(COURTS.sumpCourt.bounds),
  } };
}

/** Resident placement should use this after append, so ground props and talk contacts meet the finished floor. */
export function deadEndHousingPoint(level: Level, name: DeadEndHousingAnchor): V3 | undefined {
  const grade = installed.get(level);
  if (!grade) return undefined;
  const plan = POSTS[name], court = postCourt[name];
  return world(plan, court ? grade.floors[court] : grade.ground(plan[0], plan[1]));
}

function appendStreet(level: Level, grade: Grade, id: string, width: number, mat: string, points: readonly StreetPoint[]) {
  const center = (i: number) => points[i][0];
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const a = center(i - 1), b = center(i);
    lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const finish = points.length - 1;
  const endHeight = ([plan, court]: StreetPoint) => court ? grade.floors[court] : grade.ground(...plan) + .025;
  const startY = endHeight(points[0]), endY = endHeight(points[finish]);

  // Each edge is shared between the adjacent strips. Loose ends match the terrain
  // at both edges rather than stepping from a flat deck onto a crossfall.
  const rows = points.map(([plan, court, bank = 0], i) => {
    const prev = center(Math.max(i - 1, 0)), next = center(Math.min(i + 1, finish));
    const dx = next[0] - prev[0], dz = next[1] - prev[1];
    const norm = Math.hypot(dx, dz), half = width / 2;
    return ([-1, 1] as const).map(side => {
      const edge: Plan = [plan[0] + side * dz / norm * half, plan[1] - side * dx / norm * half];
      const local = grade.ground(...edge);
      const line = startY + (endY - startY) * lengths[i] / lengths[finish];
      const y = court ? grade.floors[court] - .012 : (i === 0 || i === finish)
        ? local + .025 : Math.max(local + .04, line + bank * side);
      return { top: world(edge, y), base: world(edge, Math.min(y - .22, local - .08)) };
    });
  });
  const mesh = createTerrain(Math.min(...rows.flatMap(row => row.map(v => v.base.y))));
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = rows[i - 1], [c, d] = rows[i];
    terrainFace(mesh, a.top, d.top, b.top, mat);
    terrainFace(mesh, a.top, c.top, d.top, mat);
    terrainFace(mesh, a.top, c.base, c.top, 'stone');
    terrainFace(mesh, a.top, a.base, c.base, 'stone');
    terrainFace(mesh, b.top, d.top, d.base, 'stone');
    terrainFace(mesh, b.top, d.base, b.base, 'stone');
  }
  level.colliders.push(makeTerrain(prefix + id, mesh));
  return mesh;
}

export function appendDeadEndHousingCourts(level: Level, b: Builder) {
  const grade = gradeFor(level);
  const { floors, ground } = grade;
  const block = (id: string, plan: Plan, y: number, hx: number, hy: number, hz: number, mat: string, yaw = 0) => {
    const p = world(plan, y);
    return b.box(p.x, p.y, p.z, hx, hy, hz, mat, yaw, prefix + id);
  };
  for (const key of Object.keys(COURTS) as Court[]) {
    const { bounds: [west, north, east, south], material } = COURTS[key];
    const floor = floors[key];
    const center: Plan = [(west + east) / 2, (north + south) / 2];
    const base = Math.min(ground(west, north), ground(east, north), ground(west, south), ground(east, south)) - .45;
    const paverBase = floor - .16;
    block(key + '_plinth', center, (paverBase + base) / 2, (east - west) / 2, (paverBase - base) / 2, (south - north) / 2, 'stone');
    block(key + '_pavers', center, floor - .08, (east - west) / 2 + .015, .08, (south - north) / 2 + .015, material);
  }

  // Low walls guard the exposed terrace edges. Each street lip and room exit stays open.
  for (const [court, id, plan, hx, hz] of [
    ['pegCourt', 'peg_east_wall', [17.83, 17.2], .16, 3.35],
    ['pegCourt', 'peg_south_wall', [8.85, 20.79], 2.55, .15],
    ['mangleCourt', 'mangle_south_wall', [4.4, 33.82], 4.7, .16],
    ['sumpCourt', 'sump_west_wall', [-5.8, 47.15], .15, 1.33],
    ['sumpCourt', 'sump_southeast_wall', [4.85, 50.8], 1.7, .16],
  ] as const) {
    block(id, plan, floors[court] + .42, hx, .42, hz, 'stone');
  }

  const routes = new Map(STREETS.map(street => [street.id, appendStreet(level, grade, street.id, street.width, street.material, street.points)] as const));
  installed.set(level, grade);

  // Paired full-height openings establish a physical shortcut through each room.
  const room = (id: string, court: Court, [west, north, east, south]: Rect, door: readonly [number, number], mat: string) => {
    const floor = floors[court], e = (west + east) / 2, s = (north + south) / 2;
    const height = 3.8, head = 2.95, wall = .19;
    for (const [label, x] of [['left', west], ['right', east]] as const) {
      block(id + '_' + label, [x, s], floor + height / 2, wall, height / 2, (south - north) / 2, mat);
    }
    for (const [label, z] of [['front', north], ['rear', south]] as const) {
      for (const [jamb, x0, x1] of [['left', west, door[0]], ['right', door[1], east]] as const) {
        block(id + '_' + label + '_' + jamb, [(x0 + x1) / 2, z], floor + height / 2, (x1 - x0) / 2, height / 2, wall, mat);
      }
      block(id + '_' + label + '_lintel', [(door[0] + door[1]) / 2, z], floor + (height + head) / 2,
        (door[1] - door[0]) / 2, (height - head) / 2, wall, 'wood');
    }
    block(id + '_roof', [e, s], floor + height + .12, (east - west) / 2 + .27, .12, (south - north) / 2 + .27, 'roof');
  };
  room('peg_room', 'pegCourt', [10.2, 13.8, 17.1, 19.8], [12.05, 14.95], 'plaster2');
  room('wash_room', 'sumpCourt', [-4.4, 43, 2.05, 49.6], [-2.65, .35], 'brick');

  // An open-sided mangle shed shades the west edge, leaving the handbarrow lane clear.
  for (const [x, z] of [[-.7, 26.2], [2.55, 26.2], [-.7, 30.4], [2.55, 30.4]] as const) {
    block('shed_post_' + x + '_' + z, [x, z], floors.mangleCourt + 1.53, .14, 1.53, .14, 'wood');
  }
  block('shed_roof', [.92, 28.3], floors.mangleCourt + 3.11, 2.15, .17, 2.55, 'roof');
  block('mangle_base', [.25, 28.2], floors.mangleCourt + .43, .38, .43, 1.06, 'iron');
  const rollers = block('mangle_rollers', [.25, 28.2], floors.mangleCourt + 1.2, .34, .34, .97, 'iron');
  rollers.hidden = true;
  block('sump_trough', [1.12, 46.6], floors.sumpCourt + .34, .51, .34, 1.59, 'stone');
  block('peg_bench', [16.15, 16.72], floors.pegCourt + .37, .46, .37, 1.8, 'wood');

  const sign = (id: string, p: V3, yaw: number, title: string, lines: string[]) => {
    level.signs.push({ id: prefix + id, pos: p, yaw, title, text: lines });
    b.prop('sign', p.x, p.y, p.z, yaw, .84, { text: title });
  };
  sign('ridge', world([4.4, 10.7], ground(4.4, 10.7)), Math.PI, 'PEG COURT', [
    'Dry things go in the covered room. Take the barrow walk on the west side for the easy way down.',
  ]);
  sign('mangle', world([4, 28.0], floors.mangleCourt), Math.PI / 2, 'MANGLE COURT', [
    'Keep the cart lane clear. The north barrow walk climbs to the ridge. The south turn goes down to the low yards.',
  ]);
  sign('sump', world([4.65, 46], floors.sumpCourt), 0, 'WASH YARD', [
    'Either door of the wash room is open. The west walk takes you back to the cart road. The east paving meets the weir road.',
  ]);
  const start = world([13.5, 16.7], floors.pegCourt);
  const bendPlan: Plan = [9.9, 23.4], bend = world(bendPlan, 0);
  const bendGround = ground(...bendPlan);
  const rollerRun = routes.get('roller_run');
  bend.y = Math.max(bendGround, (rollerRun && terrainHeight(rollerRun, bend.x, bend.z)) ?? bendGround);
  level.activities.push({
    id: HOUSING_WASH_ROUND, flag: HOUSING_WASH_CHECKED, name: 'Check the wash run', zone: 'town',
    description: 'Fold for the dirt bend behind the peg room. Pass the mangle, then stop at the lower wash trough.',
    reward: 'All three stops checked. The lower trough is clear.', localFavor: false,
    stages: [
      { pos: start, radius: 1.4, grounded: true },
      { pos: bend, radius: 1.36, form: 'torso', grounded: true },
      { pos: world([5.4, 30.1], floors.mangleCourt), radius: 1.48, grounded: true },
      { pos: world([-1.06, 46.4], floors.sumpCourt), radius: 1.4, grounded: true },
    ],
  });
}
