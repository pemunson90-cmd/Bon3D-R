// Shared original-arm pose and hit phase. Coordinates are local to the upright body.
import { clamp, v3, type V3 } from './math';

export const AC_BACKHAND = { duration: .34, cooldown: .5, window: .85, radius: .28 };

export function backhandPose(remaining: number) {
  const phase = clamp(1 - remaining / AC_BACKHAND.duration, 0, 1);
  const sweep = clamp((phase - .1) / .7, 0, 1);
  const yaw = -1.25 + 2.7 * sweep * sweep * (3 - 2 * sweep);
  const shoulderX = -.6, elbowX = -.55;
  // .4m humerus, .38m to the palm, .05m to its striking knuckles.
  const reach = -.4 * Math.sin(shoulderX) - .43 * Math.sin(shoulderX + elbowX);
  const shoulder = v3(.35, 1.32, .01);
  const hand = v3(shoulder.x + Math.sin(yaw) * reach,
    shoulder.y - .4 * Math.cos(shoulderX) - .43 * Math.cos(shoulderX + elbowX),
    shoulder.z + Math.cos(yaw) * reach);
  return { shoulderX, elbowX, yaw, hand, shoulder, active: phase >= .2 && phase <= .8 };
}

export function backhandStrike(pos: V3, yaw: number, remaining: number) {
  const pose = backhandPose(remaining), c = Math.cos(yaw), s = Math.sin(yaw);
  const world = (p: V3) => v3(pos.x + c * p.x + s * p.z, pos.y + p.y, pos.z - s * p.x + c * p.z);
  return { center: world(pose.hand), origin: world(pose.shoulder), radius: AC_BACKHAND.radius, active: pose.active };
}
