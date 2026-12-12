import type { Collider } from './colliders';
import type { Game } from './game';
import { ROTOR } from './industrial';
import type { Builder, Level } from './level';
import { lerp, v3, type V3 } from './math';
import type { Player } from './player';

export interface CastingBelt {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  westY: number;
  eastY: number;
  speed: number;
}

export const CASTING_RETURN = {
  feed: { x0: 568.85, x1: 594.9, z0: 12.85, z1: 16.05, westY: 0, eastY: 0, speed: -8 },
  discharge: { x0: 564.4, x1: 568.89, z0: 12.85, z1: 16.05, westY: -1.45, eastY: 0, speed: -8 },
  inspect: { x0: 580.35, x1: 593.0, z0: 16.05, z1: 19.65, westY: 0, eastY: 0, speed: 8 },
  fork: { x0: 579.85, x1: 585.16, z: 16.05, bladeTop: 1.18 },
  feeler: { x0: 581.10, x1: 584.95, z0: 14.18, z1: 16.05 },
  castingSwitch: v3(582.25, 0, 15.13),
  castingTransfer: v3(582.65, 0, 17.89),
} as const;

const ID = 'industrial_castings_return_';
const installed = new WeakMap<Level, Collider>();
const dwell = new WeakMap<Game, number>();
const belts = [CASTING_RETURN.feed, CASTING_RETURN.discharge, CASTING_RETURN.inspect] as const;
export const castingBeltY = (belt: CastingBelt, x: number) =>
  lerp(belt.westY, belt.eastY, (x - belt.x0) / (belt.x1 - belt.x0));
export const castingsReturnPowered = (flags: ReadonlySet<string>) => flags.has(ROTOR);

/** The shared conveyor uses this only after its original lookup and applies its existing grip factor. */
export function castingsReturnBeltAt(p: Player, flags: ReadonlySet<string>): CastingBelt | undefined {
  if (!p.grounded || !castingsReturnPowered(flags)) return;
  const { x, z } = p.pos;
  return belts.find(belt => x > belt.x0 && x < belt.x1 && z > belt.z0 && z < belt.z1 &&
    Math.abs(p.pos.y - p.r - castingBeltY(belt, x)) < .16);
}

export function castingsReturnForkOpen(level: Level): boolean {
  return installed.get(level)?.on === false;
}

export function castingsReturnTransferReady(game: Game): boolean {
  return castingsReturnForkOpen(game.level) && (dwell.get(game) ?? 0) > .55;
}

export function resetCastingsReturnFork(game: Game) {
  dwell.delete(game);
  const blade = installed.get(game.level);
  if (blade) blade.on = true;
}

/** effectiveSpeed is the signed result of the normal conveyor response, before the normal shove. */
export function stepCastingsReturnFork(game: Game, dt: number, effectiveSpeed: number) {
  const blade = installed.get(game.level);
  if (!blade) return;
  const { feed, feeler, fork } = CASTING_RETURN;
  const p = game.player, { x, z } = p.pos;
  // A grip weakens the original shove. The feeler only responds on the marked piece of the feed.
  const gripping = x > feeler.x0 && x < feeler.x1 && z > feeler.z0 && z < feeler.z1 &&
    castingsReturnBeltAt(p, game.flags) === feed &&
    effectiveSpeed * feed.speed > 0 && Math.abs(effectiveSpeed) < Math.abs(feed.speed);
  const oldTime = dwell.get(game) ?? 0;
  const time = gripping ? 2.75 : Math.max(0, oldTime - dt);
  if (time !== oldTime) {
    if (time > 0) dwell.set(game, time);
    else dwell.delete(game);
  }
  const nearBlade = x > fork.x0 - p.r && x < fork.x1 + p.r &&
    Math.abs(z - fork.z) < p.r + .20 && Math.abs(p.pos.y - p.r) < 1.5;
  const wasOpen = !blade.on;
  const open = castingsReturnPowered(game.flags) && (time > 0 || (wasOpen && nearBlade));
  blade.on = !open;
  if (open !== wasOpen) game.sfx('lever', (fork.x0 + fork.x1) / 2, .6, fork.z);
}

export function castingsReturnContains(level: Level, p: V3): boolean {
  return installed.has(level) && p.x > 558.7 && p.x < 600.4 &&
    p.z > 8.25 && p.z < 24.1 && p.y > -2 && p.y < 5.5;
}

export function appendCastingsReturn(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const floor = (name: string, x0: number, z0: number, x1: number, z1: number, top: number, mat: string, depth = .55) => {
    b.floor(x0, z0, x1, z1, top, depth, mat).id = ID + name;
  };
  const ramp = (name: string, a: V3, z: V3, width: number, mat: string) => {
    b.ramp(a.x, a.y, a.z, z.x, z.y, z.z, width, mat, .58).id = ID + name;
  };
  const rim = (name: string, a: V3, z: V3, tint: string, height: number) => {
    b.ramp(a.x, a.y + height, a.z, z.x, z.y + height, z.z, .18, tint, height + .15).id = ID + name;
  };
  const { feed, discharge, inspect, fork } = CASTING_RETURN;

  floor('loading_floor_join', 597.75, 8.58, 600.28, 12.72, 0, 'plank');
  floor('raised_work_floor', 568.58, 8.43, 598.18, 23.83, -.075, 'yard', 2.35);
  floor('low_receiver', 558.9, 10.54, 564.66, 23.83, -1.45, 'yard', 1.54);
  ramp('dry_foot_grade', v3(564.52, -1.45, 21.34), v3(568.78, -.075, 21.34), 4.62, 'plank');
  floor('feed_belt', feed.x0, feed.z0, feed.x1, feed.z1, feed.eastY, 'iron');
  floor('inspection_belt', inspect.x0, inspect.z0, inspect.x1, inspect.z1, inspect.eastY, 'iron');
  ramp('lower_rollers', v3(discharge.x0, discharge.westY, (discharge.z0 + discharge.z1) / 2),
    v3(discharge.x1, discharge.eastY, (discharge.z0 + discharge.z1) / 2), discharge.z1 - discharge.z0, 'iron');
  floor('discharge_pan', 561.22, discharge.z0, 564.63, discharge.z1, -1.425, 'iron', .15);

  rim('feed_near_rail', v3(568.87, 0, 12.75), v3(594.95, 0, 12.75), 'iron', .22);
  rim('feed_far_before_fork', v3(585.16, 0, fork.z), v3(594.9, 0, fork.z), 'copper', .95);
  rim('feed_far_after_fork', v3(568.85, 0, fork.z), v3(fork.x0, 0, fork.z), 'copper', .95);
  rim('inspection_back', v3(580.36, 0, 19.72), v3(590.44, 0, 19.72), 'iron', .31);
  rim('lower_roller_near', v3(564.4, -1.45, 12.75), v3(568.88, 0, 12.75), 'iron', .36);
  rim('lower_roller_far', v3(564.4, -1.45, 16.11), v3(568.88, 0, 16.11), 'iron', .57);
  rim('foot_grade_edge', v3(564.52, -1.45, 23.56), v3(568.78, -.075, 23.56), 'copper', .61);
  rim('apron_far_edge', v3(568.74, -.075, 23.66), v3(598.08, -.075, 23.66), 'iron', .60);
  rim('apron_near_edge', v3(568.76, -.075, 8.52), v3(597.65, -.075, 8.52), 'iron', .60);
  rim('low_stop', v3(559.02, -1.45, 10.66), v3(559.02, -1.45, 23.64), 'copper', .86);
  rim('receiving_near_edge', v3(559.02, -1.45, 10.63), v3(564.5, -1.45, 10.63), 'iron', .59);
  rim('receiving_far_edge', v3(559.02, -1.45, 23.72), v3(564.5, -1.45, 23.72), 'iron', .59);
  // Short guards protect the open shoulders either side of the incline mouths and the bridge join.
  rim('join_near', v3(597.72, -.075, 8.56), v3(600.17, 0, 8.56), 'iron', .57);
  rim('join_far', v3(598.08, 0, 12.76), v3(600.17, 0, 12.76), 'iron', .57);
  rim('work_floor_end', v3(598.02, -.075, 12.78), v3(598.02, -.075, 23.66), 'iron', .58);
  rim('south_west_end', v3(568.71, -.075, 8.54), v3(568.71, -.075, 12.68), 'iron', .61);
  rim('center_west_end', v3(568.73, -.075, 16.22), v3(568.73, -.075, 18.91), 'iron', .61);

  const blade = b.box((fork.x0 + fork.x1) / 2, fork.bladeTop / 2, fork.z, (fork.x1 - fork.x0) / 2,
    fork.bladeTop / 2, .11, 'iron', 0, ID + 'movable_points');
  blade.hidden = true;
  installed.set(level, blade);
  for (const x of [559.75, 564.35]) for (const z of [11.76, 17.88]) {
    b.box(x, .16, z, .14, 1.61, .14, 'iron', 0, ID + 'receiver_post_' + x + '_' + z);
  }
  floor('receiver_canopy', 559.34, 11.51, 564.61, 18.13, 2.04, 'iron', .23);
  b.box(562.15, -1.04, 16.95, 1.4, .41, .45, 'wood', 0, ID + 'receiving_rack');
  b.box(593.93, .32, 18.35, .57, .32, 1.03, 'wood', 0, ID + 'inspection_rack');
  b.box(595.73, .44, 14.49, .56, .44, 1.50, 'iron', 0, ID + 'feed_frame');

  const board = (x: number, y: number, z: number, yaw: number, text: string) =>
    b.prop('shopsign', x, y, z, yaw, .82, { text });
  board(597.34, 1.71, 12.78, Math.PI / 2, 'FINISHED CASTINGS / WEST');
  board(581.90, 2.16, 12.76, 0, 'FOLD / STEER AGAINST FLOW');
  board(582.47, 2.04, 20.39, Math.PI, 'CLUTCH TRANSFER / INSPECTION');
  board(561.81, .40, 17.35, Math.PI, 'DISCHARGE / FOOT GRADE');
}
