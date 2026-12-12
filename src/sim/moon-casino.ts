import { Builder, type Level } from './level';
import { v3, type V3 } from './math';

const ORIGIN_X = 3250;
const ORIGIN_Z = 128;
const point = (x: number, y: number, z: number) => v3(ORIGIN_X + x, y, ORIGIN_Z + z);
export const MOON_CASINO_ZONE = 'moon_casino';
export const MOON_CASINO_NAME = 'Moon / Lunar Witches’ Casino';

interface Deck {
  west: number; east: number; north: number; south: number;
  y: number; depth: number; material: string;
}

// Adjacent decks share their join coordinates. The existing batch renderer draws
// these exact colliders, including the two ramps that close the service loop.
const landing = { west: -24, east: 24, north: -54, south: -32, y: 0, depth: 6, material: 'rock' };
const hall = { west: -25, east: 25, north: -14, south: 28, y: 3, depth: 5, material: 'works' };
const workshop = { west: -43, east: hall.west, north: 1, south: hall.south, y: hall.y, depth: 3, material: 'plank' };
const serviceYard = { west: workshop.west, east: hall.east, north: hall.south, south: 41, y: hall.y, depth: 3, material: 'stone' };
const eastFoot = { west: hall.east, east: 36, north: hall.north, south: -4, y: hall.y, depth: 3, material: 'deck' };
const eastTop = { west: eastFoot.west, east: eastFoot.east, north: 22, south: 36, y: 8, depth: .7, material: 'deck' };
const gallery = { west: -50, east: eastTop.west, north: 31, south: eastTop.south, y: eastTop.y, depth: .7, material: 'deck' };
const westFoot = { west: gallery.west, east: workshop.west, north: workshop.north, south: 7, y: hall.y, depth: 3, material: 'deck' };

const ENTRANCE_HALF_WIDTH = 6;
const RETURN_AT = point(-7, landing.y, landing.north + 4);
export const MOON_CASINO_ARRIVAL = {
  pos: point(0, landing.y, landing.north + 9),
  yaw: 0,
  checkpoint: 'moon_cp_landing',
};
export const MOON_CASINO_TRANSFER = {
  at: point(8, hall.y, 23),
  arrival: point(8, hall.y, 19),
  checkpoint: 'moon_cp_transfer',
};
const STORY_DESK = point(0, hall.y, 23);
const STORY_DESK_ID = 'moon_story_desk';

interface ObservatoryReturn {
  pos: V3;
  yaw: number;
  checkpoint: string;
}

export function moonCasinoZone(p: V3): string | null {
  return p.x >= ORIGIN_X + gallery.west - 1 && p.x <= ORIGIN_X + eastTop.east + 1
    && p.z >= ORIGIN_Z + landing.north - 1 && p.z <= ORIGIN_Z + serviceYard.south + 1
    ? MOON_CASINO_ZONE : null;
}

export function appendMoonCasino(level: Level, observatory: ObservatoryReturn) {
  const b = new Builder();
  const floor = ({ west, east, north, south, y, depth, material }: Deck) =>
    b.floor(ORIGIN_X + west, ORIGIN_Z + north, ORIGIN_X + east, ORIGIN_Z + south, y, depth, material);
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string, yaw = 0) =>
    b.box(ORIGIN_X + x, y, ORIGIN_Z + z, hx, hy, hz, mat, yaw);
  const cyl = (x: number, top: number, z: number, radius: number, depth: number, mat: string) =>
    b.cyl(ORIGIN_X + x, top, ORIGIN_Z + z, radius, depth, mat);
  const across = (west: number, east: number, y: number, z: number, height: number, mat = 'belfry') =>
    box((west + east) / 2, y + height / 2, z, (east - west) / 2, height / 2, .28, mat);
  const along = (x: number, y: number, north: number, south: number, height: number, mat = 'belfry') =>
    box(x, y + height / 2, (north + south) / 2, .28, height / 2, (south - north) / 2, mat);
  const slope = (x: number, y0: number, z0: number, y1: number, z1: number, width: number, mat: string, depth = .7) =>
    b.ramp(ORIGIN_X + x, y0, ORIGIN_Z + z0, ORIGIN_X + x, y1, ORIGIN_Z + z1, width, mat, depth);
  const prop = (type: string, p: V3, yaw = 0, scale = 1, text?: string) =>
    b.prop(type, p.x, p.y, p.z, yaw, scale, { text });
  const placard = (id: string, pos: V3, title: string, text: string[], yaw = Math.PI) => {
    level.signs.push({ id, pos, yaw, title, text });
    prop('sign', pos, yaw, 1, title.toUpperCase());
  };

  for (const deck of [landing, hall, workshop, serviceYard, eastFoot, eastTop, gallery, westFoot]) floor(deck);

  // Landing ballast walls leave the copper-railed approach as the clear path uphill.
  across(landing.west, landing.east, landing.y, landing.north, 1.15, 'rock');
  along(landing.west, landing.y, landing.north, landing.south, 1.15, 'rock');
  along(landing.east, landing.y, landing.north, landing.south, 1.15, 'rock');
  across(landing.west, -ENTRANCE_HALF_WIDTH, landing.y, landing.south, 1.15, 'rock');
  across(ENTRANCE_HALF_WIDTH, landing.east, landing.y, landing.south, 1.15, 'rock');
  slope(0, landing.y, landing.south, hall.y, hall.north, ENTRANCE_HALF_WIDTH * 2, 'stone');
  for (const x of [-ENTRANCE_HALF_WIDTH, ENTRANCE_HALF_WIDTH]) {
    slope(x, landing.y + 1.2, landing.south, hall.y + 1.2, hall.north, .55, 'copper', 1.2);
    prop('lamp', point(x * .8, landing.y, landing.south - 2));
  }
  placard('moon_arrival_board', point(3.5, landing.y, landing.south - 4), 'Moon Casino', [
    'Walk up between the copper rails. The tray dealer works the first table on the left. The house desk and appointment chair are at the far end.',
    'The Observatory return is under the matching sign on this landing.',
  ]);

  // Round table tops, a public counter and a roof split over a clear center aisle.
  across(hall.west, -ENTRANCE_HALF_WIDTH, hall.y, hall.north, 5.5);
  across(ENTRANCE_HALF_WIDTH, eastFoot.east, hall.y, hall.north, 5.5);
  box(0, 9.6, hall.north, 7.3, 1.15, 1.05, 'plaster2');
  prop('shopsign', point(0, 9.65, hall.north - 1.25), Math.PI, 2.15, 'MOON CASINO');
  // The stone crest is cut from a disk in silhouette, above the public entrance.
  for (let row = -6; row <= 6; row++) {
    const y = row * .7;
    const halfDisk = Math.sqrt(4.55 ** 2 - y ** 2);
    const cut = Math.abs(y) < 4 ? 2.1 - Math.sqrt(4 ** 2 - y ** 2) : halfDisk;
    const right = Math.min(cut, halfDisk);
    box((right - halfDisk) / 2, 15.25 + y, hall.north + .45, (right + halfDisk) / 2, .35, .35, 'plaster2');
  }
  for (const side of [-1, 1]) {
    for (const z of [-11, 7, 24]) cyl(side * 19.5, 11.5, z, .62, 8.5, 'column');
    box(side * 15, 11.45, 6, 10, .45, 20, 'tower');
    box(side * 7, 11.95, 6, .44, .25, 20, 'copper');
    for (const z of [0, 13]) {
      const x = side * (z === 0 ? 11 : 14);
      cyl(x, 4.05, z, 2.6, 1.05, 'gothic');
      cyl(x, 4.22, z, 3.1, .22, 'copper');
      cyl(x, 4.26, z, 2.74, .05, 'hollow');
    }
    prop('lamp', point(side * 5, hall.y, -10));
    prop('lamp', point(side * 5, hall.y, 18));
  }
  box(0, 3.7, 25.7, 4.25, .7, .8, 'gothic');
  box(0, 4.48, 25.7, 4.35, .08, .9, 'copper');
  placard(STORY_DESK_ID, STORY_DESK, 'House desk', [
    'The chair beside the house desk goes to the appointment deck. The return to the Observatory is outside on the arrival landing.',
    'For the gallery, take the east ramp by the entrance. Behind the workshop, the two steel bridges lead to the stone yard where the house dresses its table tops.',
  ]);

  // Leave the west doorway, the south aisle and the gallery access connected.
  along(hall.west, hall.y, hall.north, 5, 4.6);
  along(hall.west, hall.y, 13, hall.south, 4.6);
  along(hall.east, hall.y, eastFoot.south, hall.south, 4.6);
  across(westFoot.west, workshop.east, workshop.y, workshop.north, 3.8, 'iron');
  along(westFoot.west, westFoot.y, westFoot.north, westFoot.south, 1.15);
  along(workshop.west, workshop.y, westFoot.south, workshop.south, 1.15);
  across(workshop.west, workshop.east, workshop.y, 1.7, .12, 'copper');
  box(-34, 7.6, 9, 8.7, .38, 8, 'iron');
  for (const x of [-41, -28]) cyl(x, 7.24, 5, .37, 4.24, 'iron');
  box(-34, 3.56, 20.7, 4.1, .56, 1.55, 'plank');
  for (const x of [-36.7, -31.3]) cyl(x, 4.52, 20.7, 1.65, .4, 'copper');
  placard('moon_workshop', point(-30, hall.y, 12), 'Table workshop', [
    'The spare tops sit on the loading bench. The narrow ramp beside this room reaches the overhead gallery.',
    'Follow the lower yard behind the bench to return straight to the casino floor.',
  ], Math.PI / 2);

  // The upper aisle overlooks the tables and the loading bench. Both ends descend
  // on ordinary footing, so the surface route also works folded or in reverse.
  const mid = (a: number, b: number) => (a + b) / 2;
  const westRampEast = workshop.west;
  slope(mid(westFoot.west, westRampEast), westFoot.y, westFoot.south, gallery.y, gallery.north,
    westRampEast - westFoot.west, 'deck');
  slope(mid(eastFoot.west, eastFoot.east), eastFoot.y, eastFoot.south, eastTop.y, eastTop.north,
    eastFoot.east - eastFoot.west, 'deck');
  for (const x of [westFoot.west, westRampEast]) {
    slope(x, westFoot.y + 1.2, westFoot.south, gallery.y + 1.2, gallery.north, .48, 'iron', 1.2);
  }
  for (const x of [eastFoot.west, eastFoot.east]) {
    slope(x, eastFoot.y + 1.2, eastFoot.south, eastTop.y + 1.2, eastTop.north, .48, 'copper', 1.2);
  }
  along(eastFoot.east, eastFoot.y, eastFoot.north, eastFoot.south, 1.2);
  along(eastTop.east, eastTop.y, eastTop.north, eastTop.south, 1.2);
  along(eastTop.west, eastTop.y, eastTop.north, gallery.north, 1.2);
  along(gallery.west, gallery.y, gallery.north, gallery.south, 1.2);
  across(westRampEast, gallery.east, gallery.y, gallery.north, 1.2);
  across(gallery.west, eastTop.east, gallery.y, gallery.south, 1.2);
  along(serviceYard.west, serviceYard.y, serviceYard.north, serviceYard.south, 1.2);
  along(serviceYard.east, serviceYard.y, serviceYard.north, serviceYard.south, 1.2);
  across(serviceYard.west, serviceYard.east, serviceYard.y, serviceYard.south, 1.2);
  prop('shopsign', point(28.6, 5.5, -7.2), Math.PI, 1, 'GALLERY / UP');
  prop('lamp', point(31.7, eastTop.y, 26));
  prop('lamp', point(-46.3, gallery.y, 34.7));
  placard('moon_gallery', point(0, gallery.y, 34), 'Over the tables', [
    'Go west to come down beside the loading bench, or retrace the copper rail to the public entrance.',
  ], Math.PI / 2);

  const transfer = MOON_CASINO_TRANSFER;
  prop('gb_chair', point(8, hall.y, 25), 0, .9);
  prop('shopsign', point(8, hall.y + 2.5, 26), 0, 1, 'APPOINTMENT DECK');
  level.checkpoints.push({
    id: transfer.checkpoint, name: 'Moon / House Transfer', pos: transfer.arrival, yaw: Math.PI,
  });
  const crew = [
    { id: 'moon_house_witch', kind: 'lunar_witch', pos: point(3.5, hall.y, 23), yaw: Math.PI, name: 'House witch' },
    { id: 'moon_table_witch', kind: 'lunar_witch', pos: point(-28, hall.y, 19), yaw: Math.PI / 2, name: 'Table mechanic' },
  ];
  for (const witch of crew) {
    level.npcs.push(witch);
    const body = b.cyl(witch.pos.x, witch.pos.y + 1.8, witch.pos.z, .4, 1.8, 'stone', witch.id);
    body.hidden = true;
    body.noCam = true;
  }
  // The arrival deck owns both its safe save landing and its outward-facing chair.
  prop('gb_chair', point(-7, landing.y, landing.north + 2), 0, .9);
  prop('shopsign', point(-7, 2.55, landing.north + 1.1), 0, .95, 'OBSERVATORY');
  level.checkpoints.push({
    id: MOON_CASINO_ARRIVAL.checkpoint, name: 'Moon / Casino Landing',
    pos: { ...MOON_CASINO_ARRIVAL.pos }, yaw: MOON_CASINO_ARRIVAL.yaw,
  });
  level.doors.push({
    id: 'moon_observatory_out', label: 'Return to the Night Observatory',
    at: RETURN_AT, to: { ...observatory.pos }, yaw: observatory.yaw, checkpoint: observatory.checkpoint,
  });
  for (const col of b.cols) col.id = 'moon_' + col.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
}
