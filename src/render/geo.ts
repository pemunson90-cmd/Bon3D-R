// Geometry helpers: vertex-coloured low-poly primitives and merging. (Static batching lives in batch.ts.)
import * as THREE from 'three/webgpu';

const cA = new THREE.Color(), cB = new THREE.Color();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

/** Non-indexed copy of the geometry with a vertical colour gradient baked into a `color` attribute. */
export function paint(geo: THREE.BufferGeometry, top: number, bottom: number = top): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const pos = g.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  cA.setHex(top); cB.setHex(bottom);
  const span = bb.max.y - bb.min.y || 1;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - bb.min.y) / span;
    col[i * 3] = cB.r + (cA.r - cB.r) * t; col[i * 3 + 1] = cB.g + (cA.g - cB.g) * t; col[i * 3 + 2] = cB.b + (cA.b - cB.b) * t;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export const shade = (hex: number, k: number): number => {
  const r = Math.min(255, ((hex >> 16) & 255) * k), g = Math.min(255, ((hex >> 8) & 255) * k), b = Math.min(255, (hex & 255) * k);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
};

export const box = (w: number, h: number, d: number, c: number, c2: number = shade(c, 0.72)) => paint(new THREE.BoxGeometry(w, h, d), c, c2);
export const cyl = (rt: number, rb: number, h: number, seg: number, c: number, c2: number = shade(c, 0.72)) => paint(new THREE.CylinderGeometry(rt, rb, h, seg, 1), c, c2);
export const sph = (r: number, c: number, c2: number = shade(c, 0.7), ws = 8, hs = 6) => paint(new THREE.SphereGeometry(r, ws, hs), c, c2);
export const cone = (r: number, h: number, seg: number, c: number, c2: number = shade(c, 0.72)) => paint(new THREE.ConeGeometry(r, h, seg), c, c2);
export const torus = (R: number, tube: number, c: number, arc = Math.PI * 2, rs = 5, ts = 10) => paint(new THREE.TorusGeometry(R, tube, rs, ts, arc), c, shade(c, 0.75));
export const plane = (w: number, h: number, c: number) => paint(new THREE.PlaneGeometry(w, h), c, c);

/** Bakes a transform into the geometry and returns it (chainable). */
export function at(g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.BufferGeometry {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
  _m.compose(_p, _q, _s);
  g.applyMatrix4(_m);
  return g;
}

export function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let n = 0;
  for (const g of list) n += g.getAttribute('position').count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const p = g.getAttribute('position'), nn = g.getAttribute('normal'), c = g.getAttribute('color'), u = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++, o++) {
      pos[o * 3] = p.getX(i); pos[o * 3 + 1] = p.getY(i); pos[o * 3 + 2] = p.getZ(i);
      if (nn) { nor[o * 3] = nn.getX(i); nor[o * 3 + 1] = nn.getY(i); nor[o * 3 + 2] = nn.getZ(i); } else nor[o * 3 + 1] = 1;
      if (c) { col[o * 3] = c.getX(i); col[o * 3 + 1] = c.getY(i); col[o * 3 + 2] = c.getZ(i); } else { col[o * 3] = col[o * 3 + 1] = col[o * 3 + 2] = 1; }
      if (u) { uv[o * 2] = u.getX(i); uv[o * 2 + 1] = u.getY(i); }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}
