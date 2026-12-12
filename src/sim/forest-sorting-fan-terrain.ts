import { makeTerrain } from './colliders';
import type { Builder, Level } from './level';
import { lerp, smooth, v3, type V3 } from './math';
import { createTerrain, terrainFace, terrainHeight, type Terrain } from './terrain';

export const SORTING_FAN_MATERIALS = {
  skid: 'mw_fan_skid', tread: 'mw_fan_tread', duff: 'mw_fan_duff', cut: 'mw_fan_cut',
} as const;

type RoutePoint = readonly [x: number, y: number, z: number];
type Place = readonly [x: number, z: number];
const WEST = 552, EAST = 692, NORTH = -263, SOUTH = -197, BOTTOM = -9;
const STEP = 2;

export function containsSortingFan(p: V3): boolean {
  return p.x >= WEST && p.x <= EAST && p.z >= NORTH && p.z <= SOUTH && p.y >= BOTTOM && p.y <= 42;
}
const { skid: skidMat, tread: treadMat, duff: duffMat, cut: cutMat } = SORTING_FAN_MATERIALS;

export const FAN_TREAD: readonly RoutePoint[] = [
  [552, 25, -241], [560, 25.3, -241], [568, 25.8, -243], [580, 28, -246],
  [596, 30, -248], [608, 29.6, -251], [624, 27.1, -251], [640, 25.3, -247],
  [656, 23.6, -244], [668, 23.8, -243], [680, 24.5, -242], [692, 25, -238],
];

export const FAN_SKID: readonly RoutePoint[] = [
  [552, 20, -204], [560, 20.9, -204], [574, 22.3, -208], [586, 25.1, -214],
  [596, 27.8, -218], [610, 25.8, -219], [622, 21.3, -222], [636, 16.8, -220],
  [650, 13.9, -214], [662, 13.1, -210], [674, 13.1, -211], [684, 14, -216],
  [692, 15.3, -220],
];

const atX = (route: readonly RoutePoint[], x: number) => {
  const index = route.findIndex(point => point[0] >= x);
  if (index <= 0) return route[index < 0 ? route.length - 1 : 0];
  const [a, b] = [route[index - 1], route[index]];
  const t = (x - a[0]) / (b[0] - a[0]);
  return [x, lerp(a[1], b[1], t), lerp(a[2], b[2], t)] as const;
};

/** Light skids leave the broad road below the head apron and arc back above the receiving stakes. */
export const FAN_LIGHT_SKID: readonly RoutePoint[] = [
  atX(FAN_SKID, 610), [620, 22.6, -212], [634, 17.2, -204.5],
  [646, 14.5, -204], [654, 13.8, -205.8], atX(FAN_SKID, 662),
];

export const FAN_CROSSES = [
  { id: 'head', x: 596, half: 4.5 },
  { id: 'bench', x: 632, half: 2.5 },
  { id: 'toe', x: 674, half: 4 },
] as const;

export const FAN_MILL_LINKS = [
  { id: 'inspection', from: 528, to: 560, z: -241, width: 4.6 },
  { id: 'yard', from: 529, to: 560, z: -204, width: 4.8 },
] as const;

export const FAN_PLACES = {
  headShed: [596, -254],
  gaugeBench: [627.5, -241.65],
  toeApron: [674, -216],
  waterComb: [654, -229],
  lookout: [684, -250],
} as const satisfies Record<string, Place>;

const LOOKOUT_TREAD: readonly RoutePoint[] = [[674, 0, -243], [683, 0, -250], [686, 0, -250], [689, 0, -239]];

const pointAt = (terrain: Terrain, x: number, z: number) => {
  const y = terrainHeight(terrain, x, z);
  if (y === null) throw new Error('Sorting fan point outside the sampled ground at ' + x + ', ' + z);
  return v3(x, y, z);
};

function shape(x: number, z: number) {
  const [, top, treadZ] = atX(FAN_TREAD, x);
  const [, low, skidZ] = atX(FAN_SKID, x);
  const treadHalf = 2.7, skidHalf = x > 652 ? 4.7 : 3.7;
  const bench = (z - treadZ - treadHalf) / (skidZ - skidHalf - treadZ - treadHalf);
  const grade = Math.min(1, Math.max(0, bench));
  const crossing = FAN_CROSSES.some(cross => Math.abs(x - cross.x) <= cross.half && z >= treadZ && z <= skidZ);
  let y = lerp(top, low, grade);
  if (bench < 0) y += Math.min(2.2, Math.max(0, treadZ - treadHalf - z) * .21);
  if (bench > 1) y += Math.min(2.1, Math.max(0, z - skidZ - skidHalf) * .28);
  if (!crossing && bench > 0 && bench < 1) y += Math.sin(grade * Math.PI) * .72;

  const rollSide = Math.abs(z - skidZ);
  if (x >= 614 && x <= 652 && z < skidZ) {
    const crest = Math.min(1, (x - 614) / 5, (652 - x) / 5);
    y += crest * .38 * smooth(rollSide / skidHalf) * (1 - smooth((rollSide - skidHalf) / 2.5));
  }
  let onLight = false;
  if (x >= FAN_LIGHT_SKID[0][0] && x <= FAN_LIGHT_SKID[FAN_LIGHT_SKID.length - 1][0]) {
    const [, lightY, lightZ] = atX(FAN_LIGHT_SKID, x);
    const side = Math.abs(z - lightZ);
    y = lerp(y, lightY, 1 - smooth((side - 1.85) / 3.1));
    onLight = side <= 1.85;
  }
  const lookout = x >= 674 && x <= 689 && Math.abs(z - atX(LOOKOUT_TREAD, x)[2]) <= 1.65;
  if (Math.abs(z - treadZ) <= treadHalf || crossing || lookout) return { y, mat: treadMat };
  return { y, mat: rollSide <= skidHalf || onLight ? skidMat : duffMat };
}

/** Same closed triangles feed player contact, height sampling, landmarks and batch rendering. */
export function sculptSortingFan(mill: Terrain): Terrain {
  const ground = createTerrain(BOTTOM);
  const zRows = Array.from({ length: (SOUTH - NORTH) / STEP + 1 }, (_, j) => NORTH + STEP * j);
  const edge = zRows.map(z => pointAt(mill, WEST, z));
  const rows = [edge];
  for (let x = WEST + STEP; x <= EAST; x += STEP) {
    const mix = smooth((x - WEST) / 20);
    rows.push(zRows.map((z, j) => v3(x, lerp(edge[j].y, shape(x, z).y, mix), z)));
  }
  const under = (p: V3) => v3(p.x, BOTTOM, p.z);
  for (let i = 1; i < rows.length; i++) {
    const left = rows[i - 1], right = rows[i];
    for (let j = 1; j < zRows.length; j++) {
      const [a, b, c, d] = [left[j - 1], left[j], right[j], right[j - 1]];
      const mat = shape((a.x + c.x) / 2, (a.z + c.z) / 2).mat;
      terrainFace(ground, a, b, c, mat);
      terrainFace(ground, a, c, d, mat);
    }
  }
  const far = rows[rows.length - 1], end = zRows.length - 1;
  terrainFace(ground, under(edge[0]), under(far[end]), under(edge[end]), cutMat);
  terrainFace(ground, under(edge[0]), under(far[0]), under(far[end]), cutMat);
  const perimeter = [...edge, ...rows.slice(1).map(row => row[end]), ...far.slice(0, end).reverse(),
    ...rows.slice(1, -1).reverse().map(row => row[0])];
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i], b = perimeter[(i + 1) % perimeter.length];
    terrainFace(ground, a, under(a), under(b), cutMat);
    terrainFace(ground, a, under(b), b, cutMat);
  }
  return ground;
}

const ID = 'mw_fan_';
export type FanPlace = keyof typeof FAN_PLACES;

export interface SortingFanSurvey {
  ground: Terrain;
  anchors: Readonly<Record<FanPlace, V3>>;
  millEntries: readonly V3[];
}

export function appendSortingFanTerrain(level: Level, b: Builder): SortingFanSurvey {
  const mill = level.colliders.find(c => c.id === 'wood_mill_ground')?.terrain;
  if (!mill) throw new Error('The sorting fan needs the installed Split Rock Mill ground');
  const ground = sculptSortingFan(mill);
  level.colliders.push(makeTerrain(ID + 'ground', ground));
  const at = (x: number, z: number) => pointAt(ground, x, z);
  const plank = (id: string, a: V3, z: V3, width: number, mat: string, thick = .38) => {
    const col = b.ramp(a.x, a.y, a.z, z.x, z.y, z.z, width, mat, thick);
    col.id = ID + id;
    return col;
  };
  const rail = (id: string, a: V3, z: V3) => {
    plank(id, v3(a.x, a.y + .94, a.z), v3(z.x, z.y + .94, z.z), .22, 'wood', .46);
    b.box(a.x, a.y + .51, a.z, .18, .53, .18, 'wood', 0, ID + id + '_post');
  };

  const millEntries: V3[] = [];
  for (const link of FAN_MILL_LINKS) {
    const xs = Array.from({ length: link.to - link.from + 1 }, (_, i) => link.from + i);
    const underlay = xs.map(x => Math.max(...[-1, 0, 1].map(side =>
      pointAt(x <= WEST ? mill : ground, x, link.z + side * link.width / 2).y)));
    const gradeLimit = .53;
    const crest = xs.map(x => Math.max(...underlay.map((y, i) => y - Math.abs(xs[i] - x) * gradeLimit)));
    const points = xs.map((x, i) => v3(x, crest[i] + .09, link.z));
    for (let i = 1; i < points.length; i++) {
      plank(link.id + '_tread_' + i, points[i - 1], points[i], link.width, 'plank');
      if (i % 3 !== 0) continue;
      for (const side of [-1, 1]) {
        const z = link.z + side * (link.width / 2 - .16);
        rail(link.id + '_guard_' + side + '_' + i, v3(points[i - 3].x, points[i - 3].y, z),
          v3(points[i].x, points[i].y, z));
      }
    }
    // Meet real footing on the walking line before the wider bridge shoulders begin.
    const millToe = pointAt(mill, link.from - 2, link.z);
    const fanToe = pointAt(ground, link.to + 3, link.z);
    plank(link.id + '_mill_lip', millToe, points[0], 3.25, 'plank', .22);
    plank(link.id + '_fan_lip', points[points.length - 1], fanToe, 3.25, 'plank', .22);
    millEntries.push(points[0]);
  }

  // The outer rails keep the low bypass, north lookout and east turn away from cliff edges.
  for (let x = WEST + 2; x < EAST - 2; x += 5) {
    for (const [id, z] of [['north', NORTH + 1.3], ['south', SOUTH - 1.3]] as const)
      rail(id + '_' + x, at(x, z), at(Math.min(EAST - 1.3, x + 5), z));
  }
  for (let z = NORTH + 1.3; z < SOUTH - 1.3; z += 5)
    rail('east_' + z, at(EAST - 1.3, z), at(EAST - 1.3, Math.min(SOUTH - 1.3, z + 5)));

  return { ground, millEntries, anchors: {
    headShed: at(...FAN_PLACES.headShed), gaugeBench: at(...FAN_PLACES.gaugeBench),
    toeApron: at(...FAN_PLACES.toeApron), waterComb: at(...FAN_PLACES.waterComb),
    lookout: at(...FAN_PLACES.lookout),
  } };
}
