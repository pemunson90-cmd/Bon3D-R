// Geometry helpers: vertex-coloured low-poly primitives, merging, and a static batcher that turns
// level colliders (boxes, ramps, cylinders) into chunked meshes with baked vertex shading.
import * as THREE from 'three/webgpu';
import { Collider } from '../sim/colliders';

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

const hash = (x: number, z: number): number => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

interface Chunk { mat: string; pos: number[]; nor: number[]; uv: number[]; col: number[] }
const CHUNK = 44;

export class Batcher {
  private chunks = new Map<string, Chunk>();
  private chunk(mat: string, x: number, z: number): Chunk {
    const key = `${mat}|${Math.floor(x / CHUNK)}|${Math.floor(z / CHUNK)}`;
    let c = this.chunks.get(key);
    if (!c) { c = { mat, pos: [], nor: [], uv: [], col: [] }; this.chunks.set(key, c); }
    return c;
  }

  /** Adds any geometry (position/normal/optional uv/optional color), optionally transformed and tinted. */
  add(mat: string, g0: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, s = 1, tint?: number) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color'), u = g.getAttribute('uv');
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const ch = this.chunk(mat, x, z);
    let tr = 1, tg = 1, tb = 1;
    if (tint !== undefined) { cA.setHex(tint); tr = cA.r; tg = cA.g; tb = cA.b; }
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) * s, ly = p.getY(i) * s, lz = p.getZ(i) * s;
      ch.pos.push(lx * cs + lz * sn + x, ly + y, -lx * sn + lz * cs + z);
      if (n) { const nx = n.getX(i), nz = n.getZ(i); ch.nor.push(nx * cs + nz * sn, n.getY(i), -nx * sn + nz * cs); } else ch.nor.push(0, 1, 0);
      if (c) ch.col.push(c.getX(i) * tr, c.getY(i) * tg, c.getZ(i) * tb); else ch.col.push(tr, tg, tb);
      if (u) ch.uv.push(u.getX(i), u.getY(i)); else ch.uv.push(0, 0);
    }
  }

  private quad(ch: Chunk, P: number[][], N: number[], UV: number[][], C: number[]) {
    // P: 4 corners CCW seen from outside
    for (const i of [0, 1, 2, 0, 2, 3]) {
      ch.pos.push(P[i][0], P[i][1], P[i][2]); ch.nor.push(N[0], N[1], N[2]); ch.uv.push(UV[i][0], UV[i][1]);
      ch.col.push(C[i], C[i], C[i]);
    }
  }

  addCollider(c: Collider) {
    if (c.hidden) return;
    if (c.kind === 'cyl') this.addCyl(c); else this.addBox(c);
  }

  private addBox(c: Collider) {
    const ch = this.chunk(c.mat, c.c.x, c.c.z);
    const { cy, sy, cp, sp } = c;
    const W = (lx: number, ly: number, lz: number): number[] => {
      const y1 = ly * cp - lz * sp, z1 = ly * sp + lz * cp;
      return [lx * cy + z1 * sy + c.c.x, y1 + c.c.y, -lx * sy + z1 * cy + c.c.z];
    };
    const Nw = (lx: number, ly: number, lz: number): number[] => {
      const y1 = ly * cp - lz * sp, z1 = ly * sp + lz * cp;
      return [lx * cy + z1 * sy, y1, -lx * sy + z1 * cy];
    };
    const hx = c.h.x, hy = c.h.y, hz = c.h.z;
    const topS = c.uv === 1 ? 0.5 : c.uv, sideS = 0.5;
    const tall = hy > 0.6 ? 0.68 : 0.86;
    // top (+Y): u = Z, v = X, subdivided so big floors get vertex-colour mottling
    const nz = Math.min(14, Math.max(1, Math.ceil(hz * 2 / 4))), nx = Math.min(14, Math.max(1, Math.ceil(hx * 2 / 4)));
    const nTop = Nw(0, 1, 0);
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
      const z0 = -hz + (iz / nz) * hz * 2, z1 = -hz + ((iz + 1) / nz) * hz * 2;
      const x0 = -hx + (ix / nx) * hx * 2, x1 = -hx + ((ix + 1) / nx) * hx * 2;
      const L = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
      const P = L.map(l => W(l[0], hy, l[1]));
      const UV = L.map(l => [(l[0] + c.c.x) * topS, (l[1] + c.c.z) * topS]);
      const C = P.map(p => 0.84 + hash(Math.round(p[0] * 2), Math.round(p[2] * 2)) * 0.26);
      this.quad(ch, P, nTop, UV, C);
    }
    // bottom
    {
      const L = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
      this.quad(ch, L.map(l => W(l[0], -hy, l[1])), Nw(0, -1, 0), L.map(l => [l[0] * sideS, l[1] * sideS]), [0.5, 0.5, 0.5, 0.5]);
    }
    const off = (c.c.x + c.c.z) * sideS;
    // +X: u = Y, v = Z ; -X: u = Z, v = Y ; +Z: u = X, v = Y ; -Z: u = Y, v = X
    const side = (corners: number[][], n: number[], uvOf: (l: number[]) => number[]) => {
      const P = corners.map(l => W(l[0], l[1], l[2]));
      const C = corners.map(l => (l[1] > 0 ? 1.0 : tall));
      this.quad(ch, P, Nw(n[0], n[1], n[2]), corners.map(uvOf), C);
    };
    side([[hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], [hx, -hy, hz]], [1, 0, 0], l => [l[2] * sideS + off, (l[1] + c.c.y) * sideS]);
    side([[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]], [-1, 0, 0], l => [l[2] * sideS + off, (l[1] + c.c.y) * sideS]);
    side([[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]], [0, 0, 1], l => [l[0] * sideS + off, (l[1] + c.c.y) * sideS]);
    side([[-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], [hx, -hy, -hz]], [0, 0, -1], l => [l[0] * sideS + off, (l[1] + c.c.y) * sideS]);
  }

  private addCyl(c: Collider) {
    const ch = this.chunk(c.mat, c.c.x, c.c.z);
    const R = c.h.x, hy = c.h.y;
    const seg = Math.min(40, Math.max(10, Math.ceil(R * 5)));
    const topS = c.uv === 1 ? 0.5 : c.uv, sideS = 0.5;
    const yT = c.c.y + hy, yB = c.c.y - hy;
    const tall = hy > 0.6 ? 0.66 : 0.86;
    const circ = Math.max(1, Math.round(2 * Math.PI * R * sideS));
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const x0 = Math.cos(a0), z0 = Math.sin(a0), x1 = Math.cos(a1), z1 = Math.sin(a1);
      // side quad (CCW from outside): bottom0, top0, top1, bottom1 with normal outward needs order b0,b1,t1,t0 mirrored for z-up
      const P = [[c.c.x + x1 * R, yB, c.c.z + z1 * R], [c.c.x + x0 * R, yB, c.c.z + z0 * R], [c.c.x + x0 * R, yT, c.c.z + z0 * R], [c.c.x + x1 * R, yT, c.c.z + z1 * R]];
      const am = (a0 + a1) / 2;
      const u0 = (i / seg) * circ, u1 = ((i + 1) / seg) * circ;
      this.quadN(ch, P, [[x1, 0, z1], [x0, 0, z0], [x0, 0, z0], [x1, 0, z1]], [[u1, yB * sideS], [u0, yB * sideS], [u0, yT * sideS], [u1, yT * sideS]], [tall, tall, 1, 1]);
      void am;
    }
    // top: concentric rings
    const rings = Math.max(1, Math.ceil(R / 3.5));
    const nT = [0, 1, 0];
    const pt = (r: number, a: number, y: number) => [c.c.x + Math.cos(a) * r, y, c.c.z + Math.sin(a) * r];
    const col = (p: number[]) => 0.84 + hash(Math.round(p[0] * 2), Math.round(p[2] * 2)) * 0.26;
    const uvT = (p: number[]) => [p[0] * topS, p[2] * topS];
    for (let k = 0; k < rings; k++) {
      const r0 = (k / rings) * R, r1 = ((k + 1) / rings) * R;
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
        const P = [pt(r0, a0, yT), pt(r0, a1, yT), pt(r1, a1, yT), pt(r1, a0, yT)];
        this.quad(ch, P, nT, P.map(uvT), P.map(col));
      }
    }
    // bottom fan
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const P = [pt(0, 0, yB), pt(R, a0, yB), pt(R, a1, yB), pt(0, 0, yB)];
      this.quad(ch, P, [0, -1, 0], P.map(uvT), [0.5, 0.5, 0.5, 0.5]);
    }
  }

  private quadN(ch: Chunk, P: number[][], N: number[][], UV: number[][], C: number[]) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      ch.pos.push(P[i][0], P[i][1], P[i][2]); ch.nor.push(N[i][0], N[i][1], N[i][2]); ch.uv.push(UV[i][0], UV[i][1]);
      ch.col.push(C[i], C[i], C[i]);
    }
  }

  build(matFor: (key: string) => THREE.Material): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const ch of this.chunks.values()) {
      if (!ch.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ch.pos), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(ch.nor), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ch.uv), 2));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ch.col), 3));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, matFor(ch.mat));
      m.matrixAutoUpdate = false;
      out.push(m);
    }
    return out;
  }
}
