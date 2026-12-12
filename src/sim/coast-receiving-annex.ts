import type { Builder, Level } from './level';
import { v3 } from './math';
import { COAST_SALVAGE } from './coast-salvage';
import { appendCoastGuestBerth } from './coast-guest-berth';

const floorY = .16;
const loftY = 3.16;
const ceilingY = 7.08;
const wallThickness = .22;

export const COAST_RECEIVING_ANNEX = {
  floorY, loftY, ceilingY,
  bounds: { west: 1092, east: 1112, south: 248, north: 272 },
  shoreDoor: { x: 1112, minZ: 260.5, maxZ: 266 },
  tideDoor: { z: 248, minX: 1101.5, maxX: 1107.5 },
  boardwalk: { west: 1093, east: 1139, south: 244.55, north: 248 },
  loft: { west: 1092.22, east: 1099, south: 266.35, north: 271.78 },
  loftRamp: { from: v3(1109, floorY, 269.05), to: v3(1099, loftY, 269.05), width: 3.7 },
  screen: { x: 1096.5, z: 256, width: 3.5, height: ceilingY - floorY },
  scale: v3(1095, floorY, 251.05),
  dryBench: v3(1106.9, floorY, 254.9),
  stampDesk: v3(1095.75, loftY, 269.7),
  rails: [
    { x: 1096.9, y: floorY, z: 244.67, width: 7.8, heading: 'x' },
    { x: 1093.12, y: floorY, z: 246.27, width: 3.46, heading: 'z' },
    { x: 1095.61, y: loftY, z: 266.46, width: 6.78, heading: 'x' },
  ],
  salvageFlag: COAST_SALVAGE.done,
} as const;

export function appendCoastReceivingAnnex(level: Level, b: Builder) {
  const a = COAST_RECEIVING_ANNEX;
  const { west, east, south, north } = a.bounds;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, top: number, depth: number, mat: string) => {
    b.floor(x0, z0, x1, z1, top, depth, mat).id = 'ck_annex_' + id;
  };
  const solid = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string) =>
    b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2,
      (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, mat, 0, 'ck_annex_' + id);
  const alongX = (id: string, x0: number, x1: number, z: number, y0: number = floorY, y1: number = ceilingY, mat = 'plaster2') =>
    solid(id, x0, y0, z - wallThickness / 2, x1, y1, z + wallThickness / 2, mat);
  const alongZ = (id: string, z0: number, z1: number, x: number, y0: number = floorY, y1: number = ceilingY, mat = 'plaster2') =>
    solid(id, x - wallThickness / 2, y0, z0, x + wallThickness / 2, y1, z1, mat);
  const sign = (id: string, x: number, y: number, z: number, yaw: number, title: string, text: string[]) => {
    const pos = v3(x, y, z);
    level.signs.push({ id: 'ck_annex_' + id, pos, yaw, title, text });
    b.prop('sign', x, y, z, yaw, .82, { text: title });
  };

  // Both approach decks meet the public beach at a 0.16 m lip or less.
  floor('hall_floor', west, south, east, north, floorY, .8, 'ck_tile');
  const { boardwalk, shoreDoor, tideDoor, loft, loftRamp } = a;
  floor('tide_boardwalk', boardwalk.west, boardwalk.south, boardwalk.east, boardwalk.north, floorY, .65, 'plank');
  floor('shore_threshold', east, shoreDoor.minZ, east + 1, shoreDoor.maxZ, floorY, .6, 'plank');
  // Timber piles carry the west rooms beyond the original beach, with the boardwalk above the scenic bay.
  for (const x of [1093.2, 1100.8]) {
    for (const z of [246.1, 252.5, 259.4, 268.2]) {
      solid('pile_' + x + '_' + z, x - .34, -7.3, z - .34, x + .34, floorY - .65, z + .34, 'ck_cave');
    }
  }

  alongZ('west_wall', south, north, west);
  alongZ('east_front', south, shoreDoor.minZ, east);
  alongZ('east_rear', shoreDoor.maxZ, north, east);
  alongZ('east_header', shoreDoor.minZ, shoreDoor.maxZ, east, 4.1);
  alongX('tide_west', west, tideDoor.minX, south);
  alongX('tide_east', tideDoor.maxX, east, south);
  alongX('tide_header', tideDoor.minX, tideDoor.maxX, south, 4.1);
  alongX('north_low', west, east, north, floorY, loftY + .95, 'ck_cave');
  alongX('north_high', west, east, north, loftY + 2.85, ceilingY);
  for (const [i, x] of [west + .13, 1095.3, 1098.65, 1102.1, 1105.45, 1108.8, east - .13].entries()) {
    alongX('north_window_post_' + i, x - .13, x + .13, north, loftY + .95, loftY + 2.85, 'plank');
  }
  // Keep a central daylight slot over the public lane. The inspection recess has a complete roof.
  floor('west_roof', west, south, 1100.1, north, ceilingY + .32, .32, 'iron');
  floor('east_roof', 1104, south, east, north, ceilingY + .32, .32, 'iron');

  floor('loft', loft.west, loft.south, loft.east, loft.north, loftY, .38, 'plank');
  const { from, to, width } = loftRamp;
  b.ramp(from.x, from.y, from.z, to.x, to.y, to.z, width, 'plank').id = 'ck_annex_loft_ramp';
  for (const side of [-1, 1]) {
    const z = from.z + side * (width / 2 - .105);
    b.ramp(from.x, from.y + .77, z, to.x, to.y + .77, z, .17, 'iron', .77).id = 'ck_annex_ramp_rail_' + side;
  }
  for (const [i, { x, y, z, width: span, heading }] of a.rails.entries()) {
    const halfX = heading === 'x' ? span / 2 : .08, halfZ = heading === 'z' ? span / 2 : .08;
    solid('rail_' + i, x - halfX, y, z - halfZ, x + halfX, y + .92, z + halfZ, 'plank').hidden = true;
  }

  // Only the scale room depends on saved dive progress. A full-height gate joins its solid walls.
  const screen = a.screen, halfScreen = screen.width / 2;
  alongZ('scale_partition', south, screen.z, 1100, floorY, ceilingY, 'ck_cave');
  alongX('scale_screen_left', west, screen.x - halfScreen, screen.z, floorY, ceilingY, 'ck_cave');
  alongX('scale_screen_right', screen.x + halfScreen, 1100.12, screen.z, floorY, ceilingY, 'ck_cave');
  const gateId = 'ck_annex_scale_screen';
  const gate = b.box(screen.x, floorY + screen.height / 2, screen.z,
    halfScreen + .04, screen.height / 2, .13, 'gate', 0, gateId + '_solid');
  gate.hidden = true;
  gate.tag = 'gate';
  level.gates.push({ id: gateId, cols: [gate], pos: v3(screen.x, floorY, screen.z), yaw: Math.PI / 2,
    w: screen.width, h: screen.height, style: 'bars', rule: { flag: a.salvageFlag } });

  for (const [id, pos, halfX, halfZ, height] of [
    ['scale', a.scale, 1.23, .88, .96], ['dry_bench', a.dryBench, 1.65, .58, .88], ['stamp_desk', a.stampDesk, 1.08, .62, .78],
  ] as const) {
    solid(id, pos.x - halfX, pos.y, pos.z - halfZ, pos.x + halfX, pos.y + height, pos.z + halfZ, 'plank').hidden = true;
  }
  level.collectibles.push(
    { id: 'ck_annex_public_fragment', type: 'fragment', pos: v3(1093.2, loftY + 1.12, 268.15), zone: 'ck_pair', optional: true },
    { id: 'ck_annex_scale_funny', type: 'funny', pos: v3(1097.9, floorY + 1.01, 250.55), zone: 'ck_pair', optional: true },
  );

  b.prop('shopsign', east + .18, 4.34, (shoreDoor.minZ + shoreDoor.maxZ) / 2, Math.PI / 2, 1, { text: 'RECEIVING / TIDE WALK' });
  b.prop('shopsign', 1104.5, 4.34, south - .18, Math.PI, 1, { text: 'RESORT WEIGHTS & CLAIMS' });
  sign('beach_board', 1136, floorY, 247.35, Math.PI, 'TIDE WALK / WEST TO RECEIVING', [
    'The boardwalk ends at the receiving hall. Walk through to the guest landing, or take the indoor slope up to the claims desk.',
    'The familiar slope onto the tide shelf is just east of this board. The public hall needs no diving gear.',
  ]);
  sign('hall_board', 1102.5, floorY, 257.8, 0, 'WET GOODS / DRY GOODS', [
    'Hand luggage goes to the dry bench. The brass plates from the tide crate go on the scale behind the screen.',
    'The screen opens once a crate has come ashore. The shore door, boardwalk and claims loft stay open either way.',
  ]);
  sign('scale_receipt', 1093.45, floorY, 253.1, Math.PI / 2, 'INSPECTED / BERTH WIDTH', [
    'These brass slats came up in the tide crate. Lift the measured pair at the gauge. The parts rack is east along the tide walk, inside Berth Six.',
    'Before sorting, a missing screw made cabins six and nine the same width. One berth got both breakfasts.',
  ]);
  sign('loft_board', 1097.65, loftY, 271, Math.PI, 'CLAIMS LOFT / WIDTHS ON FILE', [
    'From up here you can see the deck bench and the scale screen at once. The tide walk is through the big opening below.',
    'The old ferry rulers had a different inch at either end. Compare the short end before assigning a berth.',
  ]);
  appendCoastGuestBerth(level, b);
}
