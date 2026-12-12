import type { Collider } from './colliders';
import type { GripTarget } from './grip';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

export const RECEIVING_BRIDGE_OPEN = 'civic_receiving_bridge_open';
export const RECEIVING_FOREST_VISTA = {
  approach: v3(155.6, 4.2, -80.65),
  bank: v3(177.5, .04, -82.5), // Existing Crypt end of the grown quay walk.
};
export const RECEIVING_DRAWBAR: GripTarget = {
  id: 'civic_receiving_drawbar',
  label: 'Take the dispatch bridge drawbar',
  start: v3(118, 5.7, -100.7),
  axis: v3(1, 0, 0),
  length: 4,
  flag: RECEIVING_BRIDGE_OPEN,
  reward: 'The sorting bridge is pinned level. The gallery and Roof Dispatch now meet.',
};

type Plan = readonly [id: string, x0: number, z0: number, x1: number, z1: number, y: number, thick: number, mat: string];
type Grade = readonly [id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, width: number, mat: string];

// Abutting deck edges are the actual thresholds. The batcher draws these same colliders.
const decks: readonly Plan[] = [
  ['north_entry', 150.35, -103, 153.15, -93, 0, 1.4, 'cobble'],
  ['receiving_apron', 123, -111, 153.15, -103, 0, 2, 'cobble'],
  ['bridge_catch', 123, -103, 149, -94, 0, 2, 'brick'],
  ['sorting_street', 105, -111, 123, -101, 0, 2, 'cobble'],
  ['loading_court', 84, -112, 105, -94, 0, 2, 'cobble'],
  ['front_walk', 95, -94, 105, -63, 0, 2, 'cobble'],
  ['cart_yard', 73, -70, 95, -63, 0, 2, 'brick'],
  ['low_north_landing', 66, -109, 74, -95, -3, 2.2, 'stone'],
  ['low_repair_yard', 66, -95, 81, -76, -3, 2.2, 'stone'],
  ['lower_ramp_catch', 73, -76, 83, -70, -3, 2.2, 'stone'],
  ['repair_hall', 105, -94, 123, -74, 0, 2, 'stone'],
  ['work_gallery', 117, -84, 123, -75, 3.2, .42, 'plank'],
  ['drawbar_gallery', 112, -105, 129, -97, 5.7, .55, 'plank'],
  ['dispatch_elbow', 136, -103, 144, -98, 5.7, .55, 'plank'],
  ['dispatch_approach', 140, -98, 144, -90, 5.7, .55, 'cobble'],
  // Ties into the south edge of Receiving. The east root landing and west Wing approach stay open.
  ['forest_vista', 153.4, -81, 157.8, -75.5, 4.2, .55, 'plank'],
];

const grades: readonly Grade[] = [
  ['cart_ramp_down', 84, 0, -102, 74, -3, -102, 5.5, 'stone'],
  ['cart_ramp_up', 77.5, -3, -82, 77.5, 0, -70, 5, 'stone'],
  ['hall_ramp', 105.8, 0, -79.5, 117, 3.2, -79.5, 4, 'plank'],
  ['gallery_ramp', 119, 3.2, -84, 119, 5.7, -97, 3.6, 'plank'],
];

const bridgeDecks: readonly Plan[] = [
  ['bridge_deck', 129, -103, 136, -98, 5.7, .55, 'plank'],
  ['bridge_north_rail', 129, -103, 136, -102.8, 6.55, .86, 'copper'],
  ['bridge_south_rail', 129, -98.2, 136, -98, 6.55, .86, 'copper'],
];

export function receivingDistrictZone(p: V3): 'civic' | null {
  return p.x >= 65 && p.x <= 153.15 && p.z >= -113 && p.z <= -62.8
    && p.y >= -6 && p.y <= 7.8 ? 'civic' : null;
}

export function appendNecropolisReceivingDistrict(level: Level, b: Builder) {
  const name = (id: string) => 'civic_receiving_' + id;
  const floor = ([id, x0, z0, x1, z1, y, thick, mat]: Plan): Collider => {
    const collider = b.floor(x0, z0, x1, z1, y, thick, mat);
    collider.id = name(id);
    return collider;
  };
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, name(id));
  const sign = (id: string, pos: V3, yaw: number, title: string, text: string[]) => {
    level.signs.push({ id: name(id), pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, .9, { text: title });
  };

  for (const deck of decks) floor(deck);
  for (const [id, x0, y0, z0, x1, y1, z1, width, mat] of grades) {
    const grade = b.ramp(x0, y0, z0, x1, y1, z1, width, mat);
    grade.id = name(id);
  }

  // Low masonry keeps the unloading corners readable. Both cart ramps stay open.
  box('court_north_wall', 96, .65, -112, 12, .65, .22, 'brick');
  box('low_quay_wall', 66, -2.15, -93.5, .2, .85, 15.5, 'brick');
  box('low_headwall', 70, -2.15, -109, 4, .85, .2, 'brick');
  box('cart_yard_wall', 84, .65, -63, 11, .65, .2, 'brick');
  box('street_east_wall', 138, .7, -111, 15, .7, .2, 'brick');
  box('vista_end_rail', 155.6, 4.65, -75.62, 2.2, .45, .12, 'copper');
  for (const x of [153.52, 157.68]) {
    box('vista_side_rail_' + x, x, 4.65, -78.25, .12, .45, 2.75, 'copper');
  }
  box('dispatch_outer_rail', 143.88, 6.13, -94.4, .12, .43, 3.6, 'copper');
  box('gallery_north_rail', 120.5, 6.13, -104.88, 8.5, .43, .12, 'copper');
  box('gallery_west_rail', 112.12, 6.13, -101, .12, .43, 4, 'copper');
  box('gallery_south_rail_west', 114.55, 6.13, -97.12, 2.55, .43, .12, 'copper');
  box('gallery_south_rail_east', 125, 6.13, -97.12, 4, .43, .12, 'copper');
  for (const x of [127.7, 137.25]) {
    for (const z of [-102.55, -98.45]) {
      box('bridge_pier_' + x + '_' + z, x, 2.575, z, .36, 2.575, .36, 'brick');
    }
  }

  // A real walk-through door in the west wall. The central roof slot clears the upper cart ramp.
  box('hall_west_north', 105.05, 2.85, -92, .21, 2.85, 2, 'brick');
  box('hall_west_south', 105.05, 2.85, -79.5, .21, 2.85, 5.5, 'brick');
  box('hall_door_lintel', 105.05, 4.8, -87, .21, .9, 3, 'brick');
  box('hall_south', 114, 3.15, -74.12, 9, 3.15, .12, 'brick');
  box('hall_east', 122.88, 3.15, -84, .12, 3.15, 10, 'brick');
  box('hall_north_foot', 114, 1.35, -93.88, 9, 1.35, .12, 'brick');
  for (const x of [105.4, 113.4, 121.3]) {
    box('hall_column_' + x, x, 2.7, -93.5, .26, 2.7, .26, 'brick');
  }
  floor(['hall_roof_west', 105, -94, 114, -74, 5.9, .38, 'iron']);
  floor(['hall_roof_east', 121.05, -94, 123, -74, 6.45, .38, 'iron']);
  floor(['hall_roof_south', 114, -82, 121.05, -74, 6.45, .38, 'iron']);
  // The fittings leave a full route between doorway, ramp and bench.
  box('repair_bench', 112.5, .62, -91.25, 2.6, .62, .76, 'plank');
  box('duplicate_tray_1', 111.2, 1.38, -91.3, .58, .14, .55, 'copper');
  box('duplicate_tray_2', 113.55, 1.38, -91.3, .72, .14, .53, 'copper');
  for (const x of [110.5, 113.5, 116.5, 119.5]) {
    box('parts_rack_' + x, x, .66, -76.3, 1.15, .66, .65, 'plank');
  }
  box('low_hoist_foot', 69, -1.1, -92, .38, 1.9, .38, 'iron');
  box('low_hoist_head', 71.5, .78, -92, 2.75, .19, .25, 'iron');
  box('low_loading_bench', 68.8, -2.45, -87.8, 1.15, .55, 1.45, 'plank');

  const drawbar = RECEIVING_DRAWBAR;
  const solid = box('drawbar_solid', drawbar.start.x, drawbar.start.y + .44, drawbar.start.z, .23, .44, .73, 'iron');
  solid.hidden = true;
  solid.noCam = true;
  level.gripTargets.push({ ...drawbar, solid });
  for (const z of [-101.3, -100.1]) {
    box('drawbar_runner_' + z, 120, 5.75, z, 2.65, .05, .06, 'iron');
    box('drawbar_stop_' + z, 122.66, 5.82, z, .095, .12, .14, 'copper');
  }
  for (const spec of bridgeDecks) {
    const col = floor(spec);
    col.on = false;
    col.hidden = true;
    level.rootWalks.push({ flag: RECEIVING_BRIDGE_OPEN, col });
  }

  for (const [x, y, z] of [
    [151, 0, -63], [151, 0, -101], [129, 0, -109], [109, 0, -109],
    [87, 0, -108], [68, -3, -100], [69.5, -3, -84], [87, 0, -65],
    [102.8, 0, -91], [107, 0, -91], [120.8, 3.2, -81.7], [113.3, 5.7, -103],
    [143.2, 5.7, -96.8],
  ]) b.prop('lamp', x, y, z);
  b.prop('shopsign', 103.9, 3.5, -87, -Math.PI / 2, .95, { text: 'RECEIVING / TRAY REPAIR' });
  b.prop('shopsign', 156.9, 5.25, -77.1, Math.PI / 2, .75, { text: 'TIMBER BANK' });

  sign('central_directory', v3(150.1, 0, -64), 0, 'RECEIVING STORES', [
    'Keep left of Receiving and go through the north opening. The cart street leads to the tray repair hall and low unloading yard.',
  ]);
  sign('street_directory', v3(144, 0, -107.5), Math.PI / 2, 'CENTRAL / TRAY REPAIR', [
    'Central is east around the corner. The repair hall is west across the yard. Empty trays come up from the lower dock by the cart ramps.',
  ]);
  sign('low_dock', v3(70.2, -3, -83.5), 0, 'LOW UNLOADING YARD', [
    'The bent trays go on the bench. The south cart ramp climbs to the public lane, and the north ramp returns to the loading court.',
  ]);
  sign('hall', v3(106.8, 0, -87), -Math.PI / 2, 'TRAY REPAIR', [
    'Bent trays come down from Dispatch. Repaired ones go up the inside ramp to the sorting gallery.',
    'The old footbridge needs both hands to seat its drawbar. The public cart street stays open.',
  ]);
  sign('gallery', v3(115, 5.7, -103.3), 0, 'DISPATCH BRIDGE', [
    'Stand on the painted side of the runners and use both handholds. Pull toward the dispatch roof until the bridge seats.',
    'If your arms are still in Mourning Wood, go down through the repair hall. The cart street takes you back to Central.',
  ]);
  sign('roof_return', v3(142.9, 5.7, -91.7), 0, 'RECEIVING STORES / GALLERY', [
    'The north walkway leads to the sorting bridge. Until the hands in Tray Repair pin its span, use the old freight grade or return by Central.',
  ]);
  const vista = RECEIVING_FOREST_VISTA;
  const bankYaw = Math.atan2(vista.bank.x - vista.approach.x, vista.bank.z - vista.approach.z);
  sign('forest', v3(154.25, vista.approach.y, -77.15), bankYaw, 'VIEW TO THE TIMBER BANK', [
    'Look east beyond the low bank for two crossed trunks. They stand over the skid road in Mourning Wood. Empty timber cars return there from the bank after the grading run. The forest crown seed grows the crossing into Receiving beside this balcony.',
    'To reach Mourning Wood before that crossing grows, go by the Financial Crypt and take the timber run.',
  ]);
  level.checkpoints.push(
    { id: name('court_cp'), name: 'Necropolis / Receiving Court', pos: v3(98.5, 0, -101.5), yaw: Math.PI },
    { id: name('gallery_cp'), name: 'Necropolis / Sorting Gallery', pos: v3(115.5, 5.7, -99.4), yaw: Math.PI / 2 },
  );
  level.collectibles.push({
    id: name('low_dock_fragment'), zone: 'civic', type: 'fragment', pos: v3(69.1, -1.5, -87.8), optional: true,
  });
}
