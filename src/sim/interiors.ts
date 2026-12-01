import { makeBox, makeCyl } from './colliders';
import type { Level } from './level';
import { v3 } from './math';

export function appendInteriors(level: Level): void {
  let next = 0;
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) => {
    level.colliders.push(makeBox(`interior_${next++}`, x, y, z, hx, hy, hz, mat));
  };
  const slab = (x0: number, z0: number, x1: number, z1: number, top: number, depth: number, mat: string) => {
    box((x0 + x1) / 2, top - depth / 2, (z0 + z1) / 2, (x1 - x0) / 2, depth / 2, (z1 - z0) / 2, mat);
  };
  const drum = (x: number, z: number, top: number, radius: number, height: number, mat: string) => {
    level.colliders.push(makeCyl(`interior_${next++}`, x, top - height / 2, z, radius, height / 2, mat));
  };
  const prop = (type: string, x: number, y: number, z: number, yaw = 0, text?: string) => {
    level.props.push({ type, x, y, z, yaw, s: 1, text });
  };
  const sign = (id: string, x: number, y: number, z: number, yaw: number, title: string, text: string[]) => {
    level.signs.push({ id, pos: v3(x, y, z), yaw, title, text });
    prop('sign', x, y, z, yaw, title);
  };
  const guide = (id: string, kind: string, name: string, x: number, z: number, yaw: number) => {
    level.npcs.push({ id, kind, name, pos: v3(x, 0, z), yaw });
    const body = makeCyl('npc_' + id, x, 0.9, z, 0.46, 0.9, 'stone');
    body.hidden = true;
    body.noCam = true;
    level.colliders.push(body);
  };
  const wallFurnishings = (room: string, center: number, trimY: number, windowY: number) => {
    for (const side of [-1, 1]) {
      const x = center + side * 9.72;
      const yaw = -side * Math.PI / 2;
      for (const z of [342, 351]) {
        prop(room + '_trim', x, trimY, z, yaw);
        prop(room + '_window', x, windowY, z, yaw);
      }
    }
  };
  const shell = (x: number, south: number, height: number, wall: string) => {
    box(x - 10, height / 2, (338 + south) / 2, 0.28, height / 2, (south - 338) / 2 + 0.25, wall);
    box(x + 10, height / 2, (338 + south) / 2, 0.28, height / 2, (south - 338) / 2 + 0.25, wall);
    box(x, height / 2, 338, 10, height / 2, 0.28, wall);
    box(x, height / 2, south, 10, height / 2, 0.28, wall);
    slab(x - 10.25, 337.75, x + 10.25, south + 0.25, height + 0.4, 0.4, 'plank');
  };

  // Stiff Upper Lip. The bar separates the public room from the stockroom.
  slab(339.75, 338, 360.25, 347.5, 0, 0.6, 'cobble');
  slab(339.75, 347.5, 360.25, 356, 0, 0.6, 'plank');
  shell(350, 356, 5.6, 'gothic');
  box(341.35, 1.1, 347.5, 1.35, 1.1, 0.7, 'plank');
  box(349.7, 1.1, 347.5, 4.3, 1.1, 0.7, 'plank');
  box(358.6, 1.1, 347.5, 1.4, 1.1, 0.7, 'plank');
  box(344.05, 1.72, 347.5, 1.35, 0.57, 0.78, 'iron');
  slab(345.4, 346.65, 354, 348.35, 2.31, 0.17, 'plank');
  for (const x of [346.6, 348.1, 349.6, 351.1, 352.6]) {
    drum(x, 349.3, 0.59, 0.14, 0.59, 'iron');
    drum(x, 349.3, 0.75, 0.32, 0.16, 'plank');
  }
  for (const [x, z] of [[343.1, 354.1], [354.1, 352.4]]) {
    drum(x, z, 0.87, 0.19, 0.87, 'plank');
    drum(x, z, 1.04, 0.85, 0.17, 'plank');
  }
  slab(345.7, 339.25, 351.5, 341, 1.1, 1.1, 'iron');
  slab(345.65, 339.2, 351.55, 341.03, 1.23, 0.14, 'copper');
  for (const [x, z] of [[341.3, 341.4], [342.5, 340.3], [355.5, 343.45], [358.7, 343.2]]) {
    drum(x, z, 1.35, 0.53, 1.35, 'plank');
    drum(x, z, 1.39, 0.55, 0.04, 'iron');
  }
  prop('torch', 341, 0, 351.2);
  prop('torch', 359, 0, 353.25);
  prop('torch', 352.8, 0, 339.2);
  prop('shopsign', 349.7, 3.2, 347.82, 0, 'STIFF UPPER LIP');
  // Wall trim and stockroom bottle racks adapted from the preserved interiors candidate.
  wallFurnishings('pub', 350, 3.28, 4.54);
  prop('pub_bottle_shelf', 348.7, 3.28, 338.28);
  guide('tapster', 'zombie', 'Tapster', 341.4, 354.8, Math.PI / 2);
  sign('pub_shift_note', 342.2, 0, 350.55, 0.2, 'Shift card', [
    'Barb needs a stock count. Clock in by the bar, roll through the service hatch, and check the two stock marks.',
    'Regular staff use the door. Management has a lower opinion of temps.',
  ]);
  sign('pub_loading_note', 358.8, 0, 340.35, 0, 'Loading hatch', [
    'The loading hatch goes straight to the alley. It stays bolted until you finish the count.',
  ]);
  const pubSpawn = v3(350, 0, 353.4);
  level.checkpoints.push({ id: 'cp_pub', pos: pubSpawn, yaw: Math.PI, name: 'Stiff Upper Lip' });
  level.doors.push(
    { id: 'open_pub', label: 'Enter the Stiff Upper Lip', at: v3(40.5, 0, -8.6), to: pubSpawn, yaw: Math.PI, checkpoint: 'cp_pub' },
    { id: 'leave_pub', label: 'Return to Dead End', at: v3(350, 0, 355.4), to: v3(40.5, 0, -6.9), yaw: 0, checkpoint: 'cp_town' },
    { id: 'pub_loading', label: 'Take the loading hatch', at: v3(357.2, 0, 338.8), to: v3(43.5, 0, -11.5), yaw: 0, checkpoint: 'cp_town', needFlag: 'pub_shift_done', hint: 'Finish the stock count to open the hatch.' },
  );
  level.activities.push({
    id: 'pub_shift', name: 'A Short Shift', zone: 'pub', flag: 'pub_shift_done',
    description: 'Fold up, roll through the service hatch, and check the stock markers in order.',
    reward: 'The loading hatch is open. Stock counted, ribs topped up.',
    seconds: 24,
    stages: [
      { pos: v3(344, 0, 351), radius: 1.1, form: 'torso' },
      { pos: v3(344.05, 0, 347.5), radius: 0.62, form: 'torso' },
      { pos: v3(349.4, 0, 342.7), radius: 1, form: 'torso' },
      { pos: v3(356.9, 0, 340.2), radius: 1, form: 'torso' },
    ],
  });

  // Quiet residence. Shelves carry the player up to a catwalk between two lofts.
  slab(399.75, 338, 420.25, 357, 0, 0.6, 'plank');
  shell(410, 357, 7.25, 'tower');
  slab(404.8, 347.8, 408.7, 350.1, 0.8, 0.8, 'crate');
  slab(404.8, 344.5, 408.7, 347.8, 1.9, 1.9, 'crate');
  slab(408.7, 341.5, 413.6, 347.1, 3, 0.31, 'plank');
  slab(413.6, 343.4, 415.6, 345.7, 3, 0.29, 'iron');
  slab(415.6, 341.8, 419.72, 347.5, 3, 0.31, 'plank');
  slab(416.95, 341.45, 419.72, 341.8, 5.35, 5.35, 'plank');
  slab(408.8, 341.65, 410.5, 342.2, 4.85, 1.85, 'crate');
  slab(412.7, 341.65, 413.55, 343.05, 3.9, 0.9, 'crate');
  slab(416.25, 345.95, 417.65, 347.2, 4.3, 1.3, 'crate');
  slab(418.2, 346.35, 419.4, 347.3, 3.85, 0.85, 'crate');
  for (const [x, z] of [[401.8, 340.3], [403.1, 340.2], [418.4, 350.2], [417.2, 351.7]]) {
    slab(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 1.1, 1.1, 'crate');
  }
  for (const [x, z] of [[409, 342], [413, 342], [416.4, 346.65], [419, 346.65]]) box(x, 1.35, z, 0.16, 1.35, 0.16, 'plank');
  box(417, 0.54, 353.8, 1.6, 0.07, 0.55, 'plank');
  box(415.65, 0.25, 353.8, 0.13, 0.25, 0.5, 'plank');
  box(418.35, 0.25, 353.8, 0.13, 0.25, 0.5, 'plank');
  prop('lamp', 401.05, 0, 352.7);
  prop('lamp', 419.1, 3, 344.8);
  prop('lamp', 411.3, 0, 339.2);
  prop('shopsign', 407, 3.2, 344.8, 0, 'MIND THE SHELVES');
  wallFurnishings('attic', 410, 4.2, 5.53);
  prop('attic_bedding', 417, 0.61, 353.8);
  guide('lodger', 'ghost', 'The Lodger', 414.8, 355, -Math.PI / 2);
  sign('attic_manifest', 404.65, 0, 352.05, 0.4, 'Attic inventory', [
    'Every crate has a list. Every list is on a different shelf. The owner regards stairs as an admission of defeat.',
    'Bring your legs. Follow the checks up the shelves and across the loft.',
  ]);
  sign('attic_landing_note', 417.2, 3, 342.45, Math.PI / 4, 'Parcel chute', [
    'The parcel chute drops you beside the residence. The latch opens when all the shelves are signed off.',
  ]);
  const atticSpawn = v3(410, 0, 354.2);
  level.checkpoints.push({ id: 'cp_attic', pos: atticSpawn, yaw: Math.PI, name: 'The Residence Attic' });
  level.doors.push(
    { id: 'open_attic', label: 'Enter the residence', at: v3(32.6, 0, 9.1), to: atticSpawn, yaw: Math.PI, checkpoint: 'cp_attic' },
    { id: 'leave_attic', label: 'Return to Dead End', at: v3(410, 0, 355.9), to: v3(32.6, 0, 7.9), yaw: 0, checkpoint: 'cp_town' },
    { id: 'attic_chute', label: 'Ride the parcel chute', at: v3(418.5, 3, 342.4), to: v3(35.7, 0, 11.7), yaw: Math.PI / 2, checkpoint: 'cp_town', needFlag: 'attic_inventory_done', hint: 'Sign off the inventory to open the chute.' },
  );
  level.activities.push({
    id: 'attic_inventory', name: 'High Shelf Inventory', zone: 'attic', flag: 'attic_inventory_done',
    description: 'Jump to the marked shelves, then cross the catwalk on your legs.',
    reward: 'The parcel chute is open. Inventory complete, ribs topped up.',
    needCapability: 'stand',
    stages: [
      { pos: v3(406.5, 0, 351.6), radius: 1.1, form: 'upright' },
      { pos: v3(406.7, 0.8, 348.9), radius: 0.9, form: 'upright' },
      { pos: v3(407.3, 1.9, 346), radius: 0.94, form: 'upright' },
      { pos: v3(412, 3, 344.55), radius: 0.94, form: 'upright' },
      { pos: v3(417, 3, 344.55), radius: 0.94, form: 'upright' },
    ],
  });
}
