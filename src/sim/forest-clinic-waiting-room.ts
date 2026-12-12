import type { Game } from './game';
import type { Builder, Level } from './level';
import { approach, v3, type V3 } from './math';
import { AC_PHIPPS_AIR, AC_PHIPPS_WALK } from './forest-society';

const FLOOR = 4;
export const FOREST_CLINIC = {
  patient: v3(323.99, FLOOR, -224.92),
  pedal: v3(325.08, FLOOR, -223.47),
  talk: v3(325.30, FLOOR, -225.17),
  waitingGuest: v3(331.02, FLOOR, -227.71),
  bench: v3(331.02, FLOOR, -227.78),
} as const;
type State = { amount: number; target: number };
const installed = new WeakMap<Level, State>();
export const hasForestClinicWaitingRoom = (level: Level) => installed.has(level);
type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;

export function forestClinicZone(p: V3): 'ac_grove' | null {
  return p.x >= 321.3 && p.x < 338 && p.z >= -229.4 && p.z <= -213.1
    && p.y >= 1.7 && p.y <= 10 ? 'ac_grove' : null;
}

export function appendForestClinicWaitingRoom(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const prefix = 'ac_clinic_waiting_';
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, top: number, depth: number, mat: string) =>
    b.floor(x0, z0, x1, z1, top, depth, mat).id = prefix + id;
  const box = (id: string, p: V3, hx: number, hy: number, hz: number, mat: string) =>
    b.box(p.x, p.y, p.z, hx, hy, hz, mat, 0, prefix + id);
  const grade = (id: string, a: V3, z: V3, width: number, mat: string, depth: number) =>
    b.ramp(a.x, a.y, a.z, z.x, z.y, z.z, width, mat, depth).id = prefix + id;

  // The nursery deck at y4 remains the working clinic route. The two rooms
  // extend it to the west, outside the crop, actors and branch/draft volumes.
  floor('approach', 333.94, -229.04, 337.30, -226.01, 4.015, .65, 'dirt');
  floor('waiting', 327.76, -229.02, 333.98, -220.09, FLOOR, .85, 'plank');
  floor('exam', 321.53, -229.02, 327.80, -219.08, FLOOR, .85, 'plank');
  grade('exam_recovery', v3(324.88, FLOOR, -219.15), v3(324.88, 2.85, -215.25), 2.94, 'wood', .43);
  floor('recovery_turn', 323.40, -215.37, 326.44, -213.42, 2.85, .48, 'wood');
  grade('landing_grade', v3(326.32, 2.85, -214.36), v3(334.38, 4.015, -214.36), 1.86, 'dirt', .47);

  box('waiting_north', v3(330.78, 5.54, -228.88), 3.08, 1.54, .11, 'wood');
  box('exam_north', v3(324.65, 5.54, -228.88), 3.08, 1.54, .11, 'wood');
  box('exam_west', v3(321.66, 5.4, -224.02), .12, 1.40, 4.86, 'wood');
  box('waiting_front', v3(330.88, 5.12, -220.21), 3.04, 1.12, .12, 'wood');
  box('screen_north', v3(327.79, 5.39, -227.34), .11, 1.39, 1.55, 'plank');
  box('screen_south', v3(327.79, 5.39, -221.44), .11, 1.39, 1.38, 'plank');
  box('exam_exit_west', v3(322.48, 4.57, -219.20), .71, .57, .12, 'wood');
  box('exam_exit_east', v3(327.05, 4.57, -219.20), .69, .57, .12, 'wood');
  floor('exam_canopy', 321.40, -229.13, 327.70, -219.13, 7.19, .31, 'plank');
  floor('waiting_canopy', 327.70, -229.15, 333.65, -220.14, 7.45, .28, 'wood');
  for (const x of [329.08, 333.52]) box('waiting_post_' + x, v3(x, 5.64, -220.44), .13, 1.64, .15, 'wood');
  grade('return_rail', v3(326.33, 3.43, -215.3), v3(326.33, 4.58, -219.12), .19, 'wood', .57);
  grade('return_outer_rail', v3(323.45, 3.43, -215.30), v3(323.45, 4.58, -219.12), .19, 'wood', .57);
  grade('entry_grade_south_rail', v3(326.34, 3.37, -213.48), v3(334.18, 4.52, -213.48), .17, 'wood', .51);
  grade('entry_grade_north_rail', v3(326.56, 3.40, -215.25), v3(334.18, 4.52, -215.25), .17, 'wood', .51);

  const { patient, bench } = FOREST_CLINIC;
  box('root_rest', v3(patient.x, FLOOR + .51, patient.z), .94, .51, 1.01, 'wood').hidden = true;
  box('bench', v3(bench.x, FLOOR + .35, bench.z), 1.36, .35, .58, 'plank').hidden = true;
  b.prop('shopsign', 334.28, 6.30, -227.53, Math.PI / 2, .70, { text: 'CELIA / WAITING ROOM' });
  b.prop('shopsign', 327.94, 6.42, -224.41, Math.PI / 2, .59, { text: 'ROOT EXAM' });
  b.prop('shopsign', 333.89, 5.84, -214.32, Math.PI / 2, .59, { text: 'CLINIC / LOWER WALK' });
  installed.set(level, { amount: 0, target: 0 });
}

export function forestClinicWaitingRoomInteract(game: Game, consider: Consider, clearLine: (a: V3, b: V3) => boolean) {
  const state = installed.get(game.level);
  if (!state || !game.player.grounded) return;
  const p = game.player;
  const near = (at: V3, range: number) => Math.abs(p.pos.y - p.r - at.y) < .45
    && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < range
    && clearLine(v3(p.pos.x, p.pos.y + .12, p.pos.z), v3(at.x, at.y + .52, at.z));
  const { pedal, talk } = FOREST_CLINIC;
  if (near(talk, 1.43)) consider(talk, 1.43, 'Talk to the root patient', 'talk', () => {
    const branch = game.flags.has(AC_PHIPPS_AIR)
      ? 'She lifted the branch. You can hear the rain hit every leaf from this room now.'
      : game.flags.has(AC_PHIPPS_WALK)
        ? 'She set the branch down. The walkers shake water off their feet before they come in. Or they say they do.'
        : 'Her branch still stops shy of the old fork. I took the ordinary path below it.';
    game.say([{ who: 'Root patient', text: branch }, { who: 'Root patient', text: state.target > 0
      ? 'There. Both forks are taking my weight. Ease it down again so I can try the bend.'
      : 'One fork has been carrying the other. Work that tread so the padded rest takes the short side too.' }]);
  });
  if (near(pedal, 1.36) && state.amount === state.target) {
    const raise = state.target === 0;
    consider(pedal, 1.36, raise ? 'Raise the fork rest' : 'Lower the fork rest', 'lever', () => {
      state.target = raise ? 1 : 0;
      game.sfx('lever', pedal.x, pedal.y + .27, pedal.z);
      game.toast(raise ? 'The padded fork takes the weight of the shorter root.' : 'The rest settles. The patient can bend the root again.');
    });
  }
}

export function stepForestClinicWaitingRoom(game: Game, dt: number) {
  const state = installed.get(game.level);
  if (state) state.amount = approach(state.amount, state.target, dt * 1.85);
}

export function resetForestClinicWaitingRoom(game: Game) {
  const state = installed.get(game.level);
  if (state) state.amount = state.target = 0;
}

export function forestClinicRestAmount(game: Game): number {
  return installed.get(game.level)?.amount ?? 0;
}
