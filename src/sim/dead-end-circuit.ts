import type { Builder, Level } from './level';
import { makeTerrain } from './colliders';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { createTerrain, terrainFace } from './terrain';
import { lerp, v3, type V3 } from './math';
import { DECKS, ROADS, ROOM, SITE, type Bounds, type DeckId, type PlanPoint } from './dead-end-circuit-plan';

const prefix = 'dead_end_circuit_';
type TerrainSample = (x: number, z: number) => number;
type Road = typeof ROADS[number];
type RouteNode = { x: number; z: number; bank: number };

export type CircuitSites = {
  points: Readonly<Record<'marketLoad' | 'marketShelf' | 'railTry' | 'railCradle' | 'railShoe'
    | 'gaugeRead' | 'crawlRead' | 'weirSeat' | 'weirSteep' | 'weirFixture' | 'wrongFixture', V3>>;
  levels: Readonly<Record<DeckId, number>>;
  profiles: readonly { road: Road['name']; minClearHeight: number; center: readonly V3[]; maxAbsGrade: number }[];
};

const placed = new WeakMap<Level, CircuitSites>();
export function circuitSites(level: Level) { return placed.get(level); }

function soften(nodes: RouteNode[]): RouteNode[] {
  if (nodes.length <= 2) return nodes;
  const part = (a: RouteNode, b: RouteNode, t: number) => ({
    x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), bank: lerp(a.bank, b.bank, t),
  });
  const result = [nodes[0]];
  for (let i = 1; i < nodes.length; i++) {
    result.push(part(nodes[i - 1], nodes[i], .23), part(nodes[i - 1], nodes[i], .77));
  }
  result.push(nodes[nodes.length - 1]);
  return result;
}

export type GradedRoad<Deck extends string, Name extends string> = Readonly<{
  name: Name;
  width: number;
  minClearHeight: number;
  material: string;
  knots: readonly Readonly<{ at: PlanPoint; deck?: Deck; bank?: number }>[];
}>;

export function appendDeadEndGradedStreet<Deck extends string, Name extends string>(
  level: Level, road: GradedRoad<Deck, Name>, ground: TerrainSample,
  levels: Readonly<Record<Deck, number>>, colliderPrefix: string,
) {
  const first = road.knots[0], last = road.knots[road.knots.length - 1];
  const knots: RouteNode[] = road.knots.map(knot => ({
    x: knot.at[0], z: knot.at[1], bank: ('bank' in knot ? knot.bank : undefined) ?? 0,
  }));
  const nodes = soften(soften(knots));
  const lastIndex = nodes.length - 1;
  const run: number[] = [0];
  for (let i = 1; i <= lastIndex; i++) {
    run.push(run[i - 1] + Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].z - nodes[i - 1].z));
  }
  const seamHeight = (knot: typeof first) => 'deck' in knot && knot.deck
    ? levels[knot.deck] - .018 : ground(...knot.at) + .026;
  const startY = seamHeight(first), endY = seamHeight(last);

  const rows = nodes.map((node, i) => {
    const a = nodes[Math.max(0, i - 1)], b = nodes[Math.min(lastIndex, i + 1)];
    const dx = b.x - a.x, dz = b.z - a.z;
    const scale = road.width * .5 / Math.hypot(dx, dz);
    return ([-1, 1] as const).map(side => {
      const x = node.x + side * dz * scale, z = node.z - side * dx * scale;
      const land = ground(x, z);
      const grade = lerp(startY, endY, run[i] / run[lastIndex]);
      const seam = i === 0 ? first : i === lastIndex ? last : null;
      const y = seam
        ? ('deck' in seam && seam.deck ? seamHeight(seam) : land + .026)
        : Math.max(land + .045, grade + node.bank * side);
      return { top: v3(x, y, z), low: v3(x, Math.min(land - .12, y - .24), z) };
    });
  });
  const mesh = createTerrain(Math.min(...rows.flatMap(row => row.map(edge => edge.low.y))));
  for (let i = 1; i <= lastIndex; i++) {
    const [a, b] = rows[i - 1], [c, d] = rows[i];
    terrainFace(mesh, a.top, c.top, d.top, road.material);
    terrainFace(mesh, a.top, d.top, b.top, road.material);
    terrainFace(mesh, a.top, a.low, c.low, 'stone');
    terrainFace(mesh, a.top, c.low, c.top, 'stone');
    terrainFace(mesh, b.top, d.top, d.low, 'stone');
    terrainFace(mesh, b.top, d.low, b.low, 'stone');
  }
  level.colliders.push(makeTerrain(colliderPrefix + road.name, mesh));
  const center = nodes.map(({ x, z }, i) => v3(x, (rows[i][0].top.y + rows[i][1].top.y) * .5, z));
  const maxAbsGrade = Math.max(...center.slice(1).map((point, i) => Math.abs(point.y - center[i].y) / (run[i + 1] - run[i])));
  return { road: road.name, center, maxAbsGrade, minClearHeight: road.minClearHeight };
}

export function appendDeadEndCircuit(level: Level, b: Builder): CircuitSites {
  const prior = placed.get(level);
  if (prior) return prior;
  const ground = (x: number, z: number) => {
    const y = deadEndTerrainHeight(x, z, level);
    if (y === null) throw new Error('Dead End circuit outside installed backing at ' + x + ', ' + z);
    return y;
  };

  const highest = ([w, n, e, s]: Bounds) => {
    let y = -Infinity;
    const nx = Math.ceil(e - w), nz = Math.ceil(s - n);
    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= nz; j++) y = Math.max(y, ground(lerp(w, e, i / nx), lerp(n, s, j / nz)));
    }
    return Math.ceil((y + .2) * 10) / 10;
  };
  const levels = {
    railApron: highest(DECKS.railApron),
    gaugeApron: highest(DECKS.gaugeApron),
    weirApron: highest(DECKS.weirApron),
  };

  const solid = (name: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, prefix + name);
  const slab = (name: string, [w, n, e, s]: Bounds, y0: number, y1: number, mat: string) =>
    solid(name, (w + e) / 2, (y0 + y1) / 2, (n + s) / 2, (e - w) / 2, (y1 - y0) / 2, (s - n) / 2, mat);

  for (const name of Object.keys(DECKS) as DeckId[]) {
    const area = DECKS[name], [w, n, e, s] = area;
    const y = levels[name], base = Math.min(y - .4, ground(w, n), ground(w, s), ground(e, n), ground(e, s)) - .2;
    slab(name + '_retaining', area, base, y - .19, 'stone');
    slab(name + '_deck', area, y - .19, y, name === 'gaugeApron' ? 'stone' : 'cobble');
  }
  const profiles = ROADS.map(road => appendDeadEndGradedStreet(level, road, ground, levels, prefix));
  const point = (plan: PlanPoint, deck?: DeckId) => v3(plan[0], deck ? levels[deck] : ground(...plan), plan[1]);

  const [w, n, e, s] = SITE.gaugeRoom;
  const floor = levels.gaugeApron, roof = floor + ROOM.eave, wall = .17;
  slab('gauge_roof', [w - .27, n - .25, e + .27, s + .29], roof, roof + .22, 'roof');
  solid('south_wall', (w + e) / 2, floor + ROOM.eave / 2, s, (e - w) / 2, ROOM.eave / 2, wall, 'brick');

  // A framed north sight lets the player compare River Steps to the low exit from shelter.
  for (const [a, end] of [[w, ROOM.window[0]], [ROOM.window[1], e]] as const) {
    solid('north_wall_' + a, (a + end) / 2, floor + ROOM.eave / 2, n, (end - a) / 2, ROOM.eave / 2, wall, 'plaster2');
  }
  solid('gauge_sill', (ROOM.window[0] + ROOM.window[1]) / 2, floor + ROOM.windowSill / 2, n,
    (ROOM.window[1] - ROOM.window[0]) / 2, ROOM.windowSill / 2, wall, 'stone');
  solid('gauge_window_header', (ROOM.window[1] + ROOM.window[0]) / 2, floor + (ROOM.windowHead + ROOM.eave) / 2, n,
    (ROOM.window[1] - ROOM.window[0]) / 2, (ROOM.eave - ROOM.windowHead) / 2, wall, 'wood');
  for (const [name, x] of [['west', w], ['east', e]] as const) {
    const [a, end] = ROOM.door;
    solid(name + '_north_jamb', x, floor + ROOM.eave / 2, (n + a) / 2, wall, ROOM.eave / 2, (a - n) / 2, 'brick');
    solid(name + '_south_jamb', x, floor + ROOM.eave / 2, (end + s) / 2, wall, ROOM.eave / 2, (s - end) / 2, 'brick');
    solid(name + '_header', x, floor + (ROOM.eave + ROOM.doorHead) / 2, (a + end) / 2,
      wall, (ROOM.eave - ROOM.doorHead) / 2, (end - a) / 2, 'wood');
    b.prop('shopsign', x + (name === 'west' ? -.19 : .19), floor + 3.03, (a + end) / 2,
      name === 'west' ? -Math.PI / 2 : Math.PI / 2, .8, { text: 'WEIR GAUGE' });
  }
  const [cw, cn, ce, cs] = ROOM.crawl.bounds;
  slab('gauge_hood_cover', ROOM.crawl.bounds, floor + ROOM.crawl.clear, floor + ROOM.crawl.clear + .24, 'plank');
  solid('gauge_hood_south', (cw + ce) / 2, floor + ROOM.crawl.clear / 2, cs,
    (ce - cw) / 2, ROOM.crawl.clear / 2, .1, 'wood');
  // Existing north wall closes this side. Both axial ends of the hood are open.
  solid('reference_rack', 189.1, floor + .42, 128.22, .87, .42, .33, 'wood');
  solid('shelter_bench', 186.1, floor + .42, 132.25, 1.4, .42, .31, 'wood');

  const market = point(SITE.marketLoad);
  const shelf = v3(market.x, market.y + .76, market.z + 1.29);
  solid('market_wedge_stand', shelf.x, shelf.y - .38, shelf.z, 1.02, .38, .39, 'wood');
  const cradle = point(SITE.railCradle, 'railApron');
  solid('sizing_stand', cradle.x, cradle.y + .36, cradle.z, 1.22, .36, .36, 'wood');
  const fixture = point(SITE.weirFixture, 'weirApron');
  const wrong = point(SITE.wrongFixture, 'weirApron');
  solid('sloped_receiver_base', wrong.x, wrong.y + .29, wrong.z, .73, .29, .35, 'stone');
  solid('weir_receiver_base', fixture.x, fixture.y + .35, fixture.z, 1.19, .35, .34, 'stone');
  for (const side of [-1, 1]) {
    solid('gauge_bar_' + side, fixture.x + side * .81, fixture.y + .83, fixture.z, .13, .83, .2, 'iron');
  }
  solid('runout_bank', 192.9, floor + .49, 132.68, 1.18, .49, .19, 'stone');

  const sign = (name: string, p: V3, title: string, text: string[], yaw = 0) => {
    level.signs.push({ id: prefix + name, pos: p, title, yaw, text });
    b.prop('sign', p.x, p.y, p.z, yaw, .83, { text: title });
  };
  sign('market_freight', point([162.8, 18.15]), 'WEIR SPARES',
    ['Take the wedge to Rail Terrace. The fitting bench is downhill of the platform. The road stays open when the local is off.']);
  sign('rail_road', point([133.1, -1.6], 'railApron'), 'FITTING APRON',
    ['The south walk meets Station Cart Street. Go back to the market or cross the barrow lane into Market Lift Street.']);
  sign('river_turn', point([191.45, 111.43]), 'WEDGE CART GRADE',
    ['Keep right of the old course for the gauge shelter. Its stone footpath leads back to River Steps.']);
  sign('shelter_exit', point([182.13, 131.84], 'gaugeApron'), 'LOW ROAD',
    ['Beside the south wall, the pavers meet the old cart road. The dry rack at the weir takes the flat face.']);
  const result: CircuitSites = {
    levels, profiles, points: {
      marketLoad: market, marketShelf: shelf, railTry: point(SITE.railTry, 'railApron'),
      railCradle: cradle, railShoe: point(SITE.railShoe, 'railApron'),
      gaugeRead: point(SITE.gaugeRead, 'gaugeApron'), crawlRead: point(SITE.crawlRead, 'gaugeApron'),
      weirSeat: point(SITE.weirSeat, 'weirApron'), weirSteep: point(SITE.weirSteep, 'weirApron'), weirFixture: fixture, wrongFixture: wrong,
    },
  };
  placed.set(level, result);
  return result;
}
