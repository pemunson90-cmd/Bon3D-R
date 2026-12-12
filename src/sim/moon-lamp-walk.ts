import type { Collider } from './colliders';
import { clearThrustPath } from './combat';
import type { Game } from './game';
import { Builder, type Level, type NpcDef } from './level';
import { v3, type V3 } from './math';
import { MOON_CASINO_ZONE } from './moon-casino';
import {
  BALCONY, CABINET, CABINET_APPROACH, CATCH, CHAIR_KEYS, DIAL_STOPS, LAMP_CONTROLS,
  LAMP_ROOM, LANDING_ANNEX, RESIDENTS, SEAMS, TAKEOFF, TURN, WALK_RUNS, WING_LANDING,
  type ChairKey,
} from './moon-lamp-walk-layout';

const PREFIX = 'moon_lamps_';
// Covers the exterior decks, walking grades and air above the Wing landing.
export function moonLampWalkZone(p: V3): string | null {
  return p.x >= LANDING_ANNEX.west - 1 && p.x <= BALCONY.east + 1
    && p.z >= LANDING_ANNEX.north - 1 && p.z <= BALCONY.south + 1
    ? MOON_CASINO_ZONE : null;
}

export const LUNAR_LAMP_TALK_RANGE = 2.6;
type Deck = typeof LAMP_ROOM;
interface LampStaff {
  resident: (typeof RESIDENTS)[number];
  body: Collider;
}
interface Site {
  chairMarks: readonly { mark: ChairKey; at: V3 }[];
  shutter: Collider;
  closedX: number;
  staff: ReadonlyMap<string, LampStaff>;
}
interface State {
  stops: [number, number];
  cardRead: boolean;
}
const sites = new WeakMap<Level, Site>();
const states = new WeakMap<Game, State>();

function state(game: Game): State {
  let current = states.get(game);
  if (!current) {
    current = { stops: [0, 0], cardRead: false };
    states.set(game, current);
  }
  return current;
}
function aligned(current: State) {
  return LAMP_CONTROLS.every((control, i) => DIAL_STOPS[current.stops[i]] === control.key);
}

export function lunarLampDisplay(game: Game) {
  const site = sites.get(game.level);
  if (!site) return null;
  const current = state(game);
  return {
    site, open: aligned(current), cardRead: current.cardRead,
    marks: LAMP_CONTROLS.map((_, i) => DIAL_STOPS[current.stops[i]]),
  };
}

function sync(game: Game) {
  const site = sites.get(game.level);
  if (site) site.shutter.c.x = site.closedX + (aligned(state(game)) ? 1.62 : 0);
}

export function restoreLunarLampWalk(game: Game) {
  states.delete(game);
  sync(game);
}

/** Install after the existing casino and its two chair doors. */
export function appendLunarLampWalk(level: Level) {
  if (sites.has(level)) return;
  const landingChair = level.doors.find(door => door.id === 'moon_observatory_out');
  const houseChair = level.doors.find(door => door.id === 'moon_appointment_in');
  if (!landingChair || !houseChair) return;

  const b = new Builder();
  const deck = (d: Deck, thickness: number, mat: string) =>
    b.floor(d.west, d.north, d.east, d.south, d.y, thickness, mat);
  const join = (a: V3, z: V3, width: number, mat: string, thickness: number) =>
    b.ramp(a.x, a.y, a.z, z.x, z.y, z.z, width, mat, thickness);
  const rail = (a: V3, z: V3) => join(v3(a.x, a.y + .93, a.z), v3(z.x, z.y + .93, z.z), .16, 'copper', .93);
  const rimX = (x: number, y: number, north: number, south: number) => rail(v3(x, y, north), v3(x, y, south));
  const rimZ = (z: number, y: number, west: number, east: number) => rail(v3(west, y, z), v3(east, y, z));

  deck(LANDING_ANNEX, 2.2, 'rock');
  deck(LAMP_ROOM, .56, 'belfry');
  deck(BALCONY, .61, 'iron');
  deck(CATCH, 1.05, 'stone');
  deck(TURN, .38, 'deck');
  deck(TAKEOFF, .42, 'deck');
  deck({ ...WING_LANDING, y: WING_LANDING.y + .035 }, .095, 'cobble');

  // Workbench canopy and visible structural feet stay outside the travel lanes.
  for (const x of [3294.22, 3302.82]) {
    b.box(x, LAMP_ROOM.y + 1.51, 117.65, .13, 1.51, .13, 'iron').noCam = true;
  }
  b.box(3298.52, LAMP_ROOM.y + 3.08, 117.65, 4.42, .12, .11, 'iron').noCam = true;
  for (const z of [116.05, 119.25]) {
    b.box(3298.52, LAMP_ROOM.y + 3.01, z, 4.42, .065, .16, 'copper').noCam = true;
  }
  for (const z of [112.7, 123.3]) {
    b.box(3308.1, .6, z, .58, 3.59, .58, 'rock');
  }
  for (const z of [148, 161]) {
    b.box(3306.6, 4.7, z, .62, 4.46, .62, 'iron');
    join(v3(3306.6, 4.6, z), v3(3291.8, 9.11, z), .34, 'iron', .31).noCam = true;
  }

  for (const run of WALK_RUNS) {
    for (let i = 1; i < run.points.length; i++) {
      const a = run.points[i - 1], z = run.points[i];
      const slab = join(a, z, run.width, run.material, .36);
      slab.id = run.id + '_' + i;
      const length = Math.hypot(z.x - a.x, z.z - a.z);
      const dx = (z.z - a.z) / length, dz = (a.x - z.x) / length;
      // Leave the lower catch entry open to a player walking across the broad slab.
      if (run.id === 'catch_ramp') continue;
      for (const side of [-1, 1]) {
        const offset = (run.width / 2 - .05) * side;
        rail(v3(a.x + dx * offset, a.y, a.z + dz * offset),
          v3(z.x + dx * offset, z.y, z.z + dz * offset));
      }
    }
  }

  // Straight rails leave a named opening at each actual join.
  rimX(3283, 0, 80, 83.6);
  rimX(3283, 0, 88.4, 96);
  rimX(3298, 0, 80, 96);
  rimZ(80, 0, 3283, 3298);
  rimZ(96, 0, 3283, 3290.5);
  rimZ(96, 0, 3295.5, 3298);
  rimX(3290, LAMP_ROOM.y, 110, 116.75);
  rimX(3290, LAMP_ROOM.y, 121.25, TURN.north);
  rimX(3290, LAMP_ROOM.y, TURN.south, 128);
  rimX(3309, LAMP_ROOM.y, 110, 128);
  rimZ(110, LAMP_ROOM.y, 3290, 3290.5);
  rimZ(110, LAMP_ROOM.y, 3295.5, 3309);
  // Use the same edges as the visible stripes and keep the long-grade opening intact.
  rimZ(WING_LANDING.south, LAMP_ROOM.y, LAMP_ROOM.west, WING_LANDING.west);
  rimZ(WING_LANDING.south, LAMP_ROOM.y, WING_LANDING.east, 3302.7);
  rimZ(WING_LANDING.south, LAMP_ROOM.y, 3308.3, LAMP_ROOM.east);
  rimX(3290, BALCONY.y, 143, 153.6);
  rimX(3290, BALCONY.y, 158.4, 163);
  rimX(3309, BALCONY.y, 143, 163);
  rimZ(163, BALCONY.y, 3290, 3309);
  rimZ(143, BALCONY.y, 3290, TAKEOFF.west);
  rimZ(143, BALCONY.y, TAKEOFF.east, 3302.7);
  rimZ(143, BALCONY.y, 3308.3, 3309);
  rimX(TAKEOFF.west, TAKEOFF.y, TAKEOFF.north, TAKEOFF.south);
  rimX(TAKEOFF.east, TAKEOFF.y, TAKEOFF.north, TAKEOFF.south);
  rimX(CATCH.east, CATCH.y, CATCH.north, CATCH.south);
  rimZ(CATCH.south, CATCH.y, CATCH.west, CATCH.east);
  rimZ(CATCH.north, CATCH.y, 3290.1, CATCH.east);

  const sign = (id: string, p: V3, yaw: number, title: string, text: string[]) => {
    level.signs.push({ id: PREFIX + id, pos: p, yaw, title, text });
    b.prop('shopsign', p.x, p.y + 1.7, p.z, yaw, .82, { text: title.toUpperCase() });
  };
  sign('near_landing', v3(SEAMS.landing.x - 1.75, SEAMS.landing.y, SEAMS.landing.z - 2.2), -Math.PI / 2,
    'Lamp Walk', ['Use the copper crossing to the lantern store and the public floor.', 'The main casino entrance remains up the center ramp.']);
  sign('public_side', v3(3282.2, 3, 115.95), -Math.PI / 2, 'Lamp Room',
    ['The drums are through the side crossing. Keep south on the long grade for the balcony.', 'The house chair is through the casino, beyond the tables.']);
  sign('at_gallery', v3(3280.8, 8, 152.3), -Math.PI / 2, 'Lamp Balcony',
    ['Cross the rail on the raised bridge. The balcony path comes back to the public floor.']);
  sign('launch', v3(3293.6, BALCONY.y, 145.5), 0, 'Striped Landing',
    ['Jump and hold Wing toward the striped landing. If you drop short, take the ramp at the west edge of the catch deck.', 'For the walk, follow the east copper rail.']);
  sign('catch', v3(3292.1, CATCH.y, 137.8), Math.PI / 2, 'Walk Back Up',
    ['Climb the narrow ramp along the west edge and turn right at the top. It returns through the Lamp Room.']);
  sign('room', v3(3293.7, LAMP_ROOM.y, 116.3), Math.PI, 'Chair Lamps',
    ['Turn each drum until its cutout matches the chair plate. The landing drum serves the Observatory, and the house drum serves the appointment deck.']);

  // Stripes face the takeoff. The small rise stays below the ordinary step allowance.
  for (const z of [124.1, 125.55, 127]) {
    b.floor(WING_LANDING.west, z, WING_LANDING.east, z + .23, LAMP_ROOM.y + .05, .06, 'copper');
  }
  b.floor(TAKEOFF.west, TAKEOFF.north + .18, TAKEOFF.east, TAKEOFF.north + .39, BALCONY.y + .035, .055, 'copper');

  for (const control of LAMP_CONTROLS) {
    b.box(control.face.x, control.at.y + .58, control.face.z + .35, .68, .58, .34, 'plank').noCam = true;
    b.box(control.face.x, control.at.y + 1.17, control.face.z + .35, .83, .075, .43, 'iron').noCam = true;
  }
  // A narrow bench shields both sides of the reveal slot from player feet.
  b.box(CABINET.x, CABINET.y + .53, CABINET.z, 1.74, .53, .48, 'plank').noCam = true;
  const shutter = b.box(CABINET.x, CABINET.y + 1.29, CABINET.z + .12, .72, .22, .09, 'iron');
  shutter.hidden = true;
  shutter.noCam = true;

  const staff = new Map<string, LampStaff>();
  for (const resident of RESIDENTS) {
    level.npcs.push({ id: resident.id, kind: 'lunar_witch', name: resident.title, pos: resident.at, yaw: resident.yaw });
    const body = b.cyl(resident.at.x, resident.at.y + 1.8, resident.at.z, .38, 1.8, 'stone', resident.id + '_body');
    body.hidden = true;
    body.noCam = true;
    staff.set(resident.id, { resident, body });
  }
  for (const p of [v3(3286, 0, 88.75), v3(3291, 0, 92), v3(3292, LAMP_ROOM.y, 123), v3(3305, BALCONY.y, 160)]) {
    b.prop('lamp', p.x, p.y, p.z, 0, .8);
  }
  for (const col of b.cols) col.id = PREFIX + col.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
  sites.set(level, {
    shutter, closedX: shutter.c.x, staff,
    chairMarks: [
      { mark: 'ring', at: v3(landingChair.at.x - 1.7, landingChair.at.y + 1.36, landingChair.at.z - .55) },
      { mark: 'square', at: v3(houseChair.at.x + 1.7, houseChair.at.y + 1.36, houseChair.at.z + .8) },
    ],
  });
}

type Consider = (p: V3, range: number, label: string, kind: string, action: () => void) => void;
export function lunarLampWalkInteract(game: Game, consider: Consider) {
  if (!sites.has(game.level) || !game.player.grounded) return;
  const p = game.player;
  const current = state(game);
  const atFeet = (pt: V3) => Math.abs(p.pos.y - p.r - pt.y) < .64;

  for (const [i, control] of LAMP_CONTROLS.entries()) {
    if (!atFeet(control.at) || p.pos.z > control.face.z - .35) continue;
    const visible = CHAIR_KEYS[DIAL_STOPS[current.stops[i]]].name;
    consider(control.at, 1.35, control.name + ' / ' + visible, 'lever', () => {
      const wasOpen = aligned(current);
      current.stops[i] = (current.stops[i] + 1) % DIAL_STOPS.length;
      sync(game);
      const key = DIAL_STOPS[current.stops[i]];
      game.sfx('latch', control.at.x, control.at.y, control.at.z);
      game.toast(control.name + ' set to ' + CHAIR_KEYS[key].name + '.');
      if (!wasOpen && aligned(current)) {
        game.sfx('lever', CABINET.x, CABINET.y, CABINET.z);
        game.toast('The reading slide is open on the other side of the bench.');
      }
    });
  }
  if (atFeet(CABINET_APPROACH) && p.pos.z > CABINET.z + .42) {
    const open = aligned(current);
    consider(CABINET_APPROACH, 1.45, open ? 'Read the lamp card' : 'Inspect the reading slide', 'read', () => {
      if (open && !current.cardRead) game.sfx('memo', CABINET.x, CABINET.y, CABINET.z);
      if (open) current.cardRead = true;
      game.say([{ who: 'Reading slide', text: open
        ? 'Ring: Night Observatory. Square: Appointment Deck. Opposite-facing plates keep the two chairs distinguishable from either end of the hall.'
        : 'The slide is held shut by the two drum stops. Match both chair plates to open it.' }]);
    });
  }
}

/**
 * Resolve these actors inside the ordinary NPC selector. Undefined belongs to
 * the host. Null claims the ID but suppresses talk until the approach is clear.
 */
export function lunarLampResidentTalk(game: Game, npc: NpcDef): (() => void) | null | undefined {
  const staff = sites.get(game.level)?.staff.get(npc.id);
  if (!staff) return undefined;

  const p = game.player;
  const { resident, body } = staff;
  const bodyFloor = body.c.y - body.h.y;
  if (!p.grounded || Math.abs(p.pos.y - p.r - bodyFloor) > .75
    || Math.hypot(p.pos.x - body.c.x, p.pos.z - body.c.z) >= LUNAR_LAMP_TALK_RANGE) return null;

  const eye = v3(p.pos.x, p.form === 'upright' ? p.headY() : p.pos.y, p.pos.z);
  const focus = v3(body.c.x, bodyFloor + 1.15, body.c.z);
  // Skip this witch's own cylinder while retaining every intervening solid.
  if (!clearThrustPath(game.cols, eye, focus, body.id)) return null;
  return () => game.say([{ who: resident.title, text: state(game).cardRead ? resident.discovered : resident.first }]);
}
