import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

type Point = readonly [x: number, y: number, z: number];
type Rect = readonly [west: number, back: number, east: number, front: number];
type Edge = 'front' | 'back' | 'west' | 'east';
type Opening = readonly [from: number, to: number, sill: number, head: number];
type Slots = Partial<Record<Edge, readonly Opening[]>>;
type Gaps = Partial<Record<Edge, readonly (readonly [number, number])[]>>;

export type DeadEndBuildingLot = 'town' | 'pubWell' | 'rail' | 'residential';
export interface DeadEndBuildingAnchor {
  /** Finished floor datum. Local positive Z faces the public approach. */
  readonly origin: V3;
  readonly yaw?: number;
  readonly ground?: (x: number, z: number) => number | null;
}
export interface DeadEndBuildingAnchors {
  readonly lots: Readonly<Record<DeadEndBuildingLot, DeadEndBuildingAnchor>>;
  /** Optional surveyed links from a regional port into existing roofs, streets or platforms. */
  readonly joins?: readonly DeadEndBuildingJoin[];
}
export interface DeadEndBuildingJoin {
  readonly id: string;
  readonly lot: DeadEndBuildingLot;
  readonly port: string;
  readonly points: readonly V3[];
  readonly width?: number;
  readonly guarded?: boolean;
}

/** Reserve interior rectangles and the larger aprons, ramps and roof access within these bounds. */
export const DEAD_END_BUILDING_LOTS: Readonly<Record<DeadEndBuildingLot, Rect>> = {
  town: [-43, -34, 43, 8],
  pubWell: [-20, -19, 14, 8],
  rail: [-29, -19, 27, 8],
  residential: [-20.3, -29, 19.5, 8],
};

export const DEAD_END_BUILDING_PORTS: Readonly<Record<DeadEndBuildingLot, Readonly<Record<string, Point>>>> = {
  town: { street: [0, 0, 7.8], roof: [39.6, 5.6, -20] },
  pubWell: { square: [7.2, 0, 4.4], backstreet: [12.5, 0, 4.4], pubRoof: [0, 4.45, -10.8] },
  rail: { forecourt: [0, 0, 7.8], stationWalk: [20.2, 0, 6.35], roof: [24.45, 4.35, -13.4] },
  residential: { court: [0, 0, 7.8], rearLane: [9.6, 0, -24.1], roof: [.3, 5.6, -23.75] },
};

const zone = 'town';
const WALL = .36;
const PUBLIC_HEIGHT = 3.35;
const LOW_HEIGHT = 1.34;
const ROOF_THICK = .32;

interface House {
  readonly id: string;
  readonly bounds: Rect;
  readonly roof: number;
  readonly wall: string;
  readonly floor: string;
  readonly slots: Slots;
  readonly roofGaps?: Gaps;
}

export function deadEndLotPoint(anchor: DeadEndBuildingAnchor, p: Point): V3 {
  const angle = anchor.yaw ?? 0;
  const sn = Math.sin(angle), cs = Math.cos(angle);
  return v3(anchor.origin.x + p[0] * cs + p[2] * sn, anchor.origin.y + p[1], anchor.origin.z + p[2] * cs - p[0] * sn);
}

export function deadEndBuildingPort(anchors: DeadEndBuildingAnchors, lot: DeadEndBuildingLot, port: string): V3 {
  const point = DEAD_END_BUILDING_PORTS[lot][port];
  if (!point) throw new Error('Unknown Dead End building port ' + lot + '/' + port);
  return deadEndLotPoint(anchors.lots[lot], point);
}

class Lot {
  constructor(readonly level: Level, readonly b: Builder, readonly prefix: string, readonly anchor: DeadEndBuildingAnchor) {}

  at(p: Point) { return deadEndLotPoint(this.anchor, p); }
  id(id: string) { return 'de_build_' + this.prefix + '_' + id; }

  box(id: string, p: Point, hx: number, hy: number, hz: number, mat: string, yaw = 0) {
    const q = this.at(p);
    return this.b.box(q.x, q.y, q.z, hx, hy, hz, mat, yaw + (this.anchor.yaw ?? 0), this.id(id));
  }

  deck(id: string, [x0, z0, x1, z1]: Rect, y: number, mat: string, thick = .4) {
    const terrain = this.anchor.ground;
    if (y === 0 && terrain) {
      // The deck top remains the authored floor. Stone below it meets the actual ground.
      let base = this.anchor.origin.y - thick;
      const nx = Math.ceil((x1 - x0) / 5), nz = Math.ceil((z1 - z0) / 5);
      for (let i = 0; i <= nx; i++) {
        for (let j = 0; j <= nz; j++) {
          const p = this.at([x0 + (x1 - x0) * i / nx, 0, z0 + (z1 - z0) * j / nz]);
          const grade = terrain(p.x, p.z);
          if (grade !== null) base = Math.min(base, grade - .3);
        }
      }
      const depth = this.anchor.origin.y - thick - base;
      if (depth > .04) this.box(id + '_foundation', [(x0 + x1) / 2, -thick - depth / 2, (z0 + z1) / 2],
        (x1 - x0) / 2, depth / 2, (z1 - z0) / 2, 'stone');
    }
    return this.box(id, [(x0 + x1) / 2, y - thick / 2, (z0 + z1) / 2], (x1 - x0) / 2, thick / 2, (z1 - z0) / 2, mat);
  }

  ramp(id: string, from: Point, to: Point, width: number, mat = 'plank', thick = .32) {
    const a = this.at(from), z = this.at(to);
    const c = this.b.ramp(a.x, a.y, a.z, z.x, z.y, z.z, width, mat, thick);
    c.id = this.id(id);
    return c;
  }

  rail(id: string, from: Point, to: Point, mat = 'wood') {
    const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
    if (length < .05) return;
    this.ramp(id, [from[0], from[1] + .76, from[2]], [to[0], to[1] + .76, to[2]], .15, mat, .34);
    const posts = Math.max(1, Math.ceil(length / 3.4));
    for (let i = 0; i <= posts; i++) {
      const f = i / posts;
      this.box(id + '_post_' + i, [
        from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f + .42,
        from[2] + (to[2] - from[2]) * f,
      ], .12, .44, .12, mat);
    }
  }

  gangway(id: string, from: Point, to: Point, width = 3.8, mat = 'plank') {
    this.ramp(id, from, to, width, mat, .48);
    const dx = to[0] - from[0], dz = to[2] - from[2], length = Math.hypot(dx, dz);
    for (const side of [-1, 1]) {
      const x = -dz / length * (width / 2 - .13) * side, z = dx / length * (width / 2 - .13) * side;
      this.rail(id + '_rail_' + side, [from[0] + x, from[1], from[2] + z], [to[0] + x, to[1], to[2] + z]);
    }
  }

  prop(type: string, p: Point, yaw = 0, scale = 1, text?: string) {
    const q = this.at(p);
    this.b.prop(type, q.x, q.y, q.z, yaw + (this.anchor.yaw ?? 0), scale, text ? { text } : {});
  }

  sign(id: string, p: Point, title: string, text: readonly string[], yaw = 0) {
    const pos = this.at(p);
    this.level.signs.push({ id: this.id(id), pos, yaw: yaw + (this.anchor.yaw ?? 0), title, text: [...text] });
    this.prop('sign', p, yaw, 1.05, title);
  }

  fascia(p: Point, title: string, yaw = 0) {
    this.prop('shopsign', p, yaw, 1, title);
    this.prop('de_build_sign_bracket', p, yaw);
  }

  fragment(id: string, p: Point) {
    this.level.collectibles.push({ id: this.id(id), type: 'fragment', pos: this.at(p), zone, optional: true });
  }

  wall(id: string, axis: 'x' | 'z', fixed: number, low: number, high: number, base: number,
    top: number, mat: string, openings: readonly Opening[] = []) {
    const fill = (suffix: string, a: number, z: number, y0: number, y1: number) => {
      if (z - a < .04 || y1 - y0 < .04) return;
      const s = (a + z) / 2, y = (y0 + y1) / 2, h = (z - a) / 2;
      this.box(id + suffix, axis === 'x' ? [s, y, fixed] : [fixed, y, s],
        axis === 'x' ? h : WALL / 2, (y1 - y0) / 2, axis === 'x' ? WALL / 2 : h, mat);
    };
    let at = low;
    for (const [i, [start, end, sill, head]] of openings.entries()) {
      const a = Math.max(low, start), z = Math.min(high, end);
      if (z <= a) continue;
      fill('_side_' + i, at, a, base, top);
      fill('_below_' + i, a, z, base, sill);
      fill('_above_' + i, a, z, head, top);
      at = z;
    }
    fill('_end', at, high, base, top);
  }

  house(h: House) {
    const [x0, z0, x1, z1] = h.bounds;
    this.deck(h.id + '_floor', h.bounds, 0, h.floor, 1.1);
    this.deck(h.id + '_roof', h.bounds, h.roof, 'roof', ROOF_THICK);
    const edges: readonly [Edge, 'x' | 'z', number, number, number][] = [
      ['front', 'x', z1, x0, x1], ['back', 'x', z0, x0, x1],
      ['west', 'z', x0, z0, z1], ['east', 'z', x1, z0, z1],
    ];
    for (const [edge, axis, fixed, start, end] of edges) {
      const line = h.id + '_' + edge;
      this.wall(line, axis, fixed, start, end, 0, h.roof - ROOF_THICK + .03, h.wall, h.slots[edge]);
      const p = (t: number): Point => axis === 'x' ? [t, h.roof, fixed] : [fixed, h.roof, t];
      let at = start;
      for (const [i, [a, z]] of (h.roofGaps?.[edge] ?? []).entries()) {
        this.rail(line + '_parapet_' + i, p(at), p(a), 'iron');
        at = z;
      }
      this.rail(line + '_parapet_end', p(at), p(end), 'iron');
    }
  }

  fixture(id: string, type: string, pos: Point, half: readonly [number, number, number], yaw = 0) {
    this.box(id, [pos[0], pos[1] + half[1], pos[2]], half[0], half[1], half[2], 'wood', yaw).hidden = true;
    this.prop(type, pos, yaw);
  }
}

const door = (a: number, z: number, height = PUBLIC_HEIGHT): Opening => [a, z, 0, height];
const window = (a: number, z: number): Opening => [a, z, 1.45, 3.28];

function town(l: Lot) {
  l.deck('public_alley', [-7, -34, 6, 8], 0, 'cobble');
  l.deck('front_even_grade', [-39, -5, 42.2, 2], 0, 'cobble', .23);
  l.deck('measure_back_step', [6, -30, 22, -24.06], 0, 'cobble');
  l.deck('rear_return', [-39, -32.15, 21, -29.97], 0, 'cobble');
  l.house({
    id: 'exchange', bounds: [-39, -30, -7, -5], roof: 6.2, wall: 'brick', floor: 'plank',
    slots: { front: [window(-37, -30), door(-26, -20), window(-16, -10)],
      back: [door(-32.5, -28.5)], east: [door(-14, -10)] },
    roofGaps: { east: [[-24.1, -20.05]] },
  });
  l.house({
    id: 'measure', bounds: [6, -24.1, 37, -5], roof: 5.6, wall: 'plaster2', floor: 'cobble',
    slots: { front: [window(9, 15), door(18, 23), window(26, 34)],
      back: [door(15, 20)], west: [door(-20, -15)] },
    roofGaps: { west: [[-24.1, -20.05]], east: [[-19, -14.6]] },
  });
  l.fascia([-23, 3.78, -4.68], 'BAD FIT EXCHANGE');
  l.fascia([20.5, 3.78, -4.68], 'MEASURING ROOM', 0);
  l.wall('sorting_wall', 'x', -18, -39, -7, 0, 3.15, 'wood', [door(-31, -26.8, LOW_HEIGHT), door(-17.5, -13.2, 3.05)]);
  l.fixture('fitting_counter', 'de_build_fitting_counter', [-27, 0, -11.4], [2.8, .53, .54], 0);
  l.fixture('small_bones', 'de_build_drawers', [-35.5, 0, -24], [1.2, 1.05, .38], Math.PI / 2);
  l.fixture('doubtful_pairs', 'de_build_drawers', [-12, 0, -25.5], [1.2, 1.05, .38]);
  l.sign('exchange_note', [-33.7, 0, -15.2], 'SIZING RETURNS', [
    'Use the wide sorting door or fold through the low check hatch. Both come out behind the counter.',
    'Heel bones returned in pairs. Everything else: show us where it does not fit.',
  ]);
  l.fragment('return_shelf', [-30.2, .62, -24.2]);
  l.deck('raised_measurement', [21.5, -23.64, 34, -20.25], 1.75, 'plank', .36);
  l.gangway('measure_ramp', [27, 0, -12.9], [27, 1.75, -20.25], 3.6);
  l.fixture('measure_bench', 'de_build_fitting_counter', [30.2, 1.75, -22.55], [2.8, .53, .54]);
  l.sign('measure_note', [24.3, 1.75, -22.95], 'PLATFORM SCALE', [
    'Walk the side ramp to the witness counter. Short customers may ring the floor instead.',
  ]);
  l.fragment('witness_counter', [25.1, 2.35, -21.45]);
  l.deck('lower_roof_step', [38, -17.2, 42.3, 5.8], 0, 'cobble', .28);
  l.gangway('high_street_ramp', [40, 0, 5.4], [40, 5.6, -15.1], 3.8);
  l.deck('high_street_landing', [36.96, -20.2, 42.22, -14.95], 5.6, 'plank', .48);
  l.rail('high_street_landing_east', [42, 5.6, -20.15], [42, 5.6, -15]);
  l.rail('high_street_landing_back', [37.1, 5.6, -20.1], [42, 5.6, -20.1]);
  l.gangway('returns_skywalk', [-7.06, 6.2, -22.1], [6.06, 5.6, -22.1], 3.7);
  l.fixture('measure_standard', 'de_build_measure_standard', [29.75, 5.6, -16.35], [1.06, 1.56, .42]);
  l.fragment('slate_overlook', [-16.3, 6.8, -22.2]);
  l.sign('street_direction', [2.3, 0, 2.8], 'HIGH STREET', [
    'Exchange on the left. Measuring room on the right. The ramp beyond the measuring room reaches both roofs.',
  ]);
}

function pubWell(l: Lot) {
  l.deck('service_court', [-3, -16, 3, 8], 0, 'cobble');
  l.deck('loading_aprons', [-15, -2.04, 14, 4.6], 0, 'cobble', .35);
  l.deck('rear_paving', [-15, -16, 14, -13.7], 0, 'cobble');
  l.rail('shore_guard', [-14.94, 0, -15.94], [-7.05, 0, -15.94]);
  l.house({
    id: 'casks', bounds: [-15, -13.75, -3, -2], roof: 4.65, wall: 'plaster', floor: 'brick',
    slots: { front: [window(-14, -11.6), door(-10.8, -6.8)],
      back: [door(-12, -8)], east: [door(-13.5, -9.5)] },
    roofGaps: { east: [[-12.9, -8.7]], west: [[-7.6, -3.2]] },
  });
  l.house({
    id: 'rinse', bounds: [3, -13.75, 14, -2], roof: 4.25, wall: 'brick', floor: 'stone',
    slots: { front: [door(5.1, 9.1), window(10, 13.1)],
      back: [door(5.3, 9.3)], west: [door(-13.1, -9.2)] },
    roofGaps: { west: [[-12.9, -8.7]] },
  });
  l.fascia([-8.8, 3.64, -1.67], 'CASK RETURN');
  l.fascia([7.1, 3.64, -1.67], 'RINSE KITCHEN');
  l.wall('cask_divider', 'x', -7.2, -13.75, -3, 0, 3.25, 'wood',
    [door(-13.35, -10.35, LOW_HEIGHT), door(-7.65, -4.45, 3.05)]);
  l.fixture('cask_stack', 'de_build_cask_stack', [-12.9, 0, -9.2], [.83, .9, .72]);
  l.fixture('quarter_cask', 'de_build_cask_stack', [-4.6, 0, -6.9], [.83, .9, .72]);
  l.fixture('rinse_trough', 'de_build_rinse_trough', [12.3, 0, -10], [2.7, .62, .69], Math.PI / 2);
  l.sign('cask_note', [-12.45, 0, -5.15], 'EMPTY CASKS', [
    'Fold through the low sorting gap or use the wide door. Full casks go back to the Stiff Upper Lip.',
  ]);
  l.sign('rinse_note', [10.8, 0, -6.5], 'CLEAN WOOD', [
    'Wash here. Fill at the pub. Any cask caught making its own beer will be charged corkage.',
  ], Math.PI / 2);
  l.fragment('behind_bungs', [-10.95, .62, -13]);
  l.fragment('drain_shelf', [10.6, .64, -12.65]);
  l.deck('roof_cask_runout', [-19.7, -8, -14.98, 7.5], 0, 'cobble', .4);
  l.gangway('cask_stair', [-17.5, 0, 7.15], [-17.5, 4.65, -3.24], 3.2);
  l.deck('cask_roof_landing', [-19.21, -7.75, -14.92, -3.09], 4.65, 'plank', .4);
  l.rail('cask_landing_outside', [-19.1, 4.65, -7.68], [-19.1, 4.65, -3.3]);
  l.rail('cask_landing_rear', [-19.1, 4.65, -7.68], [-15.08, 4.65, -7.68]);
  l.gangway('drying_walk', [-3.06, 4.65, -10.8], [3.06, 4.25, -10.8], 3.4);
  l.sign('drying_walk_note', [6.6, 4.25, -10.15], 'DRYING WALK', [
    'Both roofs lead back to the cask stair and the public way to the well square.',
  ]);
  l.fixture('empty_cask_lift', 'de_build_cask_lift', [-6.35, 4.65, -4.45], [1.22, 1.03, .62]);
  l.fragment('rain_ledge', [11.5, 4.87, -10.4]);
}

function rail(l: Lot) {
  l.deck('cart_court', [-5.7, -19, 5.7, 8], 0, 'cobble');
  l.deck('front_platforms', [-23.5, -2.04, 22, 6.5], 0, 'cobble', .36);
  l.deck('rear_returns', [-23.5, -18.15, 22, -16], 0, 'cobble');
  l.house({
    id: 'baggage', bounds: [-23.5, -16, -5.7, -2], roof: 5.85, wall: 'brick', floor: 'plank',
    slots: { front: [window(-21.7, -18.7), door(-17, -12), window(-10.7, -7.7)],
      back: [door(-20.5, -16.8)], east: [door(-13.6, -9.7)] },
    roofGaps: { east: [[-13.4, -8.9]], west: [[-14.9, -10.6]] },
  });
  l.house({
    id: 'booking', bounds: [5.7, -16, 22, -2], roof: 4.35, wall: 'plaster2', floor: 'cobble',
    slots: { front: [window(7.1, 10.2), door(12, 17.5), window(18.4, 20.7)],
      back: [door(14, 18)], west: [door(-13.1, -9)], east: [door(-7.5, -4.2)] },
    roofGaps: { west: [[-13.4, -8.9]], east: [[-14.9, -10.6]] },
  });
  l.fascia([-14.5, 3.64, -1.68], 'MISLAID LUGGAGE');
  l.fascia([14.75, 3.64, -1.68], 'BOOKING HALL');
  l.wall('baggage_cage', 'x', -9.4, -23.5, -5.7, 0, 3.48, 'wood',
    [door(-21.6, -18.4, LOW_HEIGHT), door(-13.9, -9.6, 3.25)]);
  for (const [i, x] of [-21, -17.5, -14].entries())
    l.fixture('left_baggage_' + i, 'de_build_luggage', [x, 0, -13.6], [1.02, .62, .58]);
  l.fixture('right_baggage', 'de_build_luggage', [-11.2, 0, -5.8], [1.02, .62, .58]);
  l.fixture('booking_counter', 'de_build_ticket_counter', [13.75, 0, -12.4], [3.18, .69, .59]);
  l.prop('bench', [8.1, 0, -6.5], Math.PI / 2, 1.1);
  l.sign('baggage_note', [-20.9, 0, -6.5], 'MISLAID', [
    'Small parcels use the sorting slot. The carriage opening joins the forecourt.',
    'For property left on the train, we require a description of the property and of the train.',
  ]);
  l.sign('platform_note', [18.35, 0, -5.95], 'FRANKEN LINE', [
    'Use the booking hall for lost tickets. North Roof Street runs back to Dead End Station.',
  ], Math.PI / 2);
  l.fragment('under_luggage_sort', [-18.15, .62, -14.4]);
  l.fragment('lost_ticket', [19.5, .62, -13.25]);
  l.deck('baggage_approach', [-28.6, 1.5, -23.48, 7.8], 0, 'cobble', .4);
  l.gangway('baggage_ramp', [-26.1, 0, 7.4], [-26.1, 5.85, -10.85], 3.55);
  l.deck('baggage_landing', [-28.01, -15.05, -23.44, -10.73], 5.85, 'plank');
  l.rail('baggage_landing_back', [-27.94, 5.85, -14.97], [-23.54, 5.85, -14.97], 'iron');
  l.rail('baggage_landing_edge', [-27.94, 5.85, -14.97], [-27.94, 5.85, -10.87], 'iron');
  l.deck('booking_stair_approach', [21.99, -15.4, 27, 7.6], 0, 'cobble', .4);
  l.gangway('booking_stair', [24.5, 0, 7.35], [24.5, 4.35, -10.8], 3.55);
  l.deck('booking_landing', [21.94, -15.05, 26.39, -10.68], 4.35, 'plank');
  l.rail('booking_landing_back', [22.08, 4.35, -14.97], [26.3, 4.35, -14.97], 'iron');
  l.rail('booking_landing_edge', [26.3, 4.35, -14.97], [26.3, 4.35, -10.8], 'iron');

  // The shorter receiving roof is 1.5 m lower, with a paved return under the gap.
  l.deck('wing_launch', [-5.76, -13.4, -3.5, -8.9], 5.85, 'plank');
  l.deck('wing_landing', [3.5, -13.4, 5.76, -8.9], 4.35, 'plank');
  for (const z of [-13.32, -8.98]) {
    l.rail('launch_guard_' + z, [-5.69, 5.85, z], [-3.5, 5.85, z], 'iron');
    l.rail('landing_guard_' + z, [3.5, 4.35, z], [5.69, 4.35, z], 'iron');
  }
  l.sign('wing_note', [-4.7, 5.85, -12.6], 'ROOF DELIVERY', [
    'Jump across the luggage court with the Bone Wing, then hold {jump} to glide to the lower roof. Either ramp reaches the cart court.',
  ], Math.PI / 2);
  l.fixture('baggage_tally', 'de_build_baggage_tally', [-17.2, 5.85, -5.75], [.88, 1.18, .58]);
  l.fragment('drop_table', [8.8, 4.96, -10.95]);
}

function residential(l: Lot) {
  l.deck('shared_court', [-4, -20.55, 4, 8], 0, 'cobble');
  l.deck('front_stoops', [-15.1, -2.04, 14.5, 7.8], 0, 'cobble', .36);
  l.deck('rear_laundry_yard', [-15.1, -20, 14.5, -16], 0, 'cobble', .38);
  l.house({
    id: 'wash', bounds: [-15.1, -16, -4, -2], roof: 5.55, wall: 'plaster2', floor: 'cobble',
    slots: { front: [window(-13.9, -11.2), door(-9.9, -5.7)],
      back: [door(-11.8, -7.8)], east: [door(-12.05, -8)] },
    roofGaps: { back: [[-9, -4.5]], west: [[-12.7, -8.55]] },
  });
  l.house({
    id: 'roofers', bounds: [4, -16, 14.5, -2], roof: 4.5, wall: 'brick', floor: 'plank',
    slots: { front: [door(5.1, 9.3), window(10.1, 13.35)],
      back: [door(7.1, 11.1)], west: [door(-11.8, -7.8)] },
    roofGaps: { back: [[4.6, 9.1]], east: [[-12.65, -8.55]] },
  });
  l.house({
    id: 'rent', bounds: [-6.8, -26.5, 6, -19.95], roof: 5.6, wall: 'plaster', floor: 'plank',
    slots: { front: [window(-5.7, -3.2), door(-2.2, 2.7), window(3.65, 6.3)],
      east: [door(-25.65, -22.25)], back: [door(-2.4, 2)] },
    roofGaps: { front: [[-6.8, -2.7], [2.7, 6]] },
  });
  l.deck('rent_side_stoop', [5.98, -26.27, 10.45, -19.9], 0, 'cobble');
  l.deck('rent_back_stoop', [-4.6, -28.7, 4.6, -26.44], 0, 'cobble');
  l.fascia([-7.8, 3.65, -1.67], 'RAIN COURT');
  l.fascia([7.2, 3.65, -1.67], 'ROOF REPAIRS');
  l.fascia([.25, 3.65, -19.62], 'SHARED ADDRESS');
  l.wall('linen_partition', 'x', -10.25, -15.1, -4, 0, 3.55, 'wood',
    [door(-13.9, -10.8, LOW_HEIGHT), door(-8.15, -4.95, 3.28)]);
  l.fixture('linen_stack', 'de_build_drawers', [-12.9, 0, -13.75], [1.2, 1.05, .38]);
  l.fixture('cloth_horse', 'de_build_cloth_horse', [-12.4, 0, -7.5], [1.2, .67, .49], Math.PI / 2);
  l.fixture('rinsing_trough', 'de_build_rinse_trough', [-5.35, 0, -12.68], [2.7, .62, .69], Math.PI / 2);
  l.fixture('repair_counter', 'de_build_fitting_counter', [11.18, 0, -11.5], [2.8, .53, .54], Math.PI / 2);
  l.fixture('repair_case', 'de_build_luggage', [5.55, 0, -14.08], [1.02, .62, .58]);
  l.fixture('rent_desk', 'de_build_ticket_counter', [-3.2, 0, -24.65], [3.18, .69, .59]);
  l.prop('bench', [4.2, 0, -24.5], Math.PI, 1.15);
  l.sign('rain_note', [-12.1, 0, -5.34], 'LINEN RETURN', [
    'Fold through the sorting gap or use the big door. The rear exit leads to the Shared Address.',
    'If it was wet before it rained, stop saying we lost it.',
  ]);
  l.sign('roof_note', [12.3, 0, -5.45], 'ROOF REPAIRS', [
    'Follow the lane ramp onto the roof. The upper walks reach the Shared Address and the Rain Court.',
  ]);
  l.fragment('behind_linen', [-12.55, .65, -11.46]);
  l.fragment('roof_pitch', [10.8, 5.12, -12.15]);
  l.fragment('receipt_slot', [2.3, .64, -24.9]);
  l.deck('wash_approach', [-20.2, -13.05, -15.08, 7.75], 0, 'cobble', .4);
  l.gangway('wash_ramp', [-17.65, 0, 7.22], [-17.65, 5.55, -8.78], 3.3);
  l.deck('wash_landing', [-19.47, -12.9, -15.03, -8.6], 5.55, 'plank');
  l.rail('wash_landing_back', [-19.37, 5.55, -12.8], [-15.15, 5.55, -12.8], 'iron');
  l.rail('wash_landing_edge', [-19.37, 5.55, -12.8], [-19.37, 5.55, -8.8], 'iron');
  l.deck('repair_approach', [14.46, -13.05, 19.35, 7.75], 0, 'cobble', .4);
  l.gangway('repair_ramp', [16.95, 0, 7.22], [16.95, 4.5, -8.78], 3.3);
  l.deck('repair_landing', [14.46, -12.9, 18.78, -8.6], 4.5, 'plank');
  l.rail('repair_landing_back', [14.58, 4.5, -12.8], [18.68, 4.5, -12.8], 'iron');
  l.rail('repair_landing_edge', [18.68, 4.5, -12.8], [18.68, 4.5, -8.8], 'iron');
  l.gangway('outer_rain_walk', [-6.75, 5.55, -15.94], [-4.73, 5.6, -20.03], 3.2);
  l.gangway('shared_repair_walk', [4.78, 5.6, -20.03], [6.95, 4.5, -15.94], 3.2);
  l.fixture('rain_hood', 'de_build_rain_hood', [-12.78, 5.55, -4.88], [.87, 1.19, .74]);
  l.sign('rent_roof_note', [.3, 5.6, -23.75], 'SHARED ROOFS', [
    'West for the Rain Court ramp. East for Roof Repairs. Quiet hours start whenever the roof stops leaking.',
  ]);
}

const build = { town, pubWell, rail, residential };

export function appendDeadEndRegionBuildings(level: Level, b: Builder, anchors: DeadEndBuildingAnchors) {
  for (const key of Object.keys(build) as DeadEndBuildingLot[]) build[key](new Lot(level, b, key, anchors.lots[key]));
  const origin = { origin: v3(0, 0, 0) };
  for (const join of anchors.joins ?? []) {
    const start = deadEndBuildingPort(anchors, join.lot, join.port);
    const points = [start, ...join.points];
    const walk = new Lot(level, b, 'join_' + join.id, origin);
    const width = join.width ?? 4.2;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], z = points[i], length = Math.hypot(a.x - z.x, a.z - z.z);
      if (length < .01) {
        if (Math.abs(a.y - z.y) > .05) throw new Error('Vertical Dead End building join ' + join.id);
        continue;
      }
      const from: Point = [a.x, a.y, a.z], to: Point = [z.x, z.y, z.z];
      if (join.guarded) walk.gangway('span_' + i, from, to, width, 'plank');
      else walk.ramp('span_' + i, from, to, width, 'cobble', .55);
      // A turning pad fills the wedge between the sides of differently oriented ramps.
      if (i < points.length - 1) {
        const next = points[i + 1];
        const dx = (z.x - a.x) / length, dz = (z.z - a.z) / length;
        if (Math.abs(dx * (next.z - z.z) - dz * (next.x - z.x)) > .1)
          b.cyl(z.x, z.y, z.z, width / 2, .36, join.guarded ? 'plank' : 'cobble', walk.id('turn_' + i));
      }
    }
  }
}
