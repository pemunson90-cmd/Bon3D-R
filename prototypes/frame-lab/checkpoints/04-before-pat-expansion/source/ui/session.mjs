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
    this.epoch = null; this.quality = this.policy.snapshot();
  }
  configure(options, nowMs) {
    this.options = { ...this.options, ...options };
    this.reset(nowMs);
  }
  setPaused(paused, nowMs) {
    if (this.paused !== Boolean(paused)) this.quality = this.policy.suspend();
    this.paused = Boolean(paused);
    this.scheduler.setVisible(this.visible && !this.paused, nowMs);
  }
  setVisible(visible, nowMs) {
    if (this.visible !== Boolean(visible)) this.quality = this.policy.suspend();
    this.visible = Boolean(visible);
    this.scheduler.setVisible(this.visible && !this.paused, nowMs);
  }
  injectStall(ms = 80) { this.stallMs = Math.min(100, Math.max(0, Number(ms) || 0)); }
  frame(nowMs) {
    if (!this.visible || this.paused) return null;
    if (this.epoch === null) this.epoch = nowMs;
    this.scheduler.setTargetHz(this.quality.targetHz);
    const frame = this.scheduler.advance(nowMs);
    const sample = { nowMs, callbackMs: frame.rawDeltaMs, intervalMs: frame.renderIntervalMs, cpuMs: null, level: this.quality.level, render: frame.render, droppedMs: frame.droppedMs };
    this.samples.push(sample);
    if (this.samples.length > 720) this.samples.shift();
    const stallMs = frame.render ? this.stallMs : 0;
    if (frame.render) this.stallMs = 0;
    return { ...frame, sample, stallMs, quality: this.quality, warmingUp: nowMs - this.epoch < 2000 };
  }
  complete(frame, cpuMs) {
    if (!frame?.render) return;
    frame.sample.cpuMs = Math.max(0, cpuMs); this.renderCount++;
    // Shader initialization should be visible in charts, but cannot select a tier.
    if (!frame.warmingUp) {
      this.quality = this.policy.observe({ nowMs: frame.sample.nowMs, cpuMs, gpuMs: null, callbackMs: frame.rawDeltaMs });
    }
  }
  summary() {
    const callback = this.samples.map(s => s.callbackMs).filter(n => n > 0);
    const intervals = this.samples.filter(s => s.render).map(s => s.intervalMs).filter(n => n > 0);
    const costs = this.samples.map(s => s.cpuMs).filter(n => n !== null);
    const average = values => values.length ? values.reduce((a,b) => a+b, 0) / values.length : null;
    return {
      renderedHz: intervals.length ? 1000 / average(intervals) : null,
      callbackHz: callback.length ? 1000 / average(callback) : null,
      p95IntervalMs: percentile(intervals, .95), cpuMs: average(costs),
      simTicks: this.scheduler.simTick, droppedMs: this.scheduler.totalDroppedMs,
      totalRenders: this.renderCount, boundaryDiscardMs: this.scheduler.totalBoundaryDiscardMs, paused: this.paused, visible: this.visible,
      quality: this.quality, options: { ...this.options }, sampleCount: this.samples.length,
    };
  }
  receipt() {
    return { schema: 'bon3dr-frame-lab-live/1', measurement: 'Browser CPU clock and renderer submission only. No GPU execution or scanout timing.', summary: this.summary(), samples: this.samples.map(s => ({ ...s })) };
  }
}
