import type { Builder, Level } from './level';
import { makeTerrain } from './colliders';
import { deadEndHousingPoint } from './dead-end-housing-courts';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { v3, type V3 } from './math';
import { createTerrain, terrainFace } from './terrain';

type Plan = readonly [x: number, z: number];
type Bounds = readonly [west: number, north: number, east: number, south: number];
type Row = readonly [x: number, z: number, top?: number, bank?: number];

export const NEIGHBORHOOD_WASH_ROUND = 'dead_end_wash_house_basket';
export const NEIGHBORHOOD_WASH_DONE = 'dead_end_wash_house_basket_dried';
export const NEIGHBORHOOD_PLAN = {
  washJoin: [147.65, 141.65],
  drainRoad: [123, 118],
  weirRoad: [188, 140],
  soakYard: [115, 133, 133, 145],
  houseTerrace: [148, 147, 175, 161],
  catchYard: [191, 151, 204, 162],
  house: [153, 149.25, 171, 159.2],
  basket: [155.75, 152.35],
  rack: [167.9, 157.33],
  loftMouth: [163.7, 157.33],
  loftRise: 2.62,
} as const;

const id = 'de_neighborhood_';
const publicRoads = new WeakMap<Level, V3[][]>();
export const neighborhoodRoads = (level: Level) => publicRoads.get(level) ?? [];

export function appendDeadEndNeighborhood(level: Level, b: Builder) {
  const plan = NEIGHBORHOOD_PLAN;
  const roads: V3[][] = [];
  publicRoads.set(level, roads);
  const housing = deadEndHousingPoint(level, 'sumpCourt');
  if (!housing) throw new Error('Dead End neighborhood requires the installed housing courts');

  const ground = (x: number, z: number) => {
    const y = deadEndTerrainHeight(x, z, level);
    if (y === null) throw new Error('Dead End neighborhood is outside backing terrain at ' + x + ', ' + z);
    return y;
  };
  const peak = ([w, n, e, s]: Bounds) => {
    let y = -Infinity;
    const nx = Math.ceil(e - w), nz = Math.ceil(s - n);
    for (let ix = 0; ix <= nx; ix++) {
      for (let iz = 0; iz <= nz; iz++) {
        y = Math.max(y, ground(w + (e - w) * ix / nx, n + (s - n) * iz / nz));
      }
    }
    return Math.ceil((y + .23) * 10) / 10;
  };
  const wash = Math.max(peak(plan.houseTerrace), housing.y + 3.25, peak(plan.catchYard) + 3.1);
  const soak = peak(plan.soakYard), catchTop = peak(plan.catchYard);
  const loft = wash + plan.loftRise;

  const box = (name: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, id + name);
  const slab = (name: string, [w, n, e, s]: Bounds, top: number, bottom: number, mat: string) =>
    box(name, (w + e) / 2, (top + bottom) / 2, (n + s) / 2, (e - w) / 2, (top - bottom) / 2, (s - n) / 2, mat);
  const terrace = (name: string, area: Bounds, top: number, mat: string) => {
    const [w, n, e, s] = area;
    const base = Math.min(top - .42, ground(w, n), ground(w, s), ground(e, n), ground(e, s)) - .23;
    slab(name + '_retaining', area, top - .16, base, 'stone');
    slab(name + '_course', area, top, top - .16, mat);
  };
  terrace('soak_yard', plan.soakYard, soak, 'stone');
  terrace('wash_house', plan.houseTerrace, wash, 'cobble');
  terrace('catch_yard', plan.catchYard, catchTop, 'dirt');

  // Each route cross-section shares its two vertices with the next section.
  // Public road ends sample both edges of the existing terrain.
  const street = (name: string, width: number, mat: string, points: readonly Row[]) => {
    const distance = [0];
    const last = points.length - 1;
    for (let i = 1; i <= last; i++) {
      distance.push(distance[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    }
    const [, , y0 = ground(points[0][0], points[0][1])] = points[0];
    const [, , y1 = ground(points[last][0], points[last][1])] = points[last];
    const edge = points.map(([x, z, top, bank = 0], i) => {
      const before = points[Math.max(0, i - 1)], after = points[Math.min(last, i + 1)];
      const dx = after[0] - before[0], dz = after[1] - before[1];
      const scale = width / (2 * Math.hypot(dx, dz));
      const grade = y0 + (y1 - y0) * distance[i] / distance[last];
      return ([-1, 1] as const).map(side => {
        const ex = x + side * dz * scale, ez = z - side * dx * scale;
        const land = ground(ex, ez);
        const y = top !== undefined ? top - .018 : i === 0 || i === last ? land + .022 : Math.max(land + .045, grade + side * bank);
        return { top: v3(ex, y, ez), base: v3(ex, Math.min(land - .1, y - .24), ez) };
      });
    });
    roads.push(points.map(([x, z]) => v3(x, 0, z)));
    const mesh = createTerrain(Math.min(...edge.flatMap(row => row.map(v => v.base.y))));
    for (let i = 1; i <= last; i++) {
      const [a, r] = edge[i - 1], [c, d] = edge[i];
      terrainFace(mesh, a.top, c.top, d.top, mat);
      terrainFace(mesh, a.top, d.top, r.top, mat);
      terrainFace(mesh, a.top, a.base, c.base, 'stone');
      terrainFace(mesh, a.top, c.base, c.top, 'stone');
      terrainFace(mesh, r.top, d.top, d.base, 'stone');
      terrainFace(mesh, r.top, d.base, r.base, 'stone');
    }
    level.colliders.push(makeTerrain(id + name, mesh));
  };
  street('wash_entry', 3.4, 'cobble', [
    [...plan.washJoin, housing.y], [145.2, 145.9], [145.7, 149.5], [149.2, 151.6, wash],
  ]);
  street('drain_foot_lane', 3.8, 'stone', [
    [...plan.drainRoad], [118, 124.2], [118.2, 129.5], [121.1, 134.2, soak],
  ]);
  street('soak_to_wash', 4.0, 'stone', [
    [131.7, 142.6, soak], [136.4, 145.8], [136.7, 151.6], [142.2, 155.55], [149.3, 155.55, wash],
  ]);
  street('banked_cart_grade', 5.45, 'dirt', [
    [173.5, 153.1, wash], [179.2, 153.0, undefined, .18], [183.7, 155.5, undefined, .44],
    [186.7, 158.05, undefined, .48], [192.5, 158.5, catchTop],
  ]);
  street('weir_join', 4.25, 'cobble', [
    [194.2, 152.25, catchTop], [193.5, 146.6], [...plan.weirRoad],
  ]);
  street('dry_wall_walk', 3.2, 'stone', [
    [172.2, 148.5, wash], [177.2, 145.6], [181.5, 143.4], [183.5, 138.7],
  ]);

  const [w, n, e, s] = plan.house;
  const wall = .23, roof = wash + 5.25;
  const wallHeight = roof - wash;
  slab('roof', [w - .34, n - .34, e + .34, s + .34], roof + .3, roof, 'roof');
  box('house_south', (w + e) / 2, wash + wallHeight / 2, s, (e - w) / 2, wallHeight / 2, wall, 'brick');
  // Two open frames look back across the terrace to the working courts.
  for (const [a, z] of [[w, 155.5], [158.9, 163.4], [167.25, e]] as const) {
    box('north_pier_' + a, (a + z) / 2, wash + wallHeight / 2, n, (z - a) / 2, wallHeight / 2, wall, 'plaster2');
  }
  for (const [a, z] of [[155.5, 158.9], [163.4, 167.25]] as const) {
    box('north_sill_' + a, (a + z) / 2, wash + .69, n, (z - a) / 2, .69, wall, 'stone');
    box('north_lintel_' + a, (a + z) / 2, (roof + wash + 2.83) / 2, n,
      (z - a) / 2, (wallHeight - 2.83) / 2, wall, 'wood');
    for (const t of [.25, .5, .75]) {
      box('window_lath_' + a + '_' + t, a + (z - a) * t, wash + 2.1, n, .065, .73, .065, 'wood');
    }
  }
  for (const [name, x] of [['west', w], ['east', e]] as const) {
    const door = [152.3, 155.5] as const;
    box(name + '_jamb_n', x, wash + wallHeight / 2, (n + door[0]) / 2, wall, wallHeight / 2, (door[0] - n) / 2, 'brick');
    box(name + '_jamb_s', x, wash + wallHeight / 2, (s + door[1]) / 2, wall, wallHeight / 2, (s - door[1]) / 2, 'brick');
    box(name + '_header', x, (roof + wash + 3.1) / 2, (door[0] + door[1]) / 2, wall, (wallHeight - 3.1) / 2, (door[1] - door[0]) / 2, 'wood');
    b.prop('shopsign', x + (name === 'west' ? -.26 : .26), wash + 3.26, 153.9, name === 'west' ? -Math.PI / 2 : Math.PI / 2, 1, { text: 'WASH HOUSE' });
  }
  const loftRamp = b.ramp(154.1, wash + .026, 157.33, 163.7, loft, 157.33, 2.35, 'plank', .24);
  loftRamp.id = id + 'loft_ramp';
  slab('loft', [163.58, 155.92, 170.65, 158.95], loft, loft - .24, 'plank');
  box('loft_guard', 167.17, loft + .43, 155.99, 3.47, .43, .078, 'wood');
  box('loft_rack', 168.95, loft + .44, 157.33, .38, .44, .98, 'wood');
  box('basket_bench', 156.15, wash + .39, 151.1, 1.05, .39, .45, 'wood');

  // Catch curb and outer walls stay beyond the three entries to the catch yard.
  box('catch_wall_s', 197.5, catchTop + .48, 161.65, 6.25, .48, .2, 'stone');
  box('catch_wall_e', 203.65, catchTop + .48, 156.55, .2, .48, 5.1, 'stone');
  box('terrace_wall_s', 161.45, wash + .48, 160.72, 13.2, .48, .17, 'stone');
  box('soak_wall_s', 123.8, soak + .43, 144.72, 8.25, .43, .17, 'stone');
  box('soak_trough', 120.6, soak + .34, 140.6, 2.24, .34, .92, 'stone');
  box('masonry_bench', 131.05, soak + .35, 137.1, .62, .35, 1.7, 'wood');

  const mark = (name: string, at: Plan, y: number, title: string, lines: string[], yaw = 0) => {
    const [x, z] = at;
    level.signs.push({ id: id + name, pos: v3(x, y, z), yaw, title, text: lines });
    b.prop('sign', x, y, z, yaw, .9, { text: title });
  };
  mark('approach', [149.05, 141.05], housing.y, 'PUBLIC WASH HOUSE',
    ['Follow the new stone ramp south. The foot lane by the soaking yard also goes back to Drain Court.'], Math.PI);
  mark('soak', [124.2, 138.6], soak, 'SOAKING YARD',
    ['Wet bundles wait by the stone trough. The barrow lane up the retaining wall goes to the wash house.']);
  mark('cart', [173.55, 155.55], wash, 'EMPTY BARROWS',
    ['Empty barrows go downhill to the catch yard. Take the stone walk along the north wall if you are on foot.'], Math.PI / 2);
  mark('catch', [200.25, 153.15], catchTop, 'BARROW YARD',
    ['The east wall stops the wheels. Go past the north end of the yard to reach the old road near the weir.'], Math.PI);
  for (const [x, y, z] of [[150.45, wash, 149.1], [172.8, wash, 150], [116.45, soak, 134.4],
    [131.5, soak, 143.65], [201.5, catchTop, 160.25], [192.3, catchTop, 151.9]]) b.prop('lamp', x, y, z);

  level.activities.push({
    id: NEIGHBORHOOD_WASH_ROUND, flag: NEIGHBORHOOD_WASH_DONE, name: 'Take a basket to the drying rack',
    description: 'Take the wooden ramp on the south wall. Put the basket beside the rack on the loft.', zone: 'town',
    reward: 'The basket is on the drying rack.', localFavor: false,
    stages: [
      { pos: v3(plan.basket[0], wash, plan.basket[1]), radius: 1.42, grounded: true },
      { pos: v3(plan.loftMouth[0], loft, plan.loftMouth[1]), radius: 1.23, grounded: true },
      { pos: v3(plan.rack[0], loft, plan.rack[1]), radius: 1.17, grounded: true },
    ],
  });
}
