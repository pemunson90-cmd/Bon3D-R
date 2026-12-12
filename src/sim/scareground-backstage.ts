import type { Game } from './game';
import { Builder, type Level } from './level';
import { v3 } from './math';
import { SI_WORKS, type SiConsider } from './scareground-industrial';

export const SCAREGROUND_BACKSTAGE = {
  stage: { x0: 2581, x1: 2584.87, z0: 330.85, z1: 337.23, y: .55 },
  wing: { footX: 2578.03, z: 332.19, width: 2.54 },
  aisle: { x: 2582.77, footZ: 339.55, width: 2.78 },
  audience: [v3(2587, 0, 328.05), v3(2587, 0, 331), v3(2587, 0, 334), v3(2587, 0, 337.12)],
  cue: v3(2582.04, .55, 335.32),
  cueBox: v3(2581.31, .99, 335.32),
} as const;

const responseLength = 2.12;
type Response = { entered: boolean; remaining: number; cue: number };
const installed = new WeakMap<Level, Response>();
export const hasScaregroundBackstage = (level: Level) => installed.has(level);

export function appendScaregroundBackstage(level: Level) {
  if (installed.has(level)) return;
  const b = new Builder();
  const { stage, wing, aisle, audience, cueBox } = SCAREGROUND_BACKSTAGE;
  b.floor(stage.x0, stage.z0, stage.x1, stage.z1, stage.y, .55, 'plank').id = 'si_backstage_deck';
  b.ramp(wing.footX, 0, wing.z, stage.x0 + .06, stage.y, wing.z, wing.width, 'plank', .22).id = 'si_backstage_wings';
  b.ramp(aisle.x, 0, aisle.footZ, aisle.x, stage.y, stage.z1 - .055, aisle.width, 'plank', .22).id = 'si_backstage_aisle';

  // The west flats stop south of the worker and open fully beside the wing ramp.
  b.box(2577.45, 1.31, 330.63, .13, 1.31, 3.27, 'plank', 0, 'si_backstage_outer_flat');
  b.box(2580.54, 1.18, 330.09, .13, 1.18, .56, 'plank', 0, 'si_backstage_wing_mask');
  b.box(2580.85, 1.43, 335.58, .15, 1.43, 1.39, 'plank', 0, 'si_backstage_prompt_flat');
  b.box(cueBox.x, cueBox.y, cueBox.z, .29, .44, .42, 'iron', 0, 'si_backstage_cue_box');
  // The two seats at z331 and 334 retain their existing hidden collision.
  for (const seat of [audience[0], audience[3]]) {
    b.box(seat.x, .50, seat.z, 1.10, .50, .65, 'metal', 0, 'si_backstage_seat_' + seat.z).hidden = true;
  }
  // None of these boards adds a door or an interaction target.
  b.prop('shopsign', 2578.47, 2.36, 327.17, Math.PI, .63, { text: 'WINGS' });
  b.prop('shopsign', 2582.75, 2.06, 339.89, Math.PI, .70, { text: 'PUBLIC AISLE' });
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
  installed.set(level, { entered: false, remaining: 0, cue: 0 });
}

function onStage(game: Game) {
  const { stage } = SCAREGROUND_BACKSTAGE;
  const p = game.player;
  return p.grounded && Math.abs(p.pos.y - p.r - stage.y) <= .24
    && p.pos.x >= stage.x0 + .43 && p.pos.x <= stage.x1 - .35
    && p.pos.z >= stage.z0 + .40 && p.pos.z <= stage.z1 - .39;
}

export function stepScaregroundBackstage(game: Game, dt: number) {
  const state = installed.get(game.level);
  if (!state) return;
  state.remaining = Math.max(0, state.remaining - dt);
  state.cue = Math.max(0, state.cue - dt);
  const visible = onStage(game);
  if (visible && !state.entered && state.remaining === 0 && game.flags.has(SI_WORKS)) {
    state.remaining = responseLength;
  }
  state.entered = visible;
}

export function scaregroundBackstageInteract(game: Game, consider: SiConsider) {
  const state = installed.get(game.level);
  if (!state || !onStage(game) || state.cue > 0 || state.remaining > 0) return;
  const { cue } = SCAREGROUND_BACKSTAGE;
  consider(cue, 1.55, 'Flip the stage cue', 'lever', () => {
    state.cue = .72;
    game.sfx('lever', cue.x, cue.y + .85, cue.z);
    if (game.flags.has(SI_WORKS)) state.remaining = responseLength;
    else game.toast('The cue is up. The seats are still facing the other way.');
  });
}

export function scaregroundBackstagePose(game: Game) {
  const state = installed.get(game.level);
  if (!state) return null;
  const facingStage = game.flags.has(SI_WORKS);
  return {
    facingStage,
    elapsed: facingStage && state.remaining > 0 ? responseLength - state.remaining : null,
    cue: Math.min(1, state.cue * 4),
  };
}

export function resetScaregroundBackstage(game: Game) {
  const state = installed.get(game.level);
  if (state) Object.assign(state, { entered: false, remaining: 0, cue: 0 });
}
