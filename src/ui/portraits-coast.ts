import { brow, eye, mouth } from './face2d';

type C2 = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;
type Painter = (c: C2, open: boolean) => void;
const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

function oval(c: C2, fill: Fill, x: number, y: number, rx: number, ry: number) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

function shape(c: C2, fill: Fill, points: readonly number[]) {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}

function line(c: C2, color: string, width: number, points: readonly number[]) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
}

function gradient(c: C2, light: string, dark: string, top = 11, bottom = 64) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  return g;
}

function ground(c: C2, light: string, dark: string) {
  const fade = c.createRadialGradient(30, 26, 3, 32, 34, 46);
  fade.addColorStop(0, light);
  fade.addColorStop(1, dark);
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
}

function clack(c: C2, open: boolean) {
  ground(c, '#779b94', '#273f47');
  // The two blue windows and pitched shell roof must read above the eyestalks.
  shape(c, '#c9ba98', [16, 19, 25, 11, 49, 14, 50, 44, 18, 44]);
  shape(c, '#647d77', [12, 21, 30, 5, 49, 12, 55, 23, 33, 18]);
  line(c, '#b9c7aa', 1.45, [17, 18, 30, 7, 48, 13]);
  shape(c, '#385564', [22, 25, 29, 24, 29, 35, 22, 36]);
  shape(c, '#456874', [34, 24, 42, 25, 42, 36, 34, 35]);
  for (const side of [-1, 1]) {
    line(c, '#a7564e', 4, [32 + side * 15, 53, 32 + side * 24, 51, 32 + side * 28, 57]);
    line(c, '#c16c59', 3, [32 + side * 15, 55, 32 + side * 24, 58, 32 + side * 28, 62]);
  }
  line(c, '#dc9273', 4.8, [22.7, 47, 21.6, 36]);
  line(c, '#ce826a', 4.6, [40.6, 47, 40.7, 38]);
  oval(c, gradient(c, '#e2957e', '#a9524e', 39, 62), 32, 52, 20, 9.6);
  eye(c, 21.6, 37.0, 5.05, 5.6, '#365b65', { lid: .31, lash: '#6e3b3b', look: [.64, -.02] });
  eye(c, 40.7, 38.1, 4.85, 5.4, '#365b65', { lid: .47, lash: '#6e3b3b', look: [.46, -.08] });
  mouth(c, 32, 52.1, open ? 12.5 : 14, open ? 'open' : 'smirk', '#593136');
}

function ludo(c: C2, open: boolean) {
  ground(c, '#809696', '#293943');
  shape(c, '#526d80', [5, 64, 12, 52, 25, 47, 41, 48, 54, 56, 59, 64]);
  shape(c, '#e5d6ab', [22, 58, 42, 56, 48, 64, 16, 64]);
  oval(c, gradient(c, '#e5d9b9', '#ab9983', 18, 58), 30.8, 35, 17.4, 20.4);
  oval(c, '#c9ad93', 16.1, 40, 3.8, 4.9);
  shape(c, '#3b5a6b', [12, 23, 17, 13, 39, 12, 47, 17, 50, 25, 32, 27, 10, 27]);
  line(c, '#90a8ad', 2, [18, 16, 38, 15, 44, 19]);
  shape(c, '#d9bb78', [26, 17, 32, 16, 34, 19, 30, 22, 26, 20]);
  eye(c, 24, 34.8, 5.5, 4.7, '#496677', { lid: .08, look: [.52, .04] });
  eye(c, 38.2, 33.4, 4.6, 4.3, '#496677', { lid: .17, look: [.38, .12] });
  brow(c, 23.2, 28.5, 9, -.17, '#766658', 1.6);
  shape(c, '#ba9e80', [31.8, 35.3, 34.5, 42, 29.7, 42.0]);
  mouth(c, 32.7, 46.1, open ? 12.9 : 14.5, open ? 'open' : 'smile');
  // Covered breakfast tray, set low so it does not compete with the cap or mouth.
  oval(c, '#263d45', 48, 62, 14.3, 2.5);
  shape(c, '#a8bdb9', [35, 61, 40, 54.5, 45, 52.9, 52, 53, 58, 57.3, 60, 61]);
  oval(c, '#e2d19f', 48.5, 52.5, 2.5, 1.55);
  line(c, '#d7e2d4', 1.4, [40, 57.4, 44.5, 55.4, 49, 55.0]);
}

function souse(c: C2, open: boolean) {
  ground(c, '#68949b', '#243343');
  for (const x of [7, 54]) {
    line(c, '#b6ced1', 1.5, [x, 10, x, 22]);
    line(c, '#b6ced1', 1.5, [x - 4, 13, x + 4, 19]);
    line(c, '#b6ced1', 1.5, [x - 4, 19, x + 4, 13]);
  }
  shape(c, '#a3ae75', [9, 63, 10, 54, 20, 47, 44, 47, 55, 55, 55, 64]);
  oval(c, gradient(c, '#b0cb75', '#62834c', 9, 62), 31, 33, 16.7, 27);
  for (const [x, y, r] of [[20, 19, 2], [24, 12, 2.1], [38, 16, 2.7], [43, 34, 1.7], [19, 42, 2.1], [37, 48, 2.25]]) {
    oval(c, '#6d8c4c', x, y, r, r * .75);
    oval(c, '#bbcc82', x - .5, y - .5, r * .46, r * .3);
  }
  eye(c, 25.1, 30.2, 4.2, 3.9, '#4f5e3c', { lid: .39, lash: '#536741', look: [.47, .13] });
  eye(c, 37.2, 30, 4.4, 3.7, '#4f5e3c', { lid: .45, lash: '#536741', look: [.5, .12] });
  brow(c, 36.7, 23.5, 7.8, -.22, '#506440', 1.75);
  mouth(c, 31.2, 41, open ? 10.9 : 12.5, open ? 'open' : 'line', '#3e4031');
  shape(c, '#e4d5a8', [20, 53, 42, 52, 45, 64, 19, 64]);
  line(c, '#ae9c76', 1.45, [22, 54, 39, 53]);
  line(c, '#9d8867', 1.27, [24, 58, 28, 57.5, 38, 57.5]);
}

function salvager(c: C2, open: boolean) {
  ground(c, '#588a88', '#233a43');
  line(c, '#a97c54', 2, [7, 8, 12, 16, 9, 24, 13, 32]);
  shape(c, gradient(c, '#9ebaa0', '#528076', 13, 62),
    [14, 64, 15, 45, 12, 33, 14, 18, 23, 12, 37, 15, 45, 22, 50, 30, 50, 39, 42, 45, 39, 64]);
  oval(c, '#8fac91', 37.7, 33.4, 13.9, 9.9);
  line(c, '#6d8d75', 1.55, [27, 41, 24, 38, 24, 35]);
  eye(c, 24.3, 24.4, 4.7, 4.6, '#456755', { lid: .13, look: [.85, .02], lash: '#365650' });
  eye(c, 38.9, 25.1, 4.45, 4.4, '#456755', { lid: .34, look: [.55, .11], lash: '#365650' });
  oval(c, '#4c6d61', 47.2, 32.4, 1.85, 1.2);
  mouth(c, 38.6, 38.2, open ? 12.9 : 14.3, open ? 'open' : 'smirk', '#2d4b46');
  line(c, '#734a35', 7.0, [18, 48, 23, 52, 36, 54, 43, 51]);
  line(c, '#d69d60', 4.4, [18, 46.7, 24, 50.7, 36, 52.8, 43, 49.9]);
  shape(c, '#6c5649', [45, 51, 57, 48, 61, 62, 49, 64]);
  shape(c, '#d9c69e', [45, 49, 55, 47, 59, 60, 49, 63]);
  line(c, '#6c7c66', 1.35, [48, 52, 54, 50]);
  line(c, '#6c7c66', 1.35, [49, 56, 56, 54]);
}

function baste(c: C2, open: boolean) {
  ground(c, '#79958a', '#2d393a');
  shape(c, '#6c968d', [2, 64, 9, 53, 19, 48, 41, 46, 55, 53, 62, 64]);
  shape(c, '#ded4b1', [18, 59, 43, 56, 51, 64, 16, 64]);
  oval(c, gradient(c, '#b0cdb0', '#729c8c', 21, 60), 32, 38.5, 18, 19.5);
  oval(c, '#8aab92', 47.9, 44.3, 4.2, 4.8);
  shape(c, '#e9dfbf', [15, 26, 13, 13, 17, 7, 27, 5, 37, 6, 45, 5, 50, 11, 49, 23, 43, 28, 22, 29]);
  line(c, '#c2b694', 1.6, [19, 12, 21, 22, 22, 25]);
  line(c, '#c2b694', 1.5, [30, 10, 31, 23]);
  line(c, '#c2b694', 1.55, [41, 10, 40, 23]);
  line(c, '#a89d83', 2.2, [18, 25, 31, 26, 46, 24]);
  eye(c, 24, 36.2, 5.05, 4.1, '#45615c', { lid: .44, look: [.30, .15] });
  eye(c, 40.4, 36.4, 5.0, 4.1, '#45615c', { lid: .29, look: [.22, .13] });
  brow(c, 23.8, 30.2, 10.3, .18, '#4a635a', 2.3);
  brow(c, 40.8, 29.5, 9.4, -.24, '#4a635a', 2.25);
  oval(c, '#85a593', 32, 43.5, 3.65, 2.7);
  mouth(c, 33, 49.4, open ? 15.1 : 14.4, open ? 'shout' : 'frown', '#462e37', '#f1e4bf');
  for (const [x, y, r] of [[28.7, 61.2, 1.7], [33.8, 59.5, 1.2], [36.9, 62, 1.55]]) {
    oval(c, '#a56850', x, y, r, r * .66);
  }
}

export function selectCoastPortrait(who: string): Painter | undefined {
  switch (who) {
    case 'Mrs. Clack':
    case 'Mrs. Clack, long-stay guest': return clack;
    case 'Ludo, breakfast porter': return ludo;
    case 'Souse, cold-store attendant': return souse;
    case 'Wreck salvager': return salvager;
    case 'Chef Baste': return baste;
    default: return undefined;
  }
}

/** Draw in the existing 64-unit portrait frame. False leaves the fallbacks available. */
export function paintCoastPortrait(c: C2, who: string, open: boolean): boolean {
  const draw = selectCoastPortrait(who);
  if (!draw) return false;
  draw(c, open && !(reducedMotion?.matches ?? false));
  return true;
}
