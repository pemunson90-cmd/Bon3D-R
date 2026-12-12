import type { Builder, Level } from './level';
import { appendDeadEndGradedStreet, type GradedRoad } from './dead-end-circuit';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { lerp, v3, type V3 } from './math';

type XZ = readonly [x: number, z: number];
type Bounds = readonly [west: number, north: number, east: number, south: number];
type Deck = 'room' | 'catch';

export const WEST_BANK = {
  westMouth: [20, 90], pumpMouth: [86, 93.05], drainMouth: [107, 107.27],
  terrace: [55, 112, 77, 127] as Bounds,
  catchDeck: [83.25, 114.6, 91.6, 121.8] as Bounds,
  room: [58.25, 115.15, 74, 123.4] as Bounds,
  roomDoor: [117.95, 121.1],
  roomHead: 2.96,
  roofRise: 4.35,
  bench: [64.1, 116.2],
  notice: [64.1, 117.5],
  board: [72.6, 124.8],
  catchBoard: [88.9, 119.85],
  wingTakeoff: [74.12, 118.95],
  wingLanding: [85.8, 118.95],
} as const;

const groundKnot = (x: number, z: number) => ({ at: [x, z] as const });
const landing = (x: number, z: number, deck: Deck) => ({ at: [x, z] as const, deck });
const ROADS: readonly GradedRoad<Deck, string>[] = [
  { name: 'wash_bank', width: 4.1, minClearHeight: 3, material: 'stone', knots: [
    { at: WEST_BANK.westMouth }, groundKnot(25, 96), groundKnot(31.5, 103.5), groundKnot(41.5, 110.5),
    groundKnot(49.3, 114.3), landing(56.3, 118.9, 'room'),
  ] },
  { name: 'pump_footway', width: 3.7, minClearHeight: 3, material: 'stone', knots: [
    { at: WEST_BANK.pumpMouth }, groundKnot(84.3, 99.4), groundKnot(80.4, 105.2),
    groundKnot(76.35, 108.55), landing(72.45, 113.55, 'room'),
  ] },
  { name: 'spill_detour', width: 3.65, minClearHeight: 3, material: 'cobble', knots: [
    landing(75.6, 124.85, 'room'), groundKnot(78.5, 126.15), groundKnot(81.7, 125.5),
    groundKnot(85.35, 123.55), landing(86.3, 120.6, 'catch'),
  ] },
  { name: 'drain_footway', width: 3.7, minClearHeight: 3, material: 'stone', knots: [
    landing(90.25, 116.7, 'catch'), groundKnot(94.6, 117.8), groundKnot(99.7, 114.6),
    groundKnot(104.4, 111.6), { at: WEST_BANK.drainMouth },
  ] },
];

const prefix = 'dead_end_west_bank_';
type BankSites = {
  paths: readonly { center: readonly V3[]; width: number }[];
  notice: V3; bench: V3; board: V3; catchBoard: V3; wingTakeoff: V3; wingLanding: V3;
};
const installed = new WeakMap<Level, BankSites>();
export function deadEndWestBankSites(level: Level) { return installed.get(level); }

export function appendDeadEndWestBank(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const ground = (x: number, z: number) => {
    const y = deadEndTerrainHeight(x, z, level);
    if (y === null) throw new Error('Western bank leaves Dead End backing at ' + x + ', ' + z);
    return y;
  };
  const floorTop = ([w, n, e, s]: Bounds) => {
    const nx = Math.ceil(e - w), nz = Math.ceil(s - n);
    let high = -Infinity;
    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= nz; j++) high = Math.max(high, ground(lerp(w, e, i / nx), lerp(n, s, j / nz)));
    }
    return Math.ceil((high + .23) * 10) / 10;
  };
  const levels = { room: floorTop(WEST_BANK.terrace), catch: floorTop(WEST_BANK.catchDeck) };
  const y = levels.room, roofY = y + WEST_BANK.roofRise;
  const at = ([x, z]: XZ, height: number) => v3(x, height, z);
  const box = (name: string, x: number, height: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, height, z, hx, hy, hz, mat, 0, prefix + name);
  const slab = (name: string, [w, n, e, s]: Bounds, low: number, high: number, mat: string) =>
    box(name, (w + e) / 2, (low + high) / 2, (n + s) / 2, (e - w) / 2, (high - low) / 2, (s - n) / 2, mat);
  const terrace = (name: string, area: Bounds, height: number) => {
    const [w, n, e, s] = area;
    const base = Math.min(height - .42, ground(w, n), ground(w, s), ground(e, n), ground(e, s)) - .2;
    slab(name + '_base', area, base, height - .17, 'stone');
    slab(name + '_tread', area, height - .17, height, 'cobble');
  };
  terrace('room_terrace', WEST_BANK.terrace, y);
  terrace('receiver', WEST_BANK.catchDeck, levels.catch);
  const paths = ROADS.map(road => ({
    center: appendDeadEndGradedStreet(level, road, ground, levels, prefix).center, width: road.width,
  }));

  const [w, n, e, s] = WEST_BANK.room;
  const [doorN, doorS] = WEST_BANK.roomDoor;
  const height = WEST_BANK.roofRise - .26, head = WEST_BANK.roomHead;
  const wall = .21;
  slab('roof', [w - .27, n - .34, e + .32, s + .28], roofY - .26, roofY, 'roof');
  box('south_wall', (w + e) / 2, y + height / 2, s, (e - w) / 2, height / 2, wall, 'brick');
  // The covered room looks onto the pump approach through its north opening.
  for (const [a, end] of [[w, 65.7], [69, e]] as const) {
    box('north_pier_' + a, (a + end) / 2, y + height / 2, n, (end - a) / 2, height / 2, wall, 'plaster2');
  }
  box('north_sill', 67.35, y + .59, n, 1.65, .59, wall, 'stone');
  box('north_header', 67.35, y + (2.62 + height) / 2, n, 1.65, (height - 2.62) / 2, wall, 'wood');
  for (const [side, x] of [['west', w], ['east', e]] as const) {
    box(side + '_jamb_n', x, y + height / 2, (n + doorN) / 2, wall, height / 2, (doorN - n) / 2, 'brick');
    box(side + '_jamb_s', x, y + height / 2, (doorS + s) / 2, wall, height / 2, (s - doorS) / 2, 'brick');
    box(side + '_header', x, y + (head + height) / 2, (doorN + doorS) / 2, wall, (height - head) / 2, (doorS - doorN) / 2, 'wood');
    b.prop('shopsign', x + (side === 'west' ? -.24 : .24), y + 3.13, (doorN + doorS) / 2,
      side === 'west' ? -Math.PI / 2 : Math.PI / 2, .85, { text: 'BANK MAINTENANCE' });
  }
  box('slat_bench', WEST_BANK.bench[0], y + .38, WEST_BANK.bench[1], 1.18, .38, .42, 'wood');
  box('silt_ruler', 71.25, y + .86, 122.96, .13, .86, .09, 'wood');
  box('stored_grating', 63, y + .43, 122.75, 1.27, .43, .49, 'iron');

  // Roof approach runs on the north shoulder. A short deck meets the roof edge at the same height.
  b.ramp(56.7, y + .026, 113.68, 69.9, roofY - .012, 113.68, 2.46, 'wood', .29).id = prefix + 'roof_ramp';
  slab('roof_bridge', [69.65, 112.44, 73.8, 115.01], roofY - .232, roofY - .012, 'plank');
  box('roof_north_guard', 66.5, roofY + .4, 114.91, 3.25, .4, .1, 'wood');
  box('roof_south_guard', 66.15, roofY + .44, 123.47, 7.33, .44, .12, 'wood');
  box('roof_east_guard_n', 74.21, roofY + .41, 116.27, .12, .41, 1.12, 'wood');
  box('roof_east_guard_s', 74.21, roofY + .41, 122.21, .12, .41, 1.27, 'wood');
  box('west_detour_post', WEST_BANK.board[0], y + .685, WEST_BANK.board[1], .065, .685, .065, 'wood').hidden = true;
  box('east_detour_post', WEST_BANK.catchBoard[0], levels.catch + .685, WEST_BANK.catchBoard[1], .065, .685, .065, 'wood').hidden = true;
  box('catch_curb_n', 87.4, levels.catch + .44, 114.79, 3.91, .44, .13, 'stone');

  // This retired flood shortcut is fenced inside the loop. The south detour and both doors are always open.
  for (const x of [77.8, 82.5]) {
    const cutY = ground(x, 118.9);
    box('spill_grille_' + x, x, cutY + .69, 118.9, .11, .69, 3.35, 'iron').noCam = true;
  }
  const sign = (name: string, p: V3, title: string, text: string[], yaw = 0) => {
    level.signs.push({ id: prefix + name, pos: p, title, yaw, text });
    b.prop('sign', p.x, p.y, p.z, yaw, .87, { text: title });
  };
  sign('west', at([23.7, 96.4], ground(23.7, 96.4)), 'BANK FOOTWAY',
    ['The bank walk goes to the maintenance room. Its north footway reaches the pump and its south detour reaches Drain Court.']);
  sign('pump', at([84.95, 97.4], ground(84.95, 97.4)), 'MAINTENANCE WALK',
    ['Follow the stone road down to the bank room. The way through is open at both doors.']);
  sign('drain', at([103.3, 111.8], ground(103.3, 111.8)), 'WEST BANK',
    ['Follow the footway around the spill grille. The same path leads through the bank room and on to West Wash.'], Math.PI);
  sign('roof', at([71.65, 117.0], roofY), 'DRYING EDGE',
    ['With Wing, aim for the pale stone deck beyond the grille. To walk there, take the ramp back and follow the south pavers.'], Math.PI / 2);
  for (const [x, z, top] of [[56.1, 121.05, y], [75.55, 115.9, y], [84.7, 115.6, levels.catch]]) {
    b.prop('lamp', x, top, z);
  }

  installed.set(level, {
    paths, notice: at(WEST_BANK.notice, y), bench: at(WEST_BANK.bench, y), board: at(WEST_BANK.board, y),
    catchBoard: at(WEST_BANK.catchBoard, levels.catch), wingTakeoff: at(WEST_BANK.wingTakeoff, roofY),
    wingLanding: at(WEST_BANK.wingLanding, levels.catch),
  });
}
