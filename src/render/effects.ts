// Pooled billboard particles, lamp glows and blob shadows. Each shape is one instanced draw call.
import * as THREE from 'three/webgpu';
import { ATLAS, particleAtlas, blobTexture } from './textures';
import { rng } from '../sim/math';

type Shape = 'soft' | 'hard' | 'heart' | 'star' | 'bone' | 'ring' | 'leaf' | 'puff';
interface P {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  life: number; max: number; s0: number; s1: number; r: number; g: number; b: number;
  grav: number; drag: number; rot: number; spin: number;
}
export interface Spawn {
  shape: Shape; x: number; y: number; z: number; vx?: number; vy?: number; vz?: number;
  life: number; size: number; size2?: number; color: number; grav?: number; drag?: number; spin?: number;
}

const _up = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _qz = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const Z = new THREE.Vector3(0, 0, 1);

function cellPlane(i: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1);
  const col = i % ATLAS.cols, row = Math.floor(i / ATLAS.cols);
  const u0 = col / ATLAS.cols, u1 = (col + 1) / ATLAS.cols, v1 = 1 - row / ATLAS.rows, v0 = 1 - (row + 1) / ATLAS.rows;
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) > 0.5 ? u1 : u0, uv.getY(k) > 0.5 ? v1 : v0);
  return g;
}

class Layer {
  mesh: THREE.InstancedMesh; items: P[] = []; free: P[] = []; additive: boolean;
  constructor(shape: Shape, max: number, additive: boolean) {
    const mat = new THREE.MeshBasicMaterial({
      map: particleAtlas(), transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, alphaTest: additive ? 0 : 0.05,
    });
    this.mesh = new THREE.InstancedMesh(cellPlane(ATLAS[shape] as number), mat, max);
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.additive = additive;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, _c.setHex(0xffffff));
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    this.mesh.renderOrder = 5;
  }
}

export class Effects {
  group = new THREE.Group();
  private layers: Record<string, Layer> = {};
  private r = rng(99);
  constructor() {
    const def: [Shape, number, boolean][] = [['soft', 260, true], ['hard', 90, false], ['heart', 60, false], ['star', 50, true], ['bone', 70, false], ['ring', 24, true], ['leaf', 50, false], ['puff', 120, false]];
    for (const [s, n, add] of def) { const l = new Layer(s, n, add); this.layers[s] = l; this.group.add(l.mesh); }
  }
  rand(a = 1) { return (this.r() - 0.5) * 2 * a; }

  spawn(o: Spawn) {
    const l = this.layers[o.shape];
    // Recycle the oldest record at capacity, preserving the existing transparent draw order.
    const p = (l.items.length >= l.mesh.instanceMatrix.count ? l.items.shift() : l.free.pop()) ?? {} as P;
    _c.setHex(o.color);
    p.x = o.x; p.y = o.y; p.z = o.z;
    p.vx = o.vx ?? 0; p.vy = o.vy ?? 0; p.vz = o.vz ?? 0; p.life = o.life; p.max = o.life;
    p.s0 = o.size; p.s1 = o.size2 ?? 0; p.r = _c.r; p.g = _c.g; p.b = _c.b;
    p.grav = o.grav ?? 0; p.drag = o.drag ?? 0; p.rot = this.r() * 6.28; p.spin = o.spin ?? 0;
    l.items.push(p);
  }

  /** Named bursts triggered by simulation events. */
  burst(kind: string, x: number, y: number, z: number) {
    const R = (a: number) => this.rand(a);
    switch (kind) {
      case 'dust': for (let i = 0; i < 8; i++) this.spawn({ shape: 'puff', x: x + R(0.3), y: y + 0.1, z: z + R(0.3), vx: R(2), vy: 0.6 + this.r(), vz: R(2), life: 0.5 + this.r() * 0.3, size: 0.5, size2: 1.3, color: 0xb8b0a0, drag: 3 }); break;
      case 'bonehit': for (let i = 0; i < 7; i++) this.spawn({ shape: 'bone', x, y, z, vx: R(3.5), vy: 2 + this.r() * 3, vz: R(3.5), life: 0.6, size: 0.3, size2: 0.12, color: 0xf2ecd8, grav: 12, spin: R(12) }); break;
      case 'scatter': for (let i = 0; i < 26; i++) this.spawn({ shape: 'bone', x, y: y + 0.3, z, vx: R(6), vy: 3 + this.r() * 6, vz: R(6), life: 1.2, size: 0.42, size2: 0.2, color: 0xf2ecd8, grav: 14, spin: R(14) }); break;
      case 'hit':
        for (let i = 0; i < 10; i++) this.spawn({ shape: 'star', x, y, z, vx: R(6), vy: R(6), vz: R(6), life: 0.4, size: 0.7, size2: 0.1, color: 0xffe27a, drag: 4, spin: R(8) });
        this.spawn({ shape: 'ring', x, y, z, life: 0.3, size: 0.6, size2: 3.4, color: 0xffffff }); break;
      case 'zap': for (let i = 0; i < 14; i++) this.spawn({ shape: 'soft', x: x + R(0.5), y: y + R(1.2), z: z + R(0.5), vx: R(5), vy: R(5), vz: R(5), life: 0.3, size: 0.7, size2: 0.1, color: 0x8fd0ff }); break;
      case 'spark':
        for (let i = 0; i < 12; i++) this.spawn({ shape: 'soft', x, y, z, vx: R(4), vy: 2 + this.r() * 5, vz: R(4), life: 0.5, size: 0.5, size2: 0.05, color: 0xffb04a, grav: 10 });
        this.spawn({ shape: 'ring', x, y: y + 0.1, z, life: 0.35, size: 0.5, size2: 3.6, color: 0xffb04a }); break;
      case 'poof': for (let i = 0; i < 12; i++) this.spawn({ shape: 'puff', x: x + R(0.4), y: y + R(0.9), z: z + R(0.4), vx: R(1.6), vy: R(1.6), vz: R(1.6), life: 0.55, size: 0.7, size2: 1.7, color: 0xc050a0, drag: 2 }); break;
      case 'heartpop': for (let i = 0; i < 7; i++) this.spawn({ shape: 'heart', x, y, z, vx: R(2.5), vy: 1 + this.r() * 2.5, vz: R(2.5), life: 0.6, size: 0.42, size2: 0.05, color: 0xff5a8a, spin: R(3) }); break;
      case 'heartpulse':
        for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; this.spawn({ shape: 'heart', x, y, z, vx: Math.cos(a) * 9, vy: 0.5, vz: Math.sin(a) * 9, life: 0.7, size: 0.55, size2: 0.1, color: 0xff5a8a, drag: 1.6 }); }
        this.spawn({ shape: 'ring', x, y, z, life: 0.5, size: 1, size2: 17, color: 0xff7aa8 }); break;
      case 'sparkle': for (let i = 0; i < 6; i++) this.spawn({ shape: 'star', x, y, z, vx: R(2.2), vy: 1 + this.r() * 2, vz: R(2.2), life: 0.5, size: 0.4, size2: 0.05, color: 0xfff2b0, spin: R(6) }); break;
      case 'debris': for (let i = 0; i < 12; i++) this.spawn({ shape: 'hard', x: x + R(0.4), y: y + R(0.4), z: z + R(0.4), vx: R(4), vy: 2 + this.r() * 4, vz: R(4), life: 0.7, size: 0.28, size2: 0.1, color: i % 2 ? 0x9a8c74 : 0x6a5c48, grav: 14 }); this.burst('dust', x, y, z); break;
      case 'leaves': for (let i = 0; i < 14; i++) this.spawn({ shape: 'leaf', x: x + R(0.6), y: y + R(0.6), z: z + R(0.6), vx: R(3), vy: 1 + this.r() * 3, vz: R(3), life: 0.9, size: 0.36, size2: 0.2, color: i % 3 ? 0x4f7a34 : 0x7a5a2a, grav: 5, drag: 1.5, spin: R(8) }); break;
      case 'ring': this.spawn({ shape: 'ring', x, y, z, life: 0.6, size: 0.5, size2: 5, color: 0x7dffb0 }); break;
      case 'feather': for (let i = 0; i < 5; i++) this.spawn({ shape: 'leaf', x: x + R(0.4), y, z: z + R(0.4), vx: R(1.5), vy: -0.5, vz: R(1.5), life: 0.8, size: 0.3, size2: 0.1, color: 0xe9e2c8, grav: 2, drag: 2, spin: R(6) }); break;
    }
  }

  update(dt: number, cam: THREE.Camera) {
    for (const key in this.layers) {
      const l = this.layers[key];
      let n = 0, alive = 0;
      for (let i = 0; i < l.items.length; i++) {
        const p = l.items[i];
        p.life -= dt;
        if (p.life <= 0) { l.free.push(p); continue; }
        p.vy -= p.grav * dt;
        if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
        l.items[alive++] = p;
      }
      l.items.length = alive;
      for (const p of l.items) {
        const t = 1 - p.life / p.max;
        const s = p.s0 + (p.s1 - p.s0) * t;
        _qz.setFromAxisAngle(Z, p.rot); _q.copy(cam.quaternion).multiply(_qz);
        _p.set(p.x, p.y, p.z); _s.set(s, s, s);
        _m.compose(_p, _q, _s);
        l.mesh.setMatrixAt(n, _m);
        const fade = l.additive ? Math.min(1, (1 - t) * 1.6) : 1;
        l.mesh.setColorAt(n, _c.setRGB(p.r * fade, p.g * fade, p.b * fade));
        n++;
      }
      l.mesh.count = n;
      l.mesh.instanceMatrix.needsUpdate = true;
      if (l.mesh.instanceColor) l.mesh.instanceColor.needsUpdate = true;
    }
  }
}

/** Fixed pool of additive glow billboards (lamps, torches, checkpoints). */
export class Glows {
  mesh: THREE.InstancedMesh;
  list: { x: number; y: number; z: number; color: number; size: number; flicker: number; on: number }[] = [];
  constructor(max: number) {
    const mat = new THREE.MeshBasicMaterial({ map: particleAtlas(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.mesh = new THREE.InstancedMesh(cellPlane(ATLAS.soft), mat, max);
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 4;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, _c.setHex(0xffffff));
  }
  add(x: number, y: number, z: number, color: number, size: number, flicker: number) {
    const g = { x, y, z, color, size, flicker, on: 1 };
    this.list.push(g); return g;
  }
  update(time: number, cam: THREE.Camera) {
    let n = 0;
    const max = this.mesh.instanceMatrix.count;
    const cp = cam.position;
    for (let i = 0; i < this.list.length && n < max; i++) {
      const g = this.list[i];
      if (g.on <= 0.01) continue;
      const d2 = (g.x - cp.x) ** 2 + (g.y - cp.y) ** 2 + (g.z - cp.z) ** 2;
      if (d2 > 120 * 120) continue;
      const f = 1 - g.flicker * 0.5 + g.flicker * 0.5 * (0.5 + 0.5 * Math.sin(time * (7 + (i % 5) * 1.7) + i * 2.3) * Math.sin(time * 13.1 + i));
      const s = g.size * (0.9 + 0.1 * f) * g.on;
      _p.set(g.x, g.y, g.z); _s.set(s, s, s);
      _m.compose(_p, cam.quaternion, _s);
      this.mesh.setMatrixAt(n, _m);
      _c.setHex(g.color); const k = 0.55 * f * g.on;
      this.mesh.setColorAt(n, _c.setRGB(_c.r * k, _c.g * k, _c.b * k));
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** Blob shadows: the classic platformer landing aid. */
export class Shadows {
  mesh: THREE.InstancedMesh; n = 0;
  constructor(max: number) {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mesh = new THREE.InstancedMesh(g, mat, max);
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 2;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  begin() { this.n = 0; }
  /** `nx, ny, nz` is the ground's normal: on a ramp the blob lies on the slope instead of half-sinking into it. */
  put(x: number, groundY: number | null, z: number, size: number, height: number, nx = 0, ny = 1, nz = 0) {
    if (groundY === null || this.n >= this.mesh.instanceMatrix.count) return;
    const k = Math.max(0.35, 1 - height * 0.07);
    _p.set(x + nx * 0.04, groundY + ny * 0.04, z + nz * 0.04); _s.set(size * k, 1, size * k);
    if (ny > 0.999) _q.identity(); else _q.setFromUnitVectors(_up, _n.set(nx, ny, nz));
    _m.compose(_p, _q, _s);
    this.mesh.setMatrixAt(this.n++, _m);
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; }
}
