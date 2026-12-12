import { brow, eye } from './face2d';

type Canvas = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;

export interface WoodlandPortraitState {
  /** True once the existing high-bank intake flag frees Alf. */
  readonly alfBeakFree?: boolean;
}

function shape(c: Canvas, color: Paint, path: (c: Canvas) => void) {
  c.beginPath();
  path(c);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function ellipse(c: Canvas, color: Paint, x: number, y: number, rx: number, ry: number) {
  shape(c, color, path => path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2));
}

function stripe(c: Canvas, color: string, width: number, path: (c: Canvas) => void) {
  c.beginPath();
  path(c);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

function shade(c: Canvas, top: string, shadow: string, endY = 60) {
  const color = c.createLinearGradient(16, 12, 43, endY);
  color.addColorStop(0, top);
  color.addColorStop(1, shadow);
  return color;
}

function backdrop(c: Canvas, light: string, dark: string) {
  const color = c.createRadialGradient(31, 26, 5, 32, 34, 45);
  color.addColorStop(0, light);
  color.addColorStop(1, dark);
  c.fillStyle = color;
  c.fillRect(0, 0, 64, 64);
}

function phipps(c: Canvas, open: boolean) {
  backdrop(c, '#505d46', '#252e25');

  shape(c, '#4b4030', p => {
    p.moveTo(0, 64); p.lineTo(12, 52); p.lineTo(18, 44); p.lineTo(8, 43);
    p.lineTo(3, 33); p.lineTo(15, 38); p.lineTo(23, 36); p.lineTo(46, 36);
    p.lineTo(55, 42); p.lineTo(50, 49); p.lineTo(59, 55); p.lineTo(64, 64);
  });
  shape(c, shade(c, '#a58258', '#624d38'), p => {
    p.moveTo(18, 14); p.lineTo(43, 12); p.lineTo(47, 24); p.lineTo(47, 43);
    p.quadraticCurveTo(48, 55, 53, 62); p.lineTo(35, 58); p.lineTo(29, 63);
    p.lineTo(21, 57); p.lineTo(12, 61); p.quadraticCurveTo(18, 50, 17, 30);
  });
  shape(c, '#be9c69', p => {
    p.moveTo(17, 16); p.lineTo(21, 10); p.quadraticCurveTo(30, 6, 42, 9);
    p.lineTo(47, 13); p.quadraticCurveTo(36, 19, 25, 18);
  });
  stripe(c, '#8b6948', 1.55, p => { p.moveTo(22, 14); p.quadraticCurveTo(32, 10, 40, 12); });
  stripe(c, '#dfbd85', 1.7, p => { p.moveTo(27, 15.4); p.quadraticCurveTo(33, 13, 38, 13.5); });

  // Living twigs, mourning veil and the ring sit on different branches of the trunk.
  stripe(c, '#644d38', 2.9, p => { p.moveTo(20, 24); p.lineTo(13, 14); p.lineTo(12, 7); });
  shape(c, '#8ba268', p => { p.moveTo(14, 15); p.quadraticCurveTo(4, 16, 5, 9); p.quadraticCurveTo(13, 9, 14, 15); });
  shape(c, '#9ab378', p => { p.moveTo(13, 11); p.quadraticCurveTo(10, 3, 20, 4); p.quadraticCurveTo(19, 9, 13, 11); });
  shape(c, '#4f4856', p => {
    p.moveTo(38, 10); p.lineTo(45, 7); p.lineTo(50, 11); p.lineTo(49, 19);
    p.lineTo(54, 30); p.lineTo(45, 27); p.lineTo(40, 20);
  });
  stripe(c, '#827384', 1.6, p => { p.moveTo(45, 11); p.quadraticCurveTo(44, 18, 49, 25); });
  stripe(c, '#b49955', 2.1, p => { p.ellipse(11.6, 45.5, 4.1, 4.9, -.43, 0, Math.PI * 2); });
  stripe(c, '#dfc679', 1.5, p => { p.moveTo(8.3, 44.8); p.quadraticCurveTo(8, 41.7, 11, 41.6); });

  for (const x of [25, 39]) eye(c, x, 31.7, 4.5, 4.1, '#6e6749', {
    lid: .26, white: '#ede1b3', lash: '#594537',
  });
  stripe(c, '#6c5239', 2.0, p => { p.moveTo(20, 22); p.lineTo(23, 25); p.lineTo(22, 27); });
  stripe(c, '#63492f', 1.8, p => { p.moveTo(44, 32); p.lineTo(42, 41); p.lineTo(45, 48); });
  stripe(c, '#bd9b69', 1.45, p => { p.moveTo(30.4, 33); p.lineTo(30, 38); p.lineTo(33, 39); });

  shape(c, '#3c2a22', p => {
    p.moveTo(23.5, 43); p.quadraticCurveTo(30.6, 41.3, 38.9, 42.7);
    p.quadraticCurveTo(36, open ? 53.1 : 47, 29, open ? 48.4 : 45.1);
  });
  stripe(c, '#bd9360', 1.65, p => {
    p.moveTo(25, open ? 48.1 : 46); p.quadraticCurveTo(31.5, open ? 52 : 48, 37.8, open ? 48 : 45);
  });
  stripe(c, '#7a5b3f', 2.0, p => { p.moveTo(21, 49); p.lineTo(19, 54); p.lineTo(24, 58); });
}

function alf(c: Canvas, open: boolean, state?: WoodlandPortraitState) {
  // An unspecified presentation state uses a neutral free-beak portrait.
  const caught = state?.alfBeakFree === false;
  backdrop(c, caught ? '#555c4d' : '#506561', caught ? '#2d3229' : '#252e31');
  if (caught) {
    shape(c, '#655442', p => { p.moveTo(53, 17); p.lineTo(64, 13); p.lineTo(64, 53); p.lineTo(55, 55); });
    shape(c, '#857457', p => { p.moveTo(53, 17); p.lineTo(64, 13); p.lineTo(64, 19); p.lineTo(54, 23); });
  }

  shape(c, '#2c3736', p => {
    p.moveTo(6, 64); p.quadraticCurveTo(9, 41, 24, 36);
    p.lineTo(46, 37); p.quadraticCurveTo(53, 49, 55, 64);
  });
  shape(c, '#e5d7ab', p => {
    p.moveTo(25, 61); p.quadraticCurveTo(20, 50, 30, 41); p.lineTo(46, 42);
    p.quadraticCurveTo(51, 52, 52, 64); p.lineTo(28, 64);
  });
  shape(c, '#3d4946', p => { p.moveTo(9, 62); p.quadraticCurveTo(12, 43, 25, 46); p.lineTo(30, 61); });
  stripe(c, '#bdc0a3', 2, p => { p.moveTo(15, 56); p.lineTo(24, 51); });

  c.save();
  if (caught) c.translate(0, 3);
  shape(c, '#c45e39', p => {
    p.moveTo(17, 21); p.lineTo(15, 9); p.lineTo(22, 12); p.lineTo(23, 5);
    p.quadraticCurveTo(36, 9, 40, 18); p.lineTo(32, 24);
  });
  stripe(c, '#e18451', 1.8, p => { p.moveTo(24.5, 8.9); p.quadraticCurveTo(29, 10.5, 33.8, 14.8); });
  shape(c, shade(c, '#596561', '#303938'), p => {
    p.moveTo(14, 32); p.quadraticCurveTo(11, 19, 22, 16);
    p.quadraticCurveTo(36, 12, 44, 24); p.lineTo(47, 33);
    p.quadraticCurveTo(44, 43, 32, 47); p.quadraticCurveTo(19, 44, 14, 32);
  });
  shape(c, '#e7d9af', p => {
    p.moveTo(18, 30); p.quadraticCurveTo(30, 35, 44, 27); p.lineTo(47, 34);
    p.quadraticCurveTo(44, 43, 34, 45); p.quadraticCurveTo(21, 43, 18, 30);
  });
  eye(c, 34.2, 28.7, 5.2, 4.4, '#8b7452', { look: [.55, 0], white: '#eee2bd', lash: '#272d2b' });
  brow(c, 33.9, 22.5, 9.6, caught ? .18 : -.12, '#262e2b', 2.25);

  const lowerTip = caught ? 36.25 : open ? 41.2 : 36.4;
  const jaw = open ? 43.4 : 39.3;
  shape(c, '#342b26', p => {
    p.moveTo(40, 33.2); p.lineTo(60, 35.1); p.lineTo(58.3, lowerTip + .6);
    p.quadraticCurveTo(47, jaw, 40.7, jaw - .7);
  });
  shape(c, '#b19764', p => {
    p.moveTo(40.6, 31.8); p.quadraticCurveTo(47, 31.1, 61, 35.2);
    p.quadraticCurveTo(49.3, 36.9, 41.1, 36.0);
  });
  stripe(c, '#dec087', 1.65, p => { p.moveTo(43, 32.8); p.quadraticCurveTo(49, 32.9, 56, 34.4); });
  shape(c, '#a18a5c', p => {
    p.moveTo(41.8, jaw - 2.5); p.quadraticCurveTo(49.7, jaw - 2.1, 59, lowerTip);
    p.quadraticCurveTo(52.2, jaw + 2, 43.4, jaw);
  });
  c.restore();

  if (caught) {
    // The tip stays under the intake peg as the base of the beak can move.
    stripe(c, '#505b56', 5.4, p => { p.moveTo(57.3, 27); p.lineTo(57.3, 49.5); });
    stripe(c, '#a2aaa0', 2.65, p => { p.moveTo(56.5, 27); p.lineTo(56.5, 48.7); });
    stripe(c, '#c4c7b2', 1.8, p => { p.ellipse(57.4, 25.6, 3.1, 3.5, 0, 0, Math.PI * 2); });
    shape(c, '#a58858', p => { p.moveTo(53, 48.7); p.lineTo(64, 46); p.lineTo(64, 52); p.lineTo(54, 54); });
  }
}

function celia(c: Canvas, open: boolean) {
  backdrop(c, '#4d665c', '#273833');
  shape(c, '#627a70', p => {
    p.moveTo(13, 64); p.lineTo(15, 54); p.lineTo(26, 49);
    p.lineTo(40, 49); p.lineTo(47, 54); p.lineTo(49, 64);
  });
  shape(c, shade(c, '#eedcaa', '#ac946d'), p => {
    p.moveTo(21, 25); p.quadraticCurveTo(33, 20, 44, 25);
    p.lineTo(43, 42); p.quadraticCurveTo(42, 49, 37, 52);
    p.lineTo(24, 54); p.quadraticCurveTo(19, 49, 19, 43);
  });
  shape(c, '#4d665f', p => { p.moveTo(21, 52); p.lineTo(26, 48); p.lineTo(28, 55); p.lineTo(34, 56); p.lineTo(38, 50); p.lineTo(43, 53); p.lineTo(43, 64); p.lineTo(21, 64); });
  c.fillStyle = '#bdc8aa'; c.fillRect(33, 56, 6, 4);

  c.save();
  if (open) c.translate(0, -.65);
  ellipse(c, '#dbc69b', 32.5, 27.4, 26, 9.1);
  for (const x of [10, 16, 22, 43, 49, 55]) {
    stripe(c, '#a38667', 1.45, p => {
      p.moveTo(33 + (x - 33) * .42, 26.1); p.quadraticCurveTo(x + (33 - x) * .25, 29.7, x, 31.9 - Math.abs(x - 33) * .09);
    });
  }
  shape(c, shade(c, '#bc7c56', '#824e3c', 29), p => {
    p.moveTo(6, 25); p.quadraticCurveTo(9, 15, 19, 10);
    p.quadraticCurveTo(29, 3, 42, 9); p.quadraticCurveTo(54, 13, 59, 25);
    p.quadraticCurveTo(55, 29, 40, 27); p.quadraticCurveTo(19, 31, 6, 25);
  });
  ellipse(c, '#dbab71', 23, 15.1, 5.4, 1.65);
  ellipse(c, '#deb37e', 35, 12.4, 3.6, 1.25);
  ellipse(c, '#d9a477', 44.5, 18.4, 3.9, 1.55);
  stripe(c, '#d1976c', 1.5, p => { p.moveTo(13, 22); p.quadraticCurveTo(15, 18, 18.2, 17.3); });
  c.restore();

  for (const x of [25.6, 37.1]) eye(c, x, 37.4, 3.85, 3.8, '#677e63', {
    lid: .19, white: '#f5e7c2', lash: '#775e49',
  });
  shape(c, '#5b4136', p => {
    p.moveTo(25.8, 44); p.quadraticCurveTo(31, 42.7, 36.5, 43.7);
    p.quadraticCurveTo(35, open ? 51.7 : 47, 30.4, open ? 49.1 : 46.2);
  });
  if (open) stripe(c, '#dda779', 1.6, p => { p.moveTo(28.2, 47.7); p.quadraticCurveTo(31.8, 49.2, 34.5, 47.3); });

  shape(c, '#997346', p => { p.moveTo(47, 53); p.lineTo(61, 53); p.lineTo(58, 64); p.lineTo(50, 64); });
  ellipse(c, '#d1ab69', 54, 53.3, 8.3, 3.15);
  ellipse(c, '#826844', 54, 53.15, 6.1, 1.7);
  for (const x of [51, 56.7]) ellipse(c, '#b8ac77', x, 51, 2.8, 1.8);
}

function rootPatient(c: Canvas, open: boolean) {
  backdrop(c, '#606652', '#343831');
  shape(c, '#7e694f', p => {
    p.moveTo(4, 49); p.lineTo(52, 46); p.lineTo(62, 53); p.lineTo(59, 60);
    p.lineTo(9, 63); p.lineTo(3, 58);
  });
  shape(c, '#c4b28f', p => {
    p.moveTo(3, 45); p.quadraticCurveTo(19, 40, 38, 42); p.lineTo(56, 44);
    p.lineTo(61, 50); p.quadraticCurveTo(38, 52, 10, 55); p.lineTo(3, 51);
  });
  stripe(c, '#ebd5a8', 2.05, p => { p.moveTo(8, 47); p.quadraticCurveTo(27, 43, 42, 46); });

  // The long root lies across the linen cradle. The short root bends separately.
  shape(c, '#66513d', p => {
    p.moveTo(38, 35); p.lineTo(47, 39); p.quadraticCurveTo(49, 47, 44, 50);
    p.lineTo(23, 54); p.lineTo(14, 60); p.lineTo(6, 60);
    p.quadraticCurveTo(15, 48, 27, 46); p.lineTo(28, 38);
  });
  shape(c, '#937659', p => {
    p.moveTo(36, 43); p.quadraticCurveTo(44, 37, 50, 43); p.lineTo(55, open ? 50 : 51);
    p.lineTo(61, open ? 49 : 50); p.lineTo(60, 55);
    p.quadraticCurveTo(51, 56, 47, 50); p.lineTo(38, 50);
  });
  stripe(c, '#ab8b67', 2.3, p => { p.moveTo(33, 47); p.quadraticCurveTo(20, 48, 14, 56); });

  stripe(c, '#89664b', 3.6, p => { p.moveTo(25, 23); p.lineTo(21, 14); p.lineTo(16, 10); });
  shape(c, '#8da482', p => {
    p.moveTo(20, 14); p.quadraticCurveTo(9, 16, 9, 7); p.quadraticCurveTo(16, 6, 20, 14);
  });
  shape(c, shade(c, '#b09570', '#78624b', 48), p => {
    p.moveTo(19, 26); p.quadraticCurveTo(23, 18, 31, 18);
    p.quadraticCurveTo(43, 18, 47, 27); p.quadraticCurveTo(50, 36, 44, 43);
    p.quadraticCurveTo(39, 49, 28, 44); p.quadraticCurveTo(19, 40, 19, 26);
  });
  ellipse(c, '#3b3a30', 29, 30.4, 2.5, 2.75);
  ellipse(c, '#3b3a30', 39.5, 29.1, 2.6, 2.75);
  ellipse(c, '#e7d4a8', 28.4, 29.5, .76, .76);
  ellipse(c, '#e7d4a8', 38.8, 28.3, .76, .76);

  shape(c, '#493b31', p => {
    p.moveTo(29.2, 36.4); p.quadraticCurveTo(34.7, 33.9, 41, 35.7);
    p.quadraticCurveTo(39, open ? 43.9 : 39, 33.9, open ? 41.4 : 37.8);
  });
  stripe(c, '#c4a279', 1.6, p => {
    p.moveTo(32, open ? 42 : 39.2); p.quadraticCurveTo(36.7, open ? 43.3 : 40, 40.5, open ? 40.7 : 38.4);
  });
}

type Painter = (c: Canvas, open: boolean, state?: WoodlandPortraitState) => void;

/** Draw on the caller's existing 64 by 64 portrait coordinate space. */
export function drawWoodlandPortrait(c: Canvas, who: string, open: boolean, state?: WoodlandPortraitState): boolean {
  let painter: Painter;
  switch (who) {
    case 'Mrs. Phipps': painter = phipps; break;
    case 'Alf': painter = alf; break;
    case 'Celia': painter = celia; break;
    case 'Root patient': painter = rootPatient; break;
    default: return false;
  }
  c.save();
  painter(c, open, state);
  c.restore();
  return true;
}
