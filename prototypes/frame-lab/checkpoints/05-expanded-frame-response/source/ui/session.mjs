import { FrameScheduler } from '../core/scheduler.mjs';
import { QualityPolicy } from '../core/quality.mjs';

export const percentile = (values, fraction) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];
};

// Pure interaction/session boundary. The DOM and actual graphics driver stay outside.
export class LiveSession {
  constructor(options = {}) {
    this.options = { mode: 'adaptive', profile: 'balanced', refreshHz: 60, ...options };
    this.paused = false; this.visible = true;
    this.reset();
  }
  reset(nowMs) {
    this.scheduler = new FrameScheduler(this.options);
    this.policy = new QualityPolicy(this.options);
    this.scheduler.reset(nowMs);
    this.scheduler.setVisible(this.visible && !this.paused, nowMs);
    this.samples = []; this.stallMs = 0; this.renderCount = 0;
    this.inputs = []; this.inputSequence = 0; this.response = { sequence: 0, value: 0 };
    this.epoch = null; this.quality = this.policy.snapshot();
  }
  configure(options, nowMs) {
    this.options = { ...this.options, ...options };
    this.reset(nowMs);
  }
  setPaused(paused, nowMs) {
    if (paused && !this.paused) this.suspendInputs();
    if (this.paused !== Boolean(paused)) this.quality = this.policy.suspend();
    this.paused = Boolean(paused);
    this.scheduler.setVisible(this.visible && !this.paused, nowMs);
  }
  setVisible(visible, nowMs) {
    if (!visible && this.visible) this.suspendInputs();
    if (this.visible !== Boolean(visible)) this.quality = this.policy.suspend();
    this.visible = Boolean(visible);
    this.scheduler.setVisible(this.visible && !this.paused, nowMs);
  }
  injectStall(ms = 80) { this.stallMs = Math.min(100, Math.max(0, Number(ms) || 0)); }
  suspendInputs() {
    for (const input of this.inputs) if (input.status === 'queued' || input.status === 'applied') input.status = 'suspended';
    const last = this.inputs.findLast(input => input.status === 'submitted');
    this.response = last ? { sequence: last.sequence, value: last.value } : { sequence: 0, value: 0 };
  }
  pulse(nowMs, value = this.inputSequence % 2 ? -1 : 1) {
    if (this.paused || !this.visible || !Number.isFinite(nowMs)) return null;
    const input = { sequence: ++this.inputSequence, value: Math.max(-1, Math.min(1, value)), inputMs: nowMs, appliedMs: null, submittedMs: null, status: 'queued' };
    this.inputs.push(input);
    if (this.inputs.length > 256) this.inputs.shift();
    return { ...input };
  }
  frame(nowMs) {
    if (!this.visible || this.paused) return null;
    if (this.epoch === null) this.epoch = nowMs;
    this.scheduler.setTargetHz(this.quality.targetHz);
    const frame = this.scheduler.advance(nowMs);
    if (frame.steps > 0) {
      const pending = this.inputs.filter(input => input.status === 'queued' && input.inputMs <= nowMs);
      if (pending.length) {
        for (const input of this.inputs) if (input.status === 'applied') input.status = 'coalesced-before-submit';
        for (const input of pending.slice(0, -1)) input.status = 'coalesced-before-tick';
        const latest = pending.at(-1); latest.appliedMs = nowMs; latest.status = 'applied';
        this.response = { sequence: latest.sequence, value: latest.value };
      }
    }
    const sample = { nowMs, callbackMs: frame.rawDeltaMs, intervalMs: frame.renderIntervalMs, cpuMs: null, level: this.quality.level, render: frame.render, droppedMs: frame.droppedMs, targetMs: 1000 / this.quality.targetHz, responseSequence: this.response.sequence };
    this.samples.push(sample);
    if (this.samples.length > 3600) this.samples.shift();
    const stallMs = frame.render ? this.stallMs : 0;
    if (frame.render) this.stallMs = 0;
    return { ...frame, sample, stallMs, quality: this.quality, response: { ...this.response }, warmingUp: nowMs - this.epoch < 2000 };
  }
  complete(frame, cpuMs, submitEndMs = frame?.sample.nowMs + cpuMs) {
    if (!frame?.render) return;
    frame.sample.cpuMs = Math.max(0, cpuMs); this.renderCount++;
    const applied = this.inputs.find(input => input.sequence === frame.response.sequence && input.status === 'applied');
    if (applied) { applied.submittedMs = Math.max(applied.appliedMs, submitEndMs); applied.status = 'submitted'; }
    // Shader initialization should be visible in charts, but cannot select a tier.
    if (!frame.warmingUp) {
      this.quality = this.policy.observe({ nowMs: frame.sample.nowMs, cpuMs, gpuMs: null, callbackMs: frame.rawDeltaMs });
    }
  }
  summary() {
    const callback = this.samples.map(s => s.callbackMs).filter(n => n > 0);
    const intervals = this.samples.filter(s => s.render).map(s => s.intervalMs).filter(n => n > 0);
    const costs = this.samples.map(s => s.cpuMs).filter(n => n !== null);
    const submitted = this.inputs.filter(input => input.status === 'submitted');
    const inputDelays = submitted.map(input => input.submittedMs - input.inputMs);
    const average = values => values.length ? values.reduce((a,b) => a+b, 0) / values.length : null;
    return {
      renderedHz: intervals.length ? 1000 / average(intervals) : null,
      callbackHz: callback.length ? 1000 / average(callback) : null,
      p95IntervalMs: percentile(intervals, .95), cpuMs: average(costs),
      p99IntervalMs: percentile(intervals, .99), maxIntervalMs: intervals.length ? Math.max(...intervals) : null,
      lateFrames: this.samples.filter(s => s.render && s.intervalMs > s.targetMs * 1.5).length,
      inputCount: this.inputSequence, submittedInputs: submitted.length,
      lastInputSubmitMs: inputDelays.at(-1) ?? null, p95InputSubmitMs: percentile(inputDelays, .95),
      coalescedInputs: this.inputs.filter(input => input.status.startsWith('coalesced')).length,
      suspendedInputs: this.inputs.filter(input => input.status === 'suspended').length,
      simTicks: this.scheduler.simTick, droppedMs: this.scheduler.totalDroppedMs,
      totalRenders: this.renderCount, boundaryDiscardMs: this.scheduler.totalBoundaryDiscardMs, paused: this.paused, visible: this.visible,
      quality: this.quality, options: { ...this.options }, sampleCount: this.samples.length,
    };
  }
  receipt() {
    return { schema: 'bon3dr-frame-lab-live/2', measurement: 'Browser CPU clock, handler arrival, fixed-tick application and render submission only. No physical input, GPU execution or scanout timing.', summary: this.summary(), samples: this.samples.map(s => ({ ...s })), inputs: this.inputs.map(input => ({ ...input })) };
  }
}
