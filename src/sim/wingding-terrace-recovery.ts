import { makeTerrain, surfaceBelow, type Collider } from './colliders';
import type { Game } from './game';
import { Builder, type Level } from './level';
import { v3, type V3 } from './math';
import { createTerrain, terrainFace } from './terrain';

const ID = 'wt_recovery_';
export const WINGDING_BRAKE_CLEARED = ID + 'brake_cleared';
export const WINGDING_PENNANTS_SET = ID + 'pennants_set';

const runs = [
  { a: v3(-32.68, 3.6, -30.5), b: v3(-24.72, 8.45, -30.5), width: 2.53 },
  { a: v3(-23.64, 8.45, -32.62), b: v3(-23.64, 12, -37.45), width: 2.53 },
  { a: v3(-25.03, 12, -38.34), b: v3(-35.36, 20, -38.34), width: 2.32 },
] as const;

const rails = runs.flatMap(({a, b, width}) => {
  const dx = b.x - a.x, dz = b.z - a.z;
  const length = Math.hypot(dx, dz);
  return [-1, 1].map(side => {
    const inset = side * (width / 2 - .07) / length;
    const point = (f: number) => v3(a.x + f * dx + inset * dz, a.y + f * (b.y - a.y), a.z + f * dz - inset * dx);
    return [point(.035), point(.965)] as const;
  });
});

export const WINGDING_RECOVERY = {
  brake: v3(-37.25, 3.6, -31.92),
  brakePrompt: v3(-37.25, 3.6, -31.13),
  tensioner: v3(-22.64, 12, -38.47),
  tensionPrompt: v3(-23.36, 12, -38.47),
  launchMast: v3(-36.48, 20, -41.35),
  catchMasts: [v3(-51.63, 4, -27.45), v3(-40.04, 3.7, -27.5)],
  handrailRuns: rails,
} as const;

const LOFT_Y = 7.10;
export const WINGDING_SAIL_PANEL = ID + 'loft_sail';
export const WINGDING_SAIL_LOFT = {
  deckY: LOFT_Y,
  sail: v3(-41.04, LOFT_Y + 1.18, -27.98),
  sailHalf: v3(.07, 1.16, 1.08),
  lift: 3.52,
  cleat: v3(-38.07, LOFT_Y, -27.82),
  cleatPrompt: v3(-38.07, LOFT_Y, -27.02),
  cuttingBed: v3(-36.42, LOFT_Y + .82, -25.33),
  dryingRack: v3(-38.52, LOFT_Y, -23.07),
  lip: v3(-42.25, LOFT_Y, -28.63),
  catchAim: v3(-48.75, 3.25, -35.18),
  footStart: v3(-33.77, 3.60, -28.62),
  footTurn: v3(-33.77, 5.24, -22.11),
  upperStart: v3(-34.76, 5.24, -21.16),
  upperEnd: v3(-39.25, LOFT_Y, -21.16),
} as const;

const catchX = [-52.5, -51.2, -48.5, -45.6, -42.5, -39.2];
const catchZ = [-40.0, -38.2, -35, -32, -30, -28.4, -26.8];
// The low canvas lies between stone shoulders. The east edge meets the service deck at 3.6.
const catchY = [
  [4.30, 4.10, 3.86, 3.69, 3.76, 3.82],
  [4.06, 3.65, 3.32, 3.24, 3.27, 3.57],
  [3.99, 3.47, 3.13, 3.10, 3.30, 3.62],
  [4.01, 3.45, 3.13, 3.19, 3.36, 3.60],
  [4.06, 3.44, 3.16, 3.20, 3.36, 3.60],
  [4.15, 3.61, 3.32, 3.32, 3.51, 3.60],
  [4.38, 4.15, 3.93, 3.91, 4.09, 4.18],
];

function makeCatch(): Collider {
  const bottom = 1.8;
  const t = createTerrain(bottom);
  const rows = catchY.map((row, zi) => row.map((y, xi) => v3(catchX[xi], y, catchZ[zi])));
  const low = (p: V3) => v3(p.x, bottom, p.z);
  for (let z = 1; z < rows.length; z++) {
    for (let x = 1; x < catchX.length; x++) {
      const a = rows[z - 1][x - 1], b = rows[z - 1][x];
      const c = rows[z][x], d = rows[z][x - 1];
      const mat = z === 1 || z === rows.length - 1 || x === 1 || x === catchX.length - 1 ? 'stone' : 'canvas';
      terrainFace(t, a, c, b, mat);
      terrainFace(t, a, d, c, mat);
    }
  }
  const last = rows[rows.length - 1];
  const rim = [...rows[0], ...rows.slice(1).map(row => row[row.length - 1]),
    ...last.slice(0, -1).reverse(), ...rows.slice(1, -1).reverse().map(row => row[0])];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    terrainFace(t, a, b, low(b), 'stone');
    terrainFace(t, a, low(b), low(a), 'stone');
  }
  const a = low(rows[0][0]), b = low(rows[0][catchX.length - 1]);
  const c = low(last[catchX.length - 1]), d = low(last[0]);
  terrainFace(t, a, b, c, 'stone');
  terrainFace(t, a, c, d, 'stone');
  return makeTerrain(ID + 'catch', t);
}

const installations = new WeakMap<Level, Collider[]>();
const loftPanels = new WeakMap<Level, Collider>();
export const wingdingSailPanel = (level: Level) => loftPanels.get(level);
export const wingdingRecoveryColliders = (level: Level): readonly Collider[] => installations.get(level) ?? [];
export const wingdingRecoveryOpen = (game: Game) => game.defeated.has('bat') && game.player.caps.has('glide');

export function appendWingdingRecovery(level: Level) {
  if (installations.has(level)) return;
  const b = new Builder();
  const floor = (name: string, x0: number, z0: number, x1: number, z1: number, top: number) => {
    b.floor(x0, z0, x1, z1, top, .48, 'wood').id = ID + name;
  };
  const ramp = (name: string, a: V3, z: V3, width: number, mat: string, depth: number) => {
    b.ramp(a.x, a.y, a.z, z.x, z.y, z.z, width, mat, depth).id = ID + name;
  };

  floor('work_deck', -39.43, -32.4, -32.36, -28.43, 3.6);
  floor('east_turn', -25.15, -32.82, -22.20, -28.70, 8.45);
  floor('upper_turn', -25.18, -39.50, -22.20, -37.16, 12);

  for (const [i, { a, b: z, width }] of runs.entries()) {
    ramp('flight_' + i, a, z, width, 'wood', .43);
  }
  for (const [i, [a, z]] of WINGDING_RECOVERY.handrailRuns.entries()) {
    ramp('rail_' + i, v3(a.x, a.y + .68, a.z), v3(z.x, z.y + .68, z.z), .14, 'iron', .52);
  }
  // Low curb returns an overrun to the canvas, below the successful glide and its updraft.
  b.box(-45.87, 4.42, -26.85, 6.61, .37, .12, 'iron', 0, ID + 'catch_stop');
  b.box(-52.43, 4.20, -33.40, .13, .37, 6.50, 'iron', 0, ID + 'catch_side');

  const { brake, tensioner } = WINGDING_RECOVERY;
  b.box(brake.x, brake.y + .40, brake.z, .60, .40, .32, 'iron', 0, ID + 'brake_stand');
  b.box(tensioner.x, tensioner.y + .38, tensioner.z, .24, .38, .64, 'iron', 0, ID + 'tension_stand');

  const loft = WINGDING_SAIL_LOFT;
  const { sail, sailHalf, cuttingBed, dryingRack, cleat } = loft;
  // The branch starts inside the old work deck. Two open grades turn on a
  // southern landing and reach the room without crossing the brake apron.
  ramp('loft_foot_grade', loft.footStart, loft.footTurn, 2.53, 'wood', .37);
  floor('loft_foot_turn', -35.06, -22.23, -32.49, -19.86, loft.footTurn.y);
  ramp('loft_upper_grade', loft.upperStart, loft.upperEnd, 2.47, 'wood', .37);
  floor('loft_threshold', -41.52, -22.50, loft.upperEnd.x, -19.91, LOFT_Y);
  floor('loft_floor', -41.22, -29.20, -35.42, -22.50, LOFT_Y);
  floor('loft_launch', -42.43, -29.14, -41.22, -26.82, LOFT_Y);
  for (const side of [-1, 1]) {
    const dx = side * 1.19;
    ramp('loft_foot_rail_' + side,
      v3(loft.footStart.x + dx, loft.footStart.y + .77, -28.25),
      v3(loft.footTurn.x + dx, loft.footTurn.y + .90, -22.11), .13, 'iron', .60);
    const dz = side * 1.16;
    ramp('loft_upper_rail_' + side,
      v3(loft.upperStart.x - .27, loft.upperStart.y + .88, loft.upperStart.z + dz),
      v3(loft.upperEnd.x + .17, loft.upperEnd.y + .78, loft.upperEnd.z + dz), .13, 'iron', .63);
  }
  b.box(-34, 5.65, -19.95, 1.07, .41, .08, 'iron', 0, ID + 'loft_turn_rail');
  b.box(-40.39, 7.53, -19.99, 1.04, .43, .09, 'iron', 0, ID + 'loft_threshold_rail');
  b.box(-38.3, 7.53, -29.10, 2.91, .43, .10, 'iron', 0, ID + 'loft_north_guard');
  b.box(-35.52, 7.53, -26.72, .10, .43, 2.37, 'iron', 0, ID + 'loft_east_guard');
  b.box(-36.66, 7.67, -22.62, 1.13, .57, .12, 'wood', 0, ID + 'loft_back');
  b.box(-41.06, 8.41, -24.75, .13, 1.31, 2.10, 'wood', 0, ID + 'loft_west_return_wall');
  b.box(-41.86, 7.47, -26.89, .51, .37, .09, 'iron', 0, ID + 'loft_launch_south_guard');
  b.box(-41.86, 7.47, -29.06, .51, .37, .09, 'iron', 0, ID + 'loft_launch_north_guard');

  // The roof shelters the canvas work but leaves the high launch bay open above.
  b.box(-38.25, 10.24, -24.14, 2.94, .16, 1.99, 'wood', 0, ID + 'loft_roof');
  for (const x of [-40.97, -35.63]) for (const z of [-25.94, -22.59]) {
    b.box(x, 7.05, z, .16, 3.04, .16, 'wood', 0, ID + 'loft_post_' + x + '_' + z);
  }
  for (const side of [-1, 1]) {
    b.box(sail.x, LOFT_Y + 2.98, sail.z + side * (sailHalf.z + .12), .16, 2.98, .095, 'iron', 0, ID + 'loft_hoist_post_' + side);
  }
  b.box(sail.x, LOFT_Y + 5.92, sail.z, .19, .12, sailHalf.z + .23, 'iron', 0, ID + 'loft_hoist_head');
  b.box(cuttingBed.x, cuttingBed.y - .41, cuttingBed.z, .56, .41, 1.04, 'wood', 0, ID + 'loft_cutting_bed');
  b.box(dryingRack.x, LOFT_Y + .68, dryingRack.z, .82, .68, .28, 'wood', 0, ID + 'loft_drying_rest');
  b.box(cleat.x, cleat.y + .36, cleat.z, .34, .36, .23, 'iron', 0, ID + 'loft_cleat');
  const panel = b.box(sail.x, sail.y, sail.z, sailHalf.x, sailHalf.y, sailHalf.z, 'canvas', 0, WINGDING_SAIL_PANEL);
  loftPanels.set(level, panel);

  const colliders = [makeCatch(), ...b.cols];
  for (const col of colliders) {
    col.on = false;
    col.hidden = true;
  }
  level.colliders.push(...colliders);
  installations.set(level, colliders);
}

export function syncWingdingRecovery(game: Game) {
  const colliders = installations.get(game.level);
  if (!colliders) return;
  const open = wingdingRecoveryOpen(game);
  if (colliders[0].on === open) return;
  for (const col of colliders) col.on = open;
  const panel = loftPanels.get(game.level);
  if (!open && panel) panel.c.y = WINGDING_SAIL_LOFT.sail.y;
}

/** Keep terrace music and fog on the recovery surfaces even where they run below the old zone. */
export function isOnWingdingRecovery(game: Game): boolean {
  const colliders = installations.get(game.level);
  if (!colliders?.[0].on) return false;
  const { pos, r } = game.player;
  const original = pos.x >= -52.6 && pos.x <= -22.1 && pos.z >= -40.1 && pos.z <= -26.6;
  const loft = pos.x >= -42.6 && pos.x <= -32.35 && pos.z >= -29.32 && pos.z <= -19.74;
  if (!original && !loft) return false;
  return surfaceBelow(colliders, pos.x, pos.y - r + .14, pos.z, 1.5) !== null;
}

type Consider = (pos: V3, range: number, text: string, kind: string, act: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

export function wingdingRecoveryInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  if (!installations.has(game.level) || !wingdingRecoveryOpen(game) || !game.player.grounded) return;
  const player = game.player;
  const { brake, brakePrompt, tensioner, tensionPrompt } = WINGDING_RECOVERY;
  const offer = (pos: V3, label: string, act: () => void) => {
    if (Math.abs(player.pos.y - player.r - pos.y) > .55 ||
      Math.hypot(player.pos.x - pos.x, player.pos.z - pos.z) > 1.50 ||
      !clearLine(player.pos, v3(pos.x, pos.y + .65, pos.z))) return;
    consider(pos, 1.52, label, 'lever', act);
  };

  const panel = loftPanels.get(game.level);
  if (panel) {
    const { cleat, cleatPrompt, lift, sail } = WINGDING_SAIL_LOFT;
    const raised = panel.c.y > sail.y;
    offer(cleatPrompt, raised ? 'Lower the sail to its stitching height' : 'Hoist the repaired sail to sight the catch', () => {
      panel.c.y = sail.y + (raised ? 0 : lift);
      game.sfx('lever', cleat.x, cleat.y, cleat.z);
      game.toast(raised ? 'Sail down. The repaired seams match the strips on the cutting bench.'
        : 'Sail up. Follow the brass line toward the middle of the old catch. Let go of Jump above the canvas.');
    });
  }

  const cleared = game.flags.has(WINGDING_BRAKE_CLEARED);
  const set = game.flags.has(WINGDING_PENNANTS_SET);
  offer(brakePrompt, cleared || set ? 'Inspect the freed brake' : 'Lift the fouled pennant brake', () => {
    if (cleared || set) {
      game.toast(set ? 'Brake clear. Both landing pennants are flying.' : 'Brake clear. Take the foot grade to the upper tension wheel.');
      return;
    }
    game.flags.add(WINGDING_BRAKE_CLEARED);
    game.sfx('lever', brake.x, brake.y, brake.z);
    game.toast('Brake lifted. Take up the slack at the upper turn.');
    game.save();
  });
  offer(tensionPrompt, set ? 'Read the pennant line' : 'Tension the landing pennants', () => {
    if (set) {
      game.toast('Pennants set. Keep left up the grade to Wing School.');
      return;
    }
    if (!cleared) {
      game.sfx('deny', tensioner.x, tensioner.y, tensioner.z);
      game.toast('Brake fouled. Follow the copper line down to the catch deck.');
      return;
    }
    game.flags.add(WINGDING_PENNANTS_SET);
    game.sfx('lever', tensioner.x, tensioner.y, tensioner.z);
    game.toast('Line taut. The bright pennants now mark the near catch from launch.');
    game.save();
  });
}
