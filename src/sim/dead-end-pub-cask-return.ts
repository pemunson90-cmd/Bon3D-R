import type { Game } from './game';
import type { GripTarget } from './grip';
import { Builder, type Level } from './level';
import { v3 } from './math';

export const PUB_CASK_PARKED = 'dead_end_pub_ullage_cask_parked';
export const PUB_CASK_RETURN = {
  start: v3(347.55, 2.31, 347.5),
  axis: v3(1, 0, 0),
  length: 2.63,
  half: v3(1.06, .65, .63),
  rampWidth: 2.26,
  northToe: 341.22,
  southToe: 354.32,
  northSeam: 346.75,
  southSeam: 348.25,
} as const;

const sites = new WeakMap<Level, GripTarget>();
export const pubCaskReturnTarget = (level: Level) => sites.get(level);

export function appendPubCaskReturn(level: Level) {
  if (sites.has(level)) return;
  const b = new Builder();
  const { start, axis, length, half, rampWidth, northToe, southToe, northSeam, southSeam } = PUB_CASK_RETURN;

  // The runners use the existing bartop as a flat transfer deck. Each end
  // overlaps its lip without covering either of the original floor openings.
  b.ramp(start.x, 0, northToe, start.x, start.y, northSeam, rampWidth, 'plank', .18).id = 'pub_cask_stock_grade';
  b.ramp(start.x, 0, southToe, start.x, start.y, southSeam, rampWidth, 'plank', .18).id = 'pub_cask_public_grade';
  // The uphill end reaches the pull side directly, one lane east of the sled.
  // The stool at (349.6, 349.3) is below this tread's underside.
  b.ramp(349.55, 0, 352.87, 349.55, start.y, southSeam, 1.60, 'plank', .18).id = 'pub_cask_grip_tread';
  const solid = b.box(start.x, start.y + half.y, start.z, half.x, half.y, half.z, 'wood', 0, 'pub_cask_sled');
  solid.hidden = true;

  const target: GripTarget = {
    id: 'pub_cask_return_handle',
    label: 'Grip the tipped cask cradle from the arrow side',
    start, axis, length, solid, flag: PUB_CASK_PARKED,
    reward: 'Cask on its drain stop. The counter walk is clear in both directions.',
  };
  level.colliders.push(...b.cols);
  level.gripTargets.push(target);
  sites.set(level, target);
}

export function pubCaskReturnGripAvailable(game: Game, target: GripTarget) {
  return target !== pubCaskReturnTarget(game.level)
    || (game.zone === 'pub' && game.flags.has('pub_shift_done') && game.player.caps.has('ac_grip'));
}
