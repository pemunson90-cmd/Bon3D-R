import { surfaceBelow, type Collider } from './colliders';
import { AC_CROP, AC_NURSERY_WATER } from './forest-society';
import type { Game } from './game';
import type { Builder, Level, UpdraftDef } from './level';
import { approach, lerp, v3, type V3 } from './math';

const ID = 'ac_spore_house_';
const DRY_FLOOR = 4.045;
const LOFT = 8.38;
const TURN = 6.18;

export const SPORE_HOUSE = {
  floor: DRY_FLOOR,
  loft: LOFT,
  crop: AC_CROP,
  stepUp: { from: v3(358.58, DRY_FLOOR, -226.26), to: v3(350.43, TURN, -226.26), width: 2.20 },
  stepHigh: { from: v3(350.43, TURN, -229.04), to: v3(358.59, LOFT, -229.04), width: 2.20 },
  rack: { center: v3(361.21, 5.50, -229.42), size: v3(2.42, .41, 2.75) },
  bench: { center: v3(368.55, 4.438, -227.85), size: v3(2.42, .786, 2.20) },
  screen: { center: v3(368.66, 6.08, -227.77), size: v3(1.81, 1.58, .118), closed: .05, open: 1.54 },
  wheel: v3(367.16, 4.97, -227.20),
  handle: v3(366.23, DRY_FLOOR, -227.18),
  sight: v3(365.67, LOFT, -232.20),
  catch: v3(365.72, DRY_FLOOR, -232.34),
} as const;

type SporeHouse = { screen: Collider; opening: number; target: number; draft: UpdraftDef };
const installed = new WeakMap<Level, SporeHouse>();
export const hasForestSporeHouse = (level: Level) => installed.has(level);
const H = SPORE_HOUSE;

function poseScreen(state: SporeHouse) {
  const yaw = lerp(H.screen.closed, H.screen.open, state.opening);
  const { screen } = state;
  screen.yaw = yaw;
  screen.cy = Math.cos(yaw);
  screen.sy = Math.sin(yaw);
  return yaw;
}

export function appendForestSporeHouse(level: Level, b: Builder) {
  if (hasForestSporeHouse(level)) return;
  const draft = level.updrafts.find(lift => lift.id === 'ac_clinic_draft');
  if (!draft || !level.colliders.some(col => col.id === 'ac_bend')) return;
  // Recheck the three shared foot seams if the nursery bank is moved.
  for (const p of [H.catch, H.stepUp.from, v3(369.30, DRY_FLOOR, -230.85)]) {
    const y = surfaceBelow(level.colliders, p.x, p.y + .06, p.z, .55);
    if (y === null || Math.abs(y - DRY_FLOOR) > .18) return;
  }

  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, depth: number, mat: string) =>
    b.floor(x0, z0, x1, z1, y, depth, mat).id = ID + id;
  const box = (id: string, p: V3, hx: number, hy: number, hz: number, mat: string, yaw = 0) =>
    b.box(p.x, p.y, p.z, hx, hy, hz, mat, yaw, ID + id);
  const solid = (id: string, c: V3, s: V3, mat: string) => box(id, c, s.x / 2, s.y / 2, s.z / 2, mat);
  const grade = (id: string, from: V3, to: V3, width: number, mat: string, depth: number) =>
    b.ramp(from.x, from.y, from.z, to.x, to.y, to.z, width, mat, depth).id = ID + id;

  floor('work_floor', 358.38, -231.04, 370.40, -225.14, DRY_FLOOR, .50, 'plank');
  floor('nursery_forecourt', 359.11, -233.12, 369.95, -230.99, DRY_FLOOR, .45, 'dirt');
  floor('landing', 358.32, -231.13, 370.45, -225.10, LOFT, .50, 'plank');
  floor('crop_lookout', 362.41, -233.48, 369.05, -230.95, LOFT, .47, 'wood');
  floor('west_turn', 349.37, -230.21, 350.90, -225.08, TURN, .54, 'plank');
  floor('turn_widening', 350.40, -228.06, 351.05, -227.21, TURN, .54, 'plank');
  grade('walking_stair_low', H.stepUp.from, H.stepUp.to, H.stepUp.width, 'plank', .42);
  grade('walking_stair_high', H.stepHigh.from, H.stepHigh.to, H.stepHigh.width, 'plank', .43);
  for (const [i, flight] of [H.stepUp, H.stepHigh].entries()) {
    const a = v3(flight.from.x, flight.from.y + .76, flight.from.z + (i ? -1.07 : 1.07));
    const to = v3(flight.to.x, flight.to.y + .76, flight.to.z + (i ? -1.07 : 1.07));
    grade('outside_stair_rail_' + i, a, to, .12, 'wood', .76);
  }
  box('west_turn_guard', v3(349.48, TURN + .44, -227.65), .10, .44, 2.54, 'wood');

  // Lower north wall is open at the ordinary aisle and the three-basket rack.
  box('north_west_jamb', v3(358.64, 5.98, -230.96), .17, 1.92, .13, 'wood');
  box('north_divider', v3(363.45, 5.73, -230.95), .54, 1.69, .13, 'wood');
  box('north_east_pier', v3(369.97, 5.95, -230.97), .27, 1.90, .13, 'wood');
  box('north_beam', v3(364.41, 7.38, -230.96), 5.99, .22, .16, 'wood');
  box('south_sill', v3(364.35, 4.74, -225.23), 5.95, .70, .14, 'wood');
  box('east_wall', v3(370.27, 5.83, -228.18), .12, 1.78, 2.69, 'wood');
  box('west_wall_short', v3(358.47, 5.48, -229.71), .13, 1.44, 1.14, 'wood');
  solid('drying_rack', H.rack.center, H.rack.size, 'wood');
  for (const x of [360.02, 362.40])
    box('rack_heel_' + x, v3(x, 4.68, -229.42), .14, .64, 1.28, 'wood');
  solid('handling_bench', H.bench.center, H.bench.size, 'plank');
  box('dry_stock_chest', v3(366.10, 4.418, -229.08), .315, .3625, .405, 'wood').hidden = true;
  box('wheel_stand', v3(H.wheel.x, 4.58, H.wheel.z), .19, .54, .19, 'wood');

  // At y 8.38 the north lip is an open Wing landing. The roof stays behind it.
  floor('weather_cap', 358.22, -229.21, 365.24, -224.96, 11.31, .34, 'wood');
  for (const [i, [x, z]] of [[358.51, -228.98], [365.05, -228.99], [358.51, -225.31], [365.05, -225.31]].entries())
    box('loft_column_' + i, v3(x, 9.78, z), .13, 1.4, .13, 'wood');
  box('upper_south_guard', v3(364.38, LOFT + .43, -225.22), 5.90, .43, .10, 'wood');
  box('upper_east_guard', v3(370.32, LOFT + .43, -228.12), .10, .43, 2.92, 'wood');
  box('upper_north_left', v3(360.32, LOFT + .43, -231.05), 1.93, .43, .10, 'wood');
  box('upper_north_right', v3(369.78, LOFT + .43, -231.05), .63, .43, .10, 'wood');
  for (const x of [362.53, 368.94])
    box('lookout_cheek_' + x, v3(x, LOFT + .43, -232.27), .11, .43, 1.18, 'wood');
  const screen = box('working_screen', H.screen.center, H.screen.size.x / 2, H.screen.size.y / 2,
    H.screen.size.z / 2, 'wood', H.screen.closed);
  screen.hidden = true;
  installed.set(level, { screen, opening: 0, target: 0, draft });

  for (const [x, y, z, yaw, text] of [
    [365.99, 7.06, -231.13, Math.PI, 'CELIA / DRYING HOUSE'],
    [361.17, 5.74, -230.92, Math.PI, 'LOW RACK / FOLD'],
    [353.6, 5.04, -225.02, 0, 'VIEWING WALK'],
    [365.72, LOFT + .52, -233.28, Math.PI, 'CROP / LOW BANK'],
  ] as const) b.prop('shopsign', x, y, z, yaw, .62, { text });
}

export function resetForestSporeHouse(game: Game) {
  const state = installed.get(game.level);
  if (!state) return;
  state.opening = state.target = 0;
  poseScreen(state);
}

export function stepForestSporeHouse(game: Game, dt: number) {
  const state = installed.get(game.level);
  if (!state || state.opening === state.target) return;
  // The working panel swings only above its deep bench. Hold if someone jumps into the tray bay.
  const p = game.player, d = Math.max(H.screen.size.x, H.screen.size.z) / 2 + p.r + .05;
  const headY = p.form === 'upright' ? p.headY() : p.pos.y;
  if (Math.hypot(p.pos.x - H.screen.center.x, p.pos.z - H.screen.center.z) < d
      && headY + p.r > H.screen.center.y - H.screen.size.y / 2
      && p.pos.y - p.r < H.screen.center.y + H.screen.size.y / 2) return;
  state.opening = approach(state.opening, state.target, dt * 1.55);
  poseScreen(state);
}

export function forestSporeHousePose(game: Game) {
  const state = installed.get(game.level);
  if (!state) return;
  const wet = game.flags.has(AC_NURSERY_WATER);
  const { draft } = state;
  const movingAir = wet && (!draft.needFlag || game.flags.has(draft.needFlag)) && draft.r > 0 && draft.height > 0;
  return { wet, movingAir, opening: state.opening, yaw: state.screen.yaw };
}

type Consider = (p: V3, range: number, label: string, kind: string, act: () => void) => void;
export function forestSporeHouseInteract(game: Game, consider: Consider, clear: (a: V3, b: V3) => boolean) {
  const state = installed.get(game.level), p = game.player;
  if (!state || !p.grounded) return;
  const offer = (at: V3, range: number, label: string, kind: string, act: () => void) => {
    if (Math.abs(p.pos.y - p.r - at.y) < .47 && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < range
        && clear(p.pos, v3(at.x, at.y + .60, at.z))) consider(at, range, label, kind, act);
  };
  offer(H.handle, 1.15, state.target ? 'Turn the drying screen across the light' : 'Turn the drying screen edge-on',
    'lever', () => {
      if (state.opening !== state.target) return;
      state.target = 1 - state.target;
      game.sfx('lever', H.wheel.x, H.wheel.y, H.wheel.z);
      game.toast(state.target ? 'The screen turns aside. The tray has a clear draft.'
        : 'The screen turns across the window. Light shows through the mesh.');
    });
  offer(H.sight, 1.24, 'Look over Celia’s crop', 'read', () => game.say([
    { who: 'Drying house', text: game.flags.has(AC_NURSERY_WATER)
      ? 'The watered crop lifts the Wing out over the bed. Steer here to land on the open platform, or take the stairs for the same view.'
      : 'Dry stalks do not lift a Wing. The intake and the outlet must feed the original crop before the air moves.' },
    { who: 'Drying house', text: 'The open lip drops to the broad nursery bank. In the lower hollow, the dirt ramp brings you back to Celia.' },
  ]));
}
