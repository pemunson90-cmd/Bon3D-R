// Procedural low-resolution textures painted to canvases at load time (PDD §7.1, P13: no imported art).
import * as THREE from 'three/webgpu';
import { rng } from '../sim/math';

type RGB = [number, number, number];
const hex = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

class Paint {
  w: number; h: number; d: Float32Array; r: () => number;
  constructor(size: number, seed: number) { this.w = size; this.h = size; this.d = new Float32Array(size * size * 3); this.r = rng(seed); }
  set(x: number, y: number, c: RGB) {
    x = ((x % this.w) + this.w) % this.w; y = ((y % this.h) + this.h) % this.h;
    const i = (y * this.w + x) * 3; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2];
  }
  get(x: number, y: number): RGB {
    x = ((x % this.w) + this.w) % this.w; y = ((y % this.h) + this.h) % this.h;
    const i = (y * this.w + x) * 3; return [this.d[i], this.d[i + 1], this.d[i + 2]];
  }
  fill(c: RGB) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.set(x, y, c); }
  speckle(amt: number) {
    for (let i = 0; i < this.d.length; i += 3) { const k = 1 + (this.r() - 0.5) * amt; this.d[i] *= k; this.d[i + 1] *= k; this.d[i + 2] *= k; }
  }
  rect(x0: number, y0: number, w: number, h: number, c: RGB) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, c); }
  /** Rectangular blocks with grout, bevel highlights and per-block tone variation. */
  blocks(rows: number, cols: number, base: RGB, grout: RGB, vary: number, stagger = true) {
    const bh = this.h / rows, bw = this.w / cols;
    for (let r = 0; r < rows; r++) {
      const off = stagger && r % 2 ? bw / 2 : 0;
      for (let c = 0; c < cols; c++) {
        const tone = 1 + (this.r() - 0.5) * vary;
        const x0 = Math.round(c * bw + off), y0 = Math.round(r * bh), w = Math.round(bw), h = Math.round(bh);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let col = mul(base, tone);
          if (x === 0 || y === 0) col = grout;
          else if (x === 1 || y === 1) col = mul(col, 1.18);
          else if (x === w - 1 || y === h - 1) col = mul(col, 0.78);
          this.set(x0 + x, y0 + y, col);
        }
      }
    }
  }
  /** Voronoi cobbles. */
  cobbles(n: number, base: RGB, grout: RGB, vary: number) {
    const pts: { x: number; y: number; t: number }[] = [];
    for (let i = 0; i < n; i++) pts.push({ x: this.r() * this.w, y: this.r() * this.h, t: 1 + (this.r() - 0.5) * vary });
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      let d1 = 1e9, d2 = 1e9, t = 1;
      for (const p of pts) {
        let dx = Math.abs(x - p.x), dy = Math.abs(y - p.y);
        if (dx > this.w / 2) dx = this.w - dx; if (dy > this.h / 2) dy = this.h - dy;
        const d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; t = p.t; } else if (d < d2) d2 = d;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      this.set(x, y, edge < 1.3 ? grout : mul(base, t * (edge < 2.6 ? 0.85 : 1)));
    }
  }
  blobs(n: number, c: RGB, rad: number, alpha: number) {
    for (let i = 0; i < n; i++) {
      const cx = this.r() * this.w, cy = this.r() * this.h, rr = rad * (0.5 + this.r());
      for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let x = Math.floor(cx - rr); x <= cx + rr; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d < rr && this.r() < 0.85) this.set(x, y, mix(this.get(x, y), c, alpha * (1 - d / rr * 0.6)));
      }
    }
  }
  cracks(n: number, c: RGB, len: number) {
    for (let i = 0; i < n; i++) {
      let x = this.r() * this.w, y = this.r() * this.h, a = this.r() * 6.28;
      for (let k = 0; k < len; k++) { this.set(Math.round(x), Math.round(y), c); a += (this.r() - 0.5) * 1.2; x += Math.cos(a); y += Math.sin(a); }
    }
  }
  rivets(step: number, c: RGB, hi: RGB) {
    for (let y = 2; y < this.h; y += step) for (let x = 2; x < this.w; x += step) { this.set(x, y, c); this.set(x + 1, y, c); this.set(x, y + 1, c); this.set(x + 1, y + 1, c); this.set(x, y, hi); }
  }
  toCanvas(): HTMLCanvasElement {
    const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
    const ctx = cv.getContext('2d')!; const img = ctx.createImageData(this.w, this.h);
    for (let i = 0, j = 0; i < this.d.length; i += 3, j += 4) {
      img.data[j] = Math.max(0, Math.min(255, this.d[i])); img.data[j + 1] = Math.max(0, Math.min(255, this.d[i + 1]));
      img.data[j + 2] = Math.max(0, Math.min(255, this.d[i + 2])); img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
}

function painter(key: string): Paint {
  const p = new Paint(64, key.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
  switch (key) {
    case 'arena':
      p.blocks(4, 4, hex(0x66735f), hex(0x39423a), 0.22, true); p.speckle(0.12);
      p.blobs(7, hex(0x4f7d3a), 6, 0.55); p.cracks(3, hex(0x2c332c), 26); break;
    case 'ruin':
      p.blocks(4, 2, hex(0x8f9486), hex(0x4a4d47), 0.2, true); p.speckle(0.14);
      p.blobs(5, hex(0x5d8442), 5, 0.5); p.cracks(4, hex(0x3d403a), 20); break;
    case 'spire':
      p.fill(hex(0x2a2d3b)); p.speckle(0.25); p.blocks(2, 1, hex(0x2f3344), hex(0x1b1d28), 0.2, false); p.speckle(0.1);
      p.cracks(5, hex(0x7dffb0), 34); break;
    case 'column':
      p.fill(hex(0xb0ae9c)); p.speckle(0.1);
      for (let x = 0; x < 64; x += 8) { p.rect(x, 0, 1, 64, hex(0x77766a)); p.rect(x + 1, 0, 1, 64, hex(0xc9c7b4)); }
      p.blobs(3, hex(0x6c8a4a), 5, 0.4); break;
    case 'stone':
      p.blocks(4, 4, hex(0x7b7c72), hex(0x45463f), 0.2, true); p.speckle(0.14); p.cracks(2, hex(0x3a3b35), 18); break;
    case 'cobble':
      p.cobbles(34, hex(0x7c6c60), hex(0x3b322c), 0.35); p.speckle(0.1); break;
    case 'brick':
      p.blocks(8, 4, hex(0x7a463c), hex(0x3b2a27), 0.28, true); p.speckle(0.12); p.blobs(3, hex(0x4e3a36), 5, 0.4); break;
    case 'plaster':
    case 'plaster2': {
      const base = key === 'plaster' ? hex(0xcdbd92) : hex(0xa996ad);
      p.fill(base); p.speckle(0.08); p.blobs(4, mul(base, 0.8), 7, 0.4);
      const beam = hex(0x3d2a1e);
      p.rect(0, 0, 64, 4, beam); p.rect(0, 30, 64, 4, beam); p.rect(0, 0, 4, 64, beam); p.rect(30, 0, 4, 64, beam);
      // a lit window and a dark one
      p.rect(10, 10, 14, 14, hex(0x2a1c18)); p.rect(12, 12, 10, 10, hex(0xf2b24a)); p.rect(16, 12, 1, 10, hex(0x2a1c18)); p.rect(12, 16, 10, 1, hex(0x2a1c18));
      p.rect(42, 42, 12, 14, hex(0x2a1c18)); p.rect(44, 44, 8, 10, hex(0x39304a));
      break;
    }
    case 'plank':
      p.fill(hex(0x7d5834));
      for (let y = 0; y < 64; y += 8) { const t = 0.85 + p.r() * 0.3; p.rect(0, y, 64, 8, mul(hex(0x7d5834), t)); p.rect(0, y, 64, 1, hex(0x3d2a18)); }
      p.speckle(0.12); p.rivets(16, hex(0x2c2018), hex(0x9a9186)); break;
    case 'iron':
      p.fill(hex(0x3f434d)); p.speckle(0.14); p.blocks(2, 2, hex(0x414550), hex(0x24262c), 0.1, false); p.speckle(0.06);
      p.rivets(16, hex(0x25272d), hex(0x8a8f9c)); p.blobs(3, hex(0x6b4a34), 4, 0.35); break;
    case 'dirt':
      p.fill(hex(0x5c4834)); p.speckle(0.25); p.blobs(8, hex(0x493826), 5, 0.5); p.blobs(4, hex(0x6f5a42), 3, 0.5); break;
    case 'yard':
      p.fill(hex(0x5d574a)); p.speckle(0.3); p.blobs(6, hex(0x2f2c28), 6, 0.55); p.blobs(6, hex(0x777062), 3, 0.4);
      p.rect(0, 30, 64, 3, hex(0x4a3b2a)); break;
    case 'copper':
      p.fill(hex(0xb26c3c)); p.speckle(0.14);
      for (let y = 0; y < 64; y += 6) p.rect(0, y, 64, 1, hex(0x6e3f22));
      p.blobs(5, hex(0x4fae93), 5, 0.6); break;
    case 'works':
      p.blocks(2, 2, hex(0x5f5d76), hex(0x33324a), 0.12, false); p.speckle(0.12); p.rivets(16, hex(0x2f2e44), hex(0xa6a4c4));
      for (let i = 0; i < 64; i++) if ((i >> 3) % 2 === 0) { p.set(i, 62, hex(0xd9b23c)); p.set(i, 63, hex(0xd9b23c)); }
      p.blobs(3, hex(0x6a4a3a), 4, 0.35); break;
    case 'pipe':
      p.fill(hex(0x77603a)); p.speckle(0.14);
      for (let x = 0; x < 64; x += 16) { p.rect(x, 0, 2, 64, hex(0x3d3020)); p.rect(x + 2, 0, 1, 64, hex(0xa98c58)); }
      break;
    case 'crate':
      p.fill(hex(0x9c7240)); p.speckle(0.14);
      for (let y = 0; y < 64; y += 16) p.rect(0, y, 64, 1, hex(0x5d4226));
      p.rect(0, 0, 64, 5, hex(0x6f4f2c)); p.rect(0, 59, 64, 5, hex(0x6f4f2c)); p.rect(0, 0, 5, 64, hex(0x6f4f2c)); p.rect(59, 0, 5, 64, hex(0x6f4f2c));
      for (let i = 5; i < 59; i++) { p.set(i, i, hex(0x6f4f2c)); p.set(i + 1, i, hex(0x6f4f2c)); p.set(i + 2, i, hex(0x6f4f2c)); p.set(i, i + 1, hex(0xb98a50)); }
      p.rivets(54, hex(0x2c2018), hex(0xb8b0a0)); break;
    case 'deck':
      p.fill(hex(0x74728f)); p.speckle(0.1);
      for (let y = 0; y < 64; y += 8) for (let x = (y % 16 ? 4 : 0); x < 64; x += 8) { p.rect(x, y + 3, 4, 1, hex(0x4b4963)); p.rect(x, y + 2, 4, 1, hex(0x9d9bbb)); }
      p.rect(0, 0, 64, 1, hex(0x3b3a52)); p.rect(0, 0, 1, 64, hex(0x3b3a52)); break;
    case 'belfry':
      p.blocks(4, 4, hex(0x514a70), hex(0x2a2640), 0.2, false); p.speckle(0.12); p.cracks(2, hex(0x8f7fe0), 12); break;
    case 'tower':
      p.blocks(8, 4, hex(0x403b58), hex(0x232036), 0.25, true); p.speckle(0.14); break;
    case 'hollow': {
      const a = hex(0x74303f), b = hex(0x8f3d4c);
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) p.set(x, y, ((x >> 5) + (y >> 5)) % 2 ? a : b);
      p.speckle(0.1);
      p.rect(0, 0, 64, 1, hex(0xd9a441)); p.rect(0, 32, 64, 1, hex(0xd9a441)); p.rect(0, 0, 1, 64, hex(0xd9a441)); p.rect(32, 0, 1, 64, hex(0xd9a441));
      // small heart inlays
      for (const [cx, cy] of [[16, 16], [48, 48]]) { p.rect(cx - 2, cy - 2, 2, 2, hex(0xd9a441)); p.rect(cx + 1, cy - 2, 2, 2, hex(0xd9a441)); p.rect(cx - 2, cy, 5, 1, hex(0xd9a441)); p.rect(cx - 1, cy + 1, 3, 1, hex(0xd9a441)); p.set(cx, cy + 2, hex(0xd9a441)); }
      break;
    }
    case 'gothic':
      p.blocks(4, 2, hex(0x4e3344), hex(0x2a1a25), 0.18, true); p.speckle(0.12);
      p.rect(0, 0, 64, 2, hex(0xc9963c)); p.rect(0, 62, 64, 2, hex(0x8a6424)); break;
    case 'block':
      p.fill(hex(0x8f8669)); p.speckle(0.12);
      p.rect(0, 0, 64, 3, hex(0xb5ab88)); p.rect(0, 0, 3, 64, hex(0xb5ab88)); p.rect(0, 61, 64, 3, hex(0x5a543f)); p.rect(61, 0, 3, 64, hex(0x5a543f));
      p.rect(22, 22, 20, 20, hex(0x6a644c)); p.rect(26, 26, 12, 12, hex(0xa39a78)); break;
    case 'rubble':
      p.cobbles(20, hex(0x8a8c80), hex(0x3c3e38), 0.4); p.speckle(0.15); p.cracks(4, hex(0x2e302b), 16); break;
    case 'bramble':
      p.fill(hex(0x2d3a24)); p.speckle(0.3); p.cracks(14, hex(0x5a3e2a), 30); p.cracks(8, hex(0x7fa04a), 10); break;
    case 'roof':
      p.blocks(8, 4, hex(0x4a3550), hex(0x241a2a), 0.25, true); p.speckle(0.1); break;
    case 'rock':
      p.fill(hex(0x4b4a5a)); p.speckle(0.25); p.blobs(8, hex(0x34333f), 7, 0.5); p.cracks(5, hex(0x2a2933), 24); break;
    default:
      p.fill(hex(0x808080)); p.speckle(0.2);
  }
  return p;
}

const cache = new Map<string, THREE.Texture>();
export function worldTexture(key: string): THREE.Texture {
  let t = cache.get(key);
  if (!t) {
    t = new THREE.CanvasTexture(painter(key).toCanvas());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    cache.set(key, t);
  }
  return t;
}

/** Sign/banner text painted on a small canvas. */
export function textTexture(text: string, opts: { w?: number; h?: number; bg?: string; fg?: string; border?: string; font?: string } = {}): THREE.Texture {
  const w = opts.w ?? 256, h = opts.h ?? 64;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!;
  c.fillStyle = opts.bg ?? '#3a2a1c'; c.fillRect(0, 0, w, h);
  c.strokeStyle = opts.border ?? '#1c130c'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  c.fillStyle = opts.fg ?? '#f1e2b8';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  let size = Math.floor(h * 0.52);
  const font = opts.font ?? 'Georgia, "Times New Roman", serif';
  do { c.font = `bold ${size}px ${font}`; size -= 2; } while (c.measureText(text).width > w - 22 && size > 8);
  c.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function spriteCanvas(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void, height = size): THREE.Texture {
  const cv = document.createElement('canvas'); cv.width = size; cv.height = height;
  draw(cv.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** One atlas for every particle/glow shape: 4 x 2 cells. */
export const ATLAS = { soft: 0, hard: 1, heart: 2, star: 3, bone: 4, ring: 5, leaf: 6, puff: 7, cols: 4, rows: 2 };
let atlasTex: THREE.Texture | null = null;
export function particleAtlas(): THREE.Texture {
  if (atlasTex) return atlasTex;
  atlasTex = spriteCanvas(256, (c) => {
    const cell = 64;
    const at = (i: number) => [(i % 4) * cell + cell / 2, Math.floor(i / 4) * cell + cell / 2];
    // soft glow
    let [x, y] = at(0);
    let g = c.createRadialGradient(x, y, 0, x, y, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(x - 32, y - 32, 64, 64);
    // hard disc
    [x, y] = at(1); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 22, 0, 6.3); c.fill();
    // heart
    [x, y] = at(2); c.beginPath(); c.moveTo(x, y + 20); c.bezierCurveTo(x - 34, y - 6, x - 16, y - 30, x, y - 10); c.bezierCurveTo(x + 16, y - 30, x + 34, y - 6, x, y + 20); c.fill();
    // star
    [x, y] = at(3); c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 24, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill();
    // bone
    [x, y] = at(4); c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(x - 14, y + 14); c.lineTo(x + 14, y - 14); c.stroke();
    for (const [dx, dy] of [[-19, 11], [-11, 19], [19, -11], [11, -19]]) { c.beginPath(); c.arc(x + dx, y + dy, 7, 0, 6.3); c.fill(); }
    // ring
    [x, y] = at(5); c.lineWidth = 6; c.beginPath(); c.arc(x, y, 23, 0, 6.3); c.stroke();
    // leaf
    [x, y] = at(6); c.beginPath(); c.ellipse(x, y, 20, 9, 0.7, 0, 6.3); c.fill();
    // puff
    [x, y] = at(7); for (const [dx, dy, r] of [[-10, 4, 14], [8, 6, 13], [0, -8, 15], [12, -6, 10], [-12, -6, 10]]) { g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x + dx, y + dy, r, 0, 6.3); c.fill(); }
    }, 128);
  atlasTex.magFilter = THREE.LinearFilter;
  return atlasTex;
}

export function blobTexture(): THREE.Texture {
  return spriteCanvas(64, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.6, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
  });
}

export function moonTexture(): THREE.Texture {
  return spriteCanvas(128, (c, s) => {
    let g = c.createRadialGradient(s / 2, s / 2, 20, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,244,200,0.55)'); g.addColorStop(1, 'rgba(255,244,200,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(s / 2, s / 2, 34, 0, 6.3); c.fill();
    c.fillStyle = 'rgba(190,170,120,0.55)';
    for (const [x, y, r] of [[52, 54, 8], [76, 70, 6], [70, 48, 4], [56, 78, 5]]) { c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }
    // a very small grin, because the moon knows
    g = c.createLinearGradient(0, 0, 0, s); void g;
    c.strokeStyle = 'rgba(120,100,60,0.7)'; c.lineWidth = 2; c.beginPath(); c.arc(s / 2, s / 2 + 6, 16, 0.25, Math.PI - 0.25); c.stroke();
  });
}
