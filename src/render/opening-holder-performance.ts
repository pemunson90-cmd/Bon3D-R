import type { Group } from 'three/webgpu';
import { clamp, lerp, smooth, type V3 } from '../sim/math';
import { poseOpeningSkullHolder } from './skull-holder-acting';

import { OPENING_IMPACT_TIME } from '../sim/dead-end-region-origin';
export const OPENING_HOLDER_RETREAT = 3.4;
export const OPENING_HOLDER_EXIT = 8.6;
const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

function easeIn(time: number, start: number, end: number): number {
  return smooth(clamp((time - start) / (end - start), 0, 1));
}

/** Render-only staging. The caller retains the existing flash, sounds and captions. */
export function updateOpeningHolderPerformance(root: Group, time: number, arenaOrigin: V3, heroOrigin?: V3) {
  root.visible = time < OPENING_HOLDER_EXIT;

  const heroX = heroOrigin?.x ?? arenaOrigin.x;
  const heroZ = heroOrigin?.z ?? arenaOrigin.z + 13;
  const swingYaw = Math.atan2(heroX - arenaOrigin.x + 6, heroZ - arenaOrigin.z + 1);
  const reduce = reducedMotion?.matches ?? false;
  const travel = clamp((time - OPENING_HOLDER_RETREAT) / 5, 0, 1);
  const turn = clamp((time - OPENING_HOLDER_RETREAT) / 1.2, 0, 1);

  // One blow is already in the cut. The support hand keeps its load while the
  // free wrist completes the stroke, then the back edge of the cloak settles.
  const stroke = reduce ? 1 : easeIn(time, 0, OPENING_IMPACT_TIME);
  const follow = stroke * (1 - easeIn(time, reduce ? .82 : .30, reduce ? 1.24 : 1.08));
  const cloakSwing = reduce ? follow : easeIn(time, .08, .32) * (1 - easeIn(time, .44, 1.26));
  const carry = easeIn(time, 1.15, 2.65);
  const trail = easeIn(time, OPENING_HOLDER_RETREAT, 4.45) * (1 - easeIn(time, 7.5, 8.4));

  const press = reduce ? 0 : .46 * follow;
  root.position.set(arenaOrigin.x - 6 - 26 * travel + Math.sin(swingYaw) * press,
    arenaOrigin.y - 1.5 * travel, arenaOrigin.z - 1 + 7 * travel + Math.cos(swingYaw) * press);
  const bracedHeading = lerp(.9, swingYaw + .32, .52 * follow);
  root.rotation.set(.13 * follow - .034 * trail, bracedHeading + 2.6 * turn, -.082 * follow + .031 * trail, 'YXZ');
  root.scale.setScalar(1 - .25 * travel);
  poseOpeningSkullHolder(root, { follow, carry, cloakSwing, trail });
}
