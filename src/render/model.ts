// A small modelling kit for characters built in code (PDD §7.2, §7.3): lathed and swept shapes,
// a per-character texture atlas painted on a canvas, and face plates that swap for expressions.
import * as THREE from 'three/webgpu';
import { paint } from './geo';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

/** A square canvas that parts of a character map onto. A white block is reserved for untextured parts. */
export class Atlas {
  cv: HTMLCanvasElement; c: CanvasRenderingContext2D; n: number; tex: THREE.CanvasTexture;
  constructor(n = 256, base = '#ffffff') {
    this.n = n; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = n;
    this.c = this.cv.getContext('2d')!; this.c.fillStyle = base; this.c.fillRect(0, 0, n, n);
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.magFilter = THREE.LinearFilter; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  /** UV rectangle [u0, v0, u1, v1] for a pixel rectangle (inset half a texel to avoid bleeding). */
  rect(x: number, y: number, w: number, h: number): number[] {
    const n = this.n, e = 0.5;
    return [(x + e) / n, 1 - (y + h - e) / n, (x + w - e) / n, 1 - (y + e) / n];
  }
  /** The reserved white block: parts mapped here take their colour from vertex colours alone. */
  white(): number[] { const n = this.n; this.c.fillStyle = '#ffffff'; this.c.fillRect(n - 10, n - 10, 10, 10); return [(n - 6) / n, 4 / n, (n - 4) / n, 6 / n]; }
  done() { this.tex.needsUpdate = true; }
}

/** Squeeze a geometry's existing 0..1 UVs into an atlas rectangle. */
export function fit(g: THREE.BufferGeometry, r: number[]): THREE.BufferGeometry {
  const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined;
  if (!uv) return g;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + (r[2] - r[0]) * Math.min(1, Math.max(0, uv.getX(i))), r[1] + (r[3] - r[1]) * Math.min(1, Math.max(0, uv.getY(i))));
  return g;
}
/** Vertex-colour a geometry (vertical gradient) and point its UVs at an atlas rectangle. */
export const skin = (g: THREE.BufferGeometry, r: number[], top: number, bottom: number = top) => fit(paint(g, top, bottom), r);

/** Bake a transform into a geometry (same convention as geo.at). */
export function place(g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.BufferGeometry {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
  g.applyMatrix4(_m.compose(_p, _q, _s));
  return g;
}

/** Lathe a profile of [radius, y] points. The seam sits at the back so textures read across the front. */
export function lathe(profile: number[][], seg = 10, phiStart = Math.PI, phiLength = Math.PI * 2): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(Math.max(0.0001, p[0]), p[1])), seg, phiStart, phiLength);
  // map v by height, so painted detail lands where it was drawn however the profile points are spaced
  const pos = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv') as THREE.BufferAttribute;
  let lo = Infinity, hi = -Infinity;
  for (const p of profile) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) - lo) / (hi - lo || 1));
  return g;
}

/** A tube swept through points, with a radius per point (interpolated) so it can taper. */
export function tube(pts: number[][], rad: number | number[], radial = 5, perSpan = 3): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const tubular = Math.max(2, (pts.length - 1) * perSpan);
  const r0 = typeof rad === 'number' ? rad : 1;
  const g = new THREE.TubeGeometry(curve, tubular, r0, radial, false);
  if (typeof rad !== 'number') {
    const pos = g.getAttribute('position') as THREE.BufferAttribute, c = new THREE.Vector3();
    for (let i = 0; i <= tubular; i++) {
      const t = i / tubular, f = t * (rad.length - 1), k = Math.min(rad.length - 2, Math.floor(f)), rr = rad[k] + (rad[k + 1] - rad[k]) * (f - k);
      curve.getPointAt(t, c);
      for (let j = 0; j <= radial; j++) {
        const idx = i * (radial + 1) + j;
        pos.setXYZ(idx, c.x + (pos.getX(idx) - c.x) * rr, c.y + (pos.getY(idx) - c.y) * rr, c.z + (pos.getZ(idx) - c.z) * rr);
      }
    }
    g.computeVertexNormals();
  }
  return g;
}

/** An ellipsoid. */
export const blob = (rx: number, ry: number, rz: number, ws = 10, hs = 8): THREE.BufferGeometry => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz);
export const capsule = (r: number, len: number, seg = 8): THREE.BufferGeometry => new THREE.CapsuleGeometry(r, len, 3, seg);

/** A patch of sphere facing +z: the surface a face is painted on. `w`/`h` are angular sizes in radians. */
export function patch(r: number, w: number, h: number, rect: number[], ws = 8, hs = 6): THREE.BufferGeometry {
  return fit(new THREE.SphereGeometry(r, ws, hs, Math.PI / 2 - w / 2, w, Math.PI / 2 - h / 2, h), rect);
}

/** A set of interchangeable face plates; exactly one is visible. */
export class Face {
  plates: THREE.Mesh[] = []; cur = -1;
  constructor(parent: THREE.Object3D, mat: THREE.Material, r: number, w: number, h: number, rects: number[][], x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    for (const rc of rects) {
      const m = new THREE.Mesh(patch(r, w, h, rc), mat);
      m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.visible = false; parent.add(m); this.plates.push(m);
    }
    this.show(0);
  }
  show(i: number) { if (i === this.cur) return; this.cur = i; this.plates.forEach((p, k) => (p.visible = k === i)); }
}

// 2D drawing helpers for faces live in ui/face2d (shared with the dialogue portraits)
export { eye, brow, mouth, faceBase, spiral, arcEye } from '../ui/face2d';
