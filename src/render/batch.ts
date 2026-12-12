// Static geometry batcher. Level colliders (boxes, ramps, cylinders) are tessellated into roughly
// one-metre grids so baked vertex lighting has something to interpolate across; props are appended
// as-is. Everything is merged into chunked meshes per material, and lit once in build().
import * as THREE from 'three/webgpu';
import { Collider } from '../sim/colliders';
import { heightsRenderMaterialKey, heightsRockWallUv } from './heights-materials';
import { Baker } from './bake';

interface Chunk { mat: string; pos: number[]; nor: number[]; uv: number[]; col: number[]; q: number[]; index: number[] }
const CHUNK = 44;
const UNLIT = 255;
const cA = new THREE.Color();

export interface BoxOpts { cell?: number; uvTop?: number; uvSide?: number; q?: number; yLo?: number; bottom?: boolean; top?: boolean; tint?: number }

export class Batcher {
  private chunks = new Map<string, Chunk>();
  verts = 0;

  private chunk(mat: string, x: number, z: number): Chunk {
    const key = `${mat}|${Math.floor(x / CHUNK)}|${Math.floor(z / CHUNK)}`;
    let c = this.chunks.get(key);
    if (!c) { c = { mat, pos: [], nor: [], uv: [], col: [], q: [], index: [] }; this.chunks.set(key, c); }
    return c;
  }

  /**
   * Adds a prop geometry (position/normal/optional uv/optional color). `q`: bake quality 0..2,
   * or UNLIT for emissive bits. Props are lit but not given the painted surface tint.
   */
  add(mat: string, g0: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, s = 1, tint?: number, q = 1) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color'), u = g.getAttribute('uv');
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const ch = this.chunk(mat, x, z);
    let tr = 1, tg = 1, tb = 1;
    if (tint !== undefined) { cA.setHex(tint); tr = cA.r; tg = cA.g; tb = cA.b; }
    const code = mat === 'glow' || q === UNLIT ? UNLIT : 10 + q;
    for (let i = 0; i < p.count; i++) {
      ch.index.push(ch.pos.length / 3);
      const lx = p.getX(i) * s, ly = p.getY(i) * s, lz = p.getZ(i) * s;
      ch.pos.push(lx * cs + lz * sn + x, ly + y, -lx * sn + lz * cs + z);
      if (n) { const nx = n.getX(i), nz = n.getZ(i); ch.nor.push(nx * cs + nz * sn, n.getY(i), -nx * sn + nz * cs); } else ch.nor.push(0, 1, 0);
      if (c) ch.col.push(c.getX(i) * tr, c.getY(i) * tg, c.getZ(i) * tb); else ch.col.push(tr, tg, tb);
      if (u) ch.uv.push(u.getX(i), u.getY(i)); else ch.uv.push(0, 0);
      ch.q.push(code);
    }
    this.verts += p.count;
  }

  /** Emits an (nu x nv) grid of quads. P/N give node position/normal; triangles alternate diagonals. */
  private grid(ch: Chunk, nu: number, nv: number, P: (iu: number, iv: number) => number[], N: (iu: number, iv: number) => number[],
    UV: (p: number[], iu: number, iv: number) => number[], q: number, flip: boolean, tint: number[]) {
    const W = nu + 1;
    const ps: number[][] = [], ns: number[][] = [], us: number[][] = [];
    for (let iv = 0; iv <= nv; iv++) for (let iu = 0; iu <= nu; iu++) { const p = P(iu, iv); ps.push(p); ns.push(N(iu, iv)); us.push(UV(p, iu, iv)); }
    // Share only within this surface. Hard normals, UV seams and separate props stay separate.
    // Keep first-use order so the baker's quantized cache resolves ties exactly as before.
    const indices = new Int32Array(ps.length).fill(-1);
    const put = (i: number) => {
      if (indices[i] === -1) {
        indices[i] = ch.pos.length / 3;
        const p = ps[i], n = ns[i], u = us[i];
        ch.pos.push(p[0], p[1], p[2]); ch.nor.push(n[0], n[1], n[2]); ch.uv.push(u[0], u[1]); ch.col.push(tint[0], tint[1], tint[2]); ch.q.push(q);
      }
      ch.index.push(indices[i]);
    };
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const a = iv * W + iu, b = a + 1, c = a + W + 1, d = a + W;
      const tris = ((iu + iv) & 1) ? [a, b, d, b, c, d] : [a, b, c, a, c, d];
      if (flip) for (let k = 0; k < 6; k += 3) { put(tris[k]); put(tris[k + 2]); put(tris[k + 1]); }
      else for (let k = 0; k < 6; k++) put(tris[k]);
    }
    this.verts += nu * nv * 6;
  }

  addCollider(c: Collider) {
    if (c.hidden) return;
    if (c.kind === 'terrain') {
      // The same triangles define the walkable surface and closed cliff sides.
      for (const f of c.terrain!.faces) {
        const key = heightsRenderMaterialKey(f.mat, c);
        const ch = this.chunk(key, (f.a.x + f.b.x + f.c.x) / 3, (f.a.z + f.b.z + f.c.z) / 3);
        for (const p of [f.a, f.b, f.c]) {
          ch.index.push(ch.pos.length / 3);
          ch.pos.push(p.x, p.y, p.z); ch.nor.push(f.n.x, f.n.y, f.n.z);
          const uv = heightsRockWallUv(key, p, f.n);
          if (uv) ch.uv.push(uv[0], uv[1]);
          else ch.uv.push((f.n.y > 0.2 ? p.x : p.x + p.z) * 0.28, (f.n.y > 0.2 ? p.z : p.y) * 0.28);
          ch.col.push(1, 1, 1); ch.q.push(1);
        }
        this.verts += 3;
      }
      return;
    }
    const top = c.c.y + c.h.y;
    // islands show only a lip of their sides (a rock underside is added elsewhere); slabs are thin
    const yLo = c.skirt > 0 ? top - 1.3 : c.slab > 0 ? top - c.slab : c.c.y - c.h.y;
    const opts: BoxOpts = { uvTop: c.uv === 1 ? 0.33 : c.uv, q: 2, yLo, bottom: c.skirt <= 0 };
    const key = heightsRenderMaterialKey(c.mat, c);
    if (c.kind === 'cyl') this.cyl(key, c.c.x, c.c.z, c.h.x, top, yLo, opts);
    else this.box(key, c, opts);
  }

  /** A box given like a collider (centre, half extents, yaw/pitch trig). Also used for visual-only dressing. */
  box(mat: string, c: { c: { x: number; y: number; z: number }; h: { x: number; y: number; z: number }; cy: number; sy: number; cp: number; sp: number }, o: BoxOpts = {}) {
    const ch = this.chunk(mat, c.c.x, c.c.z);
    const { cy, sy, cp, sp } = c;
    const hx = c.h.x, hy = c.h.y, hz = c.h.z;
    const yLoL = o.yLo !== undefined ? Math.max(-hy, o.yLo - c.c.y) : -hy;      // local bottom of what we draw
    const W = (lx: number, ly: number, lz: number): number[] => {
      const y1 = ly * cp - lz * sp, z1 = ly * sp + lz * cp;
      return [lx * cy + z1 * sy + c.c.x, y1 + c.c.y, -lx * sy + z1 * cy + c.c.z];
    };
    const Nw = (lx: number, ly: number, lz: number): number[] => {
      const y1 = ly * cp - lz * sp, z1 = ly * sp + lz * cp;
      return [lx * cy + z1 * sy, y1, -lx * sy + z1 * cy];
    };
    const cell = o.cell ?? 1.15, q = o.q ?? 2;
    const topS = o.uvTop ?? 0.33, sideS = o.uvSide ?? 0.33;
    const tint = [1, 1, 1]; if (o.tint !== undefined) { cA.setHex(o.tint); tint[0] = cA.r; tint[1] = cA.g; tint[2] = cA.b; }
    const div = (len: number, cl = cell) => Math.min(44, Math.max(1, Math.ceil(len / cl)));
    const hgt = hy - yLoL;
    const vcell = hgt > 9 ? hgt / 8 : cell;
    const off = (c.c.x + c.c.z) * sideS;
    // face = origin + u*U + v*V in local space, with U x V pointing outward
    const face = (O: number[], U: number[], V: number[], n: number[], nu: number, nv: number, uvOf: (l: number[]) => number[]) => {
      const nw = Nw(n[0], n[1], n[2]);
      this.grid(ch, nu, nv,
        (iu, iv) => { const a = iu / nu, b = iv / nv; return W(O[0] + U[0] * a + V[0] * b, O[1] + U[1] * a + V[1] * b, O[2] + U[2] * a + V[2] * b); },
        () => nw,
        (_p, iu, iv) => { const a = iu / nu, b = iv / nv; return uvOf([O[0] + U[0] * a + V[0] * b, O[1] + U[1] * a + V[1] * b, O[2] + U[2] * a + V[2] * b]); },
        q, false, tint);
    };
    const X = 2 * hx, Z = 2 * hz;
    if (o.top !== false) face([-hx, hy, -hz], [0, 0, Z], [X, 0, 0], [0, 1, 0], div(Z), div(X), l => [(l[0] + c.c.x) * topS, (l[2] + c.c.z) * topS]);
    if (o.bottom !== false) face([-hx, yLoL, -hz], [X, 0, 0], [0, 0, Z], [0, -1, 0], div(X, cell * 2.5), div(Z, cell * 2.5), l => [(l[0] + c.c.x) * topS, (l[2] + c.c.z) * topS]);
    const sideUV = (h: number) => (l: number[]) => [l[h] * sideS + off, (l[1] + c.c.y) * sideS];
    if (hgt > 0.01) {
      face([hx, yLoL, -hz], [0, hgt, 0], [0, 0, Z], [1, 0, 0], div(hgt, vcell), div(Z), sideUV(2));
      face([-hx, yLoL, -hz], [0, 0, Z], [0, hgt, 0], [-1, 0, 0], div(Z), div(hgt, vcell), sideUV(2));
      face([-hx, yLoL, hz], [X, 0, 0], [0, hgt, 0], [0, 0, 1], div(X), div(hgt, vcell), sideUV(0));
      face([-hx, yLoL, -hz], [0, hgt, 0], [X, 0, 0], [0, 0, -1], div(hgt, vcell), div(X), sideUV(0));
    }
  }

  cyl(mat: string, cx: number, cz: number, R: number, yT: number, yB: number, o: BoxOpts = {}) {
    const ch = this.chunk(mat, cx, cz);
    const cell = o.cell ?? 1.15, q = o.q ?? 2;
    const topS = o.uvTop ?? 0.33, sideS = o.uvSide ?? 0.33;
    const tint = [1, 1, 1]; if (o.tint !== undefined) { cA.setHex(o.tint); tint[0] = cA.r; tint[1] = cA.g; tint[2] = cA.b; }
    const seg = Math.min(72, Math.max(10, Math.ceil(2 * Math.PI * R / (cell * 1.25))));
    const hgt = yT - yB;
    const nv = Math.min(24, Math.max(1, Math.ceil(hgt / (hgt > 9 ? hgt / 8 : cell))));
    const circ = Math.max(1, Math.round(2 * Math.PI * R * sideS));
    const ang = (i: number) => (i / seg) * Math.PI * 2;
    // side (flipped so the faces point outward)
    this.grid(ch, seg, nv,
      (iu, iv) => [cx + Math.cos(ang(iu)) * R, yB + (iv / nv) * hgt, cz + Math.sin(ang(iu)) * R],
      (iu) => [Math.cos(ang(iu)), 0, Math.sin(ang(iu))],
      (p, iu) => [(iu / seg) * circ, p[1] * sideS], q, true, tint);
    // top: concentric rings
    if (o.top !== false) {
      const rings = Math.min(20, Math.max(1, Math.ceil(R / cell)));
      this.grid(ch, seg, rings,
        (iu, iv) => { const r = (iv / rings) * R; return [cx + Math.cos(ang(iu)) * r, yT, cz + Math.sin(ang(iu)) * r]; },
        () => [0, 1, 0], p => [p[0] * topS, p[2] * topS], q, false, tint);
    }
    if (o.bottom !== false) {
      const rings = Math.max(1, Math.ceil(R / (cell * 3)));
      this.grid(ch, seg, rings,
        (iu, iv) => { const r = (iv / rings) * R; return [cx + Math.cos(ang(iu)) * r, yB, cz + Math.sin(ang(iu)) * r]; },
        () => [0, -1, 0], p => [p[0] * topS, p[2] * topS], q, true, tint);
    }
  }

  /** Bakes lighting into every vertex and returns the merged meshes. */
  build(matFor: (key: string) => THREE.Material, baker: Baker): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    const l = [1, 1, 1];
    for (const ch of this.chunks.values()) {
      if (!ch.pos.length) continue;
      const n = ch.pos.length / 3;
      const col = new Float32Array(ch.col);
      for (let i = 0; i < n; i++) {
        const q = ch.q[i];
        if (q === UNLIT) continue;
        const j = i * 3;
        if (q < 10) baker.shade(ch.mat, ch.pos[j], ch.pos[j + 1], ch.pos[j + 2], ch.nor[j], ch.nor[j + 1], ch.nor[j + 2], q, l);
        else baker.bake(ch.pos[j], ch.pos[j + 1], ch.pos[j + 2], ch.nor[j], ch.nor[j + 1], ch.nor[j + 2], q - 10, l);
        col[j] *= l[0]; col[j + 1] *= l[1]; col[j + 2] *= l[2];
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ch.pos), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(ch.nor), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ch.uv), 2));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(ch.index);
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, matFor(ch.mat));
      m.matrixAutoUpdate = false;
      out.push(m);
    }
    return out;
  }
}
export { UNLIT };
