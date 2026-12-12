import type { Game } from './game';
import type { Builder, Level } from './level';
import { clamp, smooth, v3, type V3 } from './math';

const prefix = 'crypt_book_gallery_';
export const CRYPT_DAYBOOK_OPEN = prefix + 'daybook_open';
const OPEN_TIME = 1.08;
const WALK_Y = 2.5;
type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type Fixture = { name: string; center: V3; size: V3; color: number };

export const CRYPT_GALLERY = {
  desk: v3(519.66, .94, 347.24),
  clerk: v3(522.18, 0, 347.22),
  clerkTalk: v3(522.64, 0, 348.65),
  daybook: v3(519.68, 0, 348.68),
  reading: v3(526.74, WALK_Y, 354.28),
  upperStand: v3(526.74, WALK_Y + .91, 355.56),
} as const;
export const CRYPT_GALLERY_FIXTURES: readonly Fixture[] = [
  { name: 'sorting_desk', center: v3(519.66, .47, 347.24), size: v3(3.82, .94, 1.47), color: 0x6e5141 },
  { name: 'retired_shelf', center: v3(516.32, 1.03, 345.86), size: v3(3.59, 2.06, .76), color: 0x594b40 },
  { name: 'pressing_shelf', center: v3(526.28, 1.14, 345.87), size: v3(3.52, 2.28, .77), color: 0x675143 },
  { name: 'upper_reading_stand', center: v3(526.74, WALK_Y + .455, 355.56), size: v3(1.53, .91, .76), color: 0x785849 },
  { name: 'walk_support_w', center: v3(521.15, 1.07, 356.33), size: v3(.58, 2.14, .44), color: 0x7a6a59 },
  { name: 'walk_support_e', center: v3(532.02, 1.07, 356.33), size: v3(.58, 2.14, .44), color: 0x7a6a59 },
];

const galleries = new WeakMap<Level, { turn: number | null }>();

// Replace the original long east wall with these piers and headers as one join.
export function appendCryptGalleryLobbyWall(b: Builder) {
  const wall = (name: string, a: number, z: number, bottom: number) =>
    b.box(512, (bottom + 6.8) / 2, (a + z) / 2, .23, (6.8 - bottom) / 2, (z - a) / 2, 'tower', 0, prefix + name);
  wall('wall_north', 338.8, 347.92, 0);
  wall('wall_middle', 350.72, 353.02, 0);
  wall('wall_south', 355.86, 357.2, 0);
  wall('sorting_header', 347.92, 350.72, 3.26);
  wall('reading_header', 353.02, 355.86, 3.26);
}

export function appendCryptBookGallery(level: Level, b: Builder) {
  if (galleries.has(level)) return;
  const box = (name: string, west: number, low: number, north: number, east: number, high: number, south: number, mat: string) =>
    b.box((west + east) / 2, (low + high) / 2, (north + south) / 2, (east - west) / 2, (high - low) / 2,
      (south - north) / 2, mat, 0, prefix + name);
  const floor = (name: string, west: number, north: number, east: number, south: number, top: number, depth: number, mat: string) => {
    b.floor(west, north, east, south, top, depth, mat).id = prefix + name;
  };
  floor('lower_floor', 511.75, 345.32, 533.68, 356.80, 0, .64, 'plank');
  box('north_wall', 511.77, 0, 345.21, 533.89, 6.8, 345.43, 'tower');
  box('east_wall', 533.61, 0, 345.32, 533.89, 6.8, 356.81, 'tower');
  box('south_wall', 511.77, 0, 356.69, 533.89, 6.8, 356.91, 'tower');
  floor('ceiling', 511.77, 345.21, 533.89, 356.91, 7.10, .30, 'plank');

  // The flat sorting door and sloped reading door both return to the public lobby.
  const west = { from: v3(512.08, 0, 354.43), to: v3(520.83, WALK_Y, 354.43), width: 2.48 };
  const east = { from: v3(530.65, .04, 346.93), to: v3(530.65, WALK_Y, 352.11), width: 2.84 };
  b.ramp(west.from.x, west.from.y, west.from.z, west.to.x, west.to.y, west.to.z, west.width, 'plank', .38).id = prefix + 'west_grade';
  b.ramp(east.from.x, east.from.y, east.from.z, east.to.x, east.to.y, east.to.z, east.width, 'stone', .38).id = prefix + 'east_grade';
  floor('lower_turn', 528.70, 345.47, 532.68, 347.06, .04, .35, 'stone');
  floor('reading_deck', 520.79, 351.93, 532.38, 356.69, WALK_Y, .38, 'plank');

  for (const side of [-1, 1]) {
    const z = west.from.z + side * (west.width / 2 - .07);
    b.ramp(512.34, .85, z, west.to.x, WALK_Y + .77, z, .14, 'copper', .77).id = prefix + 'west_rail_' + side;
    const x = east.from.x + side * (east.width / 2 - .075);
    b.ramp(x, .84, 347.01, x, WALK_Y + .76, east.to.z, .15, 'copper', .77).id = prefix + 'east_rail_' + side;
  }
  box('overlook_rail', 520.79, WALK_Y, 351.93, 529.21, WALK_Y + .79, 352.12, 'copper');
  box('reading_edge_west', 520.79, WALK_Y, 352.12, 520.96, WALK_Y + .79, 353.23, 'copper');
  box('reading_edge_sw', 520.79, WALK_Y, 355.68, 520.96, WALK_Y + .79, 356.68, 'copper');
  box('reading_edge_east', 532.21, WALK_Y, 352.09, 532.38, WALK_Y + .79, 356.68, 'copper');
  box('reading_edge_south', 520.96, WALK_Y, 356.52, 532.21, WALK_Y + .79, 356.69, 'copper');

  for (const { name, center, size } of CRYPT_GALLERY_FIXTURES) {
    b.box(center.x, center.y, center.z, size.x / 2, size.y / 2, size.z / 2, 'wood', 0, prefix + name).hidden = true;
  }
  const clerk = CRYPT_GALLERY.clerk;
  b.cyl(clerk.x, clerk.y + 1.95, clerk.z, .48, 1.95, 'stone', prefix + 'clerk_body').hidden = true;

  for (const [i, x, z] of [[0, 511.17, 348.19], [1, 511.18, 355.4], [2, 529.05, 348.07]]) {
    const text = ['RETIRED LEDGERS', 'READING WALK', 'READING WALK / LOBBY'][i];
    b.prop('shopsign', x, 2.18, z, i < 2 ? -Math.PI / 2 : 0, .72, { text });
  }
  b.prop('lamp', 513.59, 0, 346.06);
  b.prop('lamp', 528.06, WALK_Y, 356.32);
  galleries.set(level, { turn: null });
}

export function restoreCryptBookGallery(game: Game) {
  const gallery = galleries.get(game.level);
  if (gallery) gallery.turn = null;
}

export function stepCryptBookGallery(game: Game, dt: number) {
  const gallery = galleries.get(game.level);
  if (!gallery || gallery.turn === null) return;
  gallery.turn += dt;
  if (gallery.turn < OPEN_TIME) return;
  gallery.turn = null;
  game.flags.add(CRYPT_DAYBOOK_OPEN);
  game.toast('The broad daybook is flat on its cradle. Its old account is ready to read.');
  game.save();
}

export function cryptBookGalleryPose(game: Game) {
  const gallery = galleries.get(game.level);
  if (!gallery) return null;
  const open = game.flags.has(CRYPT_DAYBOOK_OPEN);
  return { open, amount: open ? 1 : smooth(clamp((gallery.turn ?? 0) / OPEN_TIME, 0, 1)) };
}

export function cryptBookGalleryInteract(game: Game, consider: Consider) {
  const gallery = galleries.get(game.level);
  const p = game.player;
  if (!gallery || !p.grounded || p.pos.x < 512.27 || p.pos.x > 533.55) return;
  const feet = p.pos.y - p.r;
  const open = game.flags.has(CRYPT_DAYBOOK_OPEN);
  if (Math.abs(feet) < .55 && p.pos.z >= 347.74 && p.pos.z < 351.1) {
    consider(CRYPT_GALLERY.clerkTalk, 1.5, 'Talk to the ledger clerk', 'talk', () => game.say([
      { who: 'Ledger clerk', text: open
        ? 'That is strong enough to read flat. The skinny account books stand up in the rack. Leave the broad one on the cradle until the next reader.'
        : 'The tall books go between the brass ends. This broad one was bound to live flat. Would you settle it into the cradle? The cloth will take the weight off its spine.' },
      { who: 'Ledger clerk', text: 'Take the ramp by the east shelves to the reading stand. The upper walk comes back to the other lobby door.' },
    ]));
    consider(CRYPT_GALLERY.daybook, 1.43, open ? 'Read the broad daybook' : gallery.turn === null ? 'Set the daybook in its cradle' : 'Watch the daybook settle',
      open || gallery.turn !== null ? 'read' : 'lever', () => {
        if (open) game.say([
          { who: 'Retired daybook', text: 'Collected from the umbrella stand, one bent copper. Refunded to the umbrella stand, one bent copper.' },
          { who: 'Retired daybook', text: 'At dusk the stand was moved indoors. The copper was still in it. Both accounts are balanced.' },
        ]);
        else if (gallery.turn === null) {
          gallery.turn = 0;
          game.sfx('lever', CRYPT_GALLERY.desk.x, CRYPT_GALLERY.desk.y, CRYPT_GALLERY.desk.z);
        }
      });
  }
  if (Math.abs(feet - WALK_Y) < .55 && p.pos.z < 355.13) consider(CRYPT_GALLERY.reading, 1.45, 'Read the closing account', 'read', () => game.say([
    { who: 'Closing account', text: 'One shelf cleared for retired books. One floor kept clear for living feet. Entries agree.' },
    { who: 'Closing account', text: 'The short walk at the west end returns to the public lobby.' },
  ]));
}
