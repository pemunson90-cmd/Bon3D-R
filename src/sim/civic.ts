import type { Builder, Level } from './level';
import { v3 } from './math';

// Civic Afterlife is a compact campaign fit of the Necropolis quays prototype.
// Local x runs from the roof ramps in the west to the bank across the canal.
export const civicPoint = (x: number, y: number, z: number) => v3(155 + x, y, -72 + z);
export const POSTAL_BOARD = v3(57.1, 0.5, -3.6);
const ROOF_ORDER = civicPoint(0.4, 4.2, -14);
const CANAL_ORDER = civicPoint(6, -2, -8);

export const POSTAL_ORDERS = [
  { flag: 'civic_roof', label: 'Recover bridge order', pos: ROOF_ORDER },
  { flag: 'civic_canal', label: 'Recover signal order', pos: CANAL_ORDER },
];

export function civicStatus(flags: ReadonlySet<string>) {
  if (flags.has('civic_permit')) return 'Financial Crypt is open. The parcel hatch links this counter with the residence attic in Dead End.';
  if (flags.has('civic_roof') && flags.has('civic_canal')) return 'Both seals intact. Take the orders to Mabel at the Dead Letter Office.';
  if (flags.has('civic_roof')) return 'Bridge order filed. The signal order is inside the low culvert, under the crossing.';
  if (flags.has('civic_canal')) return 'Signal order filed. Bring the Bone Wing back to the west roof ramp and glide east to Receiving.';
  return 'Bridge order on the receiving roof. Signal order down the canal towpath. Mabel takes both at the Dead Letter Office.';
}

export function appendCivic(level: Level, b: Builder) {
  const floor = (x0: number, z0: number, x1: number, z1: number, y: number, depth: number, mat: string) =>
    b.floor(155 + x0, -72 + z0, 155 + x1, -72 + z1, y, depth, mat);
  const prop = (type: string, x: number, y: number, z: number, yaw = 0, text?: string) =>
    b.prop(type, 155 + x, y, -72 + z, yaw, 1, { text });
  const sign = (id: string, x: number, y: number, z: number, title: string, lines: string[]) => {
    level.signs.push({ id, pos: civicPoint(x, y, z), title, text: lines, yaw: 0 });
    prop('sign', x, y, z, 0, title);
  };
  b.prop('sign', 57.1, 0.5, -4.4, 0, 1, { text: 'NECROPOLIS / NIGHT POST' });
  level.signs.find(s => s.id === 'sign_stationA')!.text.push('Night post to Necropolis boards by the separate postal board at the north end of this platform.');

  floor(-22, -21, 3, 16, 0, 3.2, 'cobble');
  floor(3, 12, 9, 16, 0, 3.2, 'cobble');
  floor(19, -19, 39, 16, 0, 3.2, 'brick');
  for (const [x, name, id] of [[-14, 'Last Stop Central', 'cp_central'], [33, 'Financial Crypt', 'cp_crypt']] as const) {
    floor(x - 4.5, 13, x + 4.5, 17, 0.48, 0.48, 'plank');
    b.ramp(155 + x, 0, -60.8, 155 + x, 0.48, -59, 5, 'plank');
    prop('stationroof', x - 2.35, 0.48, 15.5, Math.PI / 2, name.toUpperCase());
    level.checkpoints.push({ id, name, pos: civicPoint(x + 2, 0.48, 14.5), yaw: Math.PI, needFlag: id === 'cp_crypt' ? 'civic_permit' : 'rail_unlocked' });
  }

  // The missed glide lands in the sorting yard. Its west ramp starts beside the office.
  b.ramp(137, 0, -66, 137, 5.7, -81, 4.5, 'plank');
  floor(-21, -18, -11, -9, 5.7, 5.7, 'plaster2');
  floor(-2, -18, 3, -9, 4.2, 4.2, 'plaster');
  floor(-12, -15.3, -10.7, -12.7, 5.78, 0.12, 'copper');
  prop('shopsign', -16, 3.4, -8.9, 0, 'ROOF DISPATCH');
  prop('shopsign', 0.5, 2.5, -8.9, 0, 'RECEIVING');
  // Three stepped copper sorting hoods distinguish the roof from the bank towers.
  // Solid backs sit beyond the landing and keep the existing roof routes open.
  for (const [x, height] of [[-1.3, 1.4], [.2, 1.9], [1.7, 2.4]]) {
    floor(x - .55, -17.8, x + .55, -17.1, 4.2 + height, height, 'copper');
  }
  prop('shopsign', 3.04, 3.35, -13.1, Math.PI / 2, 'RECEIVING');
  sign('civic_roof', -20.5, 0, 5.2, 'Roof walk', ['The bridge order is across the sorting yard. Take the ramp up, then jump east from the copper lip and hold Jump as you fall with the Bone Wing. The yard below leads back here.']);

  // Steep canal sides surround a low sorting culvert. Standing bodies hit its lintel.
  b.ramp(161, 0, -60, 161, -2, -69, 5.9, 'stone');
  floor(3, -11, 9, 3, -2, 1.2, 'stone');
  floor(3, -11.5, 9.45, -11, 0.6, 3.8, 'brick');
  floor(9, -11, 9.45, -0.88, 0.65, 3.85, 'brick');
  floor(9, 2.88, 9.45, 3, 0.65, 3.85, 'brick');
  // A fall from the span puts the player on the tidal shelf. Steps rejoin the towpath.
  floor(9, -18, 19, 15, -3.22, 0.55, 'stone');
  prop('civic_water', 14, -3.19, -1.5);
  floor(8.9, 3.1, 11.2, 5.4, -2.2, 1.2, 'stone');
  floor(8.5, 5.4, 11.2, 7.7, -1.2, 2.1, 'stone');
  floor(3, -11, 9, -4.5, 0.25, 1.08, 'iron');
  prop('shopsign', 6, 0.17, -4.35, 0, 'SIGNAL POST');
  sign('civic_canal', 7.9, 0, 13.5, 'Canal walk', ['Signal post below. Follow the sloping towpath, then fold into the culvert. Long coats and long legs are both discouraged.']);

  // The only built pedestrian span over the canal is directly visible from Central.
  floor(3, -0.8, 19, 2.8, 0.18, 0.4, 'plank');
  for (const z of [-0.83, 2.83]) floor(9.5, z - 0.06, 18.8, z + 0.06, 0.93, 0.18, 'copper');
  const gate = b.box(166, 2.48, -71, 0.14, 2.3, 1.92, 'gate');
  gate.hidden = true; gate.tag = 'gate';
  level.gates.push({ id: 'civic_crossing', cols: [gate], rule: { flag: 'civic_permit' }, pos: civicPoint(11, 0.18, 1), yaw: 0, w: 3.84, h: 4.6, style: 'bars' });
  sign('civic_bridge', 1.7, 0, 2.6, 'Crypt crossing', ['Crossing and rail signals share one clearance. The night clerk takes bridge and signal orders in the Dead Letter Office.']);
  floor(24, -13, 35, -5, 9, 9, 'tower');
  for (const x of [24.5, 27.5, 31.5, 34.5]) b.cyl(155 + x, 6.9, -75.5, 0.48, 6.9, 'stone');
  floor(23.5, -5, 35.5, -2.8, 7.35, 0.45, 'stone');
  prop('shopsign', 30, 6.84, -2.7, 0, 'FINANCIAL CRYPT');
  for (const [x, z, w, depth, height] of [[22.3, -16.8, 4.4, 4.2, 6], [31.5, -16.7, 8.5, 4.1, 8.6],
    [36.6, -10.5, 4.5, 8, 5.2], [-18.8, -19.5, 6, 2.8, 7.5], [-6.8, -19.3, 3.8, 3, 9.3]]) {
    floor(x - w / 2, z - depth / 2, x + w / 2, z + depth / 2, height, height, 'gothic');
    b.prop('roof', 155 + x, height, -72 + z, 0, 1, { a: w / 2 + 0.15, b: depth / 2 + 0.15 });
    for (const side of [-1, 1]) prop('civic_window', x + side * w * 0.22, height - 2.1, z + depth / 2 + 0.05);
  }
  for (const height of [2.4, 5.8, 8]) for (const z of [-11, -7]) prop('civic_window', 23.95, height, z, -Math.PI / 2);
  prop('civic_clock', -9, 4.6, 0);
  floor(-12.5, -2, -5.5, 2, 4.6, 4.6, 'plaster2');
  prop('shopsign', -9, 3.05, 2.04, 0, 'DEAD LETTER OFFICE');
  for (const [x, z] of [[-16, 9], [-4, 4], [1.8, -4], [21.5, 7], [31.5, 2]]) prop('lamp', x, 0, z);

  level.doors.push(
    { id: 'civic_office_in', at: civicPoint(-9, 0, 2.85), to: v3(460, 0, 354), label: 'Enter Dead Letter Office', yaw: Math.PI, checkpoint: 'cp_dead_letter' },
    { id: 'civic_office_out', at: v3(460, 0, 355.9), to: civicPoint(-9, 0, 4.2), label: 'Return to Civic Afterlife', yaw: 0, checkpoint: 'cp_central' },
  );
  b.floor(452, 340, 468, 357, 0, 1, 'plank');
  b.box(452, 2.9, 348.5, 0.22, 2.9, 8.5, 'plaster2');
  b.box(468, 2.9, 348.5, 0.22, 2.9, 8.5, 'plaster2');
  b.box(460, 2.9, 340, 8, 2.9, 0.22, 'plaster2');
  b.box(460, 2.9, 357, 8, 2.9, 0.22, 'plaster2');
  b.floor(452, 340, 468, 357, 6.12, 0.32, 'plank');
  b.floor(455, 345, 463, 346.4, 1.02, 1.02, 'plank');
  for (const x of [454, 457, 460, 463, 466]) {
    b.box(x, 1.8, 340.8, 1.24, 1.8, 0.56, 'crate');
    b.prop('shopsign', x, 2.6, 341.45, 0, 0.8, { text: ['A-F', 'G-L', 'M-R', 'S-X', 'Y-Z'][Math.round((x - 454) / 3)] });
  }
  level.npcs.push(
    { id: 'mabel', kind: 'zombie', name: 'Mabel', pos: v3(459, 0, 344.8), yaw: 0 },
    { id: 'nell', kind: 'ghost', name: 'Nell', pos: civicPoint(-3.5, 0, 8), yaw: 0.6 },
    { id: 'ledger', kind: 'vampire', name: 'Count Ledger', pos: civicPoint(30, 0, -1.5), yaw: 0 },
  );
  // The old town well and the publican's awning form a second approach to the roof order.
  level.updrafts.push({ id: 'updraft_well_post', pos: v3(41, 0, -4.6), r: 2.65, height: 7 });
  b.floor(36.7, -9.04, 40.2, -6.95, 4.12, 0.22, 'plank');
  b.prop('shopsign', 38.4, 3.72, -6.9, 0, 1, { text: 'ROOF POST' });
  level.signs.push({ id: 'well_dispatch', title: 'Roof post', pos: v3(39.8, 0, -2.65), yaw: 0,
    text: ['See the ledge above the pub? The old well still blows air under it. A Bone Wing can catch that draft and ride the roof post straight to Receiving in Necropolis.'] });
  b.prop('sign', 39.8, 0, -2.65, 0, 1, { text: 'ROOF POST' });
  level.doors.push({ id: 'well_roof_post', at: v3(38.5, 4.12, -7.88), to: civicPoint(0.3, 4.2, -12.2),
    yaw: Math.PI, checkpoint: 'cp_receiving', label: 'Ride the roof post to Necropolis', needCapability: 'glide',
    hint: 'Catch the well draft with the Bone Wing.', marker: 'draft' });
  level.checkpoints.push({ id: 'cp_receiving', pos: civicPoint(0.1, 4.2, -11.9), name: 'Receiving Roof', yaw: Math.PI });

  // Match the window physically and visually at both ends of the night-post run.
  b.prop('shopsign', 465.6, 2.5, 340.9, 0, 1, { text: 'DEAD END PARCELS' });
  b.prop('shopsign', 402.5, 2.65, 338.5, 0, 1, { text: 'NIGHT POST' });
  level.doors.push(
    { id: 'attic_night_post', at: v3(402.5, 0, 342.5), to: v3(465.6, 0, 344), yaw: 0, checkpoint: 'cp_dead_letter',
      label: 'Take the night-post hatch', needFlag: 'civic_permit', hint: 'The city stopped sorting Dead End parcels. The night clerk needs the bridge and signal orders.' },
    { id: 'office_night_post', at: v3(465.6, 0, 342.6), to: v3(402.5, 0, 344.2), yaw: 0, checkpoint: 'cp_attic',
      label: 'Ride the parcel run to Dead End', needFlag: 'civic_permit', hint: 'Return both orders to Mabel to restore the Dead End parcel run.' },
  );
  b.prop('shopsign', 459, 2.9, 344.8, 0, 1, { text: 'NIGHT COLLECTION' });
  level.checkpoints.push({ id: 'cp_dead_letter', pos: v3(460, 0, 353.6), name: 'Dead Letter Office', yaw: Math.PI });
}
