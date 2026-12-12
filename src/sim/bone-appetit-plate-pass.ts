import type { Game } from './game';
import type { GripTarget } from './grip';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

const id = 'ck_plate_pass_';
export const PLATE_PASS_OPEN = id + 'rack_seated';
export const PLATE_PASS_RACK_SIZE = v3(2.64, 1.7, .99);
export const PLATE_PASS_RACK = {
  id: id + 'rack',
  // The operator's body stays outside the 1.32 m face while holding either end ring.
  maxHoldDistance: PLATE_PASS_RACK_SIZE.x / 2 + .7,
  start: v3(1283.20, 10.04, 274.62), axis: v3(1, 0, 0), length: 4.65,
  label: 'Take the draining rack handholds', flag: PLATE_PASS_OPEN,
  reward: 'Draining rack seated on the wash side. Fold into the low plate return and steer around the bend.',
} satisfies GripTarget;

export const PLATE_PASS_HANDS = { forward: 1.34, height: 1.15, halfSpan: .35, releaseOnSeat: true } as const;
export const PLATE_PASS_COOK = v3(1289.21, 10.04, 277.46);
const cookTalk = v3(1288.11, 10.04, 277.46);

type Run = { name: string; from: V3; to: V3; width: number; coverStart: number };
export const PLATE_PASS_RUNS: readonly Run[] = [
  { name: 'north', from: v3(1283.20, 10.04, 274.03), to: v3(1283.20, 8.24, 262.92), width: 2.64, coverStart: .105 },
  { name: 'west', from: v3(1279.79, 8.24, 262.10), to: v3(1267.06, 6.10, 262.10), width: 2.66, coverStart: 0 },
];
export const PLATE_PASS_CLEARANCE = 1.26;

type Part = { id: string; center: V3; size: V3; color: number };
export const PLATE_PASS_FIXTURES: readonly Part[] = [
  { id: 'wash_counter', center: v3(1289.16, 10.54, 276.43), size: v3(1.33, 1, .78), color: 0x536b64 },
  { id: 'lower_plate_shelf', center: v3(1275.9, 6.63, 267.96), size: v3(4.32, 1.26, .63), color: 0x6b5340 },
  { id: 'hanger_left', center: v3(1273.8, 7.58, 267.98), size: v3(.17, 3.10, .62), color: 0x78775f },
  { id: 'hanger_right', center: v3(1278, 7.58, 267.98), size: v3(.17, 3.10, .62), color: 0x78775f },
  { id: 'upper_drying_shelf', center: v3(1275.9, 8.57, 267.97), size: v3(4.31, .16, .68), color: 0x63726f },
  { id: 'route_support', center: v3(1283.59, 7.05, 261.38), size: v3(1.39, 2.02, .82), color: 0x7e725b },
];

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
const racks = new WeakMap<Level, GripTarget>();

export function appendBoneAppetitPlatePass(level: Level, b: Builder) {
  if (racks.has(level)) return;
  const floor = (name: string, x0: number, z0: number, x1: number, z1: number, y: number, mat = 'ck_tile') => {
    b.floor(x0, z0, x1, z1, y, .42, mat).id = id + name;
  };
  const box = (name: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string) =>
    b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, mat, 0, id + name);

  floor('court_walk', 1238.80, 283.90, 1242.40, 291.80, 6.04, 'cobble');
  floor('west_apron', 1242.25, 261.00, 1253.40, 267.22, 6.04);
  floor('public_walk', 1252.90, 260.70, 1289.76, 268.45, 6.04);
  floor('public_sill', 1285.05, 268.05, 1290.35, 274.13, 6.04);
  floor('upper_pass_deck', 1281.86, 273.93, 1290.81, 279.15, 10.04, 'plank');
  floor('landing_turn', 1279.56, 260.67, 1284.55, 263.35, 8.24, 'copper');

  box('court_walk_west_rail', 1238.8, 6, 284.82, 1238.98, 6.81, 287.98, 'iron');
  box('apron_south_rail', 1246.05, 6.04, 261.00, 1252.90, 6.88, 261.18, 'iron');
  box('walk_south_rail', 1252.90, 6.04, 260.70, 1289.76, 6.88, 260.88, 'iron');
  box('apron_north_rail', 1246.23, 6.04, 267.04, 1252.90, 6.88, 267.22, 'iron');
  box('walk_north_rail', 1252.90, 6.04, 268.27, 1284.75, 6.88, 268.45, 'iron');
  box('walk_east_rail', 1289.59, 6.04, 260.88, 1289.76, 6.94, 267.89, 'iron');
  box('upper_east_rail', 1290.63, 10.04, 273.93, 1290.81, 10.99, 278.99, 'iron');
  box('upper_wash_head', 1284.56, 10.04, 273.93, 1290.63, 10.91, 274.10, 'iron');
  box('upper_west_rail', 1281.86, 10.04, 274.32, 1282.02, 10.87, 278.99, 'iron');

  for (const run of PLATE_PASS_RUNS) {
    const { from, to, width, name, coverStart } = run;
    const rise = to.y - from.y, dx = to.x - from.x, dz = to.z - from.z;
    const runLength = Math.hypot(dx, dz);
    const upY = runLength / Math.hypot(runLength, rise);
    const pitchOffset = .29 / upY;
    const sx = -dz / runLength, sz = dx / runLength;
    b.ramp(from.x, from.y, from.z, to.x, to.y, to.z, width, 'copper', .39).id = id + 'bed_' + name;
    const hoodTop = PLATE_PASS_CLEARANCE + pitchOffset;
    b.ramp(from.x + dx * coverStart, from.y + rise * coverStart + hoodTop, from.z + dz * coverStart,
      to.x, to.y + hoodTop, to.z, width + .23, 'iron', .29).id = id + 'hood_' + name;
    for (const side of [-1, 1]) {
      const off = side * (width / 2 - .08);
      const end = name === 'north' ? .94 : 1;
      b.ramp(from.x + sx * off, from.y + 1.38, from.z + sz * off,
        from.x + dx * end + sx * off, from.y + rise * end + 1.38, from.z + dz * end + sz * off,
        .17, 'iron', 1.38 * upY).id = id + 'cheek_' + name + '_' + side;
    }
  }
  box('turn_hood', 1279.56, 8.24 + PLATE_PASS_CLEARANCE, 260.66, 1284.55, 9.80, 263.40, 'iron');
  box('turn_south', 1279.56, 8.24, 260.67, 1284.55, 9.52, 260.87, 'iron');
  box('turn_east', 1284.38, 8.24, 260.87, 1284.55, 9.52, 263.40, 'iron');
  box('turn_north', 1279.59, 8.24, 263.20, 1281.61, 9.53, 263.40, 'iron');

  for (const { id: partId, center, size } of PLATE_PASS_FIXTURES) {
    b.box(center.x, center.y, center.z, size.x / 2, size.y / 2, size.z / 2, 'wood', 0, id + partId).hidden = true;
  }
  const cook = PLATE_PASS_COOK;
  b.cyl(cook.x, cook.y + 1.96, cook.z, .51, 1.96, 'stone', id + 'cook_body').hidden = true;
  const start = PLATE_PASS_RACK.start, size = PLATE_PASS_RACK_SIZE;
  const rack = b.box(start.x, start.y + size.y / 2, start.z, size.x / 2, size.y / 2, size.z / 2,
    'wood', 0, id + 'rack_body');
  rack.hidden = true;
  const target = { ...PLATE_PASS_RACK, solid: rack };
  racks.set(level, target);
  level.gripTargets.push(target);

  const routeSigns = [
    { pos: v3(1242.2, 6.04, 266.02), yaw: 0, title: 'DISH PASS / KITCHEN', text: [
      'Follow the tiled walk past the clean plates. It goes straight into the kitchen through the wide opening.',
      'Anyone coming down the low copper run rejoins this same walk.',
    ] },
    { pos: v3(1286.25, 10.04, 278.05), yaw: 0, title: 'EMPTY PLATES / RETURN', text: [
      'With arms attached, take the handholds on the right and draw the rack across the brass runners until it seats by the sink.',
      'Fold into the low copper path when it is clear. Steer left at the turn and come out on the public walk. For the main kitchen, step straight back onto the serving counter.',
    ] },
  ];
  for (const [i, sign] of routeSigns.entries()) {
    level.signs.push({ id: id + 'sign_' + i, ...sign });
    b.prop('sign', sign.pos.x, sign.pos.y, sign.pos.z, sign.yaw, .83, { text: sign.title });
  }
}

export function boneAppetitPlatePassGripAvailable(game: Game, target: GripTarget) {
  if (target.id !== PLATE_PASS_RACK.id) return true;
  const handle = game.grips.handle(target);
  const p = game.player.pos;
  return p.x - handle.x >= PLATE_PASS_RACK_SIZE.x / 2 + .31 && Math.abs(p.z - handle.z) < .43;
}

export function boneAppetitPlatePassInteract(game: Game, consider: Consider) {
  const p = game.player;
  if (!racks.has(game.level) || !p.grounded || Math.abs(p.pos.y - p.r - cookTalk.y) > .6 || p.pos.z < 276.8) return;
  consider(cookTalk, 1.45, 'Talk to the scullery cook', 'talk', () => game.say([{ who: 'Scullery cook',
    text: game.flags.has(PLATE_PASS_OPEN)
      ? 'The rack can drip into the sink now. Empty plates come down the copper run. Full plates usually meet me halfway.'
      : 'That draining rack is parked right in the return. Take the handholds from the sink side and draw it along the brass runners. Leave the plates in it. They are already very well arranged.',
  }]));
}

export function boneAppetitPlatePassPose(game: Game) {
  const rack = racks.get(game.level)?.solid;
  return rack ? { rack: rack.c, open: game.flags.has(PLATE_PASS_OPEN) } : null;
}
