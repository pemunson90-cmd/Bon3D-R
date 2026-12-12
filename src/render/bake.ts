import { sampleRegionalLight, type RegionalLightSample } from './regional-light';
import { BIG_FINISH } from '../sim/dead-end-region-origin';
// Baked vertex lighting, N64 style (PDD §7.1: "vertex-color/baked-look shading").
// The static world is drawn unlit; every vertex colour is computed once at load from:
//   zone ambience (blended sky/ground tints) + moonlight with cast shadows + coloured lamp pools
//   + corner darkening, then multiplied by a painted tint (moss patches, worn paths, grime).
// Characters and moving objects are lit by real lights driven from a probe of the same data.
import { Collider, Contact, sphereVs } from '../sim/colliders';

export interface BakeLight { x: number; y: number; z: number; r: number; g: number; b: number; radius: number }
interface Probe { x: number; y: number; z: number; R: number; sky: number[]; ground: number[]; moon: number }

// Zone ambience. Colours are linear multipliers on the textures.
const PROBES: Probe[] = [
  { ...BIG_FINISH, R: 38, sky: [0.46, 0.60, 0.70], ground: [0.20, 0.29, 0.25], moon: 0.80 },      // The Big Finish: cool, mossy
  { x: 44, y: 0, z: 2, R: 30, sky: [0.60, 0.48, 0.52], ground: [0.30, 0.22, 0.20], moon: 0.42 },     // Dead End: warm dusk
  { x: 38, y: 0, z: 32, R: 20, sky: [0.44, 0.60, 0.55], ground: [0.26, 0.26, 0.17], moon: 0.60 },    // Francis's yard: copper green
  { x: 62, y: 6, z: -45, R: 40, sky: [0.44, 0.50, 0.74], ground: [0.20, 0.20, 0.30], moon: 0.85 },   // the line
  { x: 6, y: 14, z: -50, R: 34, sky: [0.50, 0.46, 0.74], ground: [0.24, 0.20, 0.33], moon: 0.72 },   // Belfry Works: steel violet
  { x: -30, y: 20, z: -50, R: 22, sky: [0.52, 0.46, 0.78], ground: [0.24, 0.20, 0.34], moon: 0.80 }, // The Belfry
  { x: -46, y: 16, z: -28, R: 22, sky: [0.54, 0.46, 0.72], ground: [0.26, 0.20, 0.30], moon: 0.78 }, // terraces
  { x: -60, y: 8, z: 0, R: 26, sky: [0.74, 0.44, 0.48], ground: [0.36, 0.18, 0.22], moon: 0.46 },    // The Old Flame: wine and amber
  { x: -82, y: 8, z: 0, R: 20, sky: [0.70, 0.46, 0.56], ground: [0.32, 0.18, 0.26], moon: 0.60 },    // World's Edge
  { x: 350, y: 1, z: 347, R: 25, sky: [0.63, 0.44, 0.31], ground: [0.30, 0.21, 0.15], moon: 0 },     // Stiff Upper Lip
  { x: 410, y: 3, z: 347, R: 25, sky: [0.40, 0.52, 0.67], ground: [0.23, 0.26, 0.36], moon: 0 },     // Residence attic
];

const norm = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** Direction toward the moon. Low enough for long shadows, high enough to light the arena floor. */
export const MOON_DIR = norm([-0.66, 0.62, -0.42]);
const MOON_COL = [0.74, 0.86, 1.0];
const RAYS = [MOON_DIR, norm([MOON_DIR[0] + 0.07, MOON_DIR[1], MOON_DIR[2] - 0.05]), norm([MOON_DIR[0] - 0.05, MOON_DIR[1] + 0.03, MOON_DIR[2] + 0.07])];

// ── small value noise for painted variation ──
function h2(ix: number, iz: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = h2(ix, iz), b = h2(ix + 1, iz), c = h2(ix, iz + 1), d = h2(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x: number, z: number): number => vnoise(x, z) * 0.58 + vnoise(x * 2.13 + 7.1, z * 2.13 + 3.7) * 0.29 + vnoise(x * 4.31 + 1.3, z * 4.31 + 9.2) * 0.13;
const sstep = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Worn footpaths along the critical route: a faint lighter trail on floors, like an N64 dirt path.
const PATHS: number[][] = [
  ...[[0, 13, -2.4, 8], [10, 2, 13, 2.5], [13, 2.5, 6, -6], [6, -6, 17, 0], [17, 0, 30, 0]]
    .map(([x, z, endX, endZ]) => [BIG_FINISH.x + x, BIG_FINISH.z + z, BIG_FINISH.x + endX, BIG_FINISH.z + endZ]),
  [30, 0, 38, 0], [38, 0, 53, 0], [38, 0, 38, 22], [38, 22, 38, 27],
];
function pathDist(x: number, z: number): number {
  let best = 99;
  for (const s of PATHS) {
    const dx = s[2] - s[0], dz = s[3] - s[1];
    const t = Math.min(1, Math.max(0, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t);
    if (d < best) best = d;
  }
  return best;
}

/** Painted tint for a surface point: brightness mottling, moss, warm/cool drift, grime, path wear. */
export function paintTint(mat: string, x: number, y: number, z: number, ny: number, out: number[]) {
  const v = 0.84 + 0.32 * fbm(x * 0.11 + 3, z * 0.11 + 5 + y * 0.07);
  let r = v, g = v, b = v;
  switch (mat) {
    case 'arena': case 'ruin': case 'stone': case 'column': case 'rock': {
      const m = sstep(0.42, 0.75, fbm(x * 0.07 + 40, z * 0.07 + 11 + y * 0.05));
      r *= 1 - 0.20 * m; g *= 1 + 0.06 * m; b *= 1 - 0.26 * m;
      break;
    }
    case 'cobble': case 'brick': case 'plaster': case 'plaster2': case 'plank': case 'dirt': case 'yard': {
      const w = fbm(x * 0.06 + 3, z * 0.06 + 17) - 0.5;
      r *= 1 + 0.16 * w; b *= 1 - 0.16 * w;
      break;
    }
    case 'works': case 'deck': case 'iron': case 'belfry': case 'tower': {
      const o = sstep(0.55, 0.85, fbm(x * 0.14 + 5, z * 0.14 + 2 + y * 0.1));
      const k = 1 - 0.3 * o; r *= k; g *= k; b *= k * 1.03;
      break;
    }
    case 'hollow': case 'gothic': r = g = b = 0.94 + 0.12 * (v - 0.84) / 0.32; break;
  }
  if (mat === 'arena' && ny > 0.7 && y < 0.5) {
    // the scorch where the last fight ended: baked into the floor rather than laid on top of it
    const d = Math.hypot(x - BIG_FINISH.x, z - BIG_FINISH.z - 13) + (vnoise(x * 1.7, z * 1.7) - 0.5) * 0.9;
    const k = 1 - sstep(0.9, 3.3, d), rim = sstep(1.6, 2.6, d) * (1 - sstep(2.6, 3.6, d));
    r *= 1 - 0.62 * k + 0.5 * rim; g *= 1 - 0.66 * k + 0.16 * rim; b *= 1 - 0.66 * k;
  }
  if (ny > 0.7 && y < 1 && (mat === 'arena' || mat === 'cobble' || mat === 'stone' || mat === 'dirt')) {
    const k = 1 - sstep(0.5, 2.6, pathDist(x, z) + (vnoise(x * 0.9, z * 0.9) - 0.5) * 1.2);
    r *= 1 + 0.20 * k; g *= 1 + 0.13 * k; b *= 1 - 0.04 * k;
  }
  out[0] = r; out[1] = g; out[2] = b;
}

const _c: Contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
const DYNAMIC = new Set(['gate', 'crate', 'rubble', 'bramble', 'block']);

export class Baker {
  private cells = new Map<number, Collider[]>();
  private cs = 6;
  private lights: BakeLight[] = [];
  private lcells = new Map<number, BakeLight[]>();
  private lcs = 12;
  private cache = new Map<string, number[]>();
  /** Drop the per-vertex cache once the static world has been built (it was several MB kept for nothing). */
  releaseCache() { this.cache.clear(); }
  private readonly regional: RegionalLightSample = { sky: [0, 0, 0], ground: [0, 0, 0], moon: 0 };
  private amb = { sky: [0, 0, 0], ground: [0, 0, 0], moon: 0 };
  private tint = [1, 1, 1];
  bakes = 0;

  constructor(cols: Collider[]) {
    for (const c of cols) {
      if (DYNAMIC.has(c.tag) || c.id.startsWith('p_') || c.id.startsWith('npc_') || c.id.startsWith('post_') || c.id.startsWith('cage')) continue;
      const x0 = Math.floor((c.c.x - c.br) / this.cs), x1 = Math.floor((c.c.x + c.br) / this.cs);
      const z0 = Math.floor((c.c.z - c.br) / this.cs), z1 = Math.floor((c.c.z + c.br) / this.cs);
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
        const k = (ix + 2048) * 4096 + (iz + 2048);
        let a = this.cells.get(k); if (!a) { a = []; this.cells.set(k, a); }
        a.push(c);
      }
    }
  }

  setLights(lights: BakeLight[]) {
    this.lights = lights; this.lcells.clear(); this.cache.clear();
    for (const l of lights) {
      const x0 = Math.floor((l.x - l.radius) / this.lcs), x1 = Math.floor((l.x + l.radius) / this.lcs);
      const z0 = Math.floor((l.z - l.radius) / this.lcs), z1 = Math.floor((l.z + l.radius) / this.lcs);
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
        const k = (ix + 2048) * 4096 + (iz + 2048);
        let a = this.lcells.get(k); if (!a) { a = []; this.lcells.set(k, a); }
        a.push(l);
      }
    }
  }

  blocked(x: number, y: number, z: number, r: number): boolean {
    const a = this.cells.get((Math.floor(x / this.cs) + 2048) * 4096 + (Math.floor(z / this.cs) + 2048));
    if (!a) return false;
    for (let i = 0; i < a.length; i++) if (sphereVs(a[i], x, y, z, r, _c)) return true;
    return false;
  }

  /** Fraction of moonlight reaching a point (0 = fully shadowed). */
  shadow(x: number, y: number, z: number, rays: number): number {
    let lit = 0;
    for (let k = 0; k < rays; k++) {
      const d = RAYS[k]; let t = 0.3, hit = false;
      while (t < 36) {
        const py = y + d[1] * t;
        if (py > 34) break;
        if (this.blocked(x + d[0] * t, py, z + d[2] * t, 0.06)) { hit = true; break; }
        t += t < 6 ? 0.32 : 0.7;
      }
      if (!hit) lit++;
    }
    return lit / rays;
  }

  private ambient(x: number, y: number, z: number) {
    const regional = this.regional;
    const blend = sampleRegionalLight(x, y, z, regional);
    if (blend === 1) return regional;
    const a = this.amb; let wsum = 0, bestD = 1e9, best = PROBES[0];
    a.sky[0] = a.sky[1] = a.sky[2] = a.ground[0] = a.ground[1] = a.ground[2] = 0; a.moon = 0;
    for (const p of PROBES) {
      const d = Math.hypot(x - p.x, z - p.z) + Math.abs(y - p.y) * 0.6;
      if (d < bestD) { bestD = d; best = p; }
      const w0 = 1 - d / p.R; if (w0 <= 0) continue;
      const w = w0 * w0; wsum += w;
      for (let i = 0; i < 3; i++) { a.sky[i] += p.sky[i] * w; a.ground[i] += p.ground[i] * w; }
      a.moon += p.moon * w;
    }
    if (wsum < 1e-4) { for (let i = 0; i < 3; i++) { a.sky[i] = best.sky[i]; a.ground[i] = best.ground[i]; } a.moon = best.moon; }
    else { for (let i = 0; i < 3; i++) { a.sky[i] /= wsum; a.ground[i] /= wsum; } a.moon /= wsum; }
    if (blend > 0) {
      for (let i = 0; i < 3; i++) {
        a.sky[i] += (regional.sky[i] - a.sky[i]) * blend;
        a.ground[i] += (regional.ground[i] - a.ground[i]) * blend;
      }
      a.moon += (regional.moon - a.moon) * blend;
    }
    return a;
  }

  private visible(x: number, y: number, z: number, l: BakeLight, d: number): number {
    if (d < 1.2) return 1;
    for (const t of [0.3, 0.55, 0.8]) {
      if ((1 - t) * d < 0.7) continue;
      if (this.blocked(x + (l.x - x) * t, y + (l.y - y) * t, z + (l.z - z) * t, 0.06)) return 0;
    }
    return 1;
  }

  /**
   * Light arriving at a surface point. q: 0 = ambience only, 1 = + moon shadow (one ray) and lamps,
   * 2 = soft shadow (three rays) and corner darkening.
   */
  bake(x: number, y: number, z: number, nx: number, ny: number, nz: number, q: number, out: number[]) {
    const key = `${Math.round(x * 16)}_${Math.round(y * 16)}_${Math.round(z * 16)}_${Math.round(nx * 2) + 2 + 5 * (Math.round(ny * 2) + 2) + 25 * (Math.round(nz * 2) + 2)}_${q}`;
    const hit = this.cache.get(key);
    if (hit) { out[0] = hit[0]; out[1] = hit[1]; out[2] = hit[2]; return; }
    this.bakes++;
    const a = this.ambient(x, y, z);
    const h = ny * 0.5 + 0.5;
    let r = a.ground[0] + (a.sky[0] - a.ground[0]) * h, g = a.ground[1] + (a.sky[1] - a.ground[1]) * h, b = a.ground[2] + (a.sky[2] - a.ground[2]) * h;
    // Soft directional sky fill even on low-detail props. Warm reflected light
    // under the cornice and cool light on its outer edge separate the planes.
    const side = (nx * .55 - nz * .83) * .15;
    const bounce = (1 - h) * (1 - h);
    r *= .98 + side + .13 * bounce;
    g *= .97 + side;
    b *= 1.045 + side * .56 - .12 * bounce;
    if (q >= 1) {
      const ox = x + nx * 0.14, oy = y + ny * 0.14 + 0.02, oz = z + nz * 0.14;
      const ndl = nx * MOON_DIR[0] + ny * MOON_DIR[1] + nz * MOON_DIR[2];
      if (ndl > 0.02) {
        const lit = this.shadow(ox, oy, oz, q >= 2 ? 3 : 1);
        const occluded = (1 - lit) * a.moon;
        r *= 1 - .29 * occluded; g *= 1 - .18 * occluded; b *= 1 - .065 * occluded;
        const s = lit * ndl * a.moon * 1.12;
        r += MOON_COL[0] * s; g += MOON_COL[1] * s; b += MOON_COL[2] * s;
      }
      const ls = this.lcells.get((Math.floor(x / this.lcs) + 2048) * 4096 + (Math.floor(z / this.lcs) + 2048));
      if (ls) for (let i = 0; i < ls.length; i++) {
        const l = ls[i];
        const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d >= l.radius) continue;
        const f = 1 - (d / l.radius) * (d / l.radius);
        const nl = d > 1e-3 ? Math.max(0, (nx * dx + ny * dy + nz * dz) / d) * 0.78 + 0.22 : 1;
        const k = (1.24 - .18 * f) * f * f * nl * this.visible(ox, oy, oz, l, d);
        r += l.r * k; g += l.g * k; b += l.b * k;
      }
    }
    if (q >= 2) {
      let ao = 1;
      if (this.blocked(x + nx * 0.46, y + ny * 0.46, z + nz * 0.46, 0.38)) ao -= 0.34;
      if (this.blocked(x + nx * 1.1, y + ny * 1.1, z + nz * 1.1, 0.82)) ao -= 0.16;
      r *= ao * ao; g *= ao * (.4 + .6 * ao); b *= ao;
    }
    const res = [Math.min(2.6, Math.max(0.07, r)), Math.min(2.6, Math.max(0.07, g)), Math.min(2.6, Math.max(0.07, b))];
    this.cache.set(key, res);
    out[0] = res[0]; out[1] = res[1]; out[2] = res[2];
  }

  /** Bake plus the painted surface tint, for world geometry. */
  shade(mat: string, x: number, y: number, z: number, nx: number, ny: number, nz: number, q: number, out: number[]) {
    this.bake(x, y, z, nx, ny, nz, q, out);
    paintTint(mat, x, y, z, ny, this.tint);
    out[0] *= this.tint[0]; out[1] *= this.tint[1]; out[2] *= this.tint[2];
  }

  /** Lighting for moving things at a point: hemisphere colours, moon strength, and the strongest nearby lamp. */
  probe(x: number, y: number, z: number, out: { sky: number[]; ground: number[]; sun: number[]; key: { x: number; y: number; z: number; r: number; g: number; b: number; k: number } }) {
    const a = this.ambient(x, y, z);
    const s = this.shadow(x, y + 0.9, z, 3) * a.moon;
    for (let i = 0; i < 3; i++) { out.sky[i] = a.sky[i]; out.ground[i] = a.ground[i]; out.sun[i] = MOON_COL[i] * s; }
    out.key.k = 0;
    const ls = this.lcells.get((Math.floor(x / this.lcs) + 2048) * 4096 + (Math.floor(z / this.lcs) + 2048));
    if (ls) for (const l of ls) {
      const d = Math.hypot(l.x - x, l.y - (y + 0.8), l.z - z);
      if (d >= l.radius) continue;
      const f = 1 - (d / l.radius) * (d / l.radius), k = f * f * Math.max(l.r, l.g, l.b);
      // every lamp lifts the ambient a little; the strongest becomes the key light
      out.sky[0] += l.r * f * f * 0.35; out.sky[1] += l.g * f * f * 0.35; out.sky[2] += l.b * f * f * 0.35;
      if (k > out.key.k) { out.key.k = k; out.key.x = l.x; out.key.y = l.y; out.key.z = l.z; out.key.r = l.r; out.key.g = l.g; out.key.b = l.b; }
    }
  }
}
