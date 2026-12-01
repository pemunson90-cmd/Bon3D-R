import { Player, emptyInput, type SimInput } from '../../src/sim/player';
import { CLASSIC, COURSES, courseById, type Course, type Gate } from './routes';
export { COURSES, courseById, type Course } from './routes';

export const BUILD = 'Ghost Lab 0.2.0';
export const COURSE = CLASSIC.id;
export const HZ = 60;
export const DT = 1 / HZ;
export const LIMIT = HZ * 180;
export const SPAWN = CLASSIC.spawn, GATES = CLASSIC.gates, COLLIDERS = CLASSIC.colliders;

export interface Pose { x: number; y: number; z: number; yaw: number; form: 'torso' | 'upright'; roll: number; gliding: boolean; charge: number }
export const poseOf = (p: Player): Pose => ({ ...p.pos, yaw: p.yaw, form: p.form, roll: p.rollPhase, gliding: p.gliding, charge: p.charge });
export type Frame = [number, number, number];
export interface SplitReference { ticks: number; splits: number[]; finished: boolean; label: string }
export interface Attempt { course: string; version: 1; frames: Frame[]; poses: Pose[]; splits: number[]; ticks: number; finished: boolean; reason: string; reference?: SplitReference | null }
export type Mode = 'ready' | 'countdown' | 'running' | 'paused' | 'finished' | 'replay';
export function pack(i: SimInput): Frame { return [i.mx, i.mz, (i.jump ? 1 : 0) | (i.jumpHeld ? 2 : 0) | (i.charge ? 8 : 0) | (i.form ? 64 : 0)]; }
export function unpack(f: Frame): SimInput { return { ...emptyInput(), mx: f[0], mz: f[1], jump: !!(f[2] & 1), jumpHeld: !!(f[2] & 2), charge: !!(f[2] & 8), form: !!(f[2] & 64) }; }
export function freshPlayer(course: Course = CLASSIC): Player {
  const p = new Player();
  p.caps = new Set(['roll', 'bounce', 'charge', 'legs', 'airjump', 'glide']);
  p.teleport(course.spawn.x, course.spawn.y, course.spawn.z, Math.PI);
  p.step(DT, emptyInput(), course.colliders, () => {});
  return p;
}
export function motor(p: Player, i: SimInput, course: Course = CLASSIC) {
  if (i.form) p.setForm(p.form === 'torso' ? 'upright' : 'torso', course.colliders);
  p.step(DT, i, course.colliders, () => {});
}
// Swept horizontal capture prevents a fast rev skipping a ring. Height still matters.
export function hitGate(a: Pose, b: Pose, g: Gate): boolean {
  const dx = b.x - a.x, dz = b.z - a.z;
  const d2 = dx * dx + dz * dz;
  const t = d2 ? Math.max(0, Math.min(1, ((g.x - a.x) * dx + (g.z - a.z) * dz) / d2)) : 0;
  const y = a.y + (b.y - a.y) * t;
  return Math.hypot(a.x + dx * t - g.x, a.z + dz * t - g.z) <= g.r && y >= -0.1 && y <= 3.8;
}
export const timeText = (ticks: number): string => {
  const cs = Math.floor(ticks * 100 / HZ + 1e-7);
  return `${Math.floor(cs / 6000)}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};
export function deltaText(ticks: number) { return `${ticks < 0 ? '-' : '+'}${(Math.abs(ticks) / HZ).toFixed(2)}s`; }
export function describeDelta(ticks: number, sector = false) {
  if (!ticks) return sector ? 'Same sector time' : 'Level with ghost';
  return `${(Math.abs(ticks) / HZ).toFixed(2)}s ${sector ? (ticks < 0 ? 'quicker' : 'slower') : (ticks < 0 ? 'ahead' : 'behind')}`;
}
export function splitComparison(splits: number[], reference: SplitReference | null | undefined, index: number) {
  const tick = splits[index], rival = reference?.splits[index];
  const sector = tick === undefined ? null : tick - (splits[index - 1] ?? 0);
  if (tick === undefined || rival === undefined) return { sector, cumulativeDelta: null, sectorDelta: null };
  return { sector, cumulativeDelta: tick - rival, sectorDelta: sector! - (rival - (reference!.splits[index - 1] ?? 0)) };
}

interface CourseRecords { best: Attempt | null; last: Attempt | null; history: Attempt[] }

export class Trial {
  course: Course;
  player: Player;
  private records = new Map<string, CourseRecords>();
  constructor(courseId = COURSE) { this.course = courseById(courseId); this.player = freshPlayer(this.course); this.poses = [poseOf(this.player)]; }
  private get record(): CourseRecords {
    if (!this.records.has(this.course.id)) this.records.set(this.course.id, { best: null, last: null, history: [] });
    return this.records.get(this.course.id)!;
  }
  get best() { return this.record.best; }
  set best(a: Attempt | null) { this.record.best = a; }
  get last() { return this.record.last; }
  set last(a: Attempt | null) { this.record.last = a; }
  get history() { return this.record.history; }
  mode: Mode = 'ready';
  resumeMode: 'running' | 'countdown' = 'running';
  countdown = 180;
  ticks = 0;
  nextGate = 0;
  frames: Frame[] = [];
  poses: Pose[] = [];
  splits: number[] = [];
  result: Attempt | null = null;
  newBest = false;
  ghostChoice: 'best' | 'last' | 'off' = 'best';
  raceGhost: Attempt | null = null;
  rivalLabel = 'Selected ghost';
  replay: Attempt | null = null;
  replayTick = 0;
  replayPlaying = false;
  replaySpeed = 1;
  notice = 'Choose a circuit. Your only rival is you.';

  get ghost(): Attempt | null { return this.ghostChoice === 'best' ? this.best : this.ghostChoice === 'last' ? this.last : null; }
  setCourse(id: string) {
    if (['running', 'paused', 'countdown'].includes(this.mode)) return false;
    const next = courseById(id); this.course = next; this.reset(false); this.ghostChoice = 'best';
    this.notice = `${next.name}: ${next.gates.length} rings. Personal bests stay separate by course.`; return true;
  }
  start(reference: Attempt | null = this.ghost, label = this.ghostChoice === 'best' ? 'Personal best' : 'Last attempt') {
    if (this.mode === 'running' || this.mode === 'paused' || this.mode === 'countdown') this.abandon();
    this.player = freshPlayer(this.course); this.ticks = 0; this.nextGate = 0;
    this.frames = []; this.poses = [poseOf(this.player)]; this.splits = [];
    this.result = null; this.newBest = false; this.countdown = 180; this.replay = null;
    this.raceGhost = reference?.course === this.course.id ? reference : null; this.rivalLabel = label; this.mode = 'countdown';
    this.notice = 'Get ready. Timer starts at GO.';
  }
  pause() {
    if (this.mode === 'running' || this.mode === 'countdown') { this.resumeMode = this.mode; this.mode = 'paused'; }
    else if (this.mode === 'paused') this.mode = this.resumeMode;
    else if (this.mode === 'replay') this.replayPlaying = !this.replayPlaying;
  }
  snapshot(finished: boolean, reason: string): Attempt {
    return { version: 1, course: this.course.id, frames: this.frames.slice(), poses: this.poses.slice(), splits: this.splits.slice(), ticks: this.ticks, finished, reason, reference: this.reference() };
  }
  reference(): SplitReference | null { return this.raceGhost ? { ticks: this.raceGhost.ticks, splits: this.raceGhost.splits.slice(), finished: this.raceGhost.finished, label: this.rivalLabel } : null; }
  private storeAttempt(a: Attempt) {
    this.last = a; this.history.unshift(a); this.history.length = Math.min(6, this.history.length);
    this.newBest = a.finished && (!this.best || a.ticks < this.best.ticks);
    if (this.newBest) this.best = a;
  }
  abandon(reason = 'Reset'): Attempt | null {
    if (this.ticks && !this.result && this.mode !== 'replay') { const a = this.snapshot(false, reason); this.storeAttempt(a); this.result = a; return a; }
    return null;
  }
  retry() {
    const previous = this.mode === 'replay' ? this.replay : this.abandon('Retry') ?? this.result ?? this.last;
    this.ghostChoice = previous ? 'last' : this.ghostChoice;
    this.start(previous ?? this.ghost, 'Prior attempt');
    this.notice = previous ? `Retry against your ${previous.finished ? 'completed' : 'partial'} prior attempt. Same route, fresh clock.` : 'Get ready. Your first lap sets the reference.';
  }
  reset(carryGhost = true) {
    this.abandon(); this.player = freshPlayer(this.course); this.mode = 'ready';
    this.ticks = 0; this.nextGate = 0; this.frames = []; this.poses = [poseOf(this.player)]; this.splits = [];
    this.result = null; this.replay = null; this.raceGhost = null; this.countdown = 180; this.newBest = false;
    if (carryGhost && this.last) this.ghostChoice = 'last';
    this.notice = this.last && carryGhost ? 'Reset. Your prior attempt is selected as the next ghost. Start or retry when ready.' : 'Ready for another lap. Course records stay with you this session.';
  }
  private finish(valid: boolean, reason: string) {
    this.result = this.snapshot(valid, reason); this.storeAttempt(this.result); this.mode = 'finished';
    this.notice = valid ? (this.newBest ? 'Personal best. A tough act to follow.' : 'Lap complete. Your ghost is ready.') : reason;
  }
  step(input: SimInput) {
    if (this.mode === 'countdown') { if (--this.countdown <= 0) { this.mode = 'running'; this.notice = 'GO! Follow the gold ring.'; } return; }
    if (this.mode === 'replay') {
      if (this.replayPlaying && this.replay) { this.replayTick = Math.min(this.replay.ticks, this.replayTick + this.replaySpeed); if (this.replayTick >= this.replay.ticks) this.replayPlaying = false; }
      return;
    }
    if (this.mode !== 'running') return;
    const frame = pack(input), prev = poseOf(this.player);
    motor(this.player, unpack(frame), this.course); this.frames.push(frame); this.ticks++;
    const now = poseOf(this.player); this.poses.push(now);
    if (this.player.pos.y < -5 || Math.abs(now.x) > this.course.bounds.x + 3 || Math.abs(now.z) > this.course.bounds.z + 3) { this.finish(false, 'Off course. Reset and try again.'); return; }
    if (hitGate(prev, now, this.course.gates[this.nextGate])) {
      this.splits.push(this.ticks); this.nextGate++;
      this.notice = this.nextGate < this.course.gates.length ? `Ring ${this.nextGate} cleared. Next: ${this.course.gates[this.nextGate].name}.` : 'Finished';
      if (this.nextGate === this.course.gates.length) { this.finish(true, 'Finished'); return; }
    }
    if (this.ticks >= LIMIT) this.finish(false, 'Three-minute limit reached. Reset for another lap.');
  }
  watch(a: Attempt) {
    if (a.course !== this.course.id && !this.setCourse(a.course)) throw new Error('Finish or reset before watching another course.');
    this.abandon(); this.replay = a; this.replayTick = 0; this.replayPlaying = true; this.replaySpeed = 1;
    this.mode = 'replay'; this.notice = a.finished ? 'Watching a completed lap. Scrub to study a corner.' : 'Watching an incomplete attempt. This is not a scored lap.';
  }
  seek(tick: number) { if (this.replay) { this.replayTick = Math.max(0, Math.min(this.replay.ticks, Math.round(tick))); this.replayPlaying = false; } }
  displayPose(): Pose { return this.mode === 'replay' && this.replay ? this.replay.poses[Math.floor(this.replayTick)] : poseOf(this.player); }
  ghostPose(): Pose | null { const a = this.mode === 'ready' ? this.ghost : this.raceGhost; return a && this.ticks <= a.ticks && this.mode !== 'replay' ? a.poses[this.ticks] : null; }
}

// Imported files contain inputs only. Scores and trajectory are reconstructed, never trusted.
export function exportTape(a: Attempt): string { return JSON.stringify({ version: 1, course: a.course, hz: HZ, frames: a.frames }); }
export function importTape(text: string): Attempt {
  if (text.length > 1_000_000) throw new Error('Tape is too large (1 MB limit).');
  const data = JSON.parse(text);
  if (data?.version !== 1 || !COURSES.some(c => c.id === data.course) || data.hz !== HZ || !Array.isArray(data.frames) || !data.frames.length || data.frames.length > LIMIT) throw new Error('Incompatible course, clock or tape length.');
  const t = new Trial(data.course); t.start(); for (let n = 0; n < 180; n++) t.step(emptyInput());
  for (const f of data.frames) {
    if (!Array.isArray(f) || f.length !== 3 || !f.every(Number.isFinite) || Math.abs(f[0]) > 1 || Math.abs(f[1]) > 1 || !Number.isInteger(f[2]) || f[2] < 0 || f[2] > 75 || (f[2] & ~75) !== 0) throw new Error('Invalid movement frame.');
    if (t.mode !== 'running') throw new Error('Tape has frames after its terminal state.');
    t.step(unpack(f as Frame));
  }
  return t.result ?? t.snapshot(false, 'Imported partial attempt');
}

// Preserve every elapsed tick during ordinary frames. A long interruption explicitly pauses.
export class FixedClock {
  remainder = 0;
  advance(seconds: number, trial: Trial, input: () => SimInput): number {
    if (!Number.isFinite(seconds) || seconds < 0) return 0;
    if (seconds > 0.5) { if (trial.mode === 'running' || trial.mode === 'countdown') { trial.pause(); trial.notice = 'Paused after an interruption. Resume when ready.'; } this.remainder = 0; return 0; }
    if (trial.mode === 'paused' || trial.mode === 'ready' || trial.mode === 'finished') { this.remainder = 0; return 0; }
    this.remainder += seconds; let steps = 0;
    while (this.remainder + 1e-10 >= DT) { trial.step(input()); this.remainder -= DT; steps++; }
    this.remainder = Math.max(0, this.remainder); return steps;
  }
}
