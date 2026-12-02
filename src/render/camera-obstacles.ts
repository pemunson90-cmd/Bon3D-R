import { Collider, makeBox, makeCyl, sphereVs } from '../sim/colliders';
import type { Level } from '../sim/level';
import type { V3 } from '../sim/math';
import { architectureBoxes, STATION_POSTS } from './architecture';

const propsByLevel = new WeakMap<Level, Collider[]>();
const contact = { nx: 0, ny: 0, nz: 0, depth: 0 };

function propObstacles(level: Level) {
  const cached = propsByLevel.get(level);
  if (cached) return cached;
  const obstacles: Collider[] = [];
  level.props.forEach((p, i) => {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    if (p.type === 'stationroof') {
      for (const [x, z] of STATION_POSTS) {
        obstacles.push(makeCyl(`camera_post_${i}_${x}_${z}`, p.x + p.s * (x * c + z * s),
          p.y + 1.5 * p.s, p.z + p.s * (z * c - x * s), 0.09 * p.s, 1.5 * p.s, ''));
      }
    }
    architectureBoxes(p.type).forEach((b, j) => {
      obstacles.push(makeBox(`camera_prop_${i}_${j}`, p.x + p.s * (b.x * c + b.z * s), p.y + p.s * b.y,
        p.z + p.s * (b.z * c - b.x * s), p.s * b.w / 2, p.s * b.h / 2, p.s * b.d / 2,
        '', p.yaw + (b.yaw ?? 0), b.pitch ?? 0));
    });
  });
  propsByLevel.set(level, obstacles);
  return obstacles;
}

/** Keep the camera's view volumes separate from movement and gameplay queries. */
export function cameraObstacles(level: Level, solids: Collider[], target: V3, reach: number, includeProps = false): Collider[] {
  const nearby = (c: Collider) => {
    const dx = c.c.x - target.x, dy = c.c.y - target.y, dz = c.c.z - target.z;
    return dx * dx + dy * dy + dz * dz <= (reach + c.br) ** 2;
  };
  return solids.filter(c => c.on && nearby(c) && (
    !c.noCam || (!c.hidden && (c.mat === 'tower' || (c.mat === 'pipe' && c.h.y < 0.2))) ||
    (includeProps && !c.id.startsWith('npc_'))
  )).concat(propObstacles(level).filter(nearby));
}

export function cameraBlocked(cols: Collider[], x: number, y: number, z: number, r: number) {
  return cols.some(c => sphereVs(c, x, y, z, r, contact));
}

/** Distance to the first obstacle along a normalized boom direction. */
export function clearBoom(cols: Collider[], from: V3, dx: number, dy: number, dz: number, length: number, radius: number,
  outside?: (x: number, z: number) => boolean): number {
  // A hero can approach a prop more closely than the lens clearance. Ignore a volume already
  // touching the pivot only if it lies behind the direction of travel.
  const near = cols.filter(c => !sphereVs(c, from.x, from.y, from.z, radius, contact) ||
    contact.nx * dx + contact.ny * dy + contact.nz * dz <= 0);
  const blocked = (d: number) => {
    const x = from.x + d * dx, z = from.z + d * dz;
    return outside?.(x, z) || cameraBlocked(near, x, from.y + d * dy, z, radius);
  };
  const steps = Math.ceil(length / Math.min(0.16, radius));
  for (let i = 1; i <= steps; i++) {
    const d = i * length / steps;
    if (!blocked(d)) continue;
    let lo = (i - 1) * length / steps, hi = d;
    for (let j = 0; j < 5; j++) {
      const mid = (lo + hi) / 2;
      if (blocked(mid)) hi = mid;
      else lo = mid;
    }
    return Math.max(0, lo - 0.025);
  }
  return length;
}

export function clearTo(cols: Collider[], from: V3, to: V3, radius: number,
  outside?: (x: number, z: number) => boolean): number {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const d = Math.hypot(dx, dy, dz);
  return d > 0 ? clearBoom(cols, from, dx / d, dy / d, dz / d, d, radius, outside) / d : 1;
}
