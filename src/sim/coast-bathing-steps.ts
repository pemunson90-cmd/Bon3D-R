import type { Line } from '../data/defs';
import type { DiveVolume } from './dive';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { approach, v3, type V3 } from './math';

export const COAST_BATHING_STEPS = {
  water: { id: 'ck_resort_bathing_steps', bottomY: -3.10, surfaceY: -1.50 },
  bounds: { west: 1180, east: 1201, south: 223.6, north: 244 },
  attendant: v3(1189.42, .075, 245.82),
  talk: v3(1189.42, .075, 247.02),
  rinse: v3(1193.28, .075, 245.42),
  pedal: v3(1193.28, .075, 246.55),
  sweepX: 1183.38, surfX: 1197.80,
  bathers: [v3(1188.17, -2.21, 228), v3(1200.03, -2.21, 231.48)],
} as const;

export const BATH_ATTENDANT_HEAD = v3(0, 1.19, .032);
const bathAttendantFocus = {
  face: v3(COAST_BATHING_STEPS.attendant.x + BATH_ATTENDANT_HEAD.x,
    COAST_BATHING_STEPS.attendant.y + BATH_ATTENDANT_HEAD.y,
    COAST_BATHING_STEPS.attendant.z + BATH_ATTENDANT_HEAD.z),
  yaw: 0,
};

function bathAttendantLine(workBeat: 'bath-paths' | 'bath-rinse', text: string): Line & {
  focus: typeof bathAttendantFocus; workBeat: typeof workBeat;
} {
  return { who: 'Bath attendant', text, focus: bathAttendantFocus, workBeat };
}

export const BATHING_STEPS_SEA_OPENING: Readonly<{ west: number; east: number; south: number; north: number }> = { west: 1179.43, east: 1201.57, south: 223.03, north: 244.05 };
const installs = new WeakMap<Level, { flow: number; target: number }>();
export const hasCoastBathingSteps = (level: Level) => installs.has(level);
type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;

export function coastBathingStepsVolumeAt(x: number, z: number): DiveVolume | null {
  const { bounds, water } = COAST_BATHING_STEPS;
  return x >= bounds.west && x <= bounds.east && z >= bounds.south && z <= bounds.north ? water : null;
}

export function withCoastBathingStepsDive(level: Level, baseline: (x: number, z: number) => DiveVolume | null | undefined) {
  return (x: number, z: number) => (hasCoastBathingSteps(level) ? coastBathingStepsVolumeAt(x, z) : null) ?? baseline(x, z);
}

export function appendCoastBathingSteps(level: Level, b: Builder) {
  if (hasCoastBathingSteps(level)) return;
  const { water, bounds, attendant, rinse, bathers } = COAST_BATHING_STEPS;
  const tag = (id: string) => 'ck_bathing_' + id;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, depth: number, mat: string) =>
    b.floor(x0, z0, x1, z1, y, depth, mat).id = tag(id);
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, tag(id));
  const grade = (id: string, x: number, a: readonly [number, number], end: readonly [number, number], width: number, mat: string) =>
    b.ramp(x, a[0], a[1], x, end[0], end[1], width, mat, .46).id = tag(id);
  const { west, east, south, north } = bounds;

  floor('boardwalk_extension', 1138.8, 247.97, 1201.48, 251.6, .048, .34, 'plank');
  floor('dry_overlook', west - .49, 244.02, east + .49, 248.13, .075, .53, 'stone');
  floor('pool_bottom', west, south, east, north, water.bottomY, .75, 'ck_tile');
  for (const [side, x] of [['west', west - .27], ['east', east + .27]] as const) {
    box('seawall_' + side, x, -1.39, (south + north) / 2, .27, 2.08, (north - south) / 2, 'stone');
  }
  box('wave_wall', (west + east) / 2, -1.39, south - .27, (east - west) / 2 + .54, 2.08, .27, 'stone');
  box('shore_divider', 1190.35, -1.04, north + .06, 4.65, 1.90, .29, 'stone');
  floor('shore_divider_cap', 1185.76, 243.85, 1194.94, 244.33, .91, .12, 'copper');

  // Broad west sweep retains a continuous stone grade clear of stairs.
  grade('stone_sweep', COAST_BATHING_STEPS.sweepX, [.075, 244.11], [water.bottomY, 233.85], 5.25, 'stone');
  // The other walk-out alternates broad pale landings and short bevelled risers.
  // Separate ramp strips use the exact tread heights, including the waterline.
  const treads = [
    [.075, 246.35], [.075, 244.10], [-.51, 242.87], [-.51, 242.12],
    [-1.16, 240.73], [-1.16, 239.55], [-1.88, 238.05], [-1.88, 236.78],
    [-2.51, 235.33], [-2.51, 234.08], [water.bottomY, 232.55],
  ] as const;
  for (let i = 1; i < treads.length; i++) {
    grade('surf_landing_' + i, COAST_BATHING_STEPS.surfX, treads[i - 1], treads[i], 5.45, i % 2 ? 'ck_tile' : 'stone');
  }
  for (const [i, guest] of bathers.entries()) {
    floor('soaking_bench_' + i, guest.x - .91, guest.z - .73, guest.x + .91, guest.z + .73,
      guest.y, .89, 'stone');
  }

  box('rinse_plinth', rinse.x, rinse.y + .36, rinse.z, .72, .36, .48, 'copper').hidden = true;
  b.cyl(attendant.x, attendant.y + 1.55, attendant.z, .43, 1.55, 'stone', tag('attendant')).hidden = true;
  b.prop('shopsign', 1185.20, 1.81, 247.62, 0, .72, { text: 'PUBLIC BATH / STONE SWEEP' });
  b.prop('shopsign', 1196.42, 1.78, 247.61, 0, .71, { text: 'SURF STEPS' });
  installs.set(level, { flow: 0, target: 0 });
}

export function coastBathingStepsInteract(game: Game, consider: Consider, clearLine: (a: V3, b: V3) => boolean) {
  const state = installs.get(game.level), p = game.player;
  if (!state || !p.grounded) return;
  const offer = (at: V3, range: number, label: string, kind: string, act: () => void) => {
    if (Math.abs(p.pos.y - p.r - at.y) > .41 || Math.hypot(p.pos.x - at.x, p.pos.z - at.z) > range) return;
    if (!clearLine(v3(p.pos.x, p.pos.y + .18, p.pos.z), v3(at.x, at.y + .51, at.z))) return;
    consider(at, range, label, kind, act);
  };
  const { talk, pedal } = COAST_BATHING_STEPS;
  offer(talk, 1.16, 'Talk to the bath attendant', 'talk', () => game.say([
    bathAttendantLine('bath-paths', 'The stone sweep is one long slope. The pale surf landings give you places to stop on the way out.'),
    bathAttendantLine('bath-rinse', 'If you picked up sand, turn the rinse on at the copper bowl. It runs into the drain, not into the bath.'),
  ]));
  if (state.flow === state.target) {
    const on = state.target === 0;
    offer(pedal, 1.22, on ? 'Open the foot rinse' : 'Close the foot rinse', 'lever', () => {
      state.target = on ? 1 : 0;
      game.sfx('lever', pedal.x, pedal.y, pedal.z);
      game.toast(on ? 'Fresh water runs over the rinse grate.' : 'The rinse is off. The grate drains dry.');
    });
  }
}

export function stepCoastBathingSteps(game: Game, dt: number) {
  const state = installs.get(game.level);
  if (state) state.flow = approach(state.flow, state.target, dt * 2.3);
}

export function resetCoastBathingSteps(game: Game) {
  const state = installs.get(game.level);
  if (state) state.flow = state.target = 0;
}

export function coastBathingRinseFlow(game: Game) {
  return installs.get(game.level)?.flow ?? 0;
}
