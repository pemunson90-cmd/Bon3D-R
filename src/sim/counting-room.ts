import { appendCryptGalleryLobbyWall } from './crypt-book-gallery';
import type { Builder, Level } from './level';
import { v3 } from './math';
import { CITY_WALK } from './tributary';
import { appendQuayStair } from './quay-stair';

export const TROLLEY = 'crypt_book_trolley';
const SCALE = 'crypt_book_scale';
export const DOCKED = 'latch:' + SCALE;
export const DOCK = v3(498, 0.6, 346);
const lobby = v3(501.1, 0, 354.0);
const roof = v3(185, 9, -81);

export function countingRoomStatus(flags: ReadonlySet<string>): string {
  if (!flags.has(DOCKED) && flags.has(CITY_WALK)) return 'The ledgers have arrived from Receiving. Push that trolley up to the scale and we can send you up in the book lift.';
  if (!flags.has(DOCKED)) return 'Push the book trolley along the brass rails onto the round scale. The side wicket will open onto the quay.';
  if (!flags.has(CITY_WALK)) return 'The lift needs a full load. Once the timber nursery connects the quay to Receiving, come back for the roof ride.';
  return 'The books are in. Their weight will take you to the bank roof. Step onto the brass lift behind the wicket.';
}

export function tellerLine(flags: ReadonlySet<string>): string {
  if (!flags.has(DOCKED)) return flags.has(CITY_WALK)
    ? 'Books are here. Trolley is over there. Would you push it up to the scale before my porter starts unloading them onto my desk?'
    : 'My sister used to keep supper warm while I carried the accounts upstairs. Give that trolley a shove, would you? It belongs on the round scale.';
  return flags.has(CITY_WALK)
    ? 'Last week\'s accounts. Enough paper to lift the pair of us. Step onto the brass floor behind the wicket and you can have the roof to yourself.'
    : 'That opens the quay wicket. Receiving has our books. Once the nursery sends a root across the quay, the porter can fetch a full load. Come back then and try the lift.';
}

export function appendCountingRoom(level: Level, b: Builder) {
  // A straight run from the public door to the wicket. The player can see the lift through its bars.
  b.floor(493, 339, 512, 357, 0, 0.65, 'plank');
  b.box(493, 3.4, 348, 0.23, 3.4, 9.2, 'tower');
  appendCryptGalleryLobbyWall(b);
  for (const z of [339, 357]) b.box(502.5, 3.4, z, 9.5, 3.4, 0.23, 'tower');
  b.floor(493, 339, 512, 357, 7.1, 0.3, 'plank');
  for (const x of [497.52, 498.48]) b.floor(x - 0.055, 345, x + 0.055, 352, 0.045, 0.045, 'copper');
  const cart = b.box(498, 0.6, 351, 0.6, 0.6, 0.6, 'block', 0, TROLLEY);
  cart.tag = 'block';
  cart.hidden = true;
  level.blocks.push({ id: TROLLEY, col: cart, home: { ...cart.c }, min: DOCK, max: { ...cart.c }, caged: false });
  level.plates.push({ id: SCALE, pos: v3(DOCK.x, 0, DOCK.z), r: 0.88 });

  // A full-height partition keeps the side wicket a physical shortcut.
  b.box(498.25, 3.4, 344, 5.25, 3.4, 0.22, 'plaster2');
  b.box(509.25, 3.4, 344, 2.75, 3.4, 0.22, 'plaster2');
  b.box(505, 5.15, 344, 1.5, 1.65, 0.22, 'plank');
  const grille = b.box(505, 1.75, 344, 1.5, 1.75, 0.16, 'gate');
  grille.hidden = true;
  grille.tag = 'gate';
  level.gates.push({ id: 'counting_wicket', cols: [grille], rule: { flag: DOCKED }, pos: v3(505, 0, 344), yaw: Math.PI / 2, w: 3, h: 3.5, style: 'bars' });
  b.prop('shopsign', 505, 3.86, 344.3, 0, 1, { text: 'BOOK LIFT' });
  b.prop('shopsign', 498, 1.68, 344.3, 0, 1, { text: 'TROLLEY SCALE' });
  b.prop('shopsign', 498, 2.6, 339.3, 0, 1, { text: 'QUAY WICKET' });
  b.prop('lamp', 494.1, 0, 347.2);
  b.prop('lamp', 510.9, 0, 341.2);
  b.floor(507.6, 346.2, 511.7, 347.25, 1.04, 1.04, 'plank');
  b.floor(507.45, 346.1, 511.75, 347.4, 1.12, 0.08, 'copper');
  level.npcs.push({ id: 'counting_teller', kind: 'ghost', name: 'Teller', pos: v3(509.2, 0, 345.6), yaw: 0 });
  b.prop('shopsign', 509.4, 2.44, 344.26, 0, 0.86, { text: 'ACCOUNTS' });
  for (const x of [503.6, 506.4]) b.box(x, 3, 339.8, 0.11, 3, 0.11, 'copper');
  b.floor(503.6, 339.5, 506.4, 341.65, 0.09, 0.09, 'copper');

  level.doors.push(
    { id: 'bank_in', label: 'Enter the counting room', at: v3(184.6, 0, -76.4), to: lobby, yaw: Math.PI, checkpoint: 'cp_counting', needFlag: 'civic_permit', hint: 'Mabel clears the bank crossing at the Dead Letter Office.' },
    { id: 'bank_out', label: 'Leave by the bank steps', at: v3(505, 0, 356), to: v3(184.6, 0, -74), yaw: 0, checkpoint: 'cp_crypt' },
    { id: 'bank_wicket', label: 'Take the quay wicket', at: v3(498, 0, 340.7), to: v3(176.5, 0, -79.4), yaw: Math.PI, checkpoint: 'cp_crypt', needFlag: DOCKED },
    { id: 'bank_lift', label: 'Ride the book lift to the roof', at: v3(505, 0.09, 340.8), to: roof, yaw: -Math.PI / 2, checkpoint: 'cp_counting_roof', needFlag: CITY_WALK, hint: 'Too light. Bring the books across from Receiving on the grown quay walk.', marker: 'lift' },
  );
  level.checkpoints.push(
    { id: 'cp_counting', pos: v3(495.4, 0, 354.4), name: 'Financial Crypt / Counting Room', yaw: 2.55 },
    { id: 'cp_counting_roof', pos: roof, name: 'Financial Crypt / Bank Roof', yaw: -Math.PI / 2, needFlag: DOCKED },
  );
  b.prop('shopsign', 184.6, 2.6, -76.88, 0, 0.85, { text: 'COUNTING ROOM' });
  // Low coping frames two open launches, west to Receiving and south to the platform.
  b.floor(179.15, -84.95, 189.85, -84.65, 9.4, 0.4, 'stone');
  b.floor(189.55, -84.65, 189.85, -77.15, 9.4, 0.4, 'stone');
  b.floor(179, -83.35, 179.85, -80.65, 9.06, 0.06, 'copper');
  appendQuayStair(level, b);
}

