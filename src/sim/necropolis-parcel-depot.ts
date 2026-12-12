import type { Line } from '../data/defs';
import type { ActivityDef } from './expansion-types';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

const PREFIX = 'civic_parcel_depot_';
export const RETURNED_POST_CRATE = PREFIX + 'returned_crate';
const PLATE = PREFIX + 'acceptance_plate';
export const PARCEL_DEPOT_DELIVERED = 'latch:' + PLATE;
export const PARCEL_DISPATCHED = PREFIX + 'low_yard_parcel_delivered';
export const PARCEL_DISPATCH_ACTIVITY_ID = PREFIX + 'dispatch';

const PICKUP = v3(104.9, 0, -130.55);
const PICKUP_SHELF = v3(103.65, 1.17, -130.55);
const ADDRESS_BAY = v3(95.2, 3.3, -141.35);
const SHUTTER_EXIT = v3(84.4, 0, -129.5);
const DELIVERY_MARK = v3(71.95, -3, -90.02);
const DELIVERY_SHELF = v3(71.95, -1.71, -88.72);
const ADDRESS_STAGE = 1;

const DISPATCH: ActivityDef = {
  id: PARCEL_DISPATCH_ACTIVITY_ID,
  name: 'Misaddressed repair parcel',
  zone: 'civic',
  flag: PARCEL_DISPATCHED,
  localFavor: false,
  description: 'Take the parcel upstairs. Compare its Dead End tag with the receiving docket, then bring it down to the Low Unloading Yard.',
  reward: 'The Low Yard bench has its repair parcel. The examiner has cleared it from the returned-post shelf.',
  stages: [
    { pos: PICKUP, radius: 1.25, grounded: true },
    { pos: ADDRESS_BAY, radius: 1.3, grounded: true },
    { pos: DELIVERY_MARK, radius: 1.3, grounded: true },
  ],
};

// Box dimensions and tag colors are shared by the pickup, carry and delivered views.
export const PARCEL_DISPATCH_MODEL = {
  caseSize: [.64, .39, .46],
  caseColor: 0x9a6748,
  strapSize: [.045, .40, .47],
  strapXs: [-.205, .205],
  strapColor: 0x564839,
  tagSize: [.21, .13, .017],
  tagPosition: [0, .045, .231],
  wrongTagColor: 0xb76d5d,
  correctedTagColor: 0xead49b,
} as const;

type DispatchConsider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;

// Call before the generic activity scan, using the same pickup position and prompt radius.
export function parcelDispatchInteract(game: Game, consider: DispatchConsider) {
  if (Math.abs(game.player.pos.y - game.player.r - PICKUP.y) >= 1.2) return;
  const done = game.flags.has(PARCEL_DISPATCHED);
  const carrying = game.activity?.id === DISPATCH.id;
  const ready = game.flags.has(PARCEL_DEPOT_DELIVERED);
  const label = done ? 'Read the cleared dispatch docket'
    : carrying ? 'Check the carry instructions'
    : ready ? 'Take the misaddressed repair parcel' : 'Read the held dispatch docket';
  consider(PICKUP, 1.8, label, 'read', () => {
    if (done) { game.hint('The repair parcel is already at the Low Unloading Yard.'); return; }
    if (carrying) { game.hint(parcelDispatchObjective(game) ?? DISPATCH.description); return; }
    if (!ready) { game.hint('Seat the return crate on its acceptance plate to open the Low Yard shutter first.'); return; }
    if (!game.player.grounded) { game.hint('Put both feet on the floor before lifting the parcel.'); return; }
    game.activity = { id: DISPATCH.id, stage: 1, elapsed: 0 };
    game.sfx('ui_ok');
    game.toast(DISPATCH.description);
  });
}

export function parcelDispatchObjective(game: Game): string | null {
  const run = game.activity;
  if (run?.id !== DISPATCH.id) return null;
  if (run.stage <= ADDRESS_STAGE) return 'Carry the parcel up the gallery ramp and check the middle Receiving bay.';
  return 'Address corrected. Take the west shutter and service ramp to LOW YARD REPAIRS, beyond the hoist.';
}

export function parcelDispatchPose(game: Game, displayedCenter: V3, displayedYaw: number) {
  const run = game.activity;
  if (run?.id === DISPATCH.id && game.deadT <= 0) {
    const upright = game.player.form === 'upright';
    const offset = upright ? .62 : .53;
    return {
      x: displayedCenter.x + Math.sin(displayedYaw) * offset,
      y: displayedCenter.y + (upright ? .61 : .30),
      z: displayedCenter.z + Math.cos(displayedYaw) * offset,
      yaw: displayedYaw,
      sorted: run.stage > ADDRESS_STAGE,
    };
  }
  const done = game.flags.has(PARCEL_DISPATCHED);
  return { ...(done ? DELIVERY_SHELF : PICKUP_SHELF), yaw: done ? 0 : Math.PI / 2, sorted: done };
}

const EXAMINER = {
  id: PREFIX + 'examiner',
  name: 'Returns examiner',
  pos: v3(106, 0, -128.4),
  yaw: 0,
} as const;

const TRAY_HOME = v3(90.5, .6, -135);
const TRAY_DOCK = v3(97.4, .6, -135);

type Deck = readonly [id: string, x0: number, z0: number, x1: number, z1: number, y: number, depth: number, mat: string];
type Grade = readonly [id: string, a: readonly [number, number, number], b: readonly [number, number, number], width: number, mat: string];

// Named slabs and ramps are both the collision and the visible warehouse surfaces.
const DECKS: readonly Deck[] = [
  ['street_apron', 108.75, -119, 116.25, -111, 0, 1.25, 'cobble'],
  ['public_desk', 86, -130, 118, -119, 0, 1.2, 'brick'],
  ['sorting_floor', 86, -145, 118, -130, 0, 1.2, 'stone'],
  ['dispatch_gallery_east', 101, -144.75, 118, -138.5, 3.3, .45, 'plank'],
  ['dispatch_gallery_west', 88.5, -143.75, 101, -139.5, 3.3, .45, 'plank'],
  ['service_turn', 78.6, -132, 86, -127, 0, .7, 'cobble'],
  ['service_walk', 78.6, -127, 83.4, -121, 0, .7, 'cobble'],
  ['yard_landing', 74, -111, 83.4, -105.5, -3, 1.05, 'stone'],
  ['roof_west', 85.8, -145.2, 102, -118.8, 7.4, .38, 'iron'],
  ['roof_east', 102, -145.2, 118.2, -118.8, 7.4, .38, 'iron'],
];
const GRADES: readonly Grade[] = [
  ['gallery_ramp', [114.9, 0, -125.5], [114.9, 3.3, -138.5], 3.6, 'plank'],
  ['service_ramp', [81, 0, -121], [81, -3, -111], 4.8, 'stone'],
];

export function parcelDepotZone(p: V3): 'civic' | null {
  return p.x >= 73.8 && p.x <= 118.2 && p.z >= -145.3 && p.z <= -110.95
    && p.y >= -5.5 && p.y <= 9.5 ? 'civic' : null;
}

export function parcelDepotLines(id: string, flags: ReadonlySet<string>): Line[] | null {
  if (id !== EXAMINER.id) return null;
  const who = EXAMINER.name;
  if (flags.has(PARCEL_DISPATCHED)) return [
    { who, text: 'Low Yard has its spare tray latch. I struck Dead End off the docket. The runners still have the west shutter and the public door.' },
  ];
  return flags.has(PARCEL_DEPOT_DELIVERED) ? [
    { who, text: 'The return crate is seated and the west shutter is open. There is a small parcel on the outgoing shelf with a Dead End tag and a Receiving docket. Take it upstairs and check the middle bay before you send it anywhere.' },
  ] : [
    { who, text: 'Outgoing parcels go upstairs. Returns stay down here until we know whose handwriting was responsible.' },
    { who, text: 'That crate is stuck at the far end of the rails. Stand at the brass mark beyond its plate and use {ability} to call it through. A full plate releases the low-yard shutter.' },
  ];
}

// The generic plate saves the outcome. Keep the delivered crate on its dock after pulls and restores.
export function settleParcelDepot(game: Game) {
  if (!game.flags.has(PARCEL_DEPOT_DELIVERED)) return;
  const tray = game.blocks.find(block => block.def.id === RETURNED_POST_CRATE);
  if (!tray) return;
  Object.assign(tray.col.c, TRAY_DOCK);
  tray.pullT = 0;
}

export function appendNecropolisParcelDepot(level: Level, b: Builder) {
  level.activities.push(DISPATCH);
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, PREFIX + id);
  const sign = (id: string, pos: V3, yaw: number, title: string, text: string[]) => {
    level.signs.push({ id: PREFIX + id, pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, .9, { text: title });
  };

  for (const [id, x0, z0, x1, z1, y, depth, mat] of DECKS) {
    b.floor(x0, z0, x1, z1, y, depth, mat).id = PREFIX + id;
  }
  for (const [id, a, end, width, mat] of GRADES) {
    b.ramp(...a, ...end, width, mat).id = PREFIX + id;
    if (id !== 'service_ramp') continue;
    for (const side of [-1, 1]) {
      const inset = side * (width / 2 - .09);
      b.ramp(a[0] + inset, a[1] + .78, a[2], end[0] + inset, end[1] + .78, end[2], .18, 'iron', .78)
        .id = PREFIX + 'service_rail_' + side;
    }
  }

  // The front door is open. The west shutter fronts a physically separate service descent.
  box('front_wall_west', 97.25, 3.52, -119, 11.25, 3.52, .22, 'brick');
  box('front_wall_east', 116.25, 3.52, -119, 1.75, 3.52, .22, 'brick');
  box('front_lintel', 111.5, 5.35, -119, 3, 1.73, .22, 'plaster2');
  box('east_wall', 118, 3.52, -132, .24, 3.52, 13, 'brick');
  box('rear_wall', 102, 3.52, -145, 16, 3.52, .24, 'brick');
  box('west_wall_north', 86, 3.52, -138.475, .24, 3.52, 6.525, 'brick');
  box('west_wall_south', 86, 3.52, -123.025, .24, 3.52, 4.025, 'brick');
  box('shutter_lintel', 86, 5.37, -129.5, .24, 1.67, 2.45, 'brick');
  const shutter = box('service_shutter', 86, 1.85, -129.5, .16, 1.85, 2.45, 'gate');
  shutter.hidden = true;
  shutter.tag = 'gate';
  level.gates.push({
    id: shutter.id, cols: [shutter], pos: v3(86, 0, -129.5), yaw: 0,
    w: 4.9, h: 3.7, style: 'bars', rule: { flag: PARCEL_DEPOT_DELIVERED },
  });

  box('landing_outer_rail', 74.1, -2.56, -110.05, .1, .44, .95, 'iron');
  box('landing_north_rail', 76.25, -2.56, -110.9, 2.15, .44, .1, 'iron');
  box('landing_south_rail', 78.7, -2.56, -105.6, 4.6, .44, .1, 'iron');
  box('service_turn_rail', 82.3, .44, -131.9, 3.6, .44, .1, 'iron');
  box('service_walk_rail', 78.7, .44, -126.5, .1, .44, 5.5, 'iron');
  box('gallery_rail_west', 94.75, 3.73, -139.6, 6.15, .43, .1, 'copper');
  box('gallery_rail_east', 107, 3.73, -138.6, 6, .43, .1, 'copper');
  for (const x of [89, 96.6, 103.2, 111.3]) {
    box('gallery_leg_' + x, x, 1.43, -143.15, .23, 1.43, .23, 'iron');
  }

  // Retain a clear way around the desk and beneath the gallery to the acceptance floor.
  box('inspection_desk', 105.7, .65, -126.8, 1.9, .65, .58, 'plank');
  box('inspection_ticket_tray', 106.35, 1.34, -126.8, .43, .06, .36, 'copper');
  b.cyl(EXAMINER.pos.x, 1.7, EXAMINER.pos.z, .43, 1.7, 'stone', PREFIX + 'examiner_solid').hidden = true;
  level.npcs.push({ ...EXAMINER, kind: 'ghost' });

  const returnedCrate = box('returned_crate', TRAY_HOME.x, TRAY_HOME.y, TRAY_HOME.z, .6, .6, .6, 'block');
  returnedCrate.tag = 'block';
  returnedCrate.hidden = true;
  level.blocks.push({
    id: RETURNED_POST_CRATE, col: returnedCrate, caged: true,
    home: { ...TRAY_HOME }, min: { ...TRAY_HOME }, max: { ...TRAY_DOCK },
  });
  level.plates.push({ id: PLATE, pos: v3(TRAY_DOCK.x, 0, TRAY_DOCK.z), r: .46 });
  for (const z of [-136.47, -133.53]) {
    box('cage_bar_' + z, 94, .97, z, 4.68, .11, .08, 'iron');
    for (const x of [89.42, 92.33, 96.2, 98.58]) {
      box('cage_post_' + x + '_' + z, x, .58, z, .085, .58, .085, 'iron');
    }
  }
  for (const x of [89.42, 98.58]) box('cage_end_' + x, x, .97, -135, .085, .11, 1.47, 'iron');
  for (const z of [-135.43, -134.57]) box('crate_runner_' + z, 93.9, .028, z, 4.45, .028, .06, 'copper');
  box('call_mark', 99.95, .03, -135, .48, .03, .64, 'copper');
  box('call_mark_inlay', 99.95, .066, -135, .08, .009, .52, 'iron');

  // The overhead sorting bays identify the destinations that use this depot.
  for (const [x, title] of [[90.5, 'DEAD END'], [95.2, 'RECEIVING'], [100, 'TIMBER BANK']] as const) {
    box('bay_sill_' + x, x, 3.64, -142.65, 1.35, .34, .7, 'plank');
    box('bay_divider_' + x, x - 1.4, 4.04, -142.72, .1, .74, .65, 'brick');
    b.prop('shopsign', x, 4.76, -143.25, 0, .72, { text: title });
  }
  for (const [x, y, z] of [
    [110, 0, -114], [114.9, 0, -121], [102, 0, -124], [100.9, 0, -136.7],
    [88.25, 0, -128], [113.3, 3.3, -142.9], [89.2, 3.3, -140.4], [82.2, 0, -124.2],
  ]) b.prop('lamp', x, y, z);

  b.prop('shopsign', 111.5, 4.5, -118.7, 0, 1.1, { text: 'RETURNED POST' });
  sign('street_notice', v3(110.15, 0, -112.2), 0, 'RETURNED POST', [
    'Parcels without a delivery address come here. The public counter is straight ahead. Clerks sort the next dispatch in the gallery above.',
  ]);
  sign('traction_notice', v3(100.9, 0, -133.8), Math.PI / 2, 'CALL THE RETURN CRATE', [
    'Use {ability} from the brass mark to draw the crate along its rails. The acceptance plate takes the weight and releases the service shutter.',
  ]);
  sign('yard_notice', v3(75.1, -3, -106.5), 0, 'LOW-YARD SERVICE RAMP', [
    'This ramp runs back to Returned Post. If the shutter is closed, use the carts’ east ramp to reach the public street.',
  ]);
  sign('gallery_notice', v3(110.2, 3.3, -142.5), 0, 'NEXT DISPATCH', [
    'Dead End takes the attic sacks first. The middle shelves go to Receiving. Leave room in the timber bay for clean returns.',
  ]);

  // Physical shelves identify the parcel at either end. Neither lies in the walking line.
  box('outgoing_parcel_shelf', PICKUP_SHELF.x, .48, PICKUP_SHELF.z, .56, .48, .55, 'plank');
  b.prop('shopsign', PICKUP_SHELF.x - .18, 1.45, PICKUP_SHELF.z + .6, Math.PI / 2, .63, { text: 'OUTGOING / CHECK ADDRESS' });
  box('low_yard_parcel_bench', DELIVERY_SHELF.x, -2.51, DELIVERY_SHELF.z, .92, .49, .69, 'plank');
  box('low_yard_tray_lip', DELIVERY_SHELF.x, -1.965, DELIVERY_SHELF.z, .83, .055, .5, 'copper');
  b.prop('shopsign', DELIVERY_SHELF.x, -.82, DELIVERY_SHELF.z - .55, Math.PI, .8, { text: 'LOW YARD REPAIRS' });
  for (const [id, point] of [['gallery', ADDRESS_BAY], ['service', SHUTTER_EXIT], ['delivery', DELIVERY_MARK]] as const) {
    box('dispatch_mark_' + id, point.x, point.y + .013, point.z, .68, .013, .055, 'copper');
  }
  sign('address_docket', v3(94.2, 3.3, -141.42), Math.PI, 'RECEIVING / REPAIR DOCKET', [
    'Spare tray latch. Low Unloading Yard repair bench, beyond the hoist. Cross out Dead End on the parcel and use the west service ramp.',
  ]);
  sign('low_yard_docket', v3(73, -3, -89.8), Math.PI, 'LOW YARD REPAIRS', [
    'Tray fittings and spare latches go on this bench. The depot is up the service ramp. The public cart ramp goes to the sorting street.',
  ]);

  level.checkpoints.push({
    id: PREFIX + 'public_cp', name: 'Necropolis / Returned Post', pos: v3(111.1, 0, -122.8), yaw: Math.PI,
  });
  level.collectibles.push({
    id: PREFIX + 'undeliverable', type: 'funny', pos: v3(90.5, 4.25, -142.45), zone: 'civic', optional: true,
  });
}
