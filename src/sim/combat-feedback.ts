import type { AimKind, ThrustAim } from './combat';

export type CombatResult = 'hit' | 'blocked' | 'missed' | 'interrupted';
export type CombatMove = 'poke' | 'backhand' | 'heel_drop' | 'ram' | 'heart';
export type CombatViewStatus = 'off' | 'tracking' | 'blocked';

export interface CombatFeedbackSource {
  readonly time: number;
  readonly player?: { thrustHit: ReadonlySet<string> };
  emit(event: { t: 'combat-result'; id: CombatResult; a?: number }): void;
}

interface Attempt {
  move: CombatMove;
  contact: 'hit' | 'blocked' | null;
}
interface Feedback {
  attempt?: Attempt;
  outcome?: { result: CombatResult; move?: CombatMove; until: number };
  aim?: { kind: AimKind; until: number };
}
const feedback = new WeakMap<CombatFeedbackSource, Feedback>();
const cueDuration: Record<CombatResult, number> = { hit: .54, blocked: .62, missed: .42, interrupted: .58 };

export function strikeInProgress(strike: { thrustT: number; heelDescentT?: number; heelImpactT?: number }): boolean {
  return strike.thrustT > 0 || (strike.heelDescentT ?? 0) > 0 || (strike.heelImpactT ?? 0) > 0;
}

function get(source: CombatFeedbackSource): Feedback {
  let info = feedback.get(source);
  if (!info) { info = {}; feedback.set(source, info); }
  return info;
}

export function resetCombatFeedback(source: CombatFeedbackSource) {
  feedback.delete(source);
}

/** An aim cue describes a correction actually accepted by the launch, never a predicted hit. */
export function noteCombatAim(source: CombatFeedbackSource, aim: ThrustAim | undefined) {
  const kind = aim?.target.kind;
  get(source).aim = aim && kind && Math.abs(aim.correction) >= Math.PI / 180
    ? { kind, until: source.time + .34 } : undefined;
}

export function beginCombatAttempt(source: CombatFeedbackSource, move: CombatMove) {
  const info = get(source);
  info.attempt = { move, contact: null };
  info.outcome = undefined;
  if (move !== 'poke') info.aim = undefined;
}

function publish(source: CombatFeedbackSource, info: Feedback, result: CombatResult, move?: CombatMove, strength?: number) {
  info.outcome = { result, move, until: source.time + cueDuration[result] };
  source.emit({ t: 'combat-result', id: result, a: strength });
}

/** Report resolved contact, once per launched strike. A clean hit supersedes a guard in a multi-contact sweep. */
export function noteCombatContact(source: CombatFeedbackSource, result: 'hit' | 'blocked', move: CombatMove, strength?: number) {
  const info = get(source);
  const attempt = info.attempt;
  if (attempt?.move === move) {
    if (attempt.contact === 'hit' || attempt.contact === result) return;
    attempt.contact = result;
  } else if (info.outcome?.move === move && info.outcome.result === result && info.outcome.until > source.time + cueDuration[result] - .14) {
    return;   // Ram and other contacts without a strike timer can resolve together.
  }
  publish(source, info, result, move, strength);
}

/** Close only a real launched attempt. Losing a queued button press isn't an attack result. */
export function finishCombatAttempt(source: CombatFeedbackSource, interrupted = false) {
  const info = feedback.get(source);
  if (!info?.attempt) return;
  const attempt = info.attempt;
  info.attempt = undefined;
  if (attempt.contact) return;
  // The finale receiver already sounds and rumbles when it stamps this exact, successful Poke.
  if (attempt.move === 'poke' && source.player?.thrustHit.has('gb_final_clasp')) {
    info.outcome = { result: 'hit', move: attempt.move, until: source.time + cueDuration.hit };
  } else publish(source, info, interrupted ? 'interrupted' : 'missed', attempt.move);
}

export function readCombatFeedback(source: CombatFeedbackSource) {
  const info = feedback.get(source);
  return {
    result: info?.outcome && source.time < info.outcome.until ? info.outcome.result : undefined,
    move: info?.outcome && source.time < info.outcome.until ? info.outcome.move : undefined,
    aim: info?.aim && source.time < info.aim.until ? info.aim.kind : undefined,
  };
}

export function isCombatResult(value: string | undefined): value is CombatResult {
  return value === 'hit' || value === 'blocked' || value === 'missed' || value === 'interrupted';
}
