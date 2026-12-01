// Shared cart dimensions and transforms. Track samples and travel rules stay in rail.ts/game.ts.
import { V3, lerp, wrapAngle } from './math';

export const RAIL_HALF_GAUGE = 0.48;
export const RAIL_HEIGHT = 0.12;
// The lowest posed bone reaches 0.49 m below the root. The tub floor tops out at 0.48 m.
export const CART_RIDER_HEIGHT = 1.0;

// Existing rendered tub: floor, walls, then rim. Keep the top open for ordinary jumps.
export const CART_BODY_BOXES = [
  { x: 0, y: 0.42, z: 0, w: 1.5, h: 0.12, d: 2.1, copper: false },
  { x: -0.74, y: 0.8, z: 0, w: 0.1, h: 0.7, d: 2.1, copper: true },
  { x: 0.74, y: 0.8, z: 0, w: 0.1, h: 0.7, d: 2.1, copper: true },
  { x: 0, y: 0.8, z: 1.04, w: 1.5, h: 0.7, d: 0.1, copper: true },
  { x: 0, y: 0.8, z: -1.04, w: 1.5, h: 0.7, d: 0.1, copper: true },
  { x: -0.76, y: 1.18, z: 0, w: 0.14, h: 0.1, d: 2.3, copper: false },
  { x: 0.76, y: 1.18, z: 0, w: 0.14, h: 0.1, d: 2.3, copper: false },
  { x: 0, y: 1.18, z: 1.08, w: 1.66, h: 0.1, d: 0.14, copper: false },
  { x: 0, y: 1.18, z: -1.08, w: 1.66, h: 0.1, d: 0.14, copper: false },
] as const;

// Wheels occupy the gap beneath the floor. Their tight box bounds stop a torso rolling through them.
export const CART_COLLISION_BOXES = [
  ...CART_BODY_BOXES,
  ...[-0.7, 0.7].flatMap(z => [
    { x: 0, y: 0.3, z, w: 1.14, h: 0.12, d: 0.12 },
    ...[-RAIL_HALF_GAUGE, RAIL_HALF_GAUGE].map(x => ({ x, y: 0.3, z, w: 0.12, h: 0.6, d: 0.6 })),
  ]),
];

export interface CartPlacement {
  pos: V3; prev: V3; hopY: number; prevHop: number;
  yaw: number; prevYaw: number; pitch: number; prevPitch: number;
}
export interface CartPose extends V3 { yaw: number; pitch: number }

export function cartPose(c: CartPlacement, alpha = 1): CartPose {
  return {
    x: lerp(c.prev.x, c.pos.x, alpha),
    y: lerp(c.prev.y, c.pos.y, alpha) + RAIL_HEIGHT / 2 + lerp(c.prevHop, c.hopY, alpha),
    z: lerp(c.prev.z, c.pos.z, alpha),
    yaw: c.prevYaw + wrapAngle(c.yaw - c.prevYaw) * alpha,
    pitch: lerp(c.prevPitch, c.pitch, alpha),
  };
}

/** Same YXZ transform as the rendered cart. Writes either a rider anchor or a tub box centre. */
export function cartPoint(pose: CartPose, local: V3, out: V3): V3 {
  const sy = Math.sin(pose.yaw), cy = Math.cos(pose.yaw), sp = Math.sin(pose.pitch), cp = Math.cos(pose.pitch);
  const z = local.y * sp + local.z * cp;
  out.x = pose.x + local.x * cy + z * sy;
  out.y = pose.y + local.y * cp - local.z * sp;
  out.z = pose.z - local.x * sy + z * cy;
  return out;
}

const torsoSeat: V3 = { x: 0, y: CART_RIDER_HEIGHT, z: 0 };
const uprightSeat: V3 = { x: 0, y: CART_RIDER_HEIGHT - 0.05, z: 0 };
export const cartRiderLocal = (upright: boolean): V3 => upright ? uprightSeat : torsoSeat;
