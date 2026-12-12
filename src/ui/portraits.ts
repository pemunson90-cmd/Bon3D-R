// Dialogue portraits (PDD §6.1): painted in code on a canvas, matching the characters' 3D faces,
// and redrawn with the mouth open or shut so the speaker's head talks along with the text.
import { eye, brow, mouth, arcEye } from './face2d';

import { paintCoastPortrait } from './portraits-coast';
import { paintCivicPortrait } from './portraits-civic';
import { drawWoodlandPortrait, type WoodlandPortraitState } from './portraits-woodland';
import { drawRestoredBonPortrait } from './portrait-restored-bon';

type C2 = CanvasRenderingContext2D;
type PortraitState = WoodlandPortraitState & { skullRestored?: boolean };
const ell = (c: C2, col: string | CanvasGradient, x: number, y: number, rx: number, ry = rx) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.3); c.fill(); };
const poly = (c: C2, col: string | CanvasGradient, pts: number[]) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
const rect = (c: C2, col: string | CanvasGradient, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const line = (c: C2, col: string, w: number, pts: number[]) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
const curve = (c: C2, col: string, w: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke(); };
const vgrad = (c: C2, y0: number, y1: number, a: string, b: string) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
/** Soft shading over whatever has been drawn inside a head shape. */
function shadeHead(c: C2, x: number, y: number, rx: number, ry: number) {
  const g = c.createRadialGradient(x - rx * 0.25, y - ry * 0.3, rx * 0.1, x, y, Math.max(rx, ry) * 1.15);
  g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.26)');
  ell(c, g, x, y, rx, ry);
}
function backdrop(c: C2, a: string, b: string) {
  const g = c.createRadialGradient(32, 26, 4, 32, 32, 46); g.addColorStop(0, a); g.addColorStop(1, b);
  rect(c, g, 0, 0, 64, 64);
}

/** Paint `who` into a square canvas. `open` is the talking mouth position. */
export function drawPortrait(cv: HTMLCanvasElement, who: string, open = false, state: PortraitState = {}) {
  const c = cv.getContext('2d')!;
  c.save(); c.setTransform(cv.width / 64, 0, 0, cv.height / 64, 0, 0); c.clearRect(0, 0, 64, 64);
  switch (who) {
    case 'Francis': {
      backdrop(c, '#4a5a3a', '#1c2218');
      rect(c, '#3a4a6a', 6, 56, 52, 8); poly(c, '#d9d2b8', [26, 56, 38, 56, 32, 64]);
      for (const x of [3, 53]) { rect(c, '#9aa0a8', x, 34, 8, 6); rect(c, '#70767e', x, 38, 8, 2); rect(c, '#b8bec6', x === 3 ? 1 : 59, 32, 4, 10); }
      c.fillStyle = '#86a85f'; c.beginPath(); c.roundRect(11, 15, 42, 44, [4, 4, 12, 12]); c.fill();
      c.fillStyle = vgrad(c, 15, 59, 'rgba(255,255,255,0.10)', 'rgba(20,40,10,0.30)'); c.beginPath(); c.roundRect(11, 15, 42, 44, [4, 4, 12, 12]); c.fill();
      rect(c, 'rgba(38,58,28,0.55)', 11, 25, 42, 6);
      line(c, '#33442a', 1.4, [40, 20, 49, 26]); for (let s = 0; s < 3; s++) line(c, '#33442a', 1.2, [42 + s * 2.6, 19.5 + s * 1.7, 40.6 + s * 2.6, 23 + s * 1.7]);
      for (const ex of [23, 41]) eye(c, ex, 35, 6.6, 5.2, '#f2d24a', { lid: 0.4, lash: '#33442a', white: '#f4f0c8' });
      brow(c, 23, 27.5, 15, -0.14, '#1c1a22', 3.8); brow(c, 41, 27.5, 15, 0.14, '#1c1a22', 3.8);
      mouth(c, 32, 49, open ? 16 : 19, open ? 'open' : 'frown', '#2a3a22');
      rect(c, '#1c1a22', 10, 13, 44, 6); for (let k = 0; k < 7; k++) poly(c, '#1c1a22', [11 + k * 6, 18, 17 + k * 6, 18, 14 + k * 6, 24]);
      c.save(); c.beginPath(); c.ellipse(32, 13, 23, 12, 0, Math.PI, 0); c.clip();
      for (let k = 0; k < 8; k++) rect(c, k % 2 ? '#e8ecf4' : '#4a6a9a', 9 + k * 6, 0, 6, 14);
      rect(c, vgrad(c, 0, 14, 'rgba(255,255,255,0.18)', 'rgba(0,0,30,0.25)'), 0, 0, 64, 14); c.restore();
      c.fillStyle = '#2e4468'; c.beginPath(); c.ellipse(32, 14, 26, 3.2, 0, 0, 6.3); c.fill();
      break;
    }
    case 'Nose Fur Alpha 2': {
      backdrop(c, '#4a4478', '#17152a');
      poly(c, '#2c2748', [4, 64, 2, 30, 14, 22, 18, 64]); poly(c, '#2c2748', [60, 64, 62, 30, 50, 22, 46, 64]);
      poly(c, '#b26c3c', [7, 64, 6, 33, 14, 27, 17, 64]); poly(c, '#b26c3c', [57, 64, 58, 33, 50, 27, 47, 64]);
      for (const s of [1, -1]) { poly(c, '#7a78a6', [32 - s * 20, 28, 32 - s * 27, 0, 32 - s * 6, 16]); poly(c, '#b26c3c', [32 - s * 18, 24, 32 - s * 24, 6, 32 - s * 10, 17]); }
      ell(c, '#8684b2', 32, 33, 18, 23); shadeHead(c, 32, 33, 18, 23);
      line(c, '#5a5888', 1.2, [32, 10, 32, 23]); for (const y of [12, 17, 22]) ell(c, '#c8c6ee', 34, y, 1.1);
      c.fillStyle = '#1d1b30'; c.beginPath(); c.roundRect(15, 24, 34, 17, 3); c.fill(); c.strokeStyle = '#5a5888'; c.lineWidth = 1.2; c.stroke();
      for (const ex of [23.5, 40.5]) {
        ell(c, '#07060e', ex, 33, 6.6);
        const g = c.createRadialGradient(ex, 33, 0.5, ex, 33, 6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#ffd24a'); g.addColorStop(1, '#c98a1c'); ell(c, g, ex, 33, 5.6);
        ell(c, '#1a0f0a', ex + (ex < 32 ? 1 : -1), 33.6, open ? 1.3 : 1.7);
        const s = ex < 32 ? 1 : -1, drop = open ? 1.5 : 5;
        poly(c, '#07060e', [ex - 7, 25.5, ex + 7, 25.5, ex + 7, 27 + (s > 0 ? drop : 0.5), ex - 7, 27 + (s > 0 ? 0.5 : drop)]);
      }
      poly(c, '#403e62', [14, 24, 31, 27, 31, 22, 16, 19]); poly(c, '#403e62', [50, 24, 33, 27, 33, 22, 48, 19]);
      ell(c, '#6a6890', 32, 47, 9, 5.5);
      // the mouth sits behind the fangs and the nose fur
      ell(c, '#16101c', 32, open ? 54 : 52.5, open ? 6.5 : 5, open ? 5 : 1.6);
      for (const s of [1, -1]) poly(c, '#fffbea', [32 + s * 1, 50, 32 + s * 5, 50, 32 + s * 3, open ? 62 : 60]);
      poly(c, '#1c1a28', [32, 41.5, 36, 46, 32, 48.5, 28, 46]);
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) curve(c, i % 2 ? '#d8cfae' : '#f4ecd2', 1.1, 32 + s * 2, 47, 32 + s * (7 + i * 3), 45 + i, 32 + s * (9 + i * 3.4), 53 + (i % 2) * 4 + i);
      break;
    }
    case 'Lilith': {
      backdrop(c, '#7a2c48', '#2a0f1c');
      for (const s of [1, -1]) { curve(c, '#241a22', 5.5, 32 + s * 13, 15, 32 + s * 25, 12, 32 + s * 21, 1); curve(c, '#4a3a44', 1.5, 32 + s * 14, 13.5, 32 + s * 23, 11, 32 + s * 20.5, 3); line(c, '#e2aa3f', 2, [32 + s * 15.5, 10.5, 32 + s * 19, 16]); }
      ell(c, '#3a1232', 32, 30, 25, 25); rect(c, '#3a1232', 7, 30, 50, 34);
      rect(c, '#8f2f49', 14, 57, 36, 7); poly(c, '#cba9dc', [27, 54, 37, 54, 32, 64]);
      for (const s of [1, -1]) poly(c, '#cba9dc', [32 + s * 15, 31, 32 + s * 23, 27, 32 + s * 15.5, 39]);
      ell(c, '#cba9dc', 32, 35, 16, 19); shadeHead(c, 32, 35, 16, 19);
      for (const bx of [21, 43]) { const g = c.createRadialGradient(bx, 42, 0, bx, 42, 6); g.addColorStop(0, 'rgba(232,90,130,0.5)'); g.addColorStop(1, 'rgba(232,90,130,0)'); ell(c, g, bx, 42, 6); }
      const ex = [24.5, 39.5];
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        eye(c, ex[i], 35, 6.4, 5.4, '#ffb62e', { lid: 0.36, tilt: -s * 0.1, lash: '#1c0818', pupil: 0.3 });
        line(c, '#1c0818', 1.7, [ex[i] + s * 5.6, 33, ex[i] + s * 9.4, 29.4]);
      }
      brow(c, 24.5, 27, 11, 0.12, '#2a0f24', 2.3); brow(c, 39.5, 25, 11, -0.3, '#2a0f24', 2.3);
      ell(c, 'rgba(120,70,130,0.5)', 32, 41.5, 1);
      mouth(c, 33, 47, open ? 9 : 12, open ? 'open' : 'smirk', '#7a1a30');
      poly(c, '#9a2a66', [15, 30, 17, 16, 32, 10, 47, 16, 49, 30, 44.5, 21, 40, 28, 36, 20, 32, 28, 28, 20, 24, 28, 19.5, 21]);
      for (const s of [1, -1]) curve(c, '#9a2a66', 4.5, 32 + s * 16, 24, 32 + s * 20, 40, 32 + s * 17, 54);
      break;
    }
    case 'You': {
      if (state.skullRestored) {
        drawRestoredBonPortrait(c, open);
        break;
      }
      backdrop(c, '#4a4458', '#1c1824');
      const j = open ? 1 : 0;
      rect(c, '#f2ebd4', 30, 22, 4, 40); for (let i = 0; i < 6; i++) rect(c, '#b5a988', 30, 26 + i * 6, 4, 1);
      for (let i = 0; i < 5; i++) {
        const rx = 18 - Math.abs(i - 1.5) * 2.2, y = 30 + i * 6.4 + (i % 2 ? j : -j);
        c.strokeStyle = '#f2ebd4'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.ellipse(32, y, rx, 3.6, 0, Math.PI * 0.08, Math.PI * 0.92); c.stroke();
        c.strokeStyle = '#b5a988'; c.lineWidth = 1; c.beginPath(); c.ellipse(32, y + 1.4, rx, 3.6, 0, Math.PI * 0.12, Math.PI * 0.88); c.stroke();
      }
      line(c, '#f2ebd4', 3, [16, 26, 32, 23, 48, 26]); ell(c, '#f2ebd4', 15, 26, 2.6); ell(c, '#f2ebd4', 49, 26, 2.6);
      c.setLineDash([2.5, 2.5]); c.strokeStyle = 'rgba(242,235,212,0.75)'; c.lineWidth = 1.4; c.beginPath(); c.arc(32, 11, 8.5, 0, 6.3); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#f4c84e'; c.font = 'bold 13px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 32, 11.5);
      break;
    }
    case 'The Custodian': {
      backdrop(c, '#4a5a48', '#1a2018');
      rect(c, '#4a5a7a', 12, 56, 40, 8);
      for (const s of [1, -1]) poly(c, '#7f9a84', [32 + s * 15, 33, 32 + s * 30, 25, 32 + s * 16, 42]);
      ell(c, '#7f9a84', 32, 38, 18, 18); shadeHead(c, 32, 38, 18, 18);
      for (const x of [23.5, 40.5]) eye(c, x, 37, 6.4, 5.6, '#ffd24a', { lid: 0.34, white: '#f4f0c8', lash: '#33442a' });
      brow(c, 23.5, 29.5, 13, -0.2, '#2e3a30', 2.8); brow(c, 40.5, 29.5, 13, 0.2, '#2e3a30', 2.8);
      mouth(c, 32, 50, open ? 14 : 16, open ? 'open' : 'frown', '#2a3a2e');
      c.fillStyle = '#4a5a7a'; c.beginPath(); c.ellipse(32, 23, 19, 12, 0, Math.PI, 0); c.fill(); rect(c, '#4a5a7a', 13, 21, 38, 4);
      c.fillStyle = '#2e3a52'; c.beginPath(); c.ellipse(36, 25, 20, 3.4, 0, 0, 6.3); c.fill();
      break;
    }
    case 'Mortimer': {
      backdrop(c, '#3e4a60', '#161a24');
      const g = vgrad(c, 8, 64, '#f6f9fc', '#a9bccf');
      c.fillStyle = g; c.beginPath(); c.moveTo(12, 64); c.lineTo(13, 30); c.quadraticCurveTo(14, 9, 32, 9); c.quadraticCurveTo(50, 9, 51, 30); c.lineTo(52, 64); c.closePath(); c.fill();
      for (const x of [25, 39]) { ell(c, '#16141c', x, 31, 4, 6.2); ell(c, '#ffffff', x - 1.3, 28.4, 1.3); }
      ell(c, '#16141c', 32, 46, open ? 4.6 : 3.4, open ? 7.5 : 3);
      rect(c, '#5a4030', 21, 0, 22, 12); rect(c, '#30201a', 21, 9, 22, 3); c.fillStyle = '#5a4030'; c.beginPath(); c.ellipse(32, 13, 20, 3.4, 0, 0, 6.3); c.fill();
      break;
    }
    case 'Barb': {
      backdrop(c, '#6a4a3a', '#241812');
      rect(c, '#d98aa4', 10, 56, 44, 8); rect(c, '#f2ead8', 22, 56, 20, 8);
      ell(c, '#e2b04a', 32, 9, 8.5); ell(c, '#e2b04a', 32, 24, 19, 12);
      ell(c, '#8fae7a', 32, 38, 17, 18); shadeHead(c, 32, 38, 17, 18);
      for (const bx of [21, 43]) { const b = c.createRadialGradient(bx, 45, 0, bx, 45, 6); b.addColorStop(0, 'rgba(200,100,120,0.45)'); b.addColorStop(1, 'rgba(200,100,120,0)'); ell(c, b, bx, 45, 6); }
      eye(c, 24, 37, 6.4, 6.4, '#6a4a2a', { lid: 0.2 }); eye(c, 40.5, 38, 4.8, 4.8, '#6a4a2a', { lid: 0.1 });
      brow(c, 24, 28.5, 12, 0.1, '#5a4a20', 2.4); brow(c, 40.5, 30.5, 11, -0.1, '#5a4a20', 2.4);
      mouth(c, 32, 49, open ? 14 : 17, open ? 'open' : 'smile', '#4a1f2e');
      line(c, '#4a5e3a', 1.2, [45, 46, 50, 53]); for (let k = 0; k < 3; k++) line(c, '#4a5e3a', 1, [45.5 + k * 1.8, 48.6 + k * 2.2, 47.8 + k * 1.8, 47.2 + k * 2.2]);
      c.fillStyle = '#e2b04a'; c.beginPath(); c.ellipse(32, 24, 19, 9, 0, Math.PI, 0); c.fill();
      break;
    }
    case 'Gourdon': {
      backdrop(c, '#5a4424', '#1e160c');
      rect(c, '#2f5a3c', 14, 57, 36, 7); rect(c, '#e2aa3f', 30, 57, 4, 7);
      ell(c, '#f08c2a', 32, 39, 23, 19);
      c.strokeStyle = '#c8681c'; c.lineWidth = 1.4; for (const rx of [8, 16]) { c.beginPath(); c.ellipse(32, 39, rx, 19, 0, 0, 6.3); c.stroke(); }
      shadeHead(c, 32, 39, 23, 19);
      for (const s of [1, -1]) poly(c, '#ffe27a', [32 + s * 6, 38, 32 + s * 14, 38, 32 + s * 10, 30]);
      const mh = open ? 8 : 4;
      poly(c, '#ffe27a', [19, 45, 23, 47, 27, 45, 32, 47, 37, 45, 41, 47, 45, 45, 42, 45 + mh, 37, 44 + mh, 32, 46 + mh, 27, 44 + mh, 22, 45 + mh]);
      c.fillStyle = '#a02a2a'; c.beginPath(); c.roundRect(14, 6, 36, 14, [8, 8, 0, 0]); c.fill(); rect(c, '#601818', 14, 16, 36, 4);
      c.fillStyle = '#1c1a22'; c.beginPath(); c.ellipse(34, 21, 22, 3.2, 0, 0, 6.3); c.fill(); rect(c, '#e2aa3f', 29, 9, 6, 5);
      break;
    }
    case 'Count Overdraft': {
      backdrop(c, '#4a3458', '#17101e');
      poly(c, '#8a1a2e', [2, 64, 6, 24, 22, 44, 22, 64]); poly(c, '#8a1a2e', [62, 64, 58, 24, 42, 44, 42, 64]);
      rect(c, '#1c1a22', 16, 56, 32, 8); poly(c, '#a02a2a', [26, 57, 32, 60, 26, 63]); poly(c, '#a02a2a', [38, 57, 32, 60, 38, 63]);
      ell(c, '#d8dce6', 32, 35, 15, 19); shadeHead(c, 32, 35, 15, 19);
      poly(c, '#16141c', [16, 30, 17, 16, 32, 12, 47, 16, 48, 30, 43, 22, 32, 28, 21, 22]);
      for (const x of [25, 39]) eye(c, x, 37, 5.8, 4.8, '#c22a3a', { lid: 0.46, lash: '#16141c' });
      brow(c, 25, 30, 12, -0.34, '#16141c', 2.4); brow(c, 39, 30, 12, 0.34, '#16141c', 2.4);
      mouth(c, 32, 49, open ? 12 : 14, open ? 'open' : 'frown', '#5a1226');
      for (const fx of [28, 34]) poly(c, '#f8f3e2', [fx, open ? 52 : 49.5, fx + 2.4, open ? 52 : 49.5, fx + 1.2, open ? 56 : 53.5]);
      break;
    }
    default: {
      if (paintCivicPortrait(c, who, open) || drawWoodlandPortrait(c, who, open, state) || paintCoastPortrait(c, who, open)) break;
      // a notice, a sign or the narrator: a scrap of parchment
      backdrop(c, '#4a4030', '#1c1810');
      c.fillStyle = '#d9cda6'; c.beginPath(); c.roundRect(12, 10, 40, 44, 3); c.fill();
      rect(c, '#b8a878', 12, 10, 40, 4); rect(c, '#b8a878', 12, 50, 40, 4);
      for (let i = 0; i < 5; i++) rect(c, '#5a4a30', 18, 20 + i * 6, 28 - (i % 2) * 8, 2);
    }
  }
  // a thin inner vignette, the same for everyone, like a painted frame
  const v = c.createRadialGradient(32, 32, 26, 32, 32, 46); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.35)');
  rect(c, v, 0, 0, 64, 64);
  c.restore();
}
void arcEye;
