// Small canvas textures made at load time: signs, the particle atlas, blob shadows and the moon
// (PDD §7.1, P13: no imported art). World surface textures live in paint.ts.
import * as THREE from 'three/webgpu';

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
  return spriteCanvas(384, (c, size) => {
    c.scale(3,3);
    const s=128;
    let g = c.createRadialGradient(s / 2, s / 2, 20, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,244,200,0.55)'); g.addColorStop(1, 'rgba(255,244,200,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    g=c.createRadialGradient(49,44,4,60,58,42);
    g.addColorStop(0,'#fffef1'); g.addColorStop(.68,'#fff2be'); g.addColorStop(.94,'#f2af77'); g.addColorStop(1,'#ffebaa');
    c.fillStyle = g; c.beginPath(); c.arc(s / 2, s / 2, 34, 0, 6.3); c.fill();
    c.save(); c.clip();
    for(let i=1;i<=87;i++){
      const x=64+Math.cos(i*2.4)*Math.sqrt(i)*3.64, y=64+Math.sin(i*2.4)*Math.sqrt(i)*3.64;
      const r=.34+(i%7)*.36;
      c.fillStyle='rgba(152,86,64,.12)'; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
      c.strokeStyle='rgba(255,255,218,.65)'; c.lineWidth=.55;
      c.beginPath(); c.arc(x,y,r,.23,2.45); c.stroke();
    }
    c.restore();
    c.fillStyle = 'rgba(190,170,120,0.55)';
    for (const [x, y, r] of [[52, 54, 8], [76, 70, 6], [70, 48, 4], [56, 78, 5]]) { c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }
    // a very small grin, because the moon knows
    g = c.createLinearGradient(0, 0, 0, s); void g;
    c.strokeStyle = 'rgba(120,100,60,0.7)'; c.lineWidth = 2; c.beginPath(); c.arc(s / 2, s / 2 + 6, 16, 0.25, Math.PI - 0.25); c.stroke();
  });
}
