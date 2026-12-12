import { makeBox, sphereVs, type Collider, type Contact } from './colliders';
import { clearThrustPath } from './combat';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { clamp, lerp, smooth, v3, type V3 } from './math';
import type { SiConsider } from './scareground-industrial';
import { POKE_CONTACT, strikeLocalToWorld, type StrikeContact } from './strike-motor';

const ID = 'si_day_shift_';
const ENTRY_Y = .035;
const ROLL_Y = -.85;
const STAND_Y = 1.40;

export const SCAREGROUND_PUBLIC_ATTRACTION = {
  entryY: ENTRY_Y,
  rollY: ROLL_Y,
  standY: STAND_Y,
  attendant: v3(2573.72, ENTRY_Y, 350.56),
  attendantTalk: v3(2573.72, ENTRY_Y, 349.58),
  windingStand: v3(2576.36, ENTRY_Y, 351.19),
  windingPoint: v3(2576.19, ENTRY_Y, 350.18),
  score: v3(2573.03, ENTRY_Y, 354.86),
  rollPad: { width: 1.46, height: .66, depth: .25 },
  handPad: { width: 1.18, height: .58, depth: .22 },
  stations: [
    { name: 'Inspector', face: v3(2572.70, -.06, 369.53), roll: v3(2566.57, ROLL_Y + .48, 369.47), hand: v3(2577.52, STAND_Y + .91, 369.47) },
    { name: 'Landlord', face: v3(2572.70, -.06, 376.45), roll: v3(2566.79, ROLL_Y + .48, 376.39), hand: v3(2577.52, STAND_Y + .91, 376.39) },
    { name: 'Dentist', face: v3(2572.70, -.06, 383.19), roll: v3(2566.53, ROLL_Y + .48, 383.13), hand: v3(2577.52, STAND_Y + .91, 383.13) },
  ],
} as const;
const P = SCAREGROUND_PUBLIC_ATTRACTION;
const TOPPLE_END = .28, RETURN_BEGIN = 1.35, UPRIGHT_AT = 2.18;

type Receiver = 'roll' | 'hand' | 'poke';
interface Station {
  roll: Collider;
  hand: Collider;
  elapsed: number | null;
  received: Receiver | null;
  seen: boolean;
}
interface Round {
  armed: boolean;
  finished: boolean;
  stations: Station[];
}
const rounds = new WeakMap<Level, Round>();

export function appendScaregroundPublicAttraction(level: Level, b: Builder) {
  if (rounds.has(level)) return;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, material: string) => {
    b.floor(x0, z0, x1, z1, y, .68, material).id = ID + id;
  };
  const ramp = (id: string, x: number, z0: number, y0: number, z1: number, y1: number, width: number, material: string) => {
    b.ramp(x, y0, z0, x, y1, z1, width, material, .48).id = ID + id;
  };
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, material: string) =>
    b.box(x, y, z, hx, hy, hz, material, 0, ID + id);

  floor('shelter_join', 2565.85, 342.71, 2587.71, 351.44, ENTRY_Y, 'cobble');
  floor('queue', 2558.55, 350.80, 2590.39, 354.25, ENTRY_Y, 'cobble');
  floor('score_plinth', 2571.46, 353.48, 2574.63, 355.63, ENTRY_Y, 'cobble');
  floor('safe_bottom', 2558.44, 354, 2590.32, 391.68, -1.35, 'yard');
  floor('foot_return', 2582.22, 351.11, 2590.38, 391.86, ENTRY_Y, 'cobble');
  floor('south_assembly', 2558.45, 391.42, 2590.39, 397.16, ENTRY_Y, 'cobble');
  floor('closed_machine_bed', 2569.54, 364.74, 2575.97, 389.25, -.06, 'plank');

  ramp('roll_step_up', 2566.49, 354.04, ENTRY_Y, 358.47, 1.25, 4.90, 'copper');
  floor('roll_staging', 2564.04, 358.26, 2568.94, 360.61, 1.25, 'plank');
  ramp('roll_drop', 2566.49, 360.43, 1.25, 367.02, ROLL_Y, 4.90, 'plank');
  floor('roll_lane', 2562.41, 366.76, 2569.52, 387.41, ROLL_Y, 'plank');
  ramp('roll_runoff', 2566.61, 387.25, ROLL_Y, 391.61, ENTRY_Y, 5.16, 'plank');
  box('fold_roof', 2566.49, 2.66, 359.46, 2.45, .19, 1.09, 'iron');
  for (const x of [2564.09, 2568.89]) box('fold_post_' + x, x, 1.86, 359.41, .13, .61, 1.01, 'plank');

  ramp('upright_rise', 2578.30, 354.04, ENTRY_Y, 361.45, STAND_Y, 4.68, 'copper');
  floor('hand_lane', 2575.96, 361.26, 2580.64, 386.01, STAND_Y, 'plank');
  ramp('upright_exit', 2578.30, 385.83, STAND_Y, 391.63, ENTRY_Y, 4.68, 'plank');

  // Both side pockets lead back to the same dry assembly court, including the dirt beneath the decks.
  ramp('west_walking_recovery', 2560.25, 385.36, -1.35, 391.65, ENTRY_Y, 3.24, 'cobble');
  ramp('east_walking_recovery', 2581.47, 385.38, -1.35, 391.65, ENTRY_Y, 1.84, 'cobble');
  box('west_perimeter', 2558.55, -.72, 372.7, .12, .65, 18.52, 'iron');
  box('east_foot_perimeter', 2590.25, .47, 373.85, .13, .45, 20.85, 'iron');
  box('south_perimeter', 2574.44, .47, 397.01, 15.80, .45, .13, 'iron');
  box('east_gallery_guard', 2580.55, 1.78, 373.50, .09, .38, 11.85, 'iron');
  box('west_machine_guard', 2569.65, .43, 377.26, .11, .49, 11.56, 'iron');
  box('east_machine_guard', 2576.02, 1.75, 377.26, .09, .35, 10.99, 'iron');
  // The guard ends leave a dry walk out for visitors who jump into the centre bed.
  ramp('machine_end_to_floor', 2572.67, 388.85, -.06, 391.66, ENTRY_Y, 3.36, 'cobble');
  box('attendant', P.attendant.x, ENTRY_Y + .84, P.attendant.z, .39, .84, .32, 'stone').hidden = true;
  box('bell_stand', P.windingStand.x, ENTRY_Y + .42, P.windingStand.z, .41, .42, .31, 'iron');
  box('score_tower', P.score.x, ENTRY_Y + 1.09, P.score.z, 1.39, 1.09, .63, 'wood').hidden = true;

  const post = (x: number, y: number, z: number, yaw: number, words: string) =>
    b.prop('shopsign', x, y, z, yaw, .83, { text: words });
  post(2572.91, 3.00, 345.54, Math.PI, 'THE DAY SHIFT / PROP CHECK');
  post(2566.55, 3.14, 358.34, Math.PI, 'FOLD / ROLL THROUGH');
  post(2579.51, 2.11, 353.02, Math.PI, 'STAND / HAND PLATES');
  post(2586.71, 2.27, 355.08, Math.PI, 'WIDE FOOT WAY');
  post(2586.73, 2.27, 392.97, 0, 'FOOT RETURN / UNLOADING');

  const receiver = (name: string, p: V3, shape: typeof P.rollPad | typeof P.handPad) =>
    makeBox(ID + name, p.x, p.y, p.z, shape.width / 2, shape.height / 2, shape.depth / 2, 'wood');
  rounds.set(level, {
    armed: false, finished: false,
    stations: P.stations.map((v, i) => ({
      roll: receiver('roll_' + i, v.roll, P.rollPad), hand: receiver('hand_' + i, v.hand, P.handPad),
      elapsed: null, received: null, seen: false,
    })),
  });
}

function setRound(round: Round, armed: boolean) {
  round.armed = armed;
  round.finished = false;
  for (const station of round.stations) {
    station.elapsed = null;
    station.received = null;
    station.seen = false;
  }
}

export function resetScaregroundPublicAttraction(game: Game) {
  const round = rounds.get(game.level);
  if (round) setRound(round, false);
}

function contact(game: Game, station: Station, kind: Receiver) {
  station.elapsed = 0;
  station.received = kind;
  const where = kind === 'roll' ? station.roll.c : station.hand.c;
  game.sfx('clack', where.x, where.y, where.z);
}

function rollContact(game: Game, target: Collider, hit: Contact) {
  const p = game.player, before = p.prev, now = p.pos;
  const dz = now.z - before.z;
  if (p.form !== 'torso' || !p.grounded || p.speedH() < 3.1 || dz <= .003 || dz > .75) return false;
  const t = clamp((target.c.z - before.z) / dz, 0, 1);
  return sphereVs(target, lerp(before.x, now.x, t), lerp(before.y, now.y, t), lerp(before.z, now.z, t), p.r, hit);
}

function pokeReaches(game: Game, target: Collider, center: V3, origin: V3, radius: number, hit: Contact) {
  return origin.z < target.c.z && sphereVs(target, center.x, center.y, center.z, radius, hit)
    && clearThrustPath(game.cols, origin, center) && clearThrustPath(game.cols, origin, target.c);
}

function onHandLane(game: Game) {
  const p = game.player;
  const { x, z } = p.pos;
  return p.form === 'upright' && p.grounded && x > 2575.98 && x < 2580.65 && z > 364 && z < 386.05
    && Math.abs(p.pos.y - p.r - STAND_Y) < .27;
}

/** Optional exact receiver for alternate-attack prediction, mirroring the regular Poke contact. */
export function scaregroundPublicAttractionPokeReceiver(game: Game, origin: V3, yaw: number): boolean {
  const round = rounds.get(game.level);
  if (!round?.armed || !onHandLane(game)) return false;
  const center = strikeLocalToWorld(origin, yaw, v3(0, 0, POKE_CONTACT.forward));
  const hit: Contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
  return round.stations.some(s => s.elapsed === null && pokeReaches(game, s.hand, center, origin, POKE_CONTACT.radius, hit));
}

/** Call once after normal movement. The return value supports the existing on-contact indicator. */
export function stepScaregroundPublicAttraction(game: Game, dt: number): 'poke' | undefined {
  const round = rounds.get(game.level);
  if (!round?.armed) return;
  const p = game.player;
  const near = p.pos.x > 2558 && p.pos.x < 2591 && p.pos.z > 342 && p.pos.z < 399;
  const strike: StrikeContact | null = near && onHandLane(game) ? p.strikeContact() : null;
  const hit: Contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
  let poked = false;
  for (const station of round.stations) {
    if (station.elapsed !== null) {
      station.elapsed += dt;
      if (station.elapsed >= UPRIGHT_AT) {
        station.elapsed = null;
        station.received = null;
        station.seen = true;
      }
    } else if (near && rollContact(game, station.roll, hit)) {
      contact(game, station, 'roll');
    } else if (strike?.kind === 'poke' && !p.thrustHit.has(station.hand.id) &&
      pokeReaches(game, station.hand, strike.center, strike.origin, strike.radius, hit)) {
      p.thrustHit.add(station.hand.id);
      contact(game, station, 'poke');
      poked = true;
    }
  }
  if (round.stations.every(s => s.seen && s.elapsed === null)) {
    round.armed = false;
    round.finished = true;
    if (near) {
      game.sfx('lever', P.score.x, P.score.y + 1.36, P.score.z);
      game.toast('All three flats went down and came back up. Use the wide foot way for another round.');
    }
  }
  return poked ? 'poke' : undefined;
}

type LineClear = (a: V3, b: V3) => boolean;
export function scaregroundPublicAttractionInteract(game: Game, consider: SiConsider, clear: LineClear) {
  const round = rounds.get(game.level), p = game.player;
  if (!round || !p.grounded) return;
  const offer = (at: V3, range: number, label: string, kind: string, action: () => void) => {
    if (Math.abs(p.pos.y - p.r - at.y) < .60 && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < range &&
      clear(p.pos, v3(at.x, at.y + .65, at.z))) consider(at, range, label, kind, action);
  };
  offer(P.attendantTalk, 2, 'Talk to the flat dresser', 'talk', () => game.say([
    { who: 'Flat dresser', text: 'The living call these everyday visitors. We put them on springs so a good fright sends them home before they start asking questions.' },
    { who: 'Flat dresser', text: 'Wind the stand. Roll through the low pads or take the high walk and press the hand plates. Each works the same flat. Take the wide foot way back for another go.' },
  ]));
  offer(P.windingPoint, 1.46, round.armed ? 'Check the prop round' : 'Wind the flats for a round', 'lever', () => {
    if (!round.armed) {
      setRound(round, true);
      game.sfx('lever', P.windingStand.x, 1, P.windingStand.z);
    }
    game.toast('The flats are ready. Try the low roll or the raised hand plates.');
  });
  if (!round.armed || !onHandLane(game)) return;
  for (const station of round.stations) {
    const at = v3(station.hand.c.x, STAND_Y, station.hand.c.z - .63);
    if (station.elapsed !== null || p.pos.z >= station.hand.c.z - .08) continue;
    offer(at, 1.07, 'Press the hand plate', 'use', () => contact(game, station, 'hand'));
  }
}

export function scaregroundPublicAttractionPose(level: Level) {
  const round = rounds.get(level);
  if (!round) return;
  return {
    armed: round.armed,
    finished: round.finished,
    stations: round.stations.map(s => {
      const time = s.elapsed;
      const tilt = time === null ? 0 : time < TOPPLE_END ? smooth(time / TOPPLE_END)
        : 1 - smooth((time - RETURN_BEGIN) / (UPRIGHT_AT - RETURN_BEGIN));
      return { tilt, seen: s.seen, received: s.received };
    }),
  };
}
