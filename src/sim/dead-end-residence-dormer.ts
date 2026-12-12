import type { Game } from './game';
import type { Builder, Level } from './level';
import { approach, v3, type V3 } from './math';

const launchY = 3.85;
const dormerY = 2.90;
const mouth = { min: 343.94, max: 347.95 } as const;
export const RESIDENCE_DORMER = {
  shelf: v3(382.54, dormerY, 346.65),
  sash: v3(382.13, dormerY + 1.63, 346.6),
  operator: v3(383.91, dormerY, 346.57),
  launch: v3(397.80, launchY, 345.92),
  landing: v3(389.12, dormerY, 345.92),
} as const;

const installed = new WeakMap<Level, { sash: number; target: number }>();
export const hasResidenceDormer = (level: Level) => installed.has(level);
type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;

export function appendResidenceDormer(level: Level, b: Builder) {
  if (hasResidenceDormer(level)) return;
  // Replace only the middle band of the original west shell. Windows and trim
  // sit north and south of this opening and keep their original positions.
  const shell = level.colliders.find(c => c.kind === 'box' && c.c.x === 400 && c.c.y === 3.625
    && c.c.z === 347.5 && c.h.x === .28 && c.h.y === 3.625 && c.h.z === 9.75);
  if (!shell) return;

  const prefix = 'attic_dormer_';
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, prefix + id);
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, depth: number, mat: string) =>
    b.floor(x0, z0, x1, z1, y, depth, mat).id = prefix + id;

  const north = shell.c.z - shell.h.z, south = shell.c.z + shell.h.z;
  box('shell_south_jamb', shell.c.x, shell.c.y, (mouth.max + south) / 2,
    shell.h.x, shell.h.y, (south - mouth.max) / 2, shell.mat);
  shell.c.z = (north + mouth.min) / 2;
  shell.h.z = (mouth.min - north) / 2;

  b.ramp(402.42, 0, 355.23, 402.42, launchY, 346.65, 2.52, 'plank', .38).id = prefix + 'attic_approach';
  floor('launch', RESIDENCE_DORMER.launch.x, 344.30, 403.73, 347.54, launchY, .39, 'plank');
  box('launch_north', 400.7, launchY + .39, 344.37, 2.85, .39, .082, 'iron');
  box('launch_south_short', 399.40, launchY + .39, 347.46, 1.56, .39, .082, 'iron');

  floor('recovery_yard', 380.84, 341.13, 400.38, 350.60, .028, .76, 'stone');
  box('recovery_north', 390.56, .46, 341.21, 9.61, .44, .083, 'brick');
  box('recovery_south', 390.56, .46, 350.49, 9.61, .44, .083, 'brick');
  box('recovery_back', 381.01, .46, 345.85, .10, .44, 4.54, 'brick');
  floor('dormer', 381.61, 342.43, 388.11, 349.16, dormerY, .37, 'plank');
  floor('landing', 387.99, 344.19, RESIDENCE_DORMER.landing.x, 347.65, dormerY, .37, 'plank');
  box('east_jamb_north', 387.95, 4.26, 343.26, .15, 1.35, .80, 'plank');
  box('east_jamb_south', 387.95, 4.26, 348.45, .15, 1.35, .67, 'plank');
  box('north', 384.79, 4.32, 342.57, 3.14, 1.42, .13, 'plank');
  box('south', 384.79, 4.32, 349.02, 3.14, 1.42, .13, 'plank');
  box('west_north', 381.78, 4.31, 344.23, .14, 1.41, 1.62, 'plank');
  box('west_south', 381.78, 4.31, 348.27, .14, 1.41, .78, 'plank');
  box('west_sill', 381.78, 3.42, 346.67, .14, .53, .82, 'plank');
  box('west_header', 381.78, 5.62, 346.67, .14, .30, .82, 'plank');
  box('sash_safety_bar', 381.79, 4.40, 346.68, .075, .50, .065, 'iron');
  floor('roof', 381.42, 342.25, 388.15, 349.35, 6.20, .32, 'tower');
  box('east_header', 388.01, 5.67, 345.86, .21, .21, 1.71, 'plank');
  for (const [i, z] of [343.28, 348.45].entries()) {
    box('dormer_leg_' + i, 383.34, 1.45, z, .18, 1.44, .18, 'plank');
  }
  const { shelf } = RESIDENCE_DORMER;
  box('drying_frame', shelf.x, shelf.y + .47, shelf.z, .57, .47, .96, 'plank').hidden = true;
  b.prop('shopsign', 400.55, 5.65, 344.30, Math.PI / 2, .68, { text: 'DORMER / WING' });
  b.prop('shopsign', 391.5, 1.58, 350.43, Math.PI, .73, { text: 'FLOOR WALK / ATTIC' });
  b.prop('lamp', 387.45, dormerY, 343.06);
  b.prop('lamp', 397.60, .028, 347.61);
  installed.set(level, { sash: 0, target: 0 });
}

export function residenceDormerInteract(game: Game, consider: Consider, clearLine: (a: V3, b: V3) => boolean) {
  const state = installed.get(game.level), player = game.player;
  if (!state || !player.grounded || state.sash !== state.target) return;
  const at = RESIDENCE_DORMER.operator;
  if (Math.abs(player.pos.y - player.r - at.y) > .42 || Math.hypot(player.pos.x - at.x, player.pos.z - at.z) > 1.26) return;
  if (!clearLine(v3(player.pos.x, player.pos.y + .13, player.pos.z), v3(at.x, at.y + .53, at.z))) return;
  const open = state.target === 0;
  consider(at, 1.26, open ? "Open the Lodger's drying sash" : 'Close the drying sash', 'lever', () => {
    state.target = open ? 1 : 0;
    game.sfx('lever', at.x, at.y + .9, at.z);
    game.toast(open ? "A little air for the Lodger's pillowcase." : 'The sash closes. The linen is out of the draught.');
  });
}

export function stepResidenceDormer(game: Game, dt: number) {
  const s = installed.get(game.level);
  if (s) s.sash = approach(s.sash, s.target, dt * 1.65);
}

export function resetResidenceDormer(game: Game) {
  const s = installed.get(game.level);
  if (s) s.sash = s.target = 0;
}

export function residenceDormerSash(game: Game) {
  return installed.get(game.level)?.sash ?? 0;
}
