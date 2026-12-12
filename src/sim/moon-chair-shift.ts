import type { Collider } from './colliders';
import { clearThrustPath } from './combat';
import type { Game } from './game';
import { Builder, type Level } from './level';
import { clamp, v3, type V3 } from './math';
import { CHAIR_KEYS } from './moon-lamp-walk-layout';

const PREFIX = 'moon_chair_shift_';
const TALK_RANGE = 2.6;
const OPTIONS = [
  { id: 'ring', label: 'Ring / ' + CHAIR_KEYS.ring.destination, sign: 'RING / OBSERVATORY' },
  { id: 'square', label: 'Square / ' + CHAIR_KEYS.square.destination, sign: 'SQUARE / APPOINTMENT' },
  { id: 'hall', label: 'Stay in the public hall', sign: 'PUBLIC HALL / STAY HERE' },
] as const;
export const SHIFT_GUESTS = [
  {
    name: 'Keys guest', destination: 'ring', origin: v3(3254.35, 3, 122.6), tint: 0xc7a651,
    request: 'I have the Observatory keys in my bag. Which chair takes me back to the telescope?',
    retry: 'The telescope. I need the return chair, not a later appointment.',
    departure: 'Ring plate. I will wait by it. If they ask, the keys were never lost.',
    waiting: 'There is the ring. I can find it again even with both hands full of keys.',
  },
  {
    name: 'Pressed-sleeve guest', destination: 'square', origin: v3(3258.02, 3, 120.9), tint: 0x91bdc5,
    request: 'I came through the Observatory already. I have an appointment up ahead and one clean sleeve left.',
    retry: 'Forward to the Appointment Deck. I am not going back through the telescope room.',
    departure: 'Square plate. I will wait there with my good sleeve facing out.',
    waiting: 'The square chair is right there. I have stopped asking the ring chair what time it is.',
  },
  {
    name: 'Table watcher', destination: 'hall', origin: v3(3262.0, 3, 121.85), tint: 0xd18b7c,
    request: 'I was watching the tray dealer. Someone put my bag in the departing line. Where do I sit if I am staying here?',
    retry: 'No chair ride for me. I want to stay in the hall and see how the deep tray balances.',
    departure: 'A seat in the hall will do. I would like to watch someone else miscount for a change.',
    waiting: 'I can see the tables from here. Nobody has asked me to leave since you moved my bag.',
  },
] as const;

type Guest = typeof SHIFT_GUESTS[number];
type Destination = Guest['destination'];
export interface MoonBaggageRest {
  id: Destination;
  at: V3;
  top: number;
  width: number;
  depth: number;
  read: readonly V3[];
}
interface Bench {
  id: Destination;
  seat: V3;
  waiting: V3;
  bag: V3;
  yaw: number;
  rest: MoonBaggageRest;
}
type Phase = 'origin' | 'lift' | 'walk' | 'set-down' | 'waiting';
type Spoken = 'request' | 'retry' | 'departure' | 'waiting';
interface GuestPlace {
  guest: Guest;
  bench: Bench;
  body: Collider;
  feet: V3;
  route: readonly V3[];
  waypoint: number;
  phase: Phase;
  amount: number;
  distance: number;
  yaw: number;
  moving: boolean;
  spoken: Spoken | null;
}

const scenes = new WeakMap<Level, GuestPlace[]>();
export const moonChairShiftGuests = (level: Level): readonly GuestPlace[] => scenes.get(level) ?? [];

export function appendMoonChairShift(level: Level) {
  if (scenes.has(level)) return;
  const ring = level.doors.find(d => d.id === 'moon_observatory_out');
  const square = level.doors.find(d => d.id === 'moon_appointment_in');
  if (!ring || !square) return;

  const bench = (id: Destination, x: number, y: number, z: number, side: 1 | -1): Bench => {
    const restX = x + side * 2.74;
    const restZ = z + .39;
    return {
      id, seat: v3(x, y, z), waiting: v3(x + side * 1.88, y, z + .63),
      bag: v3(x + side * 2.51, y + .48, z + .43), yaw: 0,
      rest: { id, at: v3(restX, y, restZ), top: .48, width: .79, depth: .71,
        read: [v3(restX, y, restZ - 1.13), v3(restX, y, restZ + 1.16)] },
    };
  };
  const benches = [
    bench('ring', ring.at.x - 5.4, ring.at.y, ring.at.z + 6.1, -1),
    bench('square', square.at.x + 7.7, square.at.y, square.at.z - 1.45, 1),
    bench('hall', 3235.3, 3, 148.1, -1),
  ];
  const b = new Builder();
  const sign = (id: string, p: V3, title: string, text: string, yaw = 0) => {
    level.signs.push({ id: PREFIX + id, pos: p, yaw, title, text: [text] });
    b.prop('shopsign', p.x, p.y + 1.65, p.z, yaw, .72, { text: title.toUpperCase() });
  };
  sign('desk', v3(3258.15, 3, 118.15), 'Guests changing chairs',
    'Ask what each guest is waiting for. Ring goes back to the Night Observatory. Square goes forward to the Appointment Deck. Guests staying here use the hall seats.', Math.PI);

  for (const spot of benches) {
    const { x, y, z } = spot.seat;
    b.box(x, y + .48, z, 1.31, .06, .40, 'plank').noCam = true;
    b.box(x, y + .77, z - .34, 1.31, .31, .07, 'plank').noCam = true;
    for (const side of [-1, 1]) b.box(x + 1.06 * side, y + .21, z, .081, .21, .33, 'iron').noCam = true;
    const rest = spot.rest;
    b.box(rest.at.x, y + rest.top - .06, rest.at.z, rest.width / 2, .06, rest.depth / 2,
      'plank', 0, rest.id + '_baggage_rest').hidden = true;
    b.box(rest.at.x, y + .18, rest.at.z, .25, .18, .21,
      'iron', 0, rest.id + '_baggage_stand').hidden = true;
    const board = OPTIONS.find(o => o.id === spot.id)!;
    sign(spot.id, v3(x, y, z - .47), board.sign,
      spot.id === 'hall' ? 'Sit out the changeover and watch the tables.' : 'Waiting bench only. Use the marked chair itself to travel.');
  }

  const guests = SHIFT_GUESTS.map((guest): GuestPlace => {
    const feet = { ...guest.origin };
    const body = b.cyl(feet.x, feet.y + 1.75, feet.z, .43, 1.75, 'stone', guest.destination + '_guest');
    body.hidden = true;
    body.noCam = true;
    const bench = benches.find(spot => spot.id === guest.destination)!;
    return { guest, feet, body, bench, route: guestRoute(guest.destination, bench), waypoint: 0, phase: 'origin',
      amount: 0, distance: 0, yaw: Math.PI, moving: false, spoken: null };
  });
  for (const col of b.cols) col.id = PREFIX + col.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
  scenes.set(level, guests);
}

function guestRoute(destination: Destination, bench: Bench): readonly V3[] {
  // The ring route walks the original full-width entry grade. The other
  // routes stay on the hall floor, passing around the round table tops.
  if (destination === 'ring') return [
    v3(3251.15, 3, 119.8), v3(3250, 3, 114), v3(3250, 0, 96), v3(3250, 0, 85.2),
    v3(3244.9, 0, 85.2), bench.waiting,
  ];
  if (destination === 'square') return [
    v3(3255.4, 3, 121.35), v3(3254.4, 3, 135.6), v3(3256.9, 3, 144.8),
    v3(3261.95, 3, 148.02), v3(3267.59, 3, 148.04), bench.waiting,
  ];
  return [
    v3(3257.0, 3, 123.4), v3(3251.1, 3, 124.65), v3(3247.15, 3, 131.2),
    v3(3242.9, 3, 140.2), v3(3242.4, 3, 146.37), v3(3233.43, 3, 146.36), bench.waiting,
  ];
}

function placeFeet(place: GuestPlace, x: number, y: number, z: number) {
  place.feet.x = x; place.feet.y = y; place.feet.z = z;
  place.body.c.x = x; place.body.c.y = y + place.body.h.y; place.body.c.z = z;
}

function resetGuest(place: GuestPlace) {
  const { x, y, z } = place.guest.origin;
  placeFeet(place, x, y, z);
  place.phase = 'origin';
  place.waypoint = 0;
  place.amount = 0;
  place.distance = 0;
  place.yaw = Math.PI;
  place.moving = false;
  place.spoken = null;
}

export function restoreMoonChairShift(game: Game) {
  for (const item of moonChairShiftGuests(game.level)) resetGuest(item);
}

function sayGuest(game: Game, place: GuestPlace, spoken: Spoken, text: string, onDone?: () => void) {
  place.spoken = spoken;
  game.say([{ who: place.guest.name, text }], () => {
    place.spoken = null;
    onDone?.();
  });
}

function speak(game: Game, place: GuestPlace) {
  if (place.phase === 'waiting') {
    sayGuest(game, place, 'waiting', place.guest.waiting);
    return;
  }
  sayGuest(game, place, 'request', place.guest.request, () => chooseDirection(game, place));
}

function beginWalk(place: GuestPlace) {
  place.phase = 'lift';
  place.amount = 0;
  const first = place.route[0];
  place.yaw = Math.atan2(first.x - place.feet.x, first.z - place.feet.z);
}

export function stepMoonChairShift(game: Game, dt: number) {
  if (game.zone !== 'moon_casino' || game.mode !== 'play' || game.deadT > 0) return;
  const guests = moonChairShiftGuests(game.level);
  // Share the narrow hall approaches one guest at a time. A correct choice
  // is kept while the next guest waits for the current bag to be set down.
  const inProgress = guests.find(place => place.phase === 'walk' || place.phase === 'set-down'
    || (place.phase === 'lift' && place.amount > 0));
  const next = inProgress ?? guests.find(place => place.phase === 'lift');
  for (const place of guests) {
    place.moving = false;
    if (place !== next) continue;
    if (place.phase === 'lift') {
      place.amount = clamp(place.amount + dt / .62, 0, 1);
      if (place.amount === 1) place.phase = 'walk';
    } else if (place.phase === 'walk') {
      const end = place.route[place.waypoint], { feet } = place;
      const dx = end.x - feet.x, dz = end.z - feet.z;
      const length = Math.hypot(dx, dz);
      const travel = Math.min(length, dt * (place.guest.destination === 'hall' ? 2.9 : 3.6));
      const fraction = length > 0 ? travel / length : 1;
      const x = feet.x + dx * fraction, y = feet.y + (end.y - feet.y) * fraction, z = feet.z + dz * fraction;
      const { pos, r } = game.player;
      const nearAhead = (p: V3, radius: number) =>
        Math.abs(p.y - y) < 1.35 && Math.hypot(p.x - x, p.z - z) < radius
        && Math.hypot(p.x - x, p.z - z) < Math.hypot(p.x - feet.x, p.z - feet.z);
      if (nearAhead(v3(pos.x, pos.y - r, pos.z), r + .53)
        || guests.some(other => other !== place && nearAhead(other.feet, .94))) continue;
      if (length > .005) place.yaw = Math.atan2(dx, dz);
      placeFeet(place, x, y, z);
      place.distance += travel;
      place.moving = travel > .001;
      if (travel === length) {
        place.waypoint++;
        if (place.waypoint === place.route.length) {
          place.phase = 'set-down';
          place.amount = 0;
        }
      }
    } else if (place.phase === 'set-down') {
      place.amount = clamp(place.amount + dt / .58, 0, 1);
      if (place.amount === 1) {
        place.phase = 'waiting';
        game.sfx('latch', place.feet.x, place.feet.y, place.feet.z);
        if (guests.every(item => item.phase === 'waiting')) {
          game.toast('The two chairs have their queues. The table watcher is staying in the hall.');
        }
      }
    }
  }
}

function chooseDirection(game: Game, place: GuestPlace) {
  const { guest } = place;
  game.choice = {
    title: 'Where should they wait?',
    options: [...OPTIONS.map(o => o.label), 'Leave them be'],
    i: 0,
    cool: .25,
    onPick: i => {
      const option = OPTIONS[i];
      if (!option) return;
      if (option.id !== guest.destination) {
        sayGuest(game, place, 'retry', guest.retry);
        return;
      }
      sayGuest(game, place, 'departure', guest.departure, () => beginWalk(place));
    },
  };
  game.mode = 'choice';
}

type Consider = (p: V3, range: number, label: string, kind: string, action: () => void) => void;
export function moonChairShiftInteract(game: Game, consider: Consider) {
  const p = game.player;
  if (!p.grounded) return;
  for (const place of moonChairShiftGuests(game.level)) {
    const { feet, body, guest, bench } = place;
    for (const approach of bench.rest.read) {
      if (Math.abs(p.pos.y - p.r - approach.y) > .58 || Math.hypot(p.pos.x - approach.x, p.pos.z - approach.z) > 1.08) continue;
      const eye = v3(p.pos.x, p.form === 'upright' ? p.headY() : p.pos.y, p.pos.z);
      if (!clearThrustPath(game.cols, eye, v3(approach.x, approach.y + .62, approach.z))) continue;
      consider(approach, 1.08, 'Read the baggage rest', 'read', () => readRest(game, place));
    }
    if (place.phase !== 'origin' && place.phase !== 'waiting') continue;
    if (Math.abs(p.pos.y - p.r - feet.y) > .75
      || Math.hypot(p.pos.x - feet.x, p.pos.z - feet.z) >= TALK_RANGE) continue;
    const eye = v3(p.pos.x, p.form === 'upright' ? p.headY() : p.pos.y, p.pos.z);
    if (!clearThrustPath(game.cols, eye, v3(feet.x, feet.y + 1.15, feet.z), body.id)) continue;
    consider(feet, TALK_RANGE, 'Talk to ' + guest.name, 'talk', () => speak(game, place));
  }
}

function readRest(game: Game, place: GuestPlace) {
  const { guest, phase } = place;
  const destination = guest.destination === 'ring' ? 'Ring goes back to the Night Observatory. Its chair is out on the landing.'
    : guest.destination === 'square' ? 'Square goes on to the Appointment Deck. Its chair is beside the house desk.'
      : 'This rest is for the public hall. Leave your bag down and stay to watch the tables.';
  const position = phase === 'waiting' ? guest.destination === 'hall'
    ? guest.name + ' is staying here. The bag is on this rest.'
    : guest.name + ' is waiting here. Use the actual chair for the trip.'
    : phase === 'origin' ? guest.name + ' is asking directions in the entrance hall.'
      : phase === 'lift' ? guest.name + ' is getting the bag ready in the entrance hall.'
      : guest.name + ' is carrying a bag to this rest.';
  game.say([{ who: 'Baggage rest', text: destination }, { who: 'Baggage rest', text: position }]);
}
