import { makeBox, makeCyl, type Collider } from './colliders';
import type { Game } from './game';
import { Builder, type Level } from './level';
import { lerp, smooth, v3, type V3 } from './math';
import { MOON_SERVICE_FREIGHT_PROFILE } from './moon-service';

export const MOON_FREIGHT_DRESSED = 'moon_service_blank_dressed';
const LOAD = v3(3271, 3, 190.45);
export const MOON_FREIGHT_CHOCK = v3(3268.2, 3, 190.45);
const DOCK = v3(3264, 0, 247.9);
const BENCH = v3(3264, .76, 250.14);
const HANDLE = v3(3266.24, 0, 249.1);
const CRADLE_HEIGHT = .76;
const BLANK_HEIGHT = .3;
const CRADLE_HALF_WIDTH = 1.06;
const CRADLE_HALF_LENGTH = 1.1;
const TRANSFER_SECONDS = .7;

type Stage = 'loaded' | 'rolling' | 'docked' | 'seating' | 'dressed';
interface FreightState { stage: Stage; distance: number; transfer: number }
interface CradlePose { pos: V3; pitch: number; yaw: number }
type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;

const waypoints = [LOAD, ...MOON_SERVICE_FREIGHT_PROFILE.map(([x, z, y]) => v3(x, y, z)), DOCK];
let distanceAlong = 0;
const sections = waypoints.slice(1).map((end, i) => {
  const start = waypoints[i];
  const length = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
  const from = distanceAlong;
  distanceAlong += length;
  return { start, end, from, length, to: distanceAlong };
});
const RUN_LENGTH = distanceAlong;

const solids = new WeakMap<Level, { cradle: Collider; seatedBlank: Collider }>();
const runs = new WeakMap<Game, FreightState>();

function poseAt(distance: number): CradlePose {
  const span = sections.find(segment => distance <= segment.to) ?? sections[sections.length - 1];
  const { start, end, from, length } = span;
  const t = Math.max(0, Math.min(1, (distance - from) / length));
  const dx = end.x - start.x, dy = end.y - start.y, dz = end.z - start.z;
  return {
    pos: v3(lerp(start.x, end.x, t), lerp(start.y, end.y, t), lerp(start.z, end.z, t)),
    pitch: -Math.atan2(dy, Math.hypot(dx, dz)),
    yaw: Math.atan2(dx, dz),
  };
}

function syncSolids(game: Game, pose: CradlePose, dressed = false) {
  const pair = solids.get(game.level);
  if (!pair) return;
  const { cradle, seatedBlank } = pair;
  // The box stays upright as the wheels follow the grade. Its footprint gives
  // the curved route a little clearance around the tapered stone.
  const halfHeight = (CRADLE_HEIGHT + (dressed ? 0 : BLANK_HEIGHT)) / 2;
  const { pos } = pose;
  cradle.c.x = pos.x; cradle.c.y = pos.y + halfHeight; cradle.c.z = pos.z;
  cradle.h.y = halfHeight;
  cradle.br = Math.hypot(cradle.h.x, halfHeight, cradle.h.z);
  seatedBlank.on = dressed;
}

export function restoreMoonFreight(game: Game): FreightState {
  const dressed = game.flags.has(MOON_FREIGHT_DRESSED);
  const distance = dressed ? RUN_LENGTH : 0;
  const run: FreightState = { stage: dressed ? 'dressed' : 'loaded', distance, transfer: dressed ? 1 : 0 };
  runs.set(game, run);
  syncSolids(game, poseAt(distance), dressed);
  return run;
}

function runFor(game: Game) {
  return runs.get(game) ?? restoreMoonFreight(game);
}

export function appendMoonFreight(level: Level) {
  const b = new Builder();
  const body = makeBox('moon_freight_cradle', LOAD.x, LOAD.y + CRADLE_HEIGHT / 2, LOAD.z,
    CRADLE_HALF_WIDTH, CRADLE_HEIGHT / 2, CRADLE_HALF_LENGTH, 'iron');
  body.hidden = true;
  const rest = makeCyl('moon_freight_seated_blank', BENCH.x, BENCH.y + BLANK_HEIGHT / 2, BENCH.z,
    .89, BLANK_HEIGHT / 2, 'stone');
  rest.hidden = true;
  rest.on = false;
  solids.set(level, { cradle: body, seatedBlank: rest });
  b.cols.push(body, rest);
  b.box(MOON_FREIGHT_CHOCK.x, MOON_FREIGHT_CHOCK.y + .43, MOON_FREIGHT_CHOCK.z, .34, .43, .38, 'iron', 0, 'moon_freight_chock_base');
  b.box(BENCH.x, .33, BENCH.z, 1.01, .33, .91, 'plank', 0, 'moon_freight_bench');
  b.box(BENCH.x, .71, BENCH.z, 1.12, .05, .96, 'iron', 0, 'moon_freight_bench_top');
  // Two flanking stops leave room to approach the bench from either side.
  for (const side of [-1, 1]) {
    b.box(DOCK.x + side * 1.52, .14, DOCK.z + .67, .27, .14, .55, 'iron', 0, 'moon_freight_dock_stop_' + side);
  }
  b.prop('shopsign', MOON_FREIGHT_CHOCK.x, 4.42, MOON_FREIGHT_CHOCK.z + .34, Math.PI, .76, { text: 'CRADLE CHOCK' });
  b.prop('shopsign', BENCH.x, 2.1, BENCH.z + .75, Math.PI, .88, { text: 'DRESSING BENCH' });
  b.prop('shopsign', 3256.8, 1.75, 246.8, 0, .95, { text: 'WALK BACK / WEST' });
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
}

export function moonFreightInteract(game: Game, consider: Consider) {
  const p = game.player;
  if (p.pos.x < 3258 || p.pos.x > 3274 || p.pos.z < 186 || p.pos.z > 254) return;
  const run = runFor(game);
  const feet = p.pos.y - p.r;
  if (run.stage === 'loaded' && Math.abs(feet - MOON_FREIGHT_CHOCK.y) < .8) {
    consider(MOON_FREIGHT_CHOCK, 1.95, 'Pull the cradle chock', 'lever', () => {
      run.stage = 'rolling';
      game.sfx('lever', MOON_FREIGHT_CHOCK.x, MOON_FREIGHT_CHOCK.y, MOON_FREIGHT_CHOCK.z);
      game.toast('Cradle released. Follow the stone bed to the dressing bench.');
    });
  }
  if ((run.stage === 'docked' || run.stage === 'dressed') && Math.abs(feet - HANDLE.y) < .8) {
    consider(HANDLE, 1.95, run.stage === 'docked' ? 'Slide blank onto the bench' : 'Inspect dressed blank', 'use', () => {
      if (run.stage === 'dressed') {
        game.toast('The blank is on the dressing bench. Follow the west rail to walk back to the casino.');
      } else {
        run.stage = 'seating';
        game.sfx('lever', HANDLE.x, HANDLE.y, HANDLE.z);
      }
    });
  }
}

export function stepMoonFreight(game: Game, dt: number) {
  const run = runs.get(game);
  if (!run) return;
  if (run.stage === 'rolling') {
    const current = poseAt(run.distance);
    const speed = Math.min(9, Math.sqrt(8 + 13 * Math.max(0, LOAD.y - current.pos.y)));
    const approach = Math.max(.9, (RUN_LENGTH - run.distance) * 2.5);
    const next = Math.min(RUN_LENGTH, run.distance + Math.min(speed, approach) * dt);
    const pose = poseAt(next);
    const p = game.player;
    const feet = p.pos.y - p.r;
    // Wait for the path to clear. The cradle never deals damage or pushes a
    // rolling player toward the edge of the cut.
    if (feet >= pose.pos.y - 1.8 && feet <= pose.pos.y + CRADLE_HEIGHT + BLANK_HEIGHT + .25
      && Math.abs(p.pos.x - pose.pos.x) < CRADLE_HALF_WIDTH + p.r + .2
      && Math.abs(p.pos.z - pose.pos.z) < CRADLE_HALF_LENGTH + p.r + .2) return;
    run.distance = next;
    syncSolids(game, pose);
    if (next === RUN_LENGTH) {
      run.stage = 'docked';
      game.sfx('land', DOCK.x, DOCK.y, DOCK.z);
      if (Math.hypot(p.pos.x - DOCK.x, p.pos.z - DOCK.z) < 15) {
        game.toast('The cradle is docked. Take the handle beside the dressing bench.');
      }
    }
  } else if (run.stage === 'seating') {
    run.transfer = Math.min(1, run.transfer + dt / TRANSFER_SECONDS);
    if (run.transfer === 1) {
      run.stage = 'dressed';
      game.flags.add(MOON_FREIGHT_DRESSED);
      syncSolids(game, poseAt(RUN_LENGTH), true);
      game.save();
      game.toast('Blank seated on the dressing bench. Walk back up the west ramp.');
    }
  }
}

export function moonFreightDisplay(game: Game) {
  const run = runFor(game);
  const cradle = poseAt(run.distance);
  const t = smooth(run.transfer);
  const blank = v3(cradle.pos.x, lerp(cradle.pos.y + CRADLE_HEIGHT, BENCH.y, t), lerp(cradle.pos.z, BENCH.z, t));
  return { cradle, blank, chockRaised: run.stage === 'loaded' };
}
