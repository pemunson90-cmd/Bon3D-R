// 2D canvas helpers for drawing faces: used for the characters' face plates and for dialogue portraits.
// No three.js here, so the UI can use it too (PDD §6.1 dialogue portraits, §7.3 facial movement).
export function eye(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, iris: string, o: { lid?: number; look?: number[]; white?: string; tilt?: number; lash?: string; pupil?: number } = {}) {
  c.save(); c.translate(x, y); c.rotate(o.tilt ?? 0);
  c.fillStyle = o.white ?? '#fbf7ea'; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.3); c.fill();
  c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.3); c.clip();
  const lx = (o.look?.[0] ?? 0) * rx * 0.3, ly = (o.look?.[1] ?? 0) * ry * 0.3;
  c.fillStyle = iris; c.beginPath(); c.arc(lx, ly, Math.min(rx, ry) * 0.7, 0, 6.3); c.fill();
  c.fillStyle = '#15101a'; c.beginPath(); c.arc(lx, ly, Math.min(rx, ry) * (o.pupil ?? 0.34), 0, 6.3); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(lx - rx * 0.22, ly - ry * 0.3, Math.min(rx, ry) * 0.16, 0, 6.3); c.fill();
  if (o.lid) { c.fillStyle = o.lash ?? '#15101a'; c.fillRect(-rx - 1, -ry - 1, rx * 2 + 2, ry * 2 * o.lid + 1); }
  c.restore();
  c.strokeStyle = o.lash ?? '#15101a'; c.lineWidth = Math.max(1.2, ry * 0.22); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  c.restore();
}
export function brow(c: CanvasRenderingContext2D, x: number, y: number, w: number, tilt: number, col: string, thick = 3) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.strokeStyle = col; c.lineWidth = thick; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(0, -thick * 0.6, w / 2, 0); c.stroke(); c.restore();
}
export function mouth(c: CanvasRenderingContext2D, x: number, y: number, w: number, kind: string, col = '#3a0f1c', teeth = '#f4efe0') {
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineWidth = Math.max(1.6, w * 0.1); c.strokeStyle = col; c.fillStyle = col;
  switch (kind) {
    case 'smile': c.beginPath(); c.moveTo(-w / 2, -1); c.quadraticCurveTo(0, w * 0.34, w / 2, -1); c.stroke(); break;
    case 'smirk': c.beginPath(); c.moveTo(-w / 2, 1); c.quadraticCurveTo(w * 0.1, w * 0.2, w / 2, -w * 0.16); c.stroke(); break;
    case 'frown': c.beginPath(); c.moveTo(-w / 2, 2); c.quadraticCurveTo(0, -w * 0.26, w / 2, 2); c.stroke(); break;
    case 'open': c.beginPath(); c.ellipse(0, 1, w * 0.36, w * 0.28, 0, 0, 6.3); c.fill(); c.fillStyle = '#c8485e'; c.beginPath(); c.ellipse(0, w * 0.14, w * 0.2, w * 0.1, 0, 0, 6.3); c.fill(); break;
    case 'shout': c.beginPath(); c.ellipse(0, 1, w * 0.46, w * 0.36, 0, 0, 6.3); c.fill(); c.fillStyle = teeth; c.fillRect(-w * 0.3, -w * 0.3, w * 0.6, w * 0.12); c.fillStyle = '#c8485e'; c.beginPath(); c.ellipse(0, w * 0.2, w * 0.24, w * 0.1, 0, 0, 6.3); c.fill(); break;
    case 'grit': c.fillStyle = col; c.fillRect(-w / 2, -w * 0.14, w, w * 0.3); c.fillStyle = teeth; c.fillRect(-w / 2 + 1.5, -w * 0.1, w - 3, w * 0.22); c.strokeStyle = col; c.lineWidth = 1; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * w * 0.17, -w * 0.1); c.lineTo(k * w * 0.17, w * 0.12); c.stroke(); } break;
    case 'o': c.beginPath(); c.ellipse(0, 0, w * 0.18, w * 0.22, 0, 0, 6.3); c.fill(); break;
    case 'wavy': c.beginPath(); c.moveTo(-w / 2, 0); for (let k = 0; k < 4; k++) c.quadraticCurveTo(-w / 2 + (k + 0.5) * w / 4, k % 2 ? 3 : -3, -w / 2 + (k + 1) * w / 4, 0); c.stroke(); break;
    default: c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.stroke();
  }
  c.restore();
}
/** Soft shading and cheek colour so a face cell blends into the head colour around it. */
export function faceBase(c: CanvasRenderingContext2D, x: number, y: number, s: number, skinCol: string, blush?: string) {
  c.fillStyle = skinCol; c.fillRect(x, y, s, s);
  const g = c.createRadialGradient(x + s * 0.5, y + s * 0.42, s * 0.1, x + s * 0.5, y + s * 0.5, s * 0.75);
  g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.09)');
  c.fillStyle = g; c.fillRect(x, y, s, s);
  if (blush) for (const bx of [0.2, 0.8]) { const b = c.createRadialGradient(x + s * bx, y + s * 0.62, 0, x + s * bx, y + s * 0.62, s * 0.14); b.addColorStop(0, blush); b.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = b; c.fillRect(x, y, s, s); }
}
export function spiral(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) {
  c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath();
  for (let a = 0; a < Math.PI * 5; a += 0.3) { const rr = r * a / (Math.PI * 5); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (a === 0) c.moveTo(px, py); else c.lineTo(px, py); }
  c.stroke();
}
export function arcEye(c: CanvasRenderingContext2D, x: number, y: number, w: number, col: string, up = true) {
  c.strokeStyle = col; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath();
  c.moveTo(x - w / 2, y + (up ? 2 : -2)); c.quadraticCurveTo(x, y + (up ? -w * 0.5 : w * 0.5), x + w / 2, y + (up ? 2 : -2)); c.stroke();
}
