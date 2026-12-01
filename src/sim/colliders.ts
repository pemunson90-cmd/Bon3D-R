// Static/dynamic collision primitives: oriented boxes (yaw + pitch, so ramps are just pitched boxes)
// and vertical cylinders. The player is one or two spheres tested against these.
import { V3, clamp } from './math';

export interface Collider {
  id: string;
  kind: 'box' | 'cyl';
  c: V3;          // centre
  h: V3;          // box: half extents. cyl: h.x = radius, h.y = half height
  yaw: number;
  pitch: number;
  mat: string;    // material key used by the renderer
  on: boolean;    // disabled colliders are ignored (opened gates, broken crates)
  tag: string;    // gameplay tag: '', 'crate', 'rubble', 'bramble', 'gate', 'block', ...
  noCam: boolean; // camera ignores it
  hidden: boolean; // renderer skips it (drawn by a bespoke view instead)
  br: number;     // bounding radius
  cy: number; sy: number; cp: number; sp: number;
  uv: number;     // texture tiling scale hint
}

export interface Contact { nx: number; ny: number; nz: number; depth: number }

export function makeBox(id: string, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number,
  mat: string, yaw = 0, pitch = 0): Collider {
  return {
    id, kind: 'box', c: { x: cx, y: cy, z: cz }, h: { x: hx, y: hy, z: hz }, yaw, pitch, mat,
    on: true, tag: '', noCam: false, hidden: false, br: Math.sqrt(hx * hx + hy * hy + hz * hz),
    cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), uv: 1,
  };
}

export function makeCyl(id: string, cx: number, cy: number, cz: number, r: number, hy: number, mat: string): Collider {
  return {
    id, kind: 'cyl', c: { x: cx, y: cy, z: cz }, h: { x: r, y: hy, z: r }, yaw: 0, pitch: 0, mat,
    on: true, tag: '', noCam: false, hidden: false, br: Math.sqrt(r * r + hy * hy),
    cy: 1, sy: 0, cp: 1, sp: 0, uv: 1,
  };
}

/**
 * Sphere vs collider. Returns true and fills `out` (normal pointing from collider toward the sphere,
 * penetration depth > 0) when they overlap.
 */
export function sphereVs(col: Collider, px: number, py: number, pz: number, r: number, out: Contact): boolean {
  const dx = px - col.c.x, dy = py - col.c.y, dz = pz - col.c.z;
  const reach = col.br + r;
  if (dx * dx + dy * dy + dz * dz > reach * reach) return false;

  if (col.kind === 'cyl') {
    const R = col.h.x, hy = col.h.y;
    const rad = Math.sqrt(dx * dx + dz * dz);
    const cyv = clamp(dy, -hy, hy);
    const cr = Math.min(rad, R);
    const inv = rad > 1e-9 ? 1 / rad : 0;
    const ex = dx - dx * inv * cr, ey = dy - cyv, ez = dz - dz * inv * cr;
    const d2 = ex * ex + ey * ey + ez * ez;
    if (d2 > r * r) return false;
    if (d2 > 1e-12) {
      const d = Math.sqrt(d2);
      out.nx = ex / d; out.ny = ey / d; out.nz = ez / d; out.depth = r - d;
      return true;
    }
    // centre is inside the cylinder: leave through the nearest face
    const penR = R - rad, penY = hy - Math.abs(dy);
    if (penY <= penR) {
      out.nx = 0; out.ny = dy >= 0 ? 1 : -1; out.nz = 0; out.depth = r + penY;
    } else {
      out.nx = rad > 1e-9 ? dx * inv : 1; out.ny = 0; out.nz = rad > 1e-9 ? dz * inv : 0; out.depth = r + penR;
    }
    return true;
  }

  // world -> local: undo yaw, then undo pitch
  const x1 = dx * col.cy - dz * col.sy;
  const z1 = dx * col.sy + dz * col.cy;
  const lx = x1;
  const ly = dy * col.cp + z1 * col.sp;
  const lz = -dy * col.sp + z1 * col.cp;
  const hx = col.h.x, hy = col.h.y, hz = col.h.z;
  const qx = clamp(lx, -hx, hx), qy = clamp(ly, -hy, hy), qz = clamp(lz, -hz, hz);
  let ex = lx - qx, ey = ly - qy, ez = lz - qz;
  const d2 = ex * ex + ey * ey + ez * ez;
  if (d2 > r * r) return false;
  let depth: number;
  if (d2 > 1e-12) {
    const d = Math.sqrt(d2);
    ex /= d; ey /= d; ez /= d; depth = r - d;
  } else {
    const px_ = hx - Math.abs(lx), py_ = hy - Math.abs(ly), pz_ = hz - Math.abs(lz);
    ex = 0; ey = 0; ez = 0;
    if (py_ <= px_ && py_ <= pz_) { ey = ly >= 0 ? 1 : -1; depth = r + py_; }
    else if (px_ <= pz_) { ex = lx >= 0 ? 1 : -1; depth = r + px_; }
    else { ez = lz >= 0 ? 1 : -1; depth = r + pz_; }
  }
  // local -> world: pitch, then yaw
  const wy = ey * col.cp - ez * col.sp;
  const wz1 = ey * col.sp + ez * col.cp;
  out.nx = ex * col.cy + wz1 * col.sy;
  out.ny = wy;
  out.nz = -ex * col.sy + wz1 * col.cy;
  out.depth = depth;
  return true;
}

const _c: Contact = { nx: 0, ny: 0, nz: 0, depth: 0 };

/** True when a sphere at the point touches any active collider (used for camera and form-change checks). */
export function sphereBlocked(cols: Collider[], x: number, y: number, z: number, r: number, forCamera = false): boolean {
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (!c.on || (forCamera && c.noCam)) continue;
    if (sphereVs(c, x, y, z, r, _c)) return true;
  }
  return false;
}

/** Highest solid surface under a point (within maxDrop), or null. Used for blob shadows and NPC grounding. */
export function groundBelow(cols: Collider[], x: number, y: number, z: number, maxDrop = 30): number | null {
  // March a small sphere downward; cheap and good enough for shadows.
  const r = 0.12;
  let lo = y - maxDrop, hi = y;
  if (!sphereBlocked(cols, x, lo, z, r) && !columnHit(cols, x, y, z, maxDrop, r)) return null;
  // coarse march then bisect
  let yy = y;
  const stepSize = 0.5;
  let found = false;
  while (yy > y - maxDrop) {
    if (sphereBlocked(cols, x, yy, z, r)) { found = true; lo = yy; hi = yy + stepSize; break; }
    yy -= stepSize;
  }
  if (!found) return null;
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    if (sphereBlocked(cols, x, mid, z, r)) lo = mid; else hi = mid;
  }
  return lo - r + 0.02;
}

function columnHit(cols: Collider[], x: number, y: number, z: number, maxDrop: number, r: number): boolean {
  for (let yy = y; yy > y - maxDrop; yy -= 0.5) if (sphereBlocked(cols, x, yy, z, r)) return true;
  return false;
}
