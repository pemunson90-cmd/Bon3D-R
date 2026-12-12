// Attack steering is a one-time correction. Collision and encounter windows still decide contact.
import { Collider, Contact, sphereVs } from './colliders';
import { V3, clamp, v3, wrapAngle } from './math';

export type AimKind = 'threat' | 'object';
export interface AimTarget {
  pos: V3;
  colliderId?: string;
  kind?: AimKind;
}
export interface ThrustAim {
  readonly target: AimTarget;
  readonly yaw: number;
  readonly correction: number;
}
const degrees = (n: number) => n * Math.PI / 180;
export const AIM = { reach: 3.5, cone: degrees(35), correction: degrees(12), height: 1.4 };

const DIRECT_OBJECT = degrees(7);
const DIRECT_LEAD = degrees(5);
const COMPETING_DIRECTION = degrees(6);
/** Sweep the attack's sight line, including thin walls. A target's own collider is ignored. */
export function clearThrustPath(cols: readonly Collider[], from: V3, to: V3, targetId?: string): boolean {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const length = Math.hypot(dx, dy, dz);
  const steps = Math.max(1, Math.ceil(length / .08));
  const mx = (from.x + to.x) * .5, my = (from.y + to.y) * .5, mz = (from.z + to.z) * .5;
  const hit: Contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
  // Reject whole districts once per ray before sampling nearby actual solids.
  for (const c of cols) {
    if (!c.on || c.id === targetId) continue;
    const x = c.c.x - mx, y = c.c.y - my, z = c.c.z - mz;
    const reach = c.br + length * .5 + .06;
    if (x*x + y*y + z*z > reach*reach) continue;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (sphereVs(c, from.x + dx*t, from.y + dy*t, from.z + dz*t, .06, hit) && hit.depth > .001) return false;
    }
  }
  return true;
}

interface Candidate extends ThrustAim {
  readonly angle: number;
  readonly score: number;
}

export function selectThrustAim(from: V3, manualYaw: number, targets: readonly AimTarget[], cols: readonly Collider[], contactReach = 1.15): ThrustAim | undefined {
  let threat: Candidate | undefined;
  let object: Candidate | undefined;
  let direct: Candidate | undefined;
  for (const target of targets) {
    const dx = target.pos.x - from.x, dz = target.pos.z - from.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.15 || distance > AIM.reach || Math.abs(target.pos.y - from.y) > AIM.height) continue;
    const difference = wrapAngle(Math.atan2(dx, dz) - manualYaw);
    const angle = Math.abs(difference);
    if (angle > AIM.cone || !clearThrustPath(cols, from, target.pos, target.colliderId)) continue;
    const correction = clamp(difference, -AIM.correction, AIM.correction);
    const yaw = manualYaw + correction;
    // The corrected forward blade must still have room, even when its target ray just skirts a wall.
    const travel = Math.min(contactReach, distance);
    const end = v3(from.x + Math.sin(yaw) * travel, from.y, from.z + Math.cos(yaw) * travel);
    if (!clearThrustPath(cols, from, end, target.colliderId)) continue;
    const candidate: Candidate = { target, yaw, correction, angle, score: angle + distance * 0.04 };
    if (!direct || candidate.score < direct.score) direct = candidate;
    if (target.kind === 'threat' && (!threat || candidate.score < threat.score)) threat = candidate;
    if (target.kind === 'object' && (!object || candidate.angle < object.angle || (candidate.angle === object.angle && candidate.score < object.score))) object = candidate;
  }
  if (!threat) return direct;
  // A precise point at a crate or gong stays an environmental strike.
  if (object && object.angle <= DIRECT_OBJECT && threat.angle > object.angle + DIRECT_LEAD) return object;
  // Prefer a threat on the committed line when an object competes for the same gesture.
  if (direct?.target.kind === 'object' && threat.angle <= AIM.correction
    && threat.angle <= direct.angle + COMPETING_DIRECTION) return threat;
  return direct;
}

export function assistedThrustYaw(from: V3, manualYaw: number, targets: readonly AimTarget[], cols: readonly Collider[]): number | undefined {
  return selectThrustAim(from, manualYaw, targets, cols)?.yaw;
}
