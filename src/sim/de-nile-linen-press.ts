import type { Collider } from './colliders';
import type { Game } from './game';
import type { HnConsider } from './heights-nile';
import type { Builder, Level } from './level';
import { clamp, lerp, smooth, v3 } from './math';

export const DE_NILE_LINEN_PRESSED = 'hn_linen_press_finished';
export const DE_NILE_PRESS = {
  x: 1869.25, z: 377.08, width: 3, length: 2.36, thickness: .46,
  deckY: 4, bedY: 4.10, downY: 4.165, readyY: 4.76, raisedY: 5.27,
  lever: v3(1871.87, 4, 379.76), weightX: 1871.59, weightZ: 378.53,
} as const;

const P = DE_NILE_PRESS;
const DOWN_TIME = .84, RELEASE_AT = 1.22, TOTAL_TIME = 2.40;
const SOLID = 'hn_sandstone';
const prefix = 'hn_linen_press_';

type PressRun = {
  platen: Collider;
  time: number;
  active: boolean;
  blocked: boolean;
};
const installed = new WeakMap<Level, PressRun>();

export function appendDeNileLinenPress(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y = 4, mat: string = SOLID) => {
    b.floor(x0, z0, x1, z1, y, .53, mat).id = prefix + id;
  };
  const solid = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string = SOLID) =>
    b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, mat, 0, prefix + id);

  floor('rack_bridge', 1864.75, 383.55, 1873.28, 388.30);
  floor('bay', 1864.75, 369.75, 1873.10, 384.06);
  floor('return_landing', 1862.38, 366.64, 1873.10, 369.89);
  floor('cover', 1864.68, 369.75, 1873.10, 384.07, 7.76, 'wood');

  solid('bay_west', 1864.68, 4, 369.75, 1864.94, 7.26, 384.04);
  solid('bay_east', 1872.88, 4, 369.75, 1873.10, 7.26, 383.55);
  solid('bridge_south', 1864.75, 4, 388.13, 1872.75, 4.80, 388.30, 'wood');
  solid('bridge_west', 1864.75, 4, 384.03, 1864.94, 4.8, 388.31, 'wood');
  solid('return_north', 1862.38, 4, 366.64, 1873.10, 4.83, 366.81, 'wood');
  solid('return_east', 1872.88, 4, 366.64, 1873.10, 4.83, 369.9, 'wood');
  solid('return_west', 1862.38, 4, 366.64, 1862.55, 4.83, 369.80, 'wood');

  // The public way slopes down beside the bay to the original folding slot and inlet.
  b.ramp(1863.66, 4, 369.82, 1863.66, .06, 389.85, 2.56, SOLID, .48).id = prefix + 'public_walk';
  b.ramp(1862.44, 4.74, 369.82, 1862.44, .80, 389.85, .14, 'wood', .74).id = prefix + 'public_west_rail';
  b.ramp(1864.88, 4.74, 369.95, 1864.88, .80, 389.85, .14, 'wood', .74).id = prefix + 'public_east_rail';
  b.floor(1862.38, 389.73, 1866.47, 391.7, .06, .4, SOLID).id = prefix + 'public_floor';

  // These jambs and the raised lintel leave exactly one moving throat.
  solid('press_west', 1864.94, 4, 375.88, P.x - P.width / 2, 7.25, 378.28);
  solid('press_east', P.x + P.width / 2, 4, 375.88, 1872.88, 7.25, 378.28);
  solid('press_lintel', P.x - P.width / 2, 6.14, 375.88, P.x + P.width / 2, 7.25, 378.28, 'wood');
  b.floor(P.x - P.width / 2, P.z - P.length / 2, P.x + P.width / 2, P.z + P.length / 2,
    P.bedY, .23, 'wood').id = prefix + 'table_bed';
  solid('weight_cage', 1871.23, 4, 378.25, 1871.95, 6.52, 378.83, 'iron').hidden = true;
  solid('lever_stand', 1871.90, 4, 378.57, 1872.66, 4.76, 379.38, 'wood');

  const platen = b.box(P.x, P.readyY + P.thickness / 2, P.z, P.width / 2, P.thickness / 2, P.length / 2,
    'wood', 0, prefix + 'moving_platen');
  platen.hidden = true;
  installed.set(level, { platen, time: 0, active: false, blocked: false });

  const signs = [
    { pos: v3(1872.73, 4, 385.08), yaw: Math.PI / 2, title: 'LINEN PRESS / SIDE LEVER', text: [
      'The press bay is along this landing. Set the lever from beside the weight and stand clear of the table. The cloth presses once, then the weight lifts the board.',
      'Fold through the raised press for the public walk to the inlet. Turn back here for the guest and upper racks.',
    ] },
    { pos: v3(1865.56, 4, 370.66), yaw: 0, title: 'PUBLIC WALK / DRYING ROOM', text: [
      'Turn left on the landing and take the sloping walk down to the sheet slot. The cold-store exit is in the inlet beyond it.',
      'The press leads back to the middle drying rack when the board is raised.',
    ] },
  ];
  for (const [i, { pos, yaw, title, text }] of signs.entries()) {
    level.signs.push({ id: prefix + 'sign_' + i, pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, .71, { text: title });
  }
}

function blockedByPlayer(game: Game) {
  const player = game.player;
  const margin = player.r + .24;
  const feet = player.pos.y - player.r;
  const top = (player.form === 'upright' ? player.headY() : player.pos.y) + player.r;
  // Reserve the whole stroke, including a body standing on the board.
  return Math.abs(player.pos.x - P.x) <= P.width / 2 + margin
    && Math.abs(player.pos.z - P.z) <= P.length / 2 + margin
    && feet <= P.raisedY + P.thickness + .24 && top >= P.deckY - .24;
}

function pressBottomAt(time: number) {
  if (time <= DOWN_TIME) return lerp(P.readyY, P.downY, smooth(clamp(time / DOWN_TIME, 0, 1)));
  return lerp(P.downY, P.raisedY, smooth(clamp((time - RELEASE_AT) / (TOTAL_TIME - RELEASE_AT), 0, 1)));
}

export function syncDeNileLinenPress(game: Game) {
  const run = installed.get(game.level);
  if (!run) return;
  run.time = game.flags.has(DE_NILE_LINEN_PRESSED) ? TOTAL_TIME : 0;
  run.active = false;
  run.blocked = false;
  run.platen.c.y = pressBottomAt(run.time) + P.thickness / 2;
}

export function stepDeNileLinenPress(game: Game, dt: number) {
  const run = installed.get(game.level);
  if (!run?.active) return;
  run.blocked = blockedByPlayer(game);
  if (run.blocked) return;
  run.time = Math.min(TOTAL_TIME, run.time + dt);
  run.platen.c.y = pressBottomAt(run.time) + P.thickness / 2;
  if (run.time < TOTAL_TIME) return;
  run.active = false;
  game.flags.add(DE_NILE_LINEN_PRESSED);
  game.sfx('lever', P.x, P.raisedY, P.z);
  game.toast('The linen is flat and the platen is raised. Fold under it to reach the public walk.');
  game.save();
}

export function deNileLinenPressInteract(game: Game, consider: HnConsider) {
  const run = installed.get(game.level);
  const player = game.player;
  if (!run || !player.grounded || Math.abs(player.pos.y - player.r - P.deckY) > .60
      || player.pos.z <= 378.5) return;
  const done = game.flags.has(DE_NILE_LINEN_PRESSED);
  const label = done ? 'Inspect pressed linen' : run.active ? 'Check linen press' : 'Press and raise the linen';
  consider(P.lever, 1.54, label, done || run.active ? 'read' : 'lever', () => {
    if (done) {
      game.toast('The cloth is ready for the drying racks. The weight is down and the board is held open.');
    } else if (run.active) {
      game.toast(run.blocked ? 'The press is holding for a clear table.' : 'The board will lift after the press.');
    } else if (blockedByPlayer(game)) {
      game.toast('Stand beside the lever and leave the whole table clear.');
    } else {
      run.active = true;
      game.sfx('lever', P.lever.x, P.lever.y + .70, P.lever.z);
    }
  });
}

export function deNileLinenPressPose(level: Level) {
  const run = installed.get(level);
  return run ? {
    platenY: run.platen.c.y,
    clothTop: Math.min(P.bedY + .36, pressBottomAt(Math.min(run.time, DOWN_TIME))),
    handle: run.active || run.time === TOTAL_TIME,
    blocked: run.blocked,
  } : null;
}
