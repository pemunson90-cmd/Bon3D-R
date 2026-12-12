/** Editable world XZ survey. Heights attach to the Campaign15 backing or named new decks. */
export type PlanPoint = readonly [x: number, z: number];
export type Bounds = readonly [west: number, north: number, east: number, south: number];
export type DeckId = 'railApron' | 'gaugeApron' | 'weirApron';
type Knot = Readonly<{ at: PlanPoint; deck?: DeckId; bank?: number }>;
type Road = Readonly<{
  name: string;
  width: number;
  minClearHeight: number;
  material: 'cobble' | 'stone' | 'dirt';
  knots: readonly Knot[];
}>;

export const DECKS = {
  railApron: [132, -3.75, 141.8, .8],
  gaugeApron: [180.6, 126.1, 194.4, 134.3],
  weirApron: [166.8, 127.7, 175.4, 132.4],
} as const satisfies Record<DeckId, Bounds>;

export const SITE = {
  marketLoad: [164.9, 16.85],
  railNorthRoad: [136, -7.21],
  railSouthRoad: [139, 5.44],
  railTry: [139, -1.27],
  railCradle: [139, -2.77],
  railShoe: [140.75, .06],
  marketLow: [154.7, 28.7],
  marketHigh: [180.12, 33.48],
  riverSteps: [189.45, 111.1],
  footGrade: [181.5, 118.5],
  gaugeRoom: [183.25, 127.85, 191.25, 132.72],
  gaugeWest: [183.25, 130.25],
  gaugeEast: [191.25, 130.25],
  gaugeRead: [188.6, 128.96],
  gaugeWindow: [185.25, 127.45],
  crawlRead: [185.75, 128.64],
  lowRoad: [173.1, 135.83],
  weirRoad: [171.3, 135.3],
  weirLip: [169.25, 132],
  weirSeat: [170.5, 130.25],
  weirSteep: [173.85, 130.28],
  weirFixture: [170.5, 129.18],
  wrongFixture: [173.85, 129.18],
} as const;

const at = (x: number, z: number, bank?: number): Knot => ({ at: [x, z], bank });
const ground = (point: PlanPoint): Knot => ({ at: point });
const deck = (x: number, z: number, id: DeckId): Knot => ({ at: [x, z], deck: id });

export const ROADS = [
  { name: 'terrace_cart_mouth', width: 3.55, minClearHeight: 3, material: 'cobble',
    knots: [ground(SITE.railNorthRoad), at(136, -5.2), deck(136, -3.21, 'railApron')] },
  { name: 'terrace_down_walk', width: 3.4, minClearHeight: 3, material: 'stone',
    knots: [deck(139, .23, 'railApron'), at(139.2, 2.88), ground(SITE.railSouthRoad)] },
  { name: 'market_barrows_cross_lane', width: 4.45, minClearHeight: 3, material: 'cobble',
    knots: [ground(SITE.marketLow), at(159.7, 29.3), at(167.2, 33.4), at(174.3, 34.22), ground(SITE.marketHigh)] },
  { name: 'wedge_cart_descent', width: 5.1, minClearHeight: 3, material: 'dirt',
    knots: [ground(SITE.riverSteps), at(194.1, 113.8, .08), at(197.2, 117.35, .35),
      at(197.1, 121.25, .43), at(195.4, 124.9, .32), deck(192.6, 128.45, 'gaugeApron')] },
  { name: 'gauge_foot_return', width: 3.2, minClearHeight: 2.7, material: 'stone',
    knots: [deck(181.6, 129.3, 'gaugeApron'), at(178.65, 127.6), at(177.95, 124.5),
      at(178.25, 121.25), ground(SITE.footGrade)] },
  { name: 'lower_barrows_exit', width: 4.1, minClearHeight: 3, material: 'cobble',
    knots: [deck(184.25, 133.43, 'gaugeApron'), at(184.05, 135.72), at(180.8, 136.11), at(177.25, 135.2), ground(SITE.lowRoad)] },
  { name: 'dry_sluice_apron', width: 2.85, minClearHeight: 2.7, material: 'stone',
    knots: [ground(SITE.weirRoad), at(170.65, 133.77), { at: SITE.weirLip, deck: 'weirApron' }] },
] as const satisfies readonly Road[];

export const ROOM = {
  door: [128.88, 131.62],
  doorHead: 2.8,
  eave: 3.65,
  window: [185.1, 187.4],
  windowSill: 1.25,
  windowHead: 2.66,
  crawl: { bounds: [184.15, 127.88, 187.25, 129.38], clear: 1.29, axis: 'x' },
} as const;
