// Original-arm wind-up, sweep and follow-through in upright body coordinates.
import { clamp, lerp, smooth, v3, type V3 } from './math';
import { strikeLocalToWorld, type StrikeContact, type StrikeSide } from './strike-motor';

export const AC_BACKHAND = { duration: .4, cooldown: .55, window: 1.08, radius: .39 };
const SHOULDER_X = .35, SHOULDER_Y = 1.32, SHOULDER_Z = .01;
const HUMERUS = .4, TO_KNUCKLES = .46;

export function backhandPose(remaining: number, side: StrikeSide = 1) {
  const phase = clamp(1 - remaining / AC_BACKHAND.duration, 0, 1);
  const wind = smooth(phase / .22);
  const sweep = smooth((phase - .22) / .54);
  const recover = smooth((phase - .76) / .24);
  const extend = smooth((phase - .15) / .19) * (1 - recover);
  const yaw = side * (lerp(.4, 1.8, wind) - 3.14 * sweep + 1.34 * recover);
  const shoulderX = lerp(-.48, -1.32, extend);
  const elbowX = lerp(-.85, -.23, extend);
  const reach = -HUMERUS * Math.sin(shoulderX) - TO_KNUCKLES * Math.sin(shoulderX + elbowX);
  const crouch = .40 * extend;
  const shoulder = v3(side * SHOULDER_X, SHOULDER_Y - crouch, SHOULDER_Z);
  const hand = v3(
    shoulder.x + Math.sin(yaw) * reach,
    shoulder.y - HUMERUS * Math.cos(shoulderX) - TO_KNUCKLES * Math.cos(shoulderX + elbowX),
    shoulder.z + Math.cos(yaw) * reach,
  );
  return {
    side, phase, shoulderX, elbowX, yaw, hand, shoulder, crouch,
    braceShoulderX: -.55 - .25 * wind * (1 - recover),
    braceYaw: -side * (.22 + .22 * sweep * (1 - recover)),
    braceElbowX: -1.1,
    active: remaining > 0 && phase >= .28 && phase <= .72,
  };
}

export function backhandStrike(pos: V3, yaw: number, remaining: number, side: StrikeSide = 1): StrikeContact & { active: boolean } {
  const pose = backhandPose(remaining, side);
  return {
    kind: 'backhand', yaw, center: strikeLocalToWorld(pos, yaw, pose.hand),
    origin: strikeLocalToWorld(pos, yaw, pose.shoulder), radius: AC_BACKHAND.radius, active: pose.active,
  };
}
