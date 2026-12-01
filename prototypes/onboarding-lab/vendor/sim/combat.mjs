// Small, optional correction at the start of a poke. Collision and boss windows still decide hits.
import {                              sphereVs } from './colliders.mjs';
import {          clamp } from './math.mjs';

                                                           
export const AIM = { reach: 3.5, cone: Math.PI * 35 / 180, correction: Math.PI * 12 / 180, height: 1.4 };

/** Sweep the attack's sight line, including thin walls. A target's own collider is ignored. */
export function clearThrustPath(cols            , from    , to    , targetId         )          {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.08));
  const hit          = { nx: 0, ny: 0, nz: 0, depth: 0 };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    for (const c of cols) {
      if (!c.on || c.id === targetId) continue;
      if (sphereVs(c, from.x + dx * t, from.y + dy * t, from.z + dz * t, 0.06, hit) && hit.depth > 0.001) return false;
    }
  }
  return true;
}

export function assistedThrustYaw(from    , manualYaw        , targets             , cols            )                     {
  let best = Infinity, result                    ;
  for (const target of targets) {
    const dx = target.pos.x - from.x, dz = target.pos.z - from.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.15 || distance > AIM.reach || Math.abs(target.pos.y - from.y) > AIM.height) continue;
    const difference = Math.atan2(Math.sin(Math.atan2(dx, dz) - manualYaw), Math.cos(Math.atan2(dx, dz) - manualYaw));
    if (Math.abs(difference) > AIM.cone || !clearThrustPath(cols, from, target.pos, target.colliderId)) continue;
    const score = Math.abs(difference) + distance * 0.04;
    if (score < best) { best = score; result = manualYaw + clamp(difference, -AIM.correction, AIM.correction); }
  }
  return result;
}
