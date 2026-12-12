import type { Builder, Level } from './level';
import { appendCoastHotel, coastHotelLines, CK_HOTEL } from './coast-hotel';
import type { GripTarget } from './grip';
import { appendCoastGalley, CK_GALLEY } from './coast-galley';
import { makeTerrain, makeBox } from './colliders';
import { createTerrain, terrainFace } from './terrain';
import { v3 } from './math';
import { COAST_BALLAST_COURSE } from './coast-ballast-course';
import { appendCoastReceivingAnnex } from './coast-receiving-annex';
import { appendCoastSalvage, COAST_SALVAGE } from './coast-salvage';

// One authored physical site. All durable state uses the existing level contracts.
export const CK = {
  zone: 'ck_pair', shore: v3(1120, 0, 266), kitchen: v3(1246, 6, 292),
  meal: 'ck_breakfast_delivered', return: 'ck_service_return',
  pantry: 'ck_pantry_open', shade: 'ck_guest_shade',
  latch: v3(1201, 23.4, 296), cold: 'latch:ck_cold_scale',
  wreck: 'ck_wreck_net_open', tow: 'ck_wreck_towpath',
};
export const CK_WRECK_GRIP: GripTarget = {
  id: 'ck_wreck_drawbar', label: 'Take the wreck-deck drawbar', start: v3(1339, 0, 319), axis: v3(0, 0, 1), length: 4,
  flag: CK.tow, reward: 'The salvage deck is pinned across the basin. The wreck and the first landing now share a permanent towpath.',
};
export const CHEF_BASTE = { id: 'ck_cook', name: 'Chef Baste', x: 1284, y: 6, z: 296, yaw: -1.0, kind: 'cook' } as const;
export const CHEF_HEAD_Y = 2.04;
export const CHEF_BASTE_DIALOGUE_FOCUS = {
  face: v3(CHEF_BASTE.x, CHEF_BASTE.y + CHEF_HEAD_Y, CHEF_BASTE.z),
  yaw: -Math.PI / 2,
} as const;
export const CK_RESIDENTS = [
  { id: 'ck_crab', name: 'Mrs. Clack, long-stay guest', x: 1133, y: 0, z: 274, yaw: 0.8, kind: 'crab' },
  { id: 'ck_porter', name: 'Ludo, breakfast porter', x: 1127, y: 0, z: 262, yaw: 1.0, kind: 'porter' },
  { id: 'ck_souse', name: 'Souse, cold-store attendant', x: 1372, y: 0, z: 394, yaw: -.8, kind: 'pickle' },
  { id: 'ck_salvager', name: 'Wreck salvager', x: 1332, y: 0, z: 326, yaw: .6, kind: 'eel' },
  CHEF_BASTE,
] as const;

// Cross-sections follow the four-metre shore grid, from the hotel apron to the court.
const supplyGrade = [
  { x: 1152, y: 0, z: 292 }, { x: 1160, y: .35, z: 292 },
  { x: 1168, y: 1.1, z: 296 }, { x: 1176, y: 1.95, z: 296 },
  { x: 1184, y: 2.9, z: 300 }, { x: 1192, y: 3.95, z: 304 },
  { x: 1200, y: 5, z: 308 }, { x: 1208, y: 5.94, z: 308 },
];

function supplySection(x: number) {
  const next = supplyGrade.findIndex(section => section.x > x);
  const a = supplyGrade[next - 1], b = supplyGrade[next];
  const t = (x - a.x) / (b.x - a.x);
  return { y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}

export function coastHeight(x: number, z: number) {
  const east = Math.max(0, Math.min(1, (x - 1168) / 42));
  const bank = Math.max(0, Math.min(1, (z - 272) / 23));
  const shore = 6 * east * bank;
  const first = supplyGrade[0], last = supplyGrade[supplyGrade.length - 1];
  // The court slab owns its finished surface. Keep the buried shore mesh clear of it.
  if (x === last.x && Math.abs(z - last.z) <= 8) return last.y;
  if (x >= last.x && z >= 288 && z <= 316) return Math.min(shore, last.y);
  if (x < first.x || x >= last.x) return shore;

  const section = supplySection(x);
  const offset = z - section.z;
  // The low shoulder catches a wide turn, then grades back into the walkable shore.
  const camber = Math.min(1, (x - first.x) / 16, (last.x - x) / 12);
  const bed = section.y + Math.max(-.5, Math.min(.74, offset * .105)) * camber;
  const blend = Math.max(0, Math.min(1, (12 - Math.abs(offset)) / 4));
  return shore + (bed - shore) * blend;
}

export const CK_SUPPLY_EDGE_MARKS = supplyGrade.slice(1, -1).map(({ x, z }) =>
  v3(x, coastHeight(x, z + 4), z + 4));

function supplyWaypoint(x: number, lift = 0) {
  const { z } = supplySection(x);
  return v3(x, coastHeight(x, z) + lift, z);
}

export function coastKitchenObjective(flags: ReadonlySet<string>, caps: ReadonlySet<string>) {
  const wing = caps.has('glide'), heart = caps.has('heart');
  if (!flags.has(CK.meal)) return wing
    ? 'Ludo waits beside the guest landing. Carry his covered breakfast along the public cliff road, through the kitchen dish rack and onto the serving counter to restart the guest lift.'
    : 'Ludo has a covered breakfast beside the guest landing. Take the public cliff road and fold through the kitchen dish rack. The lower kitchen floor and far pantry ramp reach the serving counter before you have the Wing. The guest launch always returns to Necropolis.';
  if (!flags.has(CK_HOTEL.repaired)) return 'The occupied hotel opens from the veranda. Hem and Mr. Blott share one faulty air duct. Lay the bed for a compact maintenance route, or send drying air to the Wing loft, then separate their services at the inside sleeve.';
  if (!flags.has(CK_GALLEY.done) && caps.has('thrust')) return 'Mother Starter waits in the proofing cellar behind the kitchen floor. Ask to open the crumb bins, clear their three rats through the flour rack and dough bench, then report back for the permanent upper return.';
  if (!flags.has(CK.return) && wing && heart) return 'From the kitchen roof, catch the coast wind toward the hotel. Fold through its high gutter, then use Heart On at the pink catch to reopen the straight service road permanently.';
  if (!flags.has(CK.pantry)) return 'Chef Baste needs three cold burner plates checked between steam bursts. The inspection opens the pantry cage and its Funny Bone.';
  if (!flags.has(CK.cold)) return 'The tide-side hatch below the resort leads into the cold store. Push its sealed trolley onto the floor scale to reopen receiving and earn a second route into the kitchen court.';
  if (!flags.has(CK.shade) && wing) return 'Mrs. Clack has a Wing route over the hotel shade cloth. Her private veranda hatch is another local service reward.';
  if (!flags.has(CK.wreck) && wing && heart) return 'The wreck salvager waits through the low shore hatch east of the hotel. Fold through the hull, catch the vent across its broken deck, then pull the high pink ring to free the baggage net.';
  if (!wing || !heart) return 'The coast work available to your current body is done. Take the guest launch to Necropolis and continue the Franken Line reunions. Return with the Bone Wing and Heart On for the high hotel road and ferry salvage.';
  if (!flags.has(CK.tow)) return 'The coast and kitchen services are restored. Original arms can still draw the wreck towpath across its basin. The guest launch returns to Necropolis; finite shelf and tide rewards remain yours to find.';
  if (!flags.has(COAST_SALVAGE.done)) return 'Follow the tide shelf west to the loading board. The brass grade leads to a submerged cradle, and the pale grade climbs back to receiving.';
  return 'The working coast routes stay open. The guest launch returns to Necropolis; any remaining shelf, tide and cave rewards are yours to find.';
}

export function coastKitchenStageReady(id: string, stage: number, hazardHot: Readonly<Record<string, boolean>>) {
  if (id !== 'ck_stove_round' || stage < 1 || stage > 3) return true;
  return hazardHot['ck_steam_' + (stage - 1)] === false;
}

// CK residents answer from the same durable flags that change their working routes.
export function coastKitchenLines(id: string, flags: ReadonlySet<string>): string[] | undefined {
  if (id === 'ck_porter_talk' && flags.has(CK.meal)) return [
    'The guest lift is turning again. Breakfast can now arrive before the guests order dinner. I have put you down as a member of staff, which is how we avoid paying you.',
    flags.has(CK.wreck) ? 'The salvage net is free too? Good. Some of those suitcases have been ordering room service.' : 'The shore hatch east of the hotel reaches our wrecked luggage ferry. Its salvager has been listening to complaints through a blocked net.',
  ];
  if (id === 'ck_crab_talk' && flags.has(CK.shade)) return [
    'The shade cloth holds. My private veranda hatch is yours. Please ignore the room number on my shell; people keep knocking while I am in the bath.',
    flags.has(CK.return) ? 'That straight service road is open as well. I can complain to the kitchen in person again.' : 'The kitchen roof overlooks this whole bay. Its gutter still holds the release for the straight service road.',
  ];
  if (id === 'ck_cook_talk' && (flags.has(CK.meal) || flags.has(CK.pantry))) return [
    flags.has(CK.meal) ? 'Breakfast delivered and the guest lift running. I have stopped calling you stock. In front of the staff, at least.' : 'The pantry is open, but Ludo is still waiting with breakfast at the shore.',
    flags.has(CK.pantry) ? 'Three burner plates checked. The pantry cage stays open, and the bone on its shelf is your gratuity.' : 'Now check the three cold burner plates between steam bursts. Wait at the front edge, never on a plate that is about to light.',
    flags.has(CK.cold) ? 'Receiving is open too. Souse can send the chilled stock straight into this courtyard.' : 'Receiving is latched from the tide-side cold store. Its trolley and floor scale are the practical sort of paperwork.',
  ];
  if (id === 'ck_souse_talk' && flags.has(CK.cold)) return [
    'The first weigh-in has latched receiving open. The trolley can move again; the doorway will not trap either of us.',
    'Take the hatch straight to the kitchen court. The shelf gratuity is a one-off. I am cold, not made of money.',
  ];
  if (id === 'ck_salvager_talk' && flags.has(CK.wreck)) return [
    'The net is clear. Three suitcases, a bent parasol, and a guest who insists he booked a submerged room. The shore hatch on the far landing is open for us both.',
    flags.has(CK.tow) ? 'And the deck is pinned across the basin. That short line moves the salvage back to the landing without another trip through the hull.' : 'Those two handholds at this landing draw the old deck across the basin. Bring your original arms and we can stop taking the long way round.',
  ];
  if (id === COAST_SALVAGE.board && flags.has(COAST_SALVAGE.done)) return [
    'The crate is in the receiving rack. Follow the boardwalk west to Weights & Claims. Its screen is open and the berth slats are on the gauge. The high catch is still out in the basin.',
  ];
  return coastHotelLines(id, flags);
}

export function appendCoastKitchen(level: Level, b: Builder) {
  const begin = b.cols.length;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, depth: number, mat = 'plank') => {
    const c = b.floor(x0, z0, x1, z1, y, depth, mat); c.id = 'ck_' + id; return c;
  };
  const ramp = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, w: number, mat = 'plank') => {
    const c = b.ramp(x0, y0, z0, x1, y1, z1, w, mat); c.id = 'ck_' + id; return c;
  };
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat = 'plaster') =>
    b.box(x, y, z, hx, hy, hz, mat, 0, 'ck_' + id);
  const sign = (id: string, x: number, y: number, z: number, title: string, text: string[], yaw = 0) => {
    level.signs.push({ id: 'ck_' + id, pos: v3(x, y, z), yaw, title, text });
    b.prop('sign', x, y, z, yaw, .85, { text: title });
  };
  const gate = (id: string, x: number, y: number, z: number, width: number, height: number, flag: string, alongX = false) => {
    const c = box(id + '_solid', x, y + height / 2, z, alongX ? .2 : width / 2, height / 2, alongX ? width / 2 : .2, 'gate');
    c.hidden = true; c.tag = 'gate';
    level.gates.push({ id: 'ck_' + id, cols: [c], pos: v3(x, y, z), yaw: alongX ? 0 : Math.PI / 2, w: width, h: height, style: 'bars', rule: { flag } });
  };
  const pickup = (id: string, x: number, y: number, z: number, type: 'fragment' | 'funny' = 'fragment') =>
    level.collectibles.push({ id: 'ck_' + id, type, pos: v3(x, y, z), zone: CK.zone, optional: true });

  const land = createTerrain(-9);
  for (let x = 1104; x < 1224; x += 4) for (let z = 244; z < 320; z += 4) {
    const a = v3(x, coastHeight(x, z), z), c = v3(x + 4, coastHeight(x + 4, z + 4), z + 4);
    const east = v3(x + 4, coastHeight(x + 4, z), z), south = v3(x, coastHeight(x, z + 4), z + 4);
    const onGrade = x >= supplyGrade[0].x && x < supplyGrade[supplyGrade.length - 1].x;
    const offset = onGrade ? z + 2 - supplySection(x + 2).z : Infinity;
    const mat = z < 272 ? 'ck_sand' : Math.abs(offset) <= 4 ? 'dirt' : offset < -4 && offset >= -8 ? 'stone' : 'arena';
    terrainFace(land, a, south, c, mat); terrainFace(land, a, c, east, mat);
  }
  const perimeter = [v3(1104, 0, 244), v3(1224, 6, 244), v3(1224, 6, 320), v3(1104, 0, 320)];
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i], end = perimeter[(i + 1) % perimeter.length];
    const n = Math.ceil(Math.hypot(end.x - a.x, end.z - a.z) / 4);
    for (let j = 0; j < n; j++) {
      const px = a.x + (end.x - a.x) * j / n, pz = a.z + (end.z - a.z) * j / n;
      const qx = a.x + (end.x - a.x) * (j + 1) / n, qz = a.z + (end.z - a.z) * (j + 1) / n;
      const p = v3(px, coastHeight(px, pz), pz), q = v3(qx, coastHeight(qx, qz), qz);
      terrainFace(land, p, q, v3(qx, -9, qz), 'rock');
      terrainFace(land, p, v3(qx, -9, qz), v3(px, -9, pz), 'rock');
    }
  }
  const ground = makeTerrain('ck_shore_ground', land); level.colliders.push(ground);
  // The tide shelf is solid, shallow and has an obvious walk-out slope. No swim ability is invented.
  floor('tide_shelf', 1112, 232, 1175, 244, -2, 7, 'stone');
  ramp('tide_walkout', 1144, -2, 238, 1144, .06, 249, 7, 'ck_sand');
  appendCoastSalvage(level, b, CK.zone);
  appendCoastReceivingAnnex(level, b);

  // The practice cut projects seaward from the shelf. Its north mouth stays open.
  const { volume, entry, walkOut, wall } = COAST_BALLAST_COURSE;
  const { minX, maxX, minZ, maxZ, floorY } = volume;
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const centerX = (minX + maxX) / 2;
  const wallHeight = wall.topY - floorY + .4;
  const wallY = wall.topY - wallHeight / 2;
  floor('ballast_bed', minX, minZ, maxX, walkOut.startZ, floorY, 1.1, 'ck_sand');
  ramp('ballast_walkout', centerX, floorY, walkOut.startZ, centerX, walkOut.endY, walkOut.endZ, width, 'cobble');
  for (const [side, x] of [['west', minX - wall.thickness / 2], ['east', maxX + wall.thickness / 2]] as const) {
    box('ballast_wall_' + side, x, wallY, (minZ + maxZ) / 2, wall.thickness / 2, wallHeight / 2, depth / 2, 'stone');
  }
  box('ballast_wall_sea', centerX, wallY, minZ - wall.thickness / 2, width / 2 + wall.thickness, wallHeight / 2, wall.thickness / 2, 'stone');
  sign('ballast_cut', entry.pos.x - 5.3, entry.pos.y, entry.pos.z, 'BALLAST PRACTICE', [
    'The shallow cut starts beside the brass weights. Follow the pale bands up the slope to walk back onto the tide shelf.',
  ]);
  for (const [i, x, z, r] of [[0, 1122, 239, 2], [1, 1158, 237, 2.6], [2, 1171, 244, 2.3]]) {
    const c = b.cyl(x, -.4, z, r, 4, 'rock', 'ck_tide_rock_' + i); c.slab = .5;
  }
  floor('arrival_deck', 1113, 260, 1123, 270, .05, .5);
  // Hotel steps, occupied shell-room and cloth shade provide things to read at arrival.
  floor('hotel_veranda', 1130, 278, 1161, 288, .12, .6);
  box('hotel', 1143, 4.2, 289.5, 14, 4.2, 2.2, 'plaster2');
  for (const x of [1133, 1141, 1149, 1157]) {
    b.prop('shopsign', x, 2.25, 287.25, Math.PI, .7, { text: x === 1133 ? 'OCCUPIED SINCE 1998' : 'SEA VIEW / CLOUD INCLUDED' });
    box('room_step_' + x, x, .35, 286.8, 1.4, .35, .7, 'stone');
  }
  // The supply grade meets the court directly. Its road and shoulders are part of the shore mesh.
  floor('service_court', 1208, 288, 1244, 316, 6, 4, 'cobble');
  box('cliff_back', 1207, 10, 319.5, 15, 5, .8, 'rock');
  b.prop('shopsign', 1218, 9, 315.6, Math.PI, 1.1, { text: 'BONE APPETIT / STAFF & STOCK' });

  // A real lower road returns to the kitchen. Its cage is released from the hotel roof.
  floor('short_road_west', 1160, 254, 1190, 262, 0.04, .6, 'stone');
  ramp('short_road_rise', 1189, .04, 258, 1232, 6.08, 258, 7, 'stone');
  floor('short_road_east', 1232, 254, 1246, 285, 6, 2, 'stone');
  gate('service_cage', 1190, .2, 258, 7, 6, CK.return, true);
  for (const z of [254.1, 261.9]) box('cage_cheek_' + z, 1190, 3, z, 4, 3, .2, 'iron');
  sign('short_road', 1179, 0, 264, 'SERVICE CAGE', ['The straight kitchen road has seized shut. Its heart catch sits high on the hotel roof.', 'Take the public cliff road for a first visit. From the kitchen roof, catch the coast wind, fold through the gutter, then use {ability} beside the pink catch. The cage stays open.']);

  // Giant kitchen. The public floor and every missed jump lead back to the service court.
  floor('kitchen_floor', 1243, 270, 1307, 318, 6, 10, 'ck_tile');
  box('kitchen_back', 1275, 13, 318.5, 32.5, 7, .5, 'plaster');
  box('kitchen_east', 1307.5, 13, 294, .5, 7, 24.5, 'plaster2');
  box('kitchen_south_a', 1260, 13, 269.5, 17, 7, .5, 'plaster');
  box('kitchen_south_b', 1299, 13, 269.5, 8, 7, .5, 'plaster');
  for (const x of [1246, 1262, 1298]) box('roof_post_' + x, x, 17, 317, .3, 11, .3, 'copper');
  box('roof_beam', 1272, 27.9, 317, 28, .35, .4, 'iron');
  floor('prep_board', 1255, 279, 1277, 288, 10, 4, 'plank');
  ramp('bread_ramp', 1257, 6.03, 298, 1257, 10.08, 288, 5, 'plank');
  floor('serving_counter', 1282, 279, 1298, 288, 10, 4, 'plaster');
  // A proper drop between counters. Wing or a running jump reaches the far rim; floor catches misses.
  floor('pantry_step', 1295, 287, 1304, 302, 10, 4, 'plank');
  ramp('pantry_walk', 1301, 6.05, 312, 1301, 10.08, 302, 5, 'plank');
  // Dish rack: low opening has 1.3 m clear height and visible side walls.
  box('rack_roof', 1268, 11.85, 283.5, 3.5, .55, 4.3, 'iron');
  for (const z of [279.1, 287.9]) box('rack_cheek_' + z, 1268, 10.65, z, 3.5, .65, .18, 'copper');
  floor('stove', 1277, 298, 1294, 310, 7.5, 1.5, 'iron');
  ramp('stove_access', 1273, 6.03, 304, 1277, 7.58, 304, 5, 'iron');
  for (const [i, x] of [1280, 1285, 1290].entries()) level.hazards.push({ id: 'ck_steam_' + i, kind: 'steam', pos: v3(x, 7.5, 304), half: v3(1.2, 2, 2), period: 4.8, on: 1.7, phase: i * 1.6 });
  floor('pantry_shelf', 1297, 275, 1304, 287, 10, 4, 'plank');
  gate('pantry_cage', 1299.5, 10, 286.5, 6.5, 4, CK.pantry);
  box('pantry_back', 1303.5, 12, 279, .2, 2, 7.5, 'plank');
  box('pantry_side', 1297.2, 12, 281, .2, 2, 5.5, 'plank');
  pickup('pantry_funny', 1300, 11.1, 282, 'funny');

  // Public roof ramp, meaningful Wing gap, then a compact gutter to the Heart catch.
  ramp('roof_climb', 1249, 6.04, 312, 1249, 22.08, 282, 5, 'plank');
  floor('roof_launch', 1228, 273, 1253, 282, 22, 1.1, 'plaster2');
  floor('hotel_service_tower', 1212.8, 286, 1218.2, 304, 21, 15, 'plaster2');
  for (const x of [1200, 1205, 1210]) for (const z of [294.25, 297.75]) {
    const foot = coastHeight(x, z) - .2;
    box('hotel_support_' + x + '_' + z, x, (21 + foot) / 2, z, .22, (21 - foot) / 2, .22, 'copper');
  }
  floor('hotel_high', 1213, 286, 1218, 304, 21, 1.5, 'plaster2');
  floor('hotel_gutter', 1203, 294, 1214, 298, 21, 1.5, 'plaster2');
  floor('hotel_catch', 1199, 294, 1203.5, 304, 21, 1.5, 'plaster2');
  ramp('high_turn', 1213, 21.03, 289, 1213, 21.03, 296, 5, 'copper');
  // The gap is diagonal: 14 m from the painted kitchen lip to the hotel roof.
  level.updrafts.push({ id: 'ck_coast_wind', pos: v3(1223, 16, 285), r: 4, height: 13 });
  box('gutter_roof', 1208, 22.9, 296, 5, .6, 1.9, 'iron');
  for (const z of [294.1, 297.9]) box('gutter_side_' + z, 1208, 21.65, z, 5, .65, .2, 'copper');
  level.latches.push({ id: 'ck_catch', pos: CK.latch, flag: 'ck_catch_pulled', group: CK.return });
  b.prop('shopsign', 1201, 24.8, 296, Math.PI / 2, .65, { text: 'SERVICE CAGE / HEART CATCH' });
  sign('roof_route', 1232, 22, 277.5, 'COAST WIND', ['The hotel gutter is west, across the gap. Jump toward its white roof and hold {jump} to catch the coast wind. Fold under the gutter hood.', 'The pink catch at its far end opens the straight service road below. Your return to the shore becomes a useful everyday route.'], -Math.PI / 2);
  // The roof catch has no ground approach. The flagged service lift gives a safe descent.

  level.activities.push(
    { id: 'ck_breakfast', name: 'Breakfast is carried', zone: CK.zone, flag: CK.meal, needCapability: 'stand', localFavor: false,
      description: 'Carry the covered breakfast from Ludo to Chef Baste. Follow the shore, climb the cliff road, fold through the dish rack, then stand at the serving counter. No timer.',
      reward: 'Chef Baste sends the guest lift into service. Its two stops link the shore with the kitchen court permanently.',
      stages: [
        { pos: v3(1128, 0, 266), radius: 1.5 }, { pos: v3(1146, 0, 255), radius: 2.2, grounded: true },
        { pos: supplyWaypoint(1160), radius: 2.2, form: 'torso' }, { pos: supplyWaypoint(1192), radius: 2.3 },
        { pos: v3(1220, 6, 308), radius: 2.3, form: 'upright' }, { pos: v3(1257, 10, 284), radius: 2 },
        { pos: v3(1268, 10, 283.5), radius: 1.3, form: 'torso', grounded: true },
        { pos: v3(1291, 10, 284), radius: 1.8, form: 'upright', grounded: true },
      ] },
    { id: 'ck_stove_round', name: 'Three cold burners', zone: CK.zone, flag: CK.pantry, localFavor: false,
      description: 'Chef Baste needs three burner plates checked between steam bursts. Follow the lit plate, then return to the pantry landing. Brake or wait at each cold edge.',
      reward: 'The pantry cage opens. Claim the Funny Bone on its shelf; your inspection is saved.',
      stages: [{ pos: v3(1274, 6, 310), radius: 1.5 },
        { pos: v3(1280, 7.5, 304), radius: 1.25, grounded: true }, { pos: v3(1285, 7.5, 304), radius: 1.25, grounded: true },
        { pos: v3(1290, 7.5, 304), radius: 1.25, grounded: true }, { pos: v3(1300, 10, 293), radius: 1.6, grounded: true }] },
    { id: 'ck_shade_round', name: 'No sun, no problem', zone: CK.zone, flag: CK.shade, needCapability: 'glide', localFavor: false,
      description: 'Mrs. Clack wants shade cloth checked, not another artificial sun. Use the hotel steps and coastal stones, then catch the canopy landing with your Wing.',
      reward: 'The private veranda hatch is yours. Its return lands beside the tide shelf and the shared breakfast road.',
      stages: [{ pos: v3(1134, 0, 278), radius: 1.5 }, { pos: v3(1142, 1.15, 283), radius: 1.4, form: 'upright' },
        { pos: v3(1149, 2.5, 283), radius: 1.5 }, { pos: v3(1157, 4.2, 283), radius: 1.6, gliding: true },
        { pos: v3(1161, 3.1, 280), radius: 1.5, grounded: true }] },
  );
  floor('shade_step_1', 1139, 281, 1144, 285, 1.15, 1.15, 'plank');
  floor('shade_step_2', 1147, 281, 1151, 285, 2.5, 2.5, 'plank');
  floor('shade_landing', 1159, 278, 1164, 283, 3.1, 3.1, 'plank');
  pickup('shade_fragment', 1162, 4.1, 280);
  pickup('tide_fragment', 1122, .5, 239);
  pickup('roof_fragment', 1201, 22, 302);
  pickup('kitchen_fragment', 1262, 11, 281);
  const cliffFragment = supplyWaypoint(1192, 1);
  pickup('cliff_fragment', cliffFragment.x, cliffFragment.y, cliffFragment.z);
  level.checkpoints.push(
    { id: 'ck_cp_shore', pos: CK.shore, yaw: Math.PI / 2, name: 'Dead Sea Resort / Guest Landing' },
    { id: 'ck_cp_kitchen', pos: CK.kitchen, yaw: Math.PI / 2, name: 'Bone Appetit / Service Court' },
    { id: 'ck_cp_roof', pos: v3(1247, 22, 278), yaw: -Math.PI / 2, name: 'Bone Appetit / Coast Wind' },
  );
  level.doors.push(
    { id: 'ck_arrive', at: v3(135.5, 0, -61), to: CK.shore, yaw: Math.PI / 2, checkpoint: 'ck_cp_shore', label: 'Take the Dead Sea guest launch', needFlag: 'rail_unlocked', hint: 'Francis reopens passenger travel after your reunion.' },
    { id: 'ck_depart', at: v3(1116, .05, 264), to: v3(135.7, 0, -61), yaw: Math.PI / 2, checkpoint: 'cp_central', label: 'Return to Necropolis' },
    { id: 'ck_guest_up', at: v3(1140, 0, 270), to: CK.kitchen, yaw: Math.PI / 2, checkpoint: 'ck_cp_kitchen', label: 'Ride the guest lift to Bone Appetit', needFlag: CK.meal, marker: 'lift', hint: 'Deliver Ludo\'s covered breakfast to Chef Baste to restore the guest lift.' },
    { id: 'ck_guest_down', at: v3(1228, 6, 310), to: v3(1140, 0, 270), yaw: Math.PI, checkpoint: 'ck_cp_shore', label: 'Ride the guest lift to the shore', needFlag: CK.meal, marker: 'lift', hint: 'The breakfast delivery earns this guest service.' },
    { id: 'ck_roof_down', at: v3(1201, 21, 302), to: v3(1178, 0, 264), yaw: Math.PI / 2, checkpoint: 'ck_cp_shore', label: 'Take the service lift down to the reopened road', needFlag: CK.return, marker: 'lift', hint: 'Pull the nearby pink Heart catch first.' },
    { id: 'ck_veranda', at: v3(1162, 3.1, 280), to: v3(1144, 0, 250), yaw: Math.PI, checkpoint: 'ck_cp_shore', label: 'Use Mrs. Clack\'s veranda hatch', needFlag: CK.shade, hint: 'Check the shade cloth first.' },
  );
  b.prop('shopsign', 134.8, 2.25, -61, Math.PI / 2, .7, { text: 'DEAD SEA / GUEST LAUNCH' });
  sign('guest_board', 1123, 0, 270, 'DEAD SEA RESORT', ['Guest landing. Necropolis is always one launch ride home. The shore bends east to the hotel and the public cliff road.', 'The giant roof beyond the cliff belongs to Bone Appetit. Its kitchens serve this resort. Ludo has a breakfast to take there, and the locked straight road offers a later return.']);
  sign('porter_talk', 1125.3, 0, 262, 'Ludo, breakfast porter', ['The guests ordered breakfast in bed. Then they took the beds into the sea. We have stopped asking.', 'Try the covered-tray marker beside me. Get it past the hotel, up the cliff road, through the kitchen dish rack and onto the serving counter. The chef will restart our guest lift.']);
  sign('crab_talk', 1131.2, 0, 274, 'Mrs. Clack', ['My old shell had a sea view. This one has room service. The housing market has finally done something for crustaceans.', 'Someone stole the artificial sun. Good. Check my shade cloth along those hotel steps and I will lend you the private veranda hatch.']);
  sign('cook_talk', 1282.3, 6, 296, 'Chef Baste', ['A skeleton carrying breakfast? Please keep the lid on. The soup staff are already taking measurements.', 'The broad board is prep. Fold through the dish rack, then stand at the far serving counter. The burner plates need a separate inspection between steam bursts.']);
  sign('cliff_way', 1160, coastHeight(1160, 288), 288, 'PUBLIC CLIFF ROAD', ['Follow the packed road uphill to the service courtyard. If you drift wide, the stone shoulder gives you room to turn back onto the road.', 'No specialist swimming bone is needed here. The pale tide shelf has a walk-out ramp back to this shore.']);
  sign('kitchen_way', 1246, 6, 295, 'STAFF / STOCK / GUESTS', ['The bread ramp climbs to prep and the dish rack. The floor catches missed counter jumps. Before the Wing, take the far pantry ramp back to the serving counter. The long ramp against the west wall reaches the roof.', 'Every route returns to the service courtyard. The guest lift and lower service cage become permanent shortcuts when earned.']);
  for (const [i, x] of [1280, 1285, 1290].entries()) {
    const c = b.cyl(x, 10.2, 307.5, 1.55, 2.7, 'iron', 'ck_pot_' + i); c.hidden = true;
  }
  for (const resident of CK_RESIDENTS) {
    const c = b.cyl(resident.x, resident.y + 2.7, resident.z, resident.kind === 'crab' ? .85 : .65, 2.7, 'stone', resident.id + '_body'); c.hidden = true; c.noCam = true;
  }
  // The tide-side cold store is a classic authored interior, with a physical object task.
  floor('cold_entry_landing', 1168, 236, 1174, 241, -.9, 1, 'stone');
  ramp('cold_entry_rise', 1163, -1.98, 239, 1168, -.84, 239, 4, 'stone');
  box('cold_entry_back', 1174, 1.4, 237.8, .4, 2.5, 3.2, 'rock');
  floor('cold_floor', 1330, 370, 1384, 402, 0, 3, 'ck_tile');
  box('cold_west', 1330, 4.5, 386, .35, 4.5, 16, 'plaster2');
  box('cold_east', 1384, 4.5, 386, .35, 4.5, 16, 'plaster2');
  box('cold_north', 1357, 4.5, 370, 27, 4.5, .35, 'plaster');
  box('cold_south', 1357, 4.5, 402, 27, 4.5, .35, 'plaster');
  floor('cold_ceiling', 1330, 370, 1384, 402, 9.3, .3, 'plaster2');
  box('cold_divider_north', 1360, 4.5, 376.4, .3, 4.5, 6.6, 'iron');
  box('cold_divider_south', 1360, 4.5, 395.6, .3, 4.5, 6.6, 'iron');
  for (const [i, x, z] of [[0, 1335, 376], [1, 1344, 376], [2, 1354, 375], [3, 1374, 375]]) {
    box('cold_crate_' + i, x, 1.7, z, 2.6, 1.7, 2.6, 'crate');
    const jar = b.cyl(x, 6.1, z, 1.38, 2.7, 'iron', 'ck_cold_jar_' + i); jar.hidden = true;
  }
  const trolley = makeBox('ck_cold_trolley', 1341, .6, 387, .6, .6, .6, 'block');
  trolley.hidden = true; trolley.tag = 'block'; level.colliders.push(trolley);
  level.blocks.push({ id: 'ck_cold_trolley', col: trolley, home: v3(1341, .6, 387), min: v3(1333, 0, 380), max: v3(1358, 0, 399), caged: false });
  level.plates.push({ id: 'ck_cold_scale', pos: v3(1355, 0, 387), r: 1.5 });
  const coldGate = box('cold_gate_solid', 1360, 3, 386, .2, 3, 3, 'gate');
  coldGate.hidden = true; coldGate.tag = 'gate';
  level.gates.push({ id: 'ck_cold_gate', cols: [coldGate], pos: v3(1360, 0, 386), yaw: 0, w: 6, h: 6, style: 'bars', rule: { plate: 'ck_cold_scale' } });
  floor('cold_reward_shelf', 1376, 375, 1382, 381, 2.2, 2.2, 'plank');
  ramp('cold_shelf_rise', 1378, .04, 387, 1378, 2.28, 381, 3, 'plank');
  pickup('cold_funny', 1379, 3.2, 378, 'funny');
  pickup('cold_fragment', 1335, 4.4, 378);
  level.checkpoints.push({ id: 'ck_cp_cold', pos: v3(1336, 0, 395), yaw: Math.PI, name: 'Bone Appetit / Tide-side Cold Store' });
  level.doors.push(
    { id: 'ck_cold_in', at: v3(1171, -.9, 238), to: v3(1336, 0, 395), yaw: Math.PI, checkpoint: 'ck_cp_cold', label: 'Enter the tide-side cold store' },
    { id: 'ck_cold_out', at: v3(1336, 0, 399), to: v3(1170, -.9, 239), yaw: -Math.PI / 2, checkpoint: 'ck_cp_shore', label: 'Return to the tide shelf' },
    { id: 'ck_receiving_out', at: v3(1380, 0, 396), to: v3(1218, 6, 312), yaw: Math.PI / 2, checkpoint: 'ck_cp_kitchen', label: 'Take the cold-store receiving hatch', needFlag: CK.cold, hint: 'Leave the sealed trolley on the floor scale to latch the receiving gate.' },
    { id: 'ck_receiving_in', at: v3(1218, 6, 312), to: v3(1378, 0, 395), yaw: -Math.PI / 2, checkpoint: 'ck_cp_cold', label: 'Return to the reopened cold store', needFlag: CK.cold, hint: 'Open receiving from the tide-side cold store. The entrance is on the shallow shelf below the resort.' },
  );
  sign('cold_shore_sign', 1166, -2, 242, 'COLD STORE / LOW TIDE', ['A delivery hatch beneath the cliff leads into Bone Appetit. The shallow shelf and pale ramp return to the hotel shore.', 'Receiving has been shut from the inside. Its attendant still needs a crate moved, rather than another delivery form.']);
  sign('cold_task', 1338, 0, 393, 'SEALED TROLLEY', ['The sealed trolley runs east to the round floor scale. Push from its west side. The first weigh-in latches the receiving cage open permanently.', 'You can tug the trolley with Heart On if it gets awkward. The front hatch always returns to the tide shelf.']);
  sign('souse_talk', 1370.3, 0, 394, 'Souse, cold-store attendant', ['We keep our staff chilled and our customers pickled. It used to be the other way round, but the complaints were unbearable.', 'Thank you for bringing the trolley onto the scale. Receiving leads straight up to the kitchen courtyard. The little shelf by the cases holds your gratuity.']);
  b.prop('shopsign', 1379, 3.1, 400, Math.PI, .95, { text: 'RECEIVING / KITCHEN COURT' });
  b.prop('shopsign', 1218, 8.6, 314.7, Math.PI, .8, { text: 'COLD STORE / RECEIVING' });
  // A wrecked luggage ferry occupies a coastal cave. The low route exists before arms.
  floor('wreck_entry', 1324, 312, 1348, 338, 0, 3, 'plank');
  floor('wreck_basin', 1324, 214, 1392, 340, -3, 5, 'ck_cave');
  box('wreck_west_wall', 1323.5, 7, 277, .5, 10, 63, 'rock');
  box('wreck_east_wall', 1392.5, 7, 277, .5, 10, 63, 'rock');
  box('wreck_back_wall', 1358, 7, 213.5, 34, 10, .5, 'rock');
  box('wreck_front_wall', 1358, 7, 340.5, 34, 10, .5, 'rock');
  floor('wreck_ceiling_stern', 1324, 214, 1392, 255, 18, 3, 'ck_cave');
  floor('wreck_ceiling_entry', 1324, 300, 1392, 340, 16, 2, 'ck_cave');
  floor('wreck_ceiling_west', 1324, 255, 1352, 300, 18, 2, 'ck_cave');
  floor('wreck_ceiling_east', 1363, 255, 1392, 300, 18, 2, 'ck_cave');
  floor('wreck_ceiling_vent_tail', 1352, 278, 1363, 300, 18, 2, 'ck_cave');
  floor('wreck_ceiling_vent_head', 1352, 255, 1363, 259, 18, 2, 'ck_cave');
  // Fold through the broken hull; a broad lower basin and walk-out catch missed flights.
  floor('wreck_hull_floor', 1327, 279, 1336, 316, 0, 3, 'plank');
  box('wreck_hull_hood', 1331.5, 2, 301, 4.5, .65, 13, 'plank');
  for (const x of [1327.1, 1335.9]) box('wreck_hull_side_' + x, x, .7, 301, .2, .7, 13, 'iron');
  ramp('wreck_bank_rise', 1331, .04, 280, 1338, 3.58, 274, 5, 'ck_cave');
  floor('wreck_west_bank', 1335, 260, 1350, 274, 3.5, 5, 'ck_cave');
  floor('wreck_vent_landing', 1364, 260, 1383, 277, 4.5, 5, 'plank');
  level.updrafts.push({ id: 'ck_wreck_vent', pos: v3(1357, 1, 267), r: 4.8, height: 12 });
  ramp('wreck_basin_walkout', 1353, -2.95, 287, 1331, .08, 287, 5, 'ck_cave');
  ramp('wreck_stern_rise', 1380, 4.54, 271, 1380, 8.08, 247, 5, 'plank');
  floor('wreck_stern', 1365, 231, 1386, 247, 8, 3, 'plank');
  // The salvage net is a visible cage on the ferry, not a distant abstract switch.
  gate('wreck_net', 1374, 8, 237.5, 10, 4.5, CK.wreck, true);
  for (const z of [232.5, 242.5]) box('wreck_net_side_' + z, 1379, 10.25, z, 5, 2.25, .18, 'iron');
  box('wreck_net_back', 1384, 10.25, 237.5, .2, 2.25, 5, 'iron');
  level.latches.push({ id: 'ck_wreck_towring', pos: v3(1370, 11, 236), flag: 'ck_wreck_ring_pulled', group: CK.wreck });
  pickup('wreck_funny', 1379, 9.1, 238, 'funny');
  pickup('wreck_bow_fragment', 1346, 4.55, 264);
  pickup('wreck_basin_fragment', 1385, -1.9, 281);
  // The far shore hatch is earned by clearing the net; walking back remains possible.
  ramp('wreck_far_walk', 1366, 8.04, 241, 1366, 4.58, 286, 5, 'plank');
  floor('wreck_far_landing', 1362, 286, 1376, 300, 4.5, 5, 'plank');
  level.checkpoints.push({ id: 'ck_cp_wreck', pos: v3(1330, 0, 332), yaw: Math.PI, name: 'Dead Sea Resort / Luggage Ferry Cave' });
  level.doors.push(
    { id: 'ck_wreck_in', at: v3(1172, 0, 251), to: v3(1330, 0, 332), yaw: Math.PI, checkpoint: 'ck_cp_wreck', label: 'Enter the luggage ferry cave' },
    { id: 'ck_wreck_out', at: v3(1330, 0, 335), to: v3(1171, 0, 251), yaw: -Math.PI / 2, checkpoint: 'ck_cp_shore', label: 'Return through the low shore hatch' },
    { id: 'ck_wreck_far_out', at: v3(1373, 4.5, 296), to: v3(1178, 0, 265), yaw: Math.PI / 2, checkpoint: 'ck_cp_shore', label: 'Use the cleared salvage shore hatch', needFlag: CK.wreck, hint: 'Free the net on the ferry stern with its high Heart ring.' },
  );
  // Optional later anatomy shortens the same occupied place. It never locks the first route.
  const drawbar = box('wreck_drawbar_solid', CK_WRECK_GRIP.start.x, .75, CK_WRECK_GRIP.start.z, .825, .16, .19, 'copper');
  drawbar.hidden = true; level.gripTargets.push({ ...CK_WRECK_GRIP, solid: drawbar });
  const towpath = ramp('wreck_towpath', 1343, .04, 318, 1366, 4.58, 294, 4.5, 'plank');
  towpath.on = false; towpath.hidden = true; level.rootWalks.push({ flag: CK.tow, col: towpath });
  pickup('wreck_draw_fragment', 1354.5, 3.35, 306);
  b.prop('shopsign', 1172, 2.6, 250, Math.PI, .85, { text: 'SALVAGE / LOW HATCH' });
  sign('wreck_shore_sign', 1169, 0, 251, 'LUGGAGE FERRY / SALVAGE', ['The ferry was meant to move beds across the bay. Some guests refused to get out first.', 'The low hatch reaches an occupied cave. Its normal route uses your existing shapes, Wing and Heart. Two empty handholds at the first landing are a later short way across.']);
  sign('salvager_talk', 1330.2, 0, 326, 'Wreck salvager', ['I handle shore claims. That lounge chair has listed itself as a passenger and asked for two rooms.', 'My baggage net is snagged around the ferry cage. Fold through the low hull, climb the pale bank, catch the vent across the broken deck, then pull the pink tow-ring at the stern. I can open the far shore hatch when the net is clear.']);
  sign('wreck_haul_sign', 1336, 0, 320, 'TOWPATH / TWO HANDHOLDS', ['The rolled deck can span this basin. With your original arms, stand on the arrow side of the drawbar, take hold with {interact}, then walk along the runners.', 'Release with the same control or another action. A partial draw resets on Continue; a fully pinned deck stays open. The low hull route works without arms.']);
  sign('wreck_vent_sign', 1345, 3.5, 269, 'BROKEN DECK / COAST VENT', ['The far wreck deck is across this gap. Stand, jump toward it and hold {jump} to catch the vent.', 'Miss the rim and the basin ramp returns to the low hull. The high pink ring is on the ferry stern beyond the far landing.']);
  b.prop('shopsign', 1379, 12.6, 233, 0, .85, { text: 'GUEST LUGGAGE / KEEP DRY' });
  for (const [i, x, z, r] of [[0, 1326, 254, 2.3], [1, 1331, 224, 3.5], [2, 1354, 218, 3.8], [3, 1389, 251, 2.7], [4, 1388, 314, 2.8], [5, 1362, 336, 3.5]]) {
    const c = b.cyl(x, 11 + (i % 2) * 2, z, r, 15, 'rock', 'ck_wreck_crag_' + i); c.slab = .2;
  }
  appendCoastHotel(level, b);
  appendCoastGalley(level, b);
  // Retain prefixed collision IDs even for helper-generated props and ramps.
  for (const c of b.cols.slice(begin)) if (!c.id.startsWith('ck_')) c.id = 'ck_' + c.id;
}
