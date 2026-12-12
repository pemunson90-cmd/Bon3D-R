// World textures, second pass (PDD §7.1: "hand-painted low-resolution textures ... 128-256 px for
// larger surfaces ... restrained filtered sampling"). Every texture is painted by code into a 128 px
// tile: an albedo layer and a height layer, then embossed so stones, bricks and planks read as
// chunky painted relief. Sampled with bilinear filtering and mipmaps, like N64 hardware.
import * as THREE from 'three/webgpu';

type RGB = [number, number, number];

class Tex {
  n: number; r: Float32Array; g: Float32Array; b: Float32Array; h: Float32Array; id: Int16Array;
  private s: number;
  constructor(n: number, seed: number) {
    this.n = n; const m = n * n;
    this.r = new Float32Array(m); this.g = new Float32Array(m); this.b = new Float32Array(m); this.h = new Float32Array(m).fill(0.5); this.id = new Int16Array(m);
    this.s = seed >>> 0 || 1;
  }
  rnd(): number { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return this.s / 4294967296; }
  private hash(ix: number, iy: number, p: number, k: number): number {
    ix = ((ix % p) + p) % p; iy = ((iy % p) + p) % p;
    let v = Math.imul(ix + 1, 374761393) ^ Math.imul(iy + 1, 668265263) ^ Math.imul(k + 1, 2246822519);
    v = Math.imul(v ^ (v >>> 13), 1274126177);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  }
  /** Tileable value noise: `p` lattice cells across the texture. */
  noise(x: number, y: number, p: number, k = 0): number {
    const fx = x / this.n * p, fy = y / this.n * p, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const u = tx * tx * (3 - 2 * tx), v = ty * ty * (3 - 2 * ty);
    const a = this.hash(ix, iy, p, k), b = this.hash(ix + 1, iy, p, k), c = this.hash(ix, iy + 1, p, k), d = this.hash(ix + 1, iy + 1, p, k);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  fbm(x: number, y: number, p: number, k = 0): number { return this.noise(x, y, p, k) * 0.55 + this.noise(x, y, p * 2, k + 1) * 0.28 + this.noise(x, y, p * 4, k + 2) * 0.17; }
  i(x: number, y: number): number { const n = this.n; return (((y % n) + n) % n) * n + (((x % n) + n) % n); }
  each(fn: (x: number, y: number, i: number) => void) { for (let y = 0; y < this.n; y++) for (let x = 0; x < this.n; x++) fn(x, y, y * this.n + x); }
  set(i: number, c: RGB, k = 1) { this.r[i] = c[0] * k; this.g[i] = c[1] * k; this.b[i] = c[2] * k; }
  mix(i: number, c: RGB, a: number) { this.r[i] += (c[0] - this.r[i]) * a; this.g[i] += (c[1] - this.g[i]) * a; this.b[i] += (c[2] - this.b[i]) * a; }
  mul(i: number, k: number) { this.r[i] *= k; this.g[i] *= k; this.b[i] *= k; }
  fill(c: RGB) { this.each((_x, _y, i) => this.set(i, c)); }

  /** Voronoi stones. Height rises from 0 in the gaps to 1 inside a stone. */
  cells(count: number, gap: number, pal: RGB[], vary: number, gapCol: RGB) {
    const n = this.n, pts: number[][] = [];
    for (let k = 0; k < count; k++) pts.push([this.rnd() * n, this.rnd() * n, Math.floor(this.rnd() * pal.length), 1 + (this.rnd() - 0.5) * vary]);
    this.each((x, y, i) => {
      let d1 = 1e9, d2 = 1e9, best = 0;
      for (let k = 0; k < count; k++) {
        let dx = Math.abs(x - pts[k][0]), dy = Math.abs(y - pts[k][1]);
        if (dx > n / 2) dx = n - dx; if (dy > n / 2) dy = n - dy;
        const d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; best = k; } else if (d < d2) d2 = d;
      }
      const e = (Math.sqrt(d2) - Math.sqrt(d1)) / gap;
      const hh = Math.min(1, Math.max(0, e));
      this.h[i] = hh * hh * (3 - 2 * hh); this.id[i] = best;
      this.set(i, pal[pts[best][2]], pts[best][3]);
      if (e < 0.55) this.mix(i, gapCol, 1 - e / 0.55);
    });
  }
  /** Bricks / blocks. `rows` x `cols`, staggered. */
  bricks(rows: number, cols: number, mortar: number, pal: RGB[], vary: number, mortarCol: RGB) {
    const n = this.n, bh = n / rows, bw = n / cols;
    const tone: number[] = [], pick: number[] = [];
    for (let k = 0; k < rows * cols; k++) { tone.push(1 + (this.rnd() - 0.5) * vary); pick.push(Math.floor(this.rnd() * pal.length)); }
    this.each((x, y, i) => {
      const row = Math.floor(y / bh), off = row % 2 ? bw / 2 : 0;
      const xx = (((x - off) % n) + n) % n, col = Math.floor(xx / bw), k = row * cols + col;
      const ex = Math.min(xx - col * bw, (col + 1) * bw - xx), ey = Math.min(y - row * bh, (row + 1) * bh - y);
      const e = Math.min(ex, ey) / mortar, hh = Math.min(1, Math.max(0, e));
      this.h[i] = hh * hh * (3 - 2 * hh); this.id[i] = k;
      this.set(i, pal[pick[k]], tone[k]);
      if (e < 0.6) this.mix(i, mortarCol, 1 - e / 0.6);
    });
  }
  planks(count: number, pal: RGB[], gapCol: RGB, vertical = false) {
    const n = this.n, w = n / count;
    const tone: number[] = [], pick: number[] = [];
    for (let k = 0; k < count; k++) { tone.push(0.9 + this.rnd() * 0.2); pick.push(Math.floor(this.rnd() * pal.length)); }
    this.each((x, y, i) => {
      const a = vertical ? x : y, bco = vertical ? y : x, k = Math.floor(a / w), e = Math.min(a - k * w, (k + 1) * w - a);
      this.h[i] = Math.min(1, e / 1.6); this.id[i] = k;
      const grain = this.noise(bco * 0.35 + k * 37, a * 2.2, 16, k) * 0.2 + this.noise(bco, a * 5, 32, k + 9) * 0.1;
      this.set(i, pal[pick[k]], tone[k] * (0.9 + grain));
      if (e < 1.1) this.mix(i, gapCol, 0.85);
    });
  }
  /** Lights the albedo from the height layer (light from the upper left), giving painted relief. */
  emboss(k: number) {
    const src = this.h;
    this.each((x, y, i) => {
      const l = (src[this.i(x - 1, y)] - src[this.i(x + 1, y)]) + (src[this.i(x, y - 1)] - src[this.i(x, y + 1)]);
      this.mul(i, Math.max(0.35, 1 + l * k));
    });
  }
  /** Large soft colour drift. */
  wash(p: number, a: RGB, amt: number, k = 0) { this.each((x, y, i) => this.mix(i, a, Math.max(0, this.fbm(x, y, p, k) - 0.42) * amt)); }
  shade(p: number, amt: number, k = 5) { this.each((x, y, i) => this.mul(i, 1 + (this.fbm(x, y, p, k) - 0.5) * amt)); }
  specks(count: number, c: RGB, a: number, size = 1) {
    for (let k = 0; k < count; k++) { const x = Math.floor(this.rnd() * this.n), y = Math.floor(this.rnd() * this.n); for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) this.mix(this.i(x + dx, y + dy), c, a); }
  }
  streaks(count: number, c: RGB, a: number, len: number, fromTop = false) {
    for (let k = 0; k < count; k++) {
      let x = this.rnd() * this.n; const y0 = fromTop ? 0 : Math.floor(this.rnd() * this.n), L = len * (0.5 + this.rnd());
      for (let t = 0; t < L; t++) { x += (this.rnd() - 0.5) * 0.7; this.mix(this.i(Math.round(x), y0 + t), c, a * (1 - t / L)); }
    }
  }
  cracks(count: number, c: RGB, len: number) {
    for (let k = 0; k < count; k++) {
      let x = this.rnd() * this.n, y = this.rnd() * this.n, a = this.rnd() * 6.28;
      for (let t = 0; t < len; t++) { const i = this.i(Math.round(x), Math.round(y)); this.mix(i, c, 0.8); this.h[i] *= 0.4; a += (this.rnd() - 0.5) * 0.9; x += Math.cos(a); y += Math.sin(a); }
    }
  }
  rivets(step: number, off: number, dark: RGB, hi: RGB) {
    for (let y = off; y < this.n; y += step) for (let x = off; x < this.n; x += step) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) this.mix(this.i(x + dx, y + dy), dark, Math.abs(dx) + Math.abs(dy) === 2 ? 0.35 : 0.8);
      this.mix(this.i(x - 1, y - 1), hi, 0.9); this.mix(this.i(x, y), hi, 0.35);
    }
  }
  // A second, wider brush picks out worn lips and traps blue shade in the
  // hollows. Read the sculpted height, never the paint, so stains stay flat.
  rake(key: string) {
    const metallic = key==='iron' || key==='copper';
    if (!metallic && !['stone','cobble','plank','brick','arena','ruin','roof','yard','column','tower','rock','belfry','gothic'].includes(key)) return;
    const h=this.h, n=this.n;
    for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
      const i=y*n+x;
      const nw=h[this.i(x-2,y-2)], se=h[this.i(x+2,y+2)];
      const cavity=Math.min(.38,Math.max(0,(nw+se+h[this.i(x+2,y-2)]+h[this.i(x-2,y+2)])*.25-h[i]));
      const lip=Math.min(.65,Math.max(0,h[i]-nw));
      const fleck=.67+.33*this.noise(x,y,26,17);
      const lit=lip*fleck*(metallic?94:53);
      const ochre=key==='copper'||key==='plank'||key==='brick';
      this.r[i]=this.r[i]*(1-.79*cavity)+lit*(ochre?1.13:.81);
      this.g[i]=this.g[i]*(1-.62*cavity)+lit*.93;
      this.b[i]=this.b[i]*(1-.35*cavity)+lit*(ochre?.64:1.19);
    }
  }
  canvas(): HTMLCanvasElement {
    const cv = document.createElement('canvas'); cv.width = cv.height = this.n;
    const ctx = cv.getContext('2d')!, img = ctx.createImageData(this.n, this.n);
    for (let i = 0, j = 0; i < this.r.length; i++, j += 4) {
      img.data[j] = Math.max(0, Math.min(255, this.r[i])); img.data[j + 1] = Math.max(0, Math.min(255, this.g[i])); img.data[j + 2] = Math.max(0, Math.min(255, this.b[i])); img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
}

function make(key: string): Tex {
  const seed = key.split('').reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
  const t = new Tex(128, seed);
  switch (key) {
    case 'arena':
      t.cells(30, 3.2, [[120, 132, 118], [106, 120, 112], [136, 140, 124], [100, 114, 104]], 0.12, [62, 84, 60]);
      t.shade(4, 0.22); t.wash(3, [84, 126, 60], 0.8, 3); t.cracks(5, [58, 68, 58], 26); t.emboss(0.32); t.specks(120, [150, 158, 142], 0.2); break;
    case 'ruin':
      t.bricks(4, 2, 4, [[146, 150, 134], [130, 136, 126], [154, 150, 132], [120, 128, 118]], 0.14, [66, 74, 64]);
      t.shade(4, 0.3); t.wash(3, [90, 128, 66], 0.7, 2); t.streaks(16, [70, 104, 58], 0.5, 30, true); t.cracks(6, [52, 58, 52], 22); t.emboss(0.6); break;
    case 'stone':
      t.bricks(5, 3, 3.5, [[124, 126, 130], [110, 112, 120], [136, 136, 138], [102, 106, 112]], 0.14, [58, 60, 68]);
      t.shade(4, 0.28); t.cracks(4, [50, 52, 58], 18); t.emboss(0.6); break;
    case 'column':
      t.each((x, y, i) => { const f = Math.abs(Math.sin(x / 128 * Math.PI * 8)); t.h[i] = f; t.set(i, [186, 184, 166], 0.82 + f * 0.22 + (t.fbm(x, y, 6) - 0.5) * 0.14); });
      t.wash(3, [112, 140, 84], 0.6); t.cracks(4, [96, 96, 84], 22); t.emboss(0.3); break;
    case 'spire':
      t.cells(9, 2.2, [[40, 44, 60], [34, 38, 52], [48, 50, 68]], 0.2, [130, 255, 180]);
      t.shade(4, 0.4); t.emboss(0.4); break;
    case 'cobble':
      t.cells(72, 2.6, [[128, 110, 98], [116, 104, 98], [140, 122, 106], [106, 98, 94], [124, 118, 112]], 0.14, [70, 58, 54]);
      t.shade(3, 0.2); t.emboss(0.4); t.specks(80, [158, 146, 132], 0.25); break;
    case 'brick':
      t.bricks(8, 4, 2.6, [[152, 86, 68], [136, 74, 62], [164, 98, 74], [122, 68, 60], [148, 106, 86]], 0.16, [94, 82, 74]);
      t.shade(4, 0.25); t.wash(3, [70, 60, 58], 0.5, 4); t.emboss(0.55); break;
    case 'plaster': case 'plaster2': {
      const base: RGB = key === 'plaster' ? [190, 174, 138] : [156, 146, 168], stain: RGB = key === 'plaster' ? [142, 126, 96] : [116, 106, 130];
      t.each((x, y, i) => { const f = t.fbm(x, y, 5); t.h[i] = f; t.set(i, base, 0.9 + f * 0.18); });
      t.wash(3, stain, 1.1, 3); t.streaks(14, stain, 0.4, 44, true); t.cracks(3, stain, 24); t.emboss(0.25); break;
    }
    case 'roof':
      t.each((x, y, i) => {
        const rows = 8, rh = 128 / rows, row = Math.floor(y / rh), off = row % 2 ? 8 : 0, xx = ((x + off) % 16) - 8, yy = (y - row * rh) / rh;
        const curve = yy + (xx * xx) / 64 * 0.5; t.h[i] = 1 - Math.min(1, curve); t.id[i] = row * 8 + Math.floor((x + off) / 16);
        const tone = 0.86 + ((t.id[i] * 7919) % 13) / 13 * 0.28;
        t.set(i, [98, 78, 110], tone * (1.08 - yy * 0.3));
        if (curve > 0.94 || Math.abs(xx) > 7.2) t.mix(i, [36, 28, 44], 0.8);
      });
      t.wash(3, [70, 96, 70], 0.5); t.emboss(0.5); break;
    case 'plank':
      t.planks(6, [[140, 98, 60], [126, 88, 54], [152, 110, 68]], [56, 38, 24]); t.emboss(0.5);
      for (let k = 0; k < 6; k++) for (const x of [6, 122]) { const i = t.i(x + (k % 2) * 60, k * 21 + 10); t.mix(i, [40, 34, 34], 0.9); t.mix(i - 1, [190, 180, 170], 0.5); }
      break;
    case 'iron':
      t.bricks(2, 2, 2.5, [[72, 78, 94], [64, 70, 86], [80, 86, 100]], 0.08, [34, 36, 46]); t.shade(4, 0.3);
      t.streaks(18, [128, 80, 52], 0.45, 36, false); t.rivets(32, 8, [34, 36, 46], [150, 158, 176]); t.emboss(0.5); break;
    case 'copper':
      t.each((x, y, i) => { const seam = (y % 21) < 2; t.h[i] = seam ? 0 : 1; t.set(i, [190, 118, 68], 0.86 + t.fbm(x, y, 6) * 0.28); if (seam) t.mix(i, [110, 64, 38], 0.8); });
      t.wash(3, [86, 172, 152], 1.2); t.streaks(20, [96, 184, 164], 0.55, 30, false); t.emboss(0.5); break;
    case 'dirt':
      t.each((x, y, i) => { const f = t.fbm(x, y, 8); t.h[i] = f; t.set(i, [112, 88, 60], 0.78 + f * 0.44); });
      t.specks(60, [146, 126, 100], 0.7, 2); t.specks(90, [70, 54, 38], 0.6); t.emboss(0.5); break;
    case 'grass':
      t.each((x, y, i) => { const f = t.fbm(x, y, 8); t.h[i] = f; t.set(i, [72, 120, 60], 0.78 + f * 0.44); });
      t.streaks(160, [108, 160, 76], 0.5, 7); t.streaks(120, [44, 84, 44], 0.5, 6); t.wash(3, [126, 140, 70], 0.6); break;
    case 'yard':
      t.cells(70, 2.2, [[118, 108, 90], [104, 96, 82], [130, 120, 100]], 0.2, [70, 62, 52]); t.shade(3, 0.3);
      t.wash(3, [46, 42, 42], 1.2, 2); t.emboss(0.45); break;
    case 'works':
      t.bricks(2, 2, 2.2, [[106, 102, 134], [98, 94, 126], [114, 108, 140]], 0.06, [54, 52, 78]);
      t.each((x, y, i) => { const d = ((x + y) % 16 < 2 || (x - y + 256) % 16 < 2) ? 1 : 0; if (d && t.h[i] > 0.9) { t.h[i] = 1.5; t.mul(i, 1.1); } });
      t.shade(4, 0.25); t.wash(3, [60, 50, 70], 0.7); t.rivets(64, 6, [50, 48, 72], [176, 172, 204]); t.emboss(0.4); break;
    case 'deck':
      t.each((x, y, i) => { const gx = x % 16, gy = y % 16, hole = gx > 3 && gx < 13 && gy > 5 && gy < 11; t.h[i] = hole ? 0 : 1; t.set(i, [126, 122, 156], 0.9 + t.fbm(x, y, 6) * 0.2); if (hole) t.mix(i, [50, 48, 72], 0.85); });
      t.emboss(0.6); break;
    case 'pipe':
      t.each((x, y, i) => { const band = (x % 32) < 3; const f = Math.sin(y / 128 * Math.PI); t.h[i] = band ? 1.4 : 1; t.set(i, [156, 124, 72], 0.7 + f * 0.5); if (band) t.mix(i, [96, 74, 44], 0.5); });
      t.streaks(10, [70, 120, 104], 0.4, 26); t.emboss(0.5); break;
    case 'crate':
      t.planks(4, [[166, 122, 70], [152, 110, 62]], [84, 58, 32], true);
      t.each((x, y, i) => { const edge = x < 10 || y < 10 || x > 117 || y > 117, diag = Math.abs(x - y) < 6; if (edge || diag) { t.set(i, [118, 84, 46], 0.9 + t.noise(x * 3, y * 0.6, 16) * 0.25); t.h[i] = 1.6; } });
      t.rivets(108, 5, [48, 36, 26], [200, 190, 176]); t.emboss(0.55); break;
    case 'belfry':
      t.bricks(4, 4, 2.6, [[96, 88, 130], [84, 78, 118], [108, 98, 140]], 0.14, [42, 38, 64]); t.shade(4, 0.3);
      t.cracks(4, [150, 134, 232], 12); t.emboss(0.55); break;
    case 'tower':
      t.bricks(6, 3, 3, [[78, 72, 104], [68, 62, 94], [90, 82, 114]], 0.18, [38, 34, 56]); t.shade(4, 0.3); t.wash(3, [60, 84, 76], 0.5); t.emboss(0.6); break;
    case 'hollow':
      t.each((x, y, i) => {
        const a = ((x >> 6) + (y >> 6)) % 2 === 0; const v = t.fbm(x, y, 6) * 0.26 + 0.87;
        t.set(i, a ? [118, 48, 66] : [142, 64, 82], v); t.h[i] = 1;
        const vein = Math.abs(t.fbm(x, y, 4, 7) - 0.5) < 0.012; if (vein) t.mix(i, [196, 132, 146], 0.55);
        const lx = x % 64, ly = y % 64;
        if (lx < 2 || ly < 2) { t.set(i, [196, 148, 62]); t.h[i] = 0.2; }
        // a small gold heart set into alternate tiles
        const hx = (lx - 32) / 5, hy = -(ly - 31) / 5, q = hx * hx + hy * hy - 1;
        if (a && q * q * q - hx * hx * hy * hy * hy < 0) { t.set(i, [204, 154, 66], 0.92 + t.noise(x, y, 32) * 0.16); t.h[i] = 1.3; }
      });
      t.emboss(0.4); break;
    case 'gothic':
      t.bricks(4, 2, 3, [[96, 62, 82], [84, 54, 72], [108, 70, 88]], 0.14, [44, 28, 40]); t.shade(4, 0.25);
      t.each((x, y, i) => { if (y < 7) { t.set(i, [222, 168, 66], 0.8 + (y / 7) * 0.3); t.h[i] = 1.5; } }); t.emboss(0.55); break;
    case 'rock':
      t.each((x, y, i) => { const band = t.noise(x * 0.25, y, 10) * 0.6 + t.fbm(x, y, 5) * 0.5; t.h[i] = band; t.set(i, [100, 96, 114], 0.62 + band * 0.62); });
      t.wash(3, [76, 70, 100], 0.8); t.cracks(10, [44, 42, 56], 34); t.emboss(0.9); break;
    case 'block':
      t.each((x, y, i) => { const e = Math.min(x, y, 127 - x, 127 - y); t.h[i] = Math.min(1, e / 8); t.set(i, [156, 146, 114], 0.88 + t.fbm(x, y, 6) * 0.24); const d = Math.max(Math.abs(x - 64), Math.abs(y - 64)); if (d > 22 && d < 30) { t.h[i] = 0.3; t.mul(i, 0.7); } });
      t.emboss(0.7); break;
    case 'rubble':
      t.cells(14, 5, [[144, 146, 134], [124, 128, 120], [156, 152, 136]], 0.25, [50, 52, 48]); t.cracks(6, [44, 46, 42], 20); t.emboss(0.9); break;
    case 'bramble':
      t.fill([40, 58, 34]); t.shade(6, 0.6); t.streaks(60, [96, 64, 44], 0.9, 40); t.streaks(50, [120, 160, 70], 0.7, 8); break;
    case 'hazard':
      t.each((x, y, i) => { const s = ((x + y) % 32) < 16; t.set(i, s ? [232, 184, 52] : [34, 32, 40], 0.9 + t.fbm(x, y, 8) * 0.2); t.h[i] = 1; }); t.streaks(14, [90, 70, 50], 0.4, 20); break;
    case 'bark':
      t.each((x, y, i) => { const f = t.noise(x * 2.2, y * 0.3, 16) * 0.7 + t.fbm(x, y, 8) * 0.3; t.h[i] = f; t.set(i, [78, 58, 66], 0.6 + f * 0.8); }); t.emboss(0.8); break;
    default:
      t.fill([128, 128, 128]); t.shade(6, 0.3);
  }
  return t;
}

const cache = new Map<string, THREE.Texture>();
export function worldTexture(key: string): THREE.Texture {
  let tex = cache.get(key);
  if (!tex) {
    const tile=make(key); tile.rake(key);
    tex = new THREE.CanvasTexture(tile.canvas());
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    cache.set(key, tex);
  }
  return tex;
}

// ───────────────────────── sky panorama, clouds, mist ─────────────────────────
/** A painted night-sky panorama: gradient, cloud banks lit along their edges, stars. Wraps horizontally. */
export function skyTexture(): THREE.Texture {
  const W = 2048, H = 1024;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#05061a'); g.addColorStop(0.22, '#0c1036'); g.addColorStop(0.34, '#163461'); g.addColorStop(0.41, '#535186'); g.addColorStop(0.468, '#ca7f81'); g.addColorStop(0.498, '#ffb479'); g.addColorStop(0.53, '#3a2a55'); g.addColorStop(1, '#141024');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const t = new Tex(128, 4242);
  // stars: more of them high up, a few bright ones with a soft halo
  for (let k = 0; k < 1030; k++) {
    const x = t.rnd() * W, y = Math.pow(t.rnd(), 1.5) * H * 0.47, s = t.rnd();
    c.fillStyle = `rgba(${220 + s * 35},${225 + s * 30},255,${0.35 + s * 0.65})`;
    c.fillRect(x, y, s > 0.93 ? 2.4 : 1.3, s > 0.93 ? 2.4 : 1.3);
    if (s > 0.975) { const h = c.createRadialGradient(x, y, 0, x, y, 7); h.addColorStop(0, 'rgba(200,220,255,0.5)'); h.addColorStop(1, 'rgba(200,220,255,0)'); c.fillStyle = h; c.fillRect(x - 7, y - 7, 14, 14); }
  }
  // cloud banks: tileable noise, painted as soft strokes with a moonlit rim
  const img = c.getImageData(0, 0, W, H), d = img.data;
  for (let y = 60; y < H * 0.56; y++) for (let x = 0; x < W; x++) {
    const u = x / W * 128, v = y / H * 128 * 2.6;
    const n = t.fbm(u, v, 8, 3) * 0.7 + t.fbm(u * 2, v * 2 + 30, 8, 9) * 0.3;
    const band = Math.max(0, 1 - Math.abs(y - H * 0.4) / (H * 0.2));
    const a = Math.max(0, n - 0.5 + band * 0.12) * 3.2 * (0.35 + band * 0.65);
    if (a <= 0) continue;
    const rim = Math.max(0, t.fbm(u + 1.2, v - 2.2, 8, 3) * 0.7 + t.fbm(u * 2 + 2.4, v * 2 + 26, 8, 9) * 0.3 - n) * 9;
    const i = (y * W + x) * 4, k = Math.min(0.92, a);
    const dusk = Math.max(0, Math.min(1,(y/H-.36)*10));
    const cr = 35 + dusk*68 + rim * 230, cg = 46 + dusk*7 + rim * 157, cb = 88 + rim * 135;
    d[i] += (cr - d[i]) * k; d[i + 1] += (cg - d[i + 1]) * k; d[i + 2] += (cb - d[i + 2]) * k;
  }
  c.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  return tex;
}

/** Soft tileable cloud alpha for the mist sea and drifting cloud deck. */
export function mistTexture(): THREE.Texture {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const c = cv.getContext('2d')!, img = c.createImageData(n, n), t = new Tex(128, 777);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = t.fbm(x / 2, y / 2, 4, 1) * 0.6 + t.fbm(x / 2, y / 2, 8, 5) * 0.4;
    const a = Math.max(0, Math.min(1, (v - 0.38) * 3.2)), i = (y * n + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = a * 255;
  }
  c.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Billboard sprites for vegetation and clutter: one atlas, 4 x 2 cells of 64 px, painted with alpha. */
export const FOLIAGE = { grass: 0, weeds: 1, bush: 2, fern: 3, flower: 4, mushroom: 5, bones: 6, vine: 7, cols: 4, rows: 2 };
export function foliageTexture(): THREE.Texture {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d')!; const t = new Tex(8, 99);
  const cell = (i: number) => [(i % 4) * 64, Math.floor(i / 4) * 64];
  const blade = (x0: number, y0: number, len: number, lean: number, w: number, col: string) => {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo(x0 + lean * 0.3, y0 - len * 0.6, x0 + lean, y0 - len); c.stroke();
  };
  let [x, y] = cell(0);
  for (let k = 0; k < 26; k++) blade(x + 6 + t.rnd() * 52, y + 63, 22 + t.rnd() * 34, (t.rnd() - 0.5) * 22, 2.2 + t.rnd() * 1.6, ['#3f6e3a', '#4f8446', '#2f5a34', '#5e944a'][k % 4]);
  [x, y] = cell(1);
  for (let k = 0; k < 14; k++) blade(x + 8 + t.rnd() * 48, y + 63, 26 + t.rnd() * 34, (t.rnd() - 0.5) * 28, 2.6, ['#566a3c', '#6c7a44', '#3e5230'][k % 3]);
  for (let k = 0; k < 6; k++) { c.fillStyle = '#a8965c'; c.beginPath(); c.ellipse(x + 10 + t.rnd() * 44, y + 8 + t.rnd() * 22, 2.6, 5, t.rnd(), 0, 6.3); c.fill(); }
  [x, y] = cell(2);
  for (let k = 0; k < 16; k++) { c.strokeStyle = ['#3a2a30', '#4a343a', '#2c2028'][k % 3]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + 32, y + 63); const ax = x + 4 + t.rnd() * 56, ay = y + 6 + t.rnd() * 36; c.quadraticCurveTo(x + 32 + (ax - x - 32) * 0.3, y + 34, ax, ay); c.stroke(); for (let j = 0; j < 2; j++) { c.fillStyle = ['#b45a2a', '#d98a2a', '#8a3a2a'][(k + j) % 3]; c.beginPath(); c.ellipse(ax + (t.rnd() - 0.5) * 10, ay + (t.rnd() - 0.5) * 10, 4, 2.4, t.rnd() * 3, 0, 6.3); c.fill(); } }
  [x, y] = cell(3);
  for (let k = 0; k < 9; k++) { const lean = (k - 4) * 7; c.strokeStyle = '#3f7a44'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 32, y + 63); c.quadraticCurveTo(x + 32 + lean * 0.4, y + 30, x + 32 + lean, y + 12 + Math.abs(k - 4) * 5); c.stroke();
    for (let j = 1; j < 7; j++) { const px = x + 32 + lean * (j / 7), py = y + 63 - (51 - Math.abs(k - 4) * 5) * (j / 7); c.fillStyle = j % 2 ? '#5c9a50' : '#4a8446'; c.beginPath(); c.ellipse(px, py, 6 - j * 0.5, 2.2, lean * 0.03 + 0.5, 0, 6.3); c.fill(); } }
  [x, y] = cell(4);
  for (let k = 0; k < 7; k++) { const fx = x + 8 + t.rnd() * 48, fy = y + 10 + t.rnd() * 26; blade(fx, y + 63, y + 63 - fy, 0, 1.8, '#3f6e3a'); c.fillStyle = ['#e8304e', '#ff7aa8', '#c02a5a'][k % 3]; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(fx + Math.cos(j * 1.26) * 3.4, fy + Math.sin(j * 1.26) * 3.4, 2.8, 0, 6.3); c.fill(); } c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(fx, fy, 1.8, 0, 6.3); c.fill(); }
  [x, y] = cell(5);
  for (const [mx, my, s] of [[20, 44, 1], [40, 36, 1.3], [50, 50, 0.8]]) { c.fillStyle = '#e6dcc0'; c.fillRect(x + mx - 2.5 * s, y + my, 5 * s, 63 - my); c.fillStyle = '#b83a4a'; c.beginPath(); c.ellipse(x + mx, y + my, 10 * s, 6.5 * s, 0, Math.PI, 0); c.fill(); c.fillStyle = '#f2ead8'; c.beginPath(); c.arc(x + mx - 3 * s, y + my - 3 * s, 1.6 * s, 0, 6.3); c.arc(x + mx + 4 * s, y + my - 2 * s, 1.2 * s, 0, 6.3); c.fill(); }
  [x, y] = cell(6);
  c.strokeStyle = '#e9e2c8'; c.lineCap = 'round'; c.lineWidth = 5;
  for (const [a, b2, c2, d2] of [[10, 56, 40, 46], [28, 60, 54, 52], [20, 44, 30, 58]]) { c.beginPath(); c.moveTo(x + a, y + b2); c.lineTo(x + c2, y + d2); c.stroke(); c.fillStyle = '#e9e2c8'; for (const [px, py] of [[a, b2], [c2, d2]]) { c.beginPath(); c.arc(x + px - 2, y + py - 2, 3.6, 0, 6.3); c.arc(x + px + 2, y + py + 2, 3.6, 0, 6.3); c.fill(); } }
  [x, y] = cell(7);
  for (let k = 0; k < 5; k++) { let px = x + 8 + k * 12, py = y; c.strokeStyle = '#3f6e3a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(px, py); const L = 30 + t.rnd() * 32; for (let j = 0; j < L; j += 6) { px += (t.rnd() - 0.5) * 7; py += 6; c.lineTo(px, py); c.fillStyle = j % 12 ? '#5c9a50' : '#4a7a40'; c.fillRect(px - 4, py - 2, 5, 4); } c.stroke(); }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}
