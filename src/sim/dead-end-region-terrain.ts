import { makeBox, makeTerrain, type Collider } from './colliders';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';
import { buildRail } from './rail';
import { createTerrain, terrainFace, terrainHeight, type Terrain } from './terrain';
import { DEAD_END_ANCHORS, deadEndAt } from './dead-end-region-terrain-anchors';
import { DEAD_END_RAIL_HANDOFF, DEAD_END_STREETS } from './dead-end-region-terrain-streets';

const BASE = -11;
const ROW_STEP = 4;
const COLUMNS = 76;

// North to south cross-sections. The north skirts stay short of Civic Afterlife and Belfry Works.
const SHORE = [
  [-80, 72, 103], [-72, 70, 106], [-60, 69, 107], [-52, 65, 109],
  [-48, 15, 114], [-44, 8, 121], [-40, 3, 134], [-32, -10, 261], [-20, -29, 276], [-4, -35, 277],
  [16, -43, 274], [44, -49, 280], [68, -48, 280], [100, -31, 273], [124, -9, 263],
  [144, 41, 248], [160, 92, 219], [168, 129, 190],
] as const;
const NORTH = SHORE[0][0];
const SOUTH = SHORE[SHORE.length - 1][0];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const unit = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => { const q = unit(t); return q * q * (3 - 2 * q); };

function shoreAt(z: number) {
  const index = SHORE.findIndex(section => section[0] >= z);
  if (index <= 0) return index === 0 ? SHORE[0] : SHORE[SHORE.length - 1];
  const [z0, x0, x1] = SHORE[index - 1];
  const [z1, n0, n1] = SHORE[index];
  const t = (z - z0) / (z1 - z0);
  return [z, mix(x0, n0, t), mix(x1, n1, t)] as const;
}

type Span = {
  ax: number; az: number; dx: number; dz: number;
  ay: number; dy: number; lengthSq: number; length: number;
};

function span(ax: number, ay: number, az: number, bx: number, by: number, bz: number): Span {
  const dx = bx - ax, dz = bz - az;
  const lengthSq = dx * dx + dz * dz;
  return { ax, az, dx, dz, ay, dy: by - ay, lengthSq, length: Math.sqrt(lengthSq) };
}

const streetSpans = DEAD_END_STREETS.flatMap(street =>
  street.knots.slice(1).map((b, i) => ({ street, line: span(...street.knots[i], ...b) })),
);

const rail = buildRail();
const railSpans = DEAD_END_RAIL_HANDOFF.lineBed.flatMap(id => {
  const samples = rail.segs[id]?.samples;
  return samples?.slice(1).map((b, i) => {
    const a = samples[i];
    return span(a.x, a.y, a.z, b.x, b.y, b.z);
  }) ?? [];
});

// Lower the backing beneath the approach lane's shared west skirt. Its own deck
// remains authoritative as it runs onto causewayTown at (30, 0, 0).
const arenaBed = [
  [-49, -4.75, 37], [-41.4, -4.05, 35.8], [-24.5, -1.55, 26.4],
  [-9.5, -.46, 18.1], [5.6, -.15, 9.8], [18.7, -.09, 3.8], [30, -.04, 0],
] as const;
const arenaBedSpans = arenaBed.slice(1).map((next, i) => span(arenaBed[i][0], arenaBed[i][1], arenaBed[i][2], next[0], next[1], next[2]));

function projection(line: Span, x: number, z: number) {
  const t = unit(((x - line.ax) * line.dx + (z - line.az) * line.dz) / line.lengthSq);
  const dx = x - line.ax - t * line.dx, dz = z - line.az - t * line.dz;
  return { t, distance: Math.hypot(dx, dz), right: (dx * line.dz - dz * line.dx) / line.length };
}

function streetAt(x: number, z: number) {
  let best: (typeof streetSpans)[number] | undefined;
  let nearest = Infinity;
  let weightSum = 0, elevationSum = 0, strongest = 0;
  for (const candidate of streetSpans) {
    const { line, street } = candidate;
    if (Math.abs(x - line.ax) > Math.abs(line.dx) + 17 || Math.abs(z - line.az) > Math.abs(line.dz) + 17) continue;
    const point = projection(line, x, z);
    const near = point.distance / street.halfWidth;
    if (near < nearest) { nearest = near; best = candidate; }
    const weight = 1 - ease((point.distance - street.halfWidth) / 10);
    if (weight <= 0) continue;
    const lateral = Math.max(-1, Math.min(1, point.right / street.halfWidth));
    const bankFade = ease(Math.min(point.t, 1 - point.t) * line.length / 3);
    const elevation = line.ay + line.dy * point.t + street.bank * lateral * bankFade;
    const priority = weight ** 3 / (.33 + near * near);
    elevationSum += elevation * priority;
    weightSum += priority;
    strongest = Math.max(strongest, weight);
  }
  return { street: best?.street, nearest, y: weightSum ? elevationSum / weightSum : 0, weight: strongest };
}

function underRail(y: number, x: number, z: number) {
  let nearest = Infinity, trackY = 0;
  const radius = DEAD_END_RAIL_HANDOFF.rightOfWay + DEAD_END_RAIL_HANDOFF.shoulder;
  for (const line of railSpans) {
    if (Math.abs(x - line.ax) > radius + Math.abs(line.dx) || Math.abs(z - line.az) > radius + Math.abs(line.dz)) continue;
    const point = projection(line, x, z);
    if (point.distance >= nearest) continue;
    nearest = point.distance;
    trackY = line.ay + line.dy * point.t;
  }
  if (nearest > radius) return y;
  const cap = Math.max(0, trackY - DEAD_END_RAIL_HANDOFF.minimumClearanceBelowRail);
  return mix(Math.min(y, cap), y, ease((nearest - DEAD_END_RAIL_HANDOFF.rightOfWay) / DEAD_END_RAIL_HANDOFF.shoulder));
}

function rectangleWeight(x: number, z: number, x0: number, z0: number, x1: number, z1: number, skirt: number) {
  const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
  return 1 - ease(Math.hypot(dx, dz) / skirt);
}

function relief(x: number, z: number) {
  const hill = (cx: number, cz: number, rx: number, rz: number, y: number) =>
    y * Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
  return .25
    + hill(201, 82, 50, 34, 18) + hill(152, 89, 37, 24, 9)
    + hill(246, 72, 34, 53, 5) + hill(131, -21, 32, 9, 4.4)
    + hill(174, 30, 27, 37, 3.25) + hill(-23, 47, 21, 19, 5.4)
    + hill(24, 63, 23, 12, 1.9)
    - hill(141, 121, 82, 23, 8.2) - hill(243, 140, 38, 13, 5.45)
    - hill(68, 88, 32, 22, 3.3) - hill(221, 21, 26, 18, 1.8);
}

const pads = Object.values(DEAD_END_ANCHORS).filter(anchor => anchor[4] > 0);

function vertexHeight(x: number, z: number) {
  const road = streetAt(x, z);
  let y = mix(relief(x, z), road.y, road.weight);
  // A pad interior remains exactly level. The apron joins the street's collar outside the pad.
  for (const [px, py, pz, , radius] of pads) {
    const dist = Math.hypot(x - px, z - pz);
    if (dist <= radius + 8) y = mix(py, y, ease((dist - radius) / 8));
  }

  // The existing raised activity geometry stays visible and remains the collision surface.
  const plot = rectangleWeight(x, z, 60.4, 5.5, 148.1, 72.4, 6);
  y = mix(y, Math.min(-2.65, y), plot);
  const common = rectangleWeight(x, z, -2, 16.5, 33, 47, 5);
  y = mix(y, Math.min(-1.9, y), common);

  // Keep the old arena floor and its south/outer retaining approach below the ring wall.
  const arenaDist = Math.hypot(x, z);
  if (arenaDist <= 29) {
    const bed = mix(-.18, -1.42, ease((arenaDist - 17) / 5));
    y = mix(bed, y, ease((arenaDist - 23) / 6));
  }
  // Lower the outer ground beside the Old Flame return. The retained elevated
  // connector stays the route to the rear gate; the depression has a walkable bank.
  const westConnector = rectangleWeight(x, z, -53, -9, -19.3, 9, 11);
  y = mix(y, Math.min(y, -7.25), westConnector);
  const yard = rectangleWeight(x, z, 28, 21, 48, 43, 3.5);
  y = mix(y, -.16, yard);

  for (const line of arenaBedSpans) {
    const point = projection(line, x, z);
    const cap = line.ay + line.dy * point.t;
    y = mix(Math.min(y, cap), y, ease((point.distance - 7.25) / 5));
  }
  // These replace the old ground slabs at their established elevations.
  const town = rectangleWeight(x, z, 29.2, -15.65, 60.5, 15.65, 7);
  const approach = rectangleWeight(x, z, 33.7, 14.4, 42.6, 22.5, 4);
  const causeway = rectangleWeight(x, z, 18.1, -4.25, 30.3, 4.25, 4);
  return mix(y, 0, Math.max(town, approach, causeway));
}

export interface DeadEndFoundation {
  origin: V3;
  yaw?: number;
  /** Local west, back, east and front, using the same transform as the lot. */
  bounds: readonly [number, number, number, number];
  /** Recess under authored door sills or slabs. Omit for a bare public court. */
  recess?: number;
}

const installedRows = new WeakMap<Level, V3[][]>();

function gradeFoundations(x: number, z: number, y: number, foundations: readonly DeadEndFoundation[]) {
  for (const lot of foundations) {
    const dx = x - lot.origin.x, dz = z - lot.origin.z;
    const c = Math.cos(lot.yaw ?? 0), s = Math.sin(lot.yaw ?? 0);
    const localX = dx * c - dz * s, localZ = dx * s + dz * c;
    const w = rectangleWeight(localX, localZ, ...lot.bounds, 12);
    if (w > 0) y = mix(y, lot.origin.y - (lot.recess ?? 0), w);
  }
  return y;
}

let authoredRows: V3[][] | undefined;
function buildRows(foundations: readonly DeadEndFoundation[] = [], overlays: readonly Terrain[] = []): V3[][] {
  const data: V3[][] = [];
  for (let z = NORTH; z <= SOUTH; z += ROW_STEP) {
    const [, west, east] = shoreAt(z);
    const row: V3[] = [];
    for (let i = 0; i <= COLUMNS; i++) {
      const x = mix(west, east, i / COLUMNS);
      let y = gradeFoundations(x, z, vertexHeight(x, z), foundations);
      y = underRail(y, x, z);
      for (const overlay of overlays) {
        const top = terrainHeight(overlay, x, z);
        if (top !== null) y = Math.min(y, top - .12);
      }
      row.push(v3(x, y, z));
    }
    data.push(row);
  }
  return data;
}

/** Samples the actual mesh triangles. Pass level after installation to include its lot grading. */
export function deadEndTerrainHeight(x: number, z: number, level?: Level): number | null {
  if (z < NORTH || z > SOUTH) return null;
  const installed = level && installedRows.get(level);
  const data = installed ?? (authoredRows ??= buildRows());
  const j = Math.min(data.length - 2, Math.floor((z - NORTH) / ROW_STEP));
  const lower = data[j], upper = data[j + 1];
  const t = (z - lower[0].z) / ROW_STEP;
  const west = mix(lower[0].x, upper[0].x, t);
  const east = mix(lower[COLUMNS].x, upper[COLUMNS].x, t);
  if (x < west || x > east) return null;
  const i = Math.min(COLUMNS - 1, Math.floor((x - west) / (east - west) * COLUMNS));
  const [a, d] = [lower[i], lower[i + 1]];
  const [b, c] = [upper[i], upper[i + 1]];
  const left = mix(a.x, b.x, t), right = mix(d.x, c.x, t), diag = mix(a.x, c.x, t);
  const leftY = mix(a.y, b.y, t), rightY = mix(d.y, c.y, t), diagY = mix(a.y, c.y, t);
  if (x <= diag && diag > left) return mix(leftY, diagY, (x - left) / (diag - left));
  if (right > diag) return mix(diagY, rightY, (x - diag) / (right - diag));
  return diagY;
}

export function deadEndTerrainZone(p: V3): 'town' | null {
  if (p.y < -10.5 || p.y > 30 || p.z < NORTH || p.z > SOUTH) return null;
  const [, west, east] = shoreAt(p.z);
  return p.x >= west && p.x <= east ? 'town' : null;
}

function surfaceMaterial(x: number, y: number, z: number) {
  const route = streetAt(x, z);
  if (route.street && route.nearest <= 1.08) return route.street.material;
  if (x >= 28 && x <= 60 && z >= -15 && z <= 15) return 'cobble';
  if (x > 99 && z > 90 && y < -2.7) return 'stone';
  if (x > 203 && z < 82 && y < 5) return 'dirt';
  if ((x < -18 && z > 39) || (x > 130 && z > 77 && y > 10)) return 'arena';
  return 'grass';
}

function floorMesh(data: readonly V3[][]) {
  const ground = createTerrain(BASE);
  const last = data.length - 1;
  for (let j = 0; j < last; j++) {
    for (let i = 0; i < COLUMNS; i++) {
      const [a, d] = [data[j][i], data[j][i + 1]];
      const [b, c] = [data[j + 1][i], data[j + 1][i + 1]];
      const mat = surfaceMaterial((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
      terrainFace(ground, a, b, c, mat);
      terrainFace(ground, a, c, d, mat);
    }
  }
  // Side normals face away from the island. The solid walker treats BASE as the underside.
  const rim = [
    ...data[0],
    ...data.slice(1).map(row => row[COLUMNS]),
    ...data[last].slice(0, COLUMNS).reverse(),
    ...data.slice(1, last).reverse().map(row => row[0]),
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const lowA = v3(a.x, BASE, a.z), lowB = v3(b.x, BASE, b.z);
    terrainFace(ground, a, b, lowB, 'rock');
    terrainFace(ground, a, lowB, lowA, 'rock');
  }
  return makeTerrain('dead_end_backing_landmass', ground);
}

export function appendDeadEndRegionTerrain(level: Level, b: Builder, foundations: readonly DeadEndFoundation[] = []) {
  const oldCommon = level.colliders.find(c => c.id === 'b1_ground')?.terrain;
  const arenaApproach = level.colliders.find(c => c.id === 'dead_end_arena_approach_ground')?.terrain;
  const overlays = [oldCommon, arenaApproach].filter((terrain): terrain is Terrain => terrain !== undefined);
  const data = buildRows(foundations, overlays);
  installedRows.set(level, data);
  level.colliders.push(floorMesh(data));

  // Match the authoritative retained allotment surface at two ends. No old course point is moved.
  if (oldCommon) for (const [id, x0, z0, x1, z1] of [
    ['east', 144.4, 45.3, 154.8, 47.1],
    ['south', 118.8, 68.8, 111.9, 79],
  ] as const) {
    const from = terrainHeight(oldCommon, x0, z0);
    const to = deadEndTerrainHeight(x1, z1, level);
    if (from === null || to === null) continue;
    const ramp = b.ramp(x0, from + .018, z0, x1, to + .025, z1, 4.4, 'stone', .55);
    ramp.id = 'dead_end_allotment_walk_' + id;
  }

  const sign = (id: string, x: number, z: number, yaw: number, title: string, text: string[]) => {
    const y = deadEndTerrainHeight(x, z, level);
    if (y === null) return;
    level.signs.push({ id: 'dead_end_map_' + id, pos: v3(x, y, z), yaw, title, text });
    b.prop('sign', x, y, z, yaw, 1, { text: title });
  };
  sign('north', 74, -24, 0, 'ROOF STREET', [
    'The cart street takes you to the market. The little side street follows the fence back to the station.',
  ]);
  sign('siding', 86.65, -5.4, .7, 'SORTING SIDING', [
    'The passenger platform is west. Empty carts and the east market use the street on this side of the tracks.',
  ]);
  sign('market', 163.2, 13.8, Math.PI, 'MARKET / RIDGE', [
    'Take the wide street uphill to the houses. The kiln carts use the lower street to the east.',
  ]);
  sign('yard', 50.1, 59.85, Math.PI, 'CARTWRIGHT YARD', [
    'Francis is back toward the spire. The cart road continues south to the pump and along the low yards.',
  ]);
  sign('pump', 75.45, 86.65, Math.PI, 'PUMP YARD', [
    'The paved rise goes back uphill past the common. Follow the low cart road for the drain court and the weir.',
  ]);
  sign('ridge', 144.8, 89, Math.PI, 'RIDGE HOUSES', [
    'The roofs follow the long bank east. The narrow foot road behind you drops back to the drain court.',
  ]);
  sign('crown', 210.5, 77.1, Math.PI, 'CART GRADE / WEIR', [
    'Keep the hillside on your left through the fast bends. The wide low yard catches a missed turn. The walk back leaves beside the weir.',
  ]);
  sign('overlook', 251.4, 97.8, Math.PI, 'KILN RUNOUT', [
    'The dirt slope is for empty carts going down. Use the stone turns to come back up on foot.',
  ]);
  sign('runout', 223.4, 138.2, 0, 'KILN RUNOUT', [
    'Keep west along the bottom for the weir, or climb the stone switchbacks to the terrace.',
  ]);
  sign('weir', 156.8, 128.7, 0, 'LOWER WEIR', [
    'The lower street goes straight through. Follow the short stone turns north for the ridge, or keep on to the pump.',
  ]);
  sign('west', -22.5, 52.0, 0, 'WEST WASH', [
    'The high track looks across the wash toward the spire. Follow the yards east if you want to get back to the station.',
  ]);

  // Boundary walls live on sampled ground. No decorative wall substitutes for collision.
  const parapet = (id: string, points: readonly (readonly [number, number])[], height: number, mat: string) => {
    for (let i = 1; i < points.length; i++) {
      const [x0, z0] = points[i - 1], [x1, z1] = points[i];
      const y0 = deadEndTerrainHeight(x0, z0, level), y1 = deadEndTerrainHeight(x1, z1, level);
      if (y0 === null || y1 === null) continue;
      const yaw = Math.atan2(x1 - x0, z1 - z0);
      const slope = Math.hypot(x1 - x0, z1 - z0);
      const pitch = -Math.atan2(y1 - y0, slope);
      level.colliders.push(makeBox(
        'dead_end_parapet_' + id + '_' + i,
        (x0 + x1) / 2, (y0 + y1) / 2 + height * .36, (z0 + z1) / 2,
        .31, height / 2, Math.hypot(slope, y1 - y0) / 2 + .12, mat, yaw, pitch,
      ));
    }
  };
  parapet('overlook', [[264, 88], [263, 96], [260, 103], [255, 110]], 1, 'brick');
  parapet('runout', [[236, 143], [227, 147], [215, 148], [205, 147]], .86, 'stone');
  parapet('west_wash', [[-31, 63], [-29, 71], [-25, 77], [-17, 83]], .85, 'stone');

  // Lamp pairs place junctions and mark the approaches. They are deliberately outside the lane centers.
  for (const [x, z] of [
    [69, -28], [77, -23], [87, -5.7], [124, -13], [161, 15.6], [169, 6.8],
    [220, 18], [224, 24], [244, 46], [247, 92], [256, 98], [221, 139],
    [50.3, 62], [55.5, 67], [74, 89], [81, 87], [116, 113], [121, 119],
    [153, 128], [159, 134], [143, 88], [151, 93], [176, 86], [184, 88], [200.7, 81.5], [214, 80],
    [-21.4, 54], [2.7, 80], [19.3, 84],
  ]) {
    const y = deadEndTerrainHeight(x, z, level);
    if (y !== null) b.prop('lamp', x, y, z);
  }
  for (const [anchor, dx, dz, yaw] of [
    ['eastOverlook', -3.4, 2.7, Math.PI / 2], ['lowerWeir', 3, 3.6, Math.PI],
    ['westWash', 3.4, -3.7, -.2], ['residentialRidge', -3.5, 1.5, 0],
  ] as const) {
    const p = deadEndAt(anchor, dx, 0, dz);
    const y = deadEndTerrainHeight(p.x, p.z, level);
    if (y !== null) b.prop('bench', p.x, y, p.z, yaw);
  }

  for (const [id, name, anchor, yaw] of [
    ['market', 'East Market', 'eastMarket', Math.PI],
    ['ridge', 'Ridge Houses', 'residentialRidge', Math.PI / 2],
    ['pump', 'Pump Yard', 'pumpYard', Math.PI / 2],
    ['runout', 'Kiln Runout', 'kilnRunout', Math.PI],
  ] as const) {
    const { x, z } = deadEndAt(anchor);
    const y = deadEndTerrainHeight(x, z, level);
    if (y === null) continue;
    level.checkpoints.push({ id: 'cp_dead_end_' + id, name: 'Dead End / ' + name, pos: v3(x, y, z), yaw });
  }
}
