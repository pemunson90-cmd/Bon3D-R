import { BIG_FINISH } from '../sim/dead-end-region-origin';
// Scenery generated around the collision layout (PDD §3 starter-location contract, §7.2 "ground
// meshes ... vegetation, props and environmental boundaries"): rocky undersides for the floating
// islands, wall dressing, half-timbered house fronts, scattered vegetation and bones.
// All of it is visual only; collision stays exactly as authored in the level.
import * as THREE from 'three/webgpu';
import { Batcher } from './batch';
import { Baker, BakeLight, fbm, vnoise } from './bake';
import { FOLIAGE } from './paint';
import { box, cone, sph, cyl, at, merge } from './geo';
import { Level } from '../sim/level';
import { Collider } from '../sim/colliders';
import { rng } from '../sim/math';

const lin = (hex: number): number[] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const frame = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, yaw = 0) =>
  ({ c: { x: cx, y: cy, z: cz }, h: { x: hx, y: hy, z: hz }, cy: Math.cos(yaw), sy: Math.sin(yaw), cp: 1, sp: 0 });

// ───────────────────────── island undersides ─────────────────────────
function perimeter(c: Collider, n: number): { x: number; z: number; nx: number; nz: number }[] {
  const out: { x: number; z: number; nx: number; nz: number }[] = [];
  if (c.kind === 'cyl') {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push({ x: c.c.x + Math.cos(a) * c.h.x, z: c.c.z + Math.sin(a) * c.h.x, nx: Math.cos(a), nz: Math.sin(a) }); }
    return out;
  }
  // Each side starts exactly on its corner. Sampling the outline evenly used to step over corners, which cut a
  // triangular hole in the rock under two corners of every rectangular island.
  const hx = c.h.x, hz = c.h.z, per = 4 * (hx + hz);
  const na = Math.max(1, Math.round(n * 2 * hx / per)), nb = Math.max(1, Math.floor((n - 2 * na) / 2)), counts = [na, nb, na, n - 2 * na - nb];
  if (counts[3] < 1) { counts[3] = 1; counts[0] = Math.max(1, n - nb - na - 1); }
  const sides: [number, number, number, number, number, number][] = [   // start x, z, direction x, z, normal x, z
    [-hx, -hz, 1, 0, 0, -1], [hx, -hz, 0, 1, 1, 0], [hx, hz, -1, 0, 0, 1], [-hx, hz, 0, -1, -1, 0]];
  for (let s = 0; s < 4; s++) {
    const [sx, sz, dx, dz, nx, nz] = sides[s], len = s % 2 ? 2 * hz : 2 * hx, m = counts[s];
    for (let i = 0; i < m; i++) { const d = (i / m) * len; out.push({ x: c.c.x + sx + dx * d, z: c.c.z + sz + dz * d, nx: i === 0 ? (nx + sides[(s + 3) % 4][4]) * 0.7071 : nx, nz: i === 0 ? (nz + sides[(s + 3) % 4][5]) * 0.7071 : nz }); }
  }
  return out;
}

export function buildSkirts(level: Level, b: Batcher) {
  for (const c of level.colliders) {
    if (c.skirt <= 0) continue;
    const top = c.c.y + c.h.y, y0 = top - 1.3, depth = c.skirt;
    const per = c.kind === 'cyl' ? 2 * Math.PI * c.h.x : 4 * (c.h.x + c.h.z);
    const n0 = Math.min(64, Math.max(18, Math.round(per / 2.4))), K = 7;
    const base = perimeter(c, n0); const n = base.length;
    const seed = c.c.x * 0.37 + c.c.z * 0.91;
    const ring: number[][][] = [];
    for (let k = 0; k < K; k++) {
      const d = k / (K - 1), s = 1 - 0.66 * Math.pow(d, 1.35);
      const y = y0 - (depth - 1.3) * Math.pow(d, 0.85);
      ring.push(base.map((p, i) => {
        const nz = k === 0 ? 0 : (fbm(i * 0.55 + seed, k * 1.9 + seed) - 0.5) * (1.2 + 3.4 * d);
        return [c.c.x + (p.x - c.c.x) * s + p.nx * nz, y + (k === 0 ? 0 : (vnoise(i * 1.3 + seed, k * 2.1) - 0.5) * 1.6), c.c.z + (p.z - c.c.z) * s + p.nz * nz];
      }));
    }
    const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [];
    const tri = (a: number[], b2: number[], c2: number[], shade: number) => {
      const ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
      let nx = uy * vz - uz * vy, ny = ux * vz * -1 + uz * vx, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (const p of [a, b2, c2]) { P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); U.push((p[0] + p[2]) * 0.16, p[1] * 0.16); C.push(shade, shade, shade * 1.04); }
    };
    for (let k = 0; k < K - 1; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = ring[k][i], bb = ring[k][j], cc = ring[k + 1][j], dd = ring[k + 1][i];
      const sh = (1.05 - 0.6 * (k / (K - 1))) * (0.86 + 0.28 * vnoise(i * 0.9 + seed, k * 1.4));
      tri(a, bb, cc, sh); tri(a, cc, dd, sh);
    }
    const tip = [c.c.x + (vnoise(seed, 3) - 0.5) * 3, y0 - depth - 1.5, c.c.z + (vnoise(seed, 7) - 0.5) * 3];
    for (let i = 0; i < n; i++) tri(ring[K - 1][i], ring[K - 1][(i + 1) % n], tip, 0.42);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    b.add('rock', g, 0, 0, 0, 0, 1, undefined, 0);
    // a few hanging roots / stalactites under the lip
    const r = rng(Math.floor(Math.abs(seed) * 1000) + 5);
    for (let k = 0; k < Math.round(per / 9); k++) {
      const p = base[Math.floor(r() * n)], s = 0.82 + r() * 0.12, len = 1.2 + r() * 2.8;
      b.add('rock', at(cone(0.35 + r() * 0.3, len, 5, 0x8a8698, 0x4a4860), 0, 0, 0, Math.PI), c.c.x + (p.x - c.c.x) * s, y0 - len * 0.5 - 0.3, c.c.z + (p.z - c.c.z) * s, r() * 6, 1, undefined, 0);
    }
  }
}

// ───────────────────────── walls, railings, houses ─────────────────────────
export function dressWorld(level: Level, b: Batcher, lights: BakeLight[]) {
  const r = rng(90210);
  for (const c of level.colliders) {
    if (c.hidden || c.kind !== 'box') continue;
    const ring = c.id.startsWith('w_');
    // The Big Finish: a broken, crenellated rim with plinth and buttresses
    if (ring && c.mat === 'ruin') {
      const tx = c.sy, tz = c.cy;                 // along the wall
      const ox = c.cy, oz = -c.sy;                // across the wall (local +x in world)
      const top = c.c.y + c.h.y;
      b.box('ruin', frame(c.c.x, c.c.y - c.h.y + 0.28, c.c.z, c.h.x + 0.2, 0.28, c.h.z, c.yaw), { q: 1, uvSide: 0.33 });
      for (let j = -1; j <= 1; j++) {
        const hgt = [0, 0.3, 0.45, 0.7, 1.0][Math.floor(r() * 5)];
        if (hgt <= 0) continue;
        const w = c.h.z * 2 / 3;
        b.box('ruin', frame(c.c.x + tx * j * w, top + hgt / 2, c.c.z + tz * j * w, c.h.x * (0.8 + r() * 0.25), hgt / 2, w * 0.44, c.yaw), { q: 1 });
      }
      if (Math.round(Math.atan2(c.c.z - BIG_FINISH.z, c.c.x - BIG_FINISH.x) / (Math.PI * 2) * 28 + 28) % 3 === 0) {
        // inner buttress: toward the arena centre
        const s = Math.sign(-((c.c.x - BIG_FINISH.x) * ox + (c.c.z - BIG_FINISH.z) * oz)) || 1;
        b.box('ruin', frame(c.c.x + ox * s * (c.h.x + 0.35), c.c.y - 0.5, c.c.z + oz * s * (c.h.x + 0.35), 0.4, c.h.y - 0.5, 0.5, c.yaw), { q: 1 });
        b.box('ruin', frame(c.c.x + ox * s * (c.h.x + 0.5), c.c.y - c.h.y + 0.5, c.c.z + oz * s * (c.h.x + 0.5), 0.55, 0.5, 0.65, c.yaw), { q: 1 });
      }
      continue;
    }
    // Francis's yard: spiked iron fence top
    if (ring && c.mat === 'iron' && c.h.y > 1.2) {
      const top = c.c.y + c.h.y, tx = c.sy, tz = c.cy;
      for (const j of [-0.5, 0, 0.5]) b.add('vc', cone(0.14, 0.6, 4, 0x6a6e7c, 0x2e3038), c.c.x + tx * j * c.h.z * 1.8, top + 0.3, c.c.z + tz * j * c.h.z * 1.8, 0, 1);
      b.box('copper', frame(c.c.x, top - 0.12, c.c.z, c.h.x + 0.08, 0.1, c.h.z, c.yaw), { q: 1 });
      b.box('copper', frame(c.c.x, c.c.y - c.h.y + 0.2, c.c.z, c.h.x + 0.1, 0.2, c.h.z, c.yaw), { q: 1 });
      continue;
    }
    // low parapets and balustrades: posts with finials at one end of each segment
    if (ring && (c.mat === 'gothic' || c.mat === 'iron')) {
      const top = c.c.y + c.h.y, tx = c.sy, tz = c.cy, px = c.c.x + tx * c.h.z, pz = c.c.z + tz * c.h.z;
      if (c.mat === 'gothic') {
        b.box('gothic', frame(px, top + 0.1, pz, 0.34, 0.42, 0.34, c.yaw), { q: 1 });
        b.add('vc', merge([at(sph(0.2, 0xe2aa3f, 0x8a6424, 7, 5), 0, 0.72, 0), at(cone(0.12, 0.3, 4, 0xe2aa3f), 0, 1.0, 0)]), px, top, pz, 0, 1);
      } else {
        b.add('vc', merge([at(cyl(0.09, 0.11, 0.5, 6, 0x565a68, 0x2e3038), 0, 0.2, 0), at(sph(0.14, 0xb26c3c, 0x7a4a26, 6, 4), 0, 0.5, 0)]), px, top, pz, 0, 1);
      }
      continue;
    }
    // town brick walls get a stone coping
    if (c.mat === 'brick' && c.h.y < 2.5 && c.c.y < 3) {
      b.box('stone', frame(c.c.x, c.c.y + c.h.y + 0.1, c.c.z, c.h.x + 0.1, 0.1, c.h.z + 0.1, c.yaw), { q: 1 });
    }
    // half-timbered houses
    if (!c.id.startsWith('de_build_') && (c.mat === 'plaster' || c.mat === 'plaster2') && c.h.y > 1.5) house(c, b, lights, r);
  }
  // causeway and bridge piers reaching down into the mist
  for (const [x, z] of [[BIG_FINISH.x + 21.5, BIG_FINISH.z], [BIG_FINISH.x + 27, BIG_FINISH.z], [-21, 0], [38, 18.8]]) {
    b.box('stone', frame(x, -8.6, z, 0.9, 7.5, 0.9), { q: 0, cell: 3 });
    b.box('stone', frame(x, -1.4, z, 1.5, 0.3, 2.6), { q: 1 });
  }
}

function house(c: Collider, b: Batcher, lights: BakeLight[], r: () => number) {
  const { x, y, z } = c.c, hx = c.h.x, hy = c.h.y, hz = c.h.z;
  const f = z < 0 ? 1 : -1;                    // front faces the middle of town
  const fz = z + f * hz, base = y - hy, top = y + hy;
  const wood = 0x4a3324;
  b.box('stone', frame(x, base + 0.32, z, hx + 0.08, 0.32, hz + 0.08), { q: 1 });
  // timber frame: corner posts, sill and head beams, studs
  const beam = (bx: number, by: number, bz: number, sx: number, sy: number, sz: number) => b.box('plank', frame(bx, by, bz, sx, sy, sz), { q: 1, tint: wood, uvSide: 0.6, uvTop: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam(x + sx * hx, y, z + sz * hz, 0.16, hy, 0.16);
  for (const yy of [base + 0.72, y + 0.1, top - 0.14]) { beam(x, yy, fz + f * 0.03, hx, 0.11, 0.09); beam(x - hx - 0.03, yy, z, 0.09, 0.11, hz); beam(x + hx + 0.03, yy, z, 0.09, 0.11, hz); }
  const studs = Math.max(2, Math.round(hx / 0.9));
  for (let i = 1; i < studs * 2; i++) { if (i === studs) continue; beam(x - hx + (i / (studs * 2)) * hx * 2, y, fz + f * 0.03, 0.07, hy, 0.07); }
  // door with a step and a lantern
  const dx = x + (r() - 0.5) * hx * 0.5;
  b.box('plank', frame(dx, base + 1.0, fz + f * 0.07, 0.52, 1.0, 0.07), { q: 1, tint: 0x8a5a36, uvSide: 0.5 });
  b.box('plank', frame(dx, base + 1.0, fz + f * 0.05, 0.64, 1.1, 0.05), { q: 1, tint: wood });
  b.box('stone', frame(dx, base + 0.1, fz + f * 0.4, 0.8, 0.1, 0.36), { q: 1 });
  b.add('glow', at(sph(0.05, 0xffd27a, 0xffd27a, 5, 4), 0, 0, 0), dx + 0.36, base + 1.0, fz + f * 0.16, 0, 1);
  // upper windows: glowing panes, frames, shutters
  const n = hx > 3.6 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const wx = x - hx + (i + 0.5) * (hx * 2 / n), wy = y + hy * 0.42, lit = r() < 0.72;
    if (Math.abs(wx - dx) < 0.2) continue;
    b.box('plank', frame(wx, wy, fz + f * 0.06, 0.5, 0.46, 0.06), { q: 1, tint: wood });
    b.add('glow', at(box(0.8, 0.72, 0.04, lit ? 0xffcf7a : 0x2c2a44, lit ? 0xf09a3a : 0x1c1a30), 0, 0, 0), wx, wy, fz + f * 0.125, 0, 1);
    b.add('vc', merge([at(box(0.05, 0.74, 0.05, wood), 0, 0, 0), at(box(0.82, 0.05, 0.05, wood), 0, 0, 0)]), wx, wy, fz + f * 0.15, 0, 1);
    const sh = [0x4f6a8a, 0x8a3a3a, 0x3f6e4a][Math.floor(r() * 3)];
    for (const s of [-1, 1]) b.add('vc', box(0.3, 0.86, 0.05, sh), wx + s * 0.62, wy, fz + f * 0.1, 0, 1);
    b.box('plank', frame(wx, wy - 0.56, fz + f * 0.2, 0.52, 0.09, 0.14), { q: 1, tint: 0x6b4a2a });
    if (lit) lights.push({ x: wx, y: wy - 0.2, z: fz + f * 1.2, r: 0.95, g: 0.62, b: 0.28, radius: 5.2 });
  }
}

// ───────────────────────── vegetation, bones and other clutter ─────────────────────────
function crossQuad(cell: number, w: number, h: number): THREE.BufferGeometry {
  const u0 = (cell % FOLIAGE.cols) / FOLIAGE.cols, u1 = u0 + 1 / FOLIAGE.cols;
  const v1 = 1 - Math.floor(cell / FOLIAGE.cols) / FOLIAGE.rows, v0 = v1 - 1 / FOLIAGE.rows;
  const P: number[] = [], U: number[] = [], N: number[] = [];
  for (const a of [0, Math.PI / 2]) {
    const cx = Math.cos(a) * w / 2, cz = Math.sin(a) * w / 2;
    const q = [[-cx, 0, -cz, u0, v0], [cx, 0, cz, u1, v0], [cx, h, cz, u1, v1], [-cx, 0, -cz, u0, v0], [cx, h, cz, u1, v1], [-cx, h, -cz, u0, v1]];
    for (const p of q) { P.push(p[0], p[1], p[2]); U.push(p[3], p[4]); N.push(0, 1, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}

export function scatterFoliage(level: Level, b: Batcher, baker: Baker): number {
  const r = rng(424242);
  const geo: Record<number, THREE.BufferGeometry> = {};
  const put = (cell: number, x: number, y: number, z: number, s: number) => {
    geo[cell] ??= crossQuad(cell, 1, 1);
    b.add('foliage', geo[cell], x, y, z, r() * Math.PI, s, 0xb4b4b4, 1);
  };
  let count = 0;
  const plan: Record<string, { n: number; pick: () => number; edge: number }> = {
    arena: { n: 0.30, pick: () => [FOLIAGE.grass, FOLIAGE.grass, FOLIAGE.weeds, FOLIAGE.fern, FOLIAGE.mushroom, FOLIAGE.bones][Math.floor(r() * 6)], edge: 0.018 },
    cobble: { n: 0.14, pick: () => [FOLIAGE.weeds, FOLIAGE.grass, FOLIAGE.flower, FOLIAGE.mushroom][Math.floor(r() * 4)], edge: 0.0 },
    dirt: { n: 0.4, pick: () => [FOLIAGE.grass, FOLIAGE.grass, FOLIAGE.weeds, FOLIAGE.bush][Math.floor(r() * 4)], edge: 0.12 },
    yard: { n: 0.2, pick: () => [FOLIAGE.weeds, FOLIAGE.grass, FOLIAGE.bones, FOLIAGE.bush][Math.floor(r() * 4)], edge: 0.0 },
    works: { n: 0.05, pick: () => [FOLIAGE.weeds, FOLIAGE.bush][Math.floor(r() * 2)], edge: 0.0 },
    hollow: { n: 0.18, pick: () => [FOLIAGE.flower, FOLIAGE.flower, FOLIAGE.fern, FOLIAGE.grass][Math.floor(r() * 4)], edge: 0.0 },
    stone: { n: 0.2, pick: () => [FOLIAGE.grass, FOLIAGE.weeds][Math.floor(r() * 2)], edge: 0.04 },
  };
  for (const c of level.colliders) {
    const pl = plan[c.mat];
    if (!pl || c.hidden || c.sp !== 0 || (c.skirt <= 0 && c.slab <= 0)) continue;
    const top = c.c.y + c.h.y;
    const area = c.kind === 'cyl' ? Math.PI * c.h.x * c.h.x : 4 * c.h.x * c.h.z;
    const tries = Math.round(area * pl.n * 3);
    for (let i = 0; i < tries; i++) {
      let x: number, z: number;
      if (c.kind === 'cyl') { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * (c.h.x - 0.3); x = c.c.x + Math.cos(a) * rr; z = c.c.z + Math.sin(a) * rr; }
      else { x = c.c.x + (r() * 2 - 1) * (c.h.x - 0.3); z = c.c.z + (r() * 2 - 1) * (c.h.z - 0.3); }
      if (baker.blocked(x, top + 0.5, z, 0.3)) continue;                     // inside something
      const nearWall = baker.blocked(x, top + 1.5, z, 1.2);          // a wall or pillar within about a metre (the floor itself is out of reach)
      // weeds love the base of a wall; open ground stays mostly clear so play space reads cleanly
      if (r() > (nearWall ? 0.75 : pl.edge)) continue;
      const cell = pl.pick();
      const s = cell === FOLIAGE.bones ? 0.55 + r() * 0.25 : cell === FOLIAGE.mushroom ? 0.35 + r() * 0.25 : 0.5 + r() * 0.5;
      put(cell, x, top - 0.02, z, s); count++;
    }
    // tufts hanging over the lip of an island
    if (c.skirt > 0 && (c.mat === 'arena' || c.mat === 'dirt' || c.mat === 'yard' || c.mat === 'cobble' || c.mat === 'hollow')) {
      const per = c.kind === 'cyl' ? 2 * Math.PI * c.h.x : 4 * (c.h.x + c.h.z);
      const pts = perimeter(c, Math.round(per / 1.1));
      for (const p of pts) { if (r() < 0.5) continue; put(r() < 0.7 ? FOLIAGE.grass : FOLIAGE.weeds, p.x - p.nx * 0.12, top - 0.05, p.z - p.nz * 0.12, 0.5 + r() * 0.45); count++; }
    }
  }
  return count;
}

/** Ivy on tall walls: flat sprites hugging the inner faces of the arena rim and the works walls. */
export function hangVines(level: Level, b: Batcher): void {
  const r = rng(555);
  const u0 = (FOLIAGE.vine % FOLIAGE.cols) / FOLIAGE.cols, u1 = u0 + 1 / FOLIAGE.cols, v1 = 1 - Math.floor(FOLIAGE.vine / FOLIAGE.cols) / FOLIAGE.rows, v0 = v1 - 1 / FOLIAGE.rows;
  for (const c of level.colliders) {
    if (c.hidden || c.kind !== 'box' || !c.id.startsWith('w_') || c.mat !== 'ruin' || r() < 0.35) continue;
    const ox = c.cy, oz = -c.sy, s = Math.sign(-((c.c.x - BIG_FINISH.x) * ox + (c.c.z - BIG_FINISH.z) * oz)) || 1;
    const w = 1.6 + r() * 1.2, h = 1.8 + r() * 1.6, top = c.c.y + c.h.y;
    const cx = c.c.x + ox * s * (c.h.x + 0.06), cz = c.c.z + oz * s * (c.h.x + 0.06), tx = c.sy, tz = c.cy, off = (r() - 0.5) * c.h.z;
    const P: number[] = [], U: number[] = [], N: number[] = [];
    const q = [[-w / 2, -h, u0, v0], [w / 2, -h, u1, v0], [w / 2, 0, u1, v1], [-w / 2, -h, u0, v0], [w / 2, 0, u1, v1], [-w / 2, 0, u0, v1]];
    for (const p of q) { P.push(cx + tx * (p[0] + off), top + p[1] + 0.1, cz + tz * (p[0] + off)); U.push(p[2], p[3]); N.push(ox * s, 0, oz * s); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    b.add('foliage', g, 0, 0, 0, 0, 1, undefined, 1);
  }
}

/** Extra mood lights that are not attached to a visible lamp: glow from the spire cracks, the heart of The Old Flame. */
export function moodLights(): BakeLight[] {
  const L = (x: number, y: number, z: number, hex: number, k: number, radius: number): BakeLight => { const c = lin(hex); return { x, y, z, r: c[0] * k, g: c[1] * k, b: c[2] * k, radius }; };
  return [
    L(BIG_FINISH.x - 7, 1.6, BIG_FINISH.z - 7, 0x7dffb0, 0.75, 10), L(BIG_FINISH.x - 7, 6, BIG_FINISH.z - 7, 0x7dffb0, 0.5, 9),
    L(BIG_FINISH.x, 3.5, BIG_FINISH.z - 12, 0xff5a3a, 0.5, 9),                                    // the abandoned throne smoulders
    L(38, 3.2, 32, 0x7fc0ff, 0.35, 15),                                  // coil glow over the yard
    L(-60, 9.6, 0, 0xffa85a, 0.55, 14), L(-69.4, 10.4, 0, 0xff5a8a, 0.8, 7),
    L(-30, 23, -50, 0xb0a0ff, 0.4, 14), L(-8, 16.5, -55.4, 0xff5a3a, 0.5, 5),
    L(46, 0.6, 5, 0x9fc0ff, 0.7, 4.5),                                   // the puddle, of course, emits light
    L(-86, 9.5, 0, 0xffc04a, 0.6, 9),
  ];
}
