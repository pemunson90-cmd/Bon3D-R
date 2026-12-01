// Scheduling only. Simulation owners execute returned steps at exactly 1/60 s.
export const MODES = Object.freeze(['uncapped', 'fixed60', 'fixed30', 'adaptive']);
const STEP_MS = 1000 / 60;
const EPSILON = 1e-6;

export function adaptiveRefreshTarget(refreshHz = 60) {
  const hz = Number.isFinite(refreshHz) ? Math.min(240, Math.max(30, refreshHz)) : 60;
  return hz / Math.ceil(hz / 60);
}

export class FrameScheduler {
  constructor({ mode = 'adaptive', refreshHz = 60, maxSteps = 5, maxDeltaMs = 100 } = {}) {
    this.refreshHz = Math.min(240, Math.max(30, Number(refreshHz) || 60));
    this.maxSteps = Math.min(12, Math.max(1, Math.floor(maxSteps)));
    this.maxDeltaMs = Math.max(STEP_MS, Number(maxDeltaMs) || 100);
    this.visible = true;
    this.adaptiveHz = adaptiveRefreshTarget(this.refreshHz);
    this.mode = MODES.includes(mode) ? mode : 'adaptive';
    this.reset();
  }

  get targetHz() {
    return this.mode === 'uncapped' ? this.refreshHz : this.mode === 'fixed60' ? 60 : this.mode === 'fixed30' ? 30 : this.adaptiveHz;
  }

  setMode(mode) {
    if (!MODES.includes(mode)) throw new RangeError(`Unknown timing mode: ${mode}`);
    if (this.mode !== mode) { this.mode = mode; this.nextRenderMs = null; }
  }

  setTargetHz(hz) {
    if (!Number.isFinite(hz) || hz < 10 || hz > 240) throw new RangeError('Target must be 10..240 Hz.');
    if (Math.abs(hz - this.adaptiveHz) > EPSILON) { this.adaptiveHz = hz; this.nextRenderMs = null; }
  }

  reset(nowMs) {
    this.lastMs = Number.isFinite(nowMs) ? nowMs : null;
    this.nextRenderMs = null;
    this.accumulatorMs = 0;
    this.simTick = 0;
    this.totalDroppedMs = 0;
    this.totalHiddenMs = 0;
    this.totalBoundaryDiscardMs = 0;
    this.clockResets = 0;
    this.lastRenderMs = null;
  }

  setVisible(visible, nowMs) {
    if (this.visible === Boolean(visible)) return;
    const elapsed = Number.isFinite(nowMs) && this.lastMs !== null ? Math.max(0, nowMs - this.lastMs) : 0;
    if (this.visible) this.totalBoundaryDiscardMs += this.accumulatorMs + elapsed;
    else this.totalHiddenMs += elapsed;
    this.visible = Boolean(visible);
    // Hidden time is deliberately not converted into simulation debt on resume.
    this.accumulatorMs = 0;
    this.nextRenderMs = null;
    this.lastRenderMs = null;
    this.lastMs = Number.isFinite(nowMs) ? nowMs : null;
  }

  advance(nowMs) {
    if (!Number.isFinite(nowMs)) throw new TypeError('Frame timestamp must be finite.');
    let rawDeltaMs = this.lastMs === null ? 0 : nowMs - this.lastMs;
    this.lastMs = nowMs;
    if (rawDeltaMs < 0) {
      rawDeltaMs = 0;
      this.totalBoundaryDiscardMs += this.accumulatorMs;
      this.accumulatorMs = 0;
      this.nextRenderMs = null;
      this.lastRenderMs = null;
      this.clockResets++;
    }
    const base = { dt: 1 / 60, rawDeltaMs, targetHz: this.targetHz };
    if (!this.visible) {
      this.totalHiddenMs += rawDeltaMs;
      return { ...base, steps: 0, alpha: 0, render: false, droppedMs: 0, simTick: this.simTick, renderIntervalMs: null };
    }
    let droppedMs = Math.max(0, rawDeltaMs - this.maxDeltaMs);
    this.accumulatorMs += Math.min(rawDeltaMs, this.maxDeltaMs);
    const due = Math.floor((this.accumulatorMs + EPSILON) / STEP_MS);
    const steps = Math.min(this.maxSteps, due);
    this.accumulatorMs -= steps * STEP_MS;
    if (due > steps) {
      // Drop whole excess ticks, preserving the fractional interpolation phase.
      const excess = (due - steps) * STEP_MS;
      this.accumulatorMs -= excess;
      droppedMs += excess;
    }
    this.accumulatorMs = Math.max(0, this.accumulatorMs);
    this.simTick += steps;
    this.totalDroppedMs += droppedMs;
    const periodMs = 1000 / this.targetHz;
    const render = this.mode === 'uncapped' || this.nextRenderMs === null || nowMs + EPSILON >= this.nextRenderMs;
    let renderIntervalMs = null;
    if (render) {
      renderIntervalMs = this.lastRenderMs === null ? null : nowMs - this.lastRenderMs;
      this.lastRenderMs = nowMs;
      // Advance from the old deadline, not now. Nondivisor panels retain their
      // honest 1/2 refresh alternation instead of accumulating arbitrary drift.
      if (this.nextRenderMs === null) this.nextRenderMs = nowMs + periodMs;
      else this.nextRenderMs += (Math.floor((nowMs - this.nextRenderMs + EPSILON) / periodMs) + 1) * periodMs;
    }
    return { ...base, steps, alpha: Math.min(0.999999999, this.accumulatorMs / STEP_MS), render, droppedMs, simTick: this.simTick, renderIntervalMs };
  }
}
