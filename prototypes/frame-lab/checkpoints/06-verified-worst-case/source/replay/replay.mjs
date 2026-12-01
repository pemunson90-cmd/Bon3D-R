import { FrameScheduler, MODES } from '../core/scheduler.mjs';
import { QualityPolicy } from '../core/quality.mjs';

export const SCENARIOS = Object.freeze([
  { id: 'mixed', name: 'Town, effects, long task, return', description: 'A quiet opening, decorative burst, one 420 ms stall, background interval and recovery.' },
  { id: 'steady', name: 'Steady walkway', description: 'A light, stable scene for comparing 60/90/120 Hz cadence.' },
  { id: 'gpu', name: 'Fill pressure', description: 'Hypothetical GPU service rises; reduced pixel count should help.' },
  { id: 'cpu', name: 'CPU crowd', description: 'Hypothetical update and submission pressure; decoration reduction helps, resolution alone does not.' },
  { id: 'thermal', name: 'Power envelope squeeze', description: 'Synthetic service multiplier ramps up, then recovers. This is not thermal telemetry.' },
  { id: 'stall', name: 'Long task', description: 'One 420 ms callback gap; bounded catchup and explicit dropped time.' },
  { id: 'background', name: 'Background and resume', description: 'A hidden interval is suspended, without a catchup burst on return.' },
  { id: 'bursty', name: 'Bursty long tasks', description: 'Recurring 80, 120 and 220 ms callback gaps interrupt a moderately heavy scene.' },
  { id: 'oscillation', name: 'Alternating CPU and fill pressure', description: 'The dominant service pressure switches every 900 ms, faster than quality recovery.' },
  { id: 'overload', name: 'Sustained overload', description: 'Both hypothetical service costs exceed the small envelope. No timing policy promises to rescue this scene.' },
  { id: 'jitter', name: 'Irregular callback delivery', description: 'Seeded short and late callback intervals expose phase stability and proxy sensitivity.' },
]);

export function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function randomGenerator(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let x = state;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeTrace({ scenario = 'mixed', seed = 1337, refreshHz = 60, durationMs = 30000 } = {}) {
  if (!SCENARIOS.some(s => s.id === scenario)) throw new RangeError(`Unknown scenario: ${scenario}`);
  if (![60, 90, 120].includes(Number(refreshHz))) throw new RangeError('Replay panel must be 60, 90 or 120 Hz.');
  if (!Number.isFinite(Number(durationMs)) || durationMs < 1000 || durationMs > 180000) throw new RangeError('Replay duration must be 1000..180000 ms.');
  if (!Number.isFinite(Number(seed))) throw new TypeError('Replay seed must be finite.');
  seed = Number(seed) >>> 0; refreshHz = Number(refreshHz); durationMs = Number(durationMs);
  const random = randomGenerator(seed), frames = [];
  const period = 1000 / refreshHz;
  let nowMs = 0, stalled = false, nextBurstAt = 500, burstIndex = 0;
  while (nowMs <= durationMs + 1e-6) {
    const phase = nowMs / durationMs;
    const hidden = (scenario === 'background' || scenario === 'mixed') && phase >= 0.55 && phase < 0.65;
    let cpuBaseMs = 3.5, gpuBaseMs = 6.5, label = 'Walkway';
    if (scenario === 'gpu' || (scenario === 'mixed' && phase >= 0.18 && phase < 0.4)) {
      gpuBaseMs = 35; label = 'Fill pressure';
    }
    if (scenario === 'cpu' || (scenario === 'mixed' && phase >= 0.4 && phase < 0.55)) {
      cpuBaseMs = 26; gpuBaseMs = 11; label = 'CPU crowd';
    }
    if (scenario === 'thermal') {
      const multiplier = phase < 0.7 ? 1 + Math.max(0, phase - 0.1) * 6 : Math.max(1, 4.6 - (phase - 0.7) * 18);
      cpuBaseMs *= multiplier; gpuBaseMs *= multiplier; label = 'Synthetic service multiplier';
    }
    if (scenario === 'bursty') { cpuBaseMs = 13; gpuBaseMs = 19; label = 'Bursty long-task pressure'; }
    if (scenario === 'oscillation') {
      const cpuPhase = Math.floor(nowMs / 900) % 2 === 0;
      cpuBaseMs = cpuPhase ? 34 : 6; gpuBaseMs = cpuPhase ? 9 : 44;
      label = cpuPhase ? 'CPU pressure phase' : 'Fill pressure phase';
    }
    if (scenario === 'overload') { cpuBaseMs = 90; gpuBaseMs = 120; label = 'Sustained overload'; }
    if (scenario === 'jitter') { cpuBaseMs = 8; gpuBaseMs = 13; label = 'Irregular callback delivery'; }
    if (hidden) label = 'Hidden';
    const noise = 0.96 + random() * 0.08;
    frames.push({ nowMs: Math.min(nowMs, durationMs), hidden, cpuBaseMs: cpuBaseMs * noise, gpuBaseMs: gpuBaseMs * noise, label });
    if (nowMs >= durationMs - 1e-6) break;
    let delta = hidden ? 250 : period;
    if ((scenario === 'stall' || scenario === 'mixed') && !stalled && phase >= 0.42) {
      delta += 420; stalled = true;
    }
    if (scenario === 'bursty' && nowMs >= nextBurstAt) {
      delta += [80, 120, 220][burstIndex++ % 3]; nextBurstAt += 1200;
    }
    if (scenario === 'jitter') delta *= 0.55 + random() * 1.25;
    nowMs = Math.min(durationMs, nowMs + delta);
  }
  const trace = { version: 1, source: 'Seeded synthetic callback and service-cost trace', scenario, seed, refreshHz, durationMs, frames };
  trace.hash = hashText(JSON.stringify(trace));
  return trace;
}

export function percentile(values, fraction) {
  if (!values.length) return 0;
  const ordered = values.slice().sort((a, b) => a - b);
  return ordered[Math.max(0, Math.min(ordered.length - 1, Math.ceil(ordered.length * fraction) - 1))];
}

const mean = values => values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : 0;
const round = value => Math.round(value * 1000) / 1000;

// A small fixed-tick integrity probe, not a copy of the game simulation. Input is
// keyed to tick number, never to render count, quality level or callback arrival.
export function probeTick(state, tick, seed) {
  const input = (Math.imul(tick + 1, 1103515245) + seed) >>> 0;
  return Math.imul((state ^ input ^ tick) >>> 0, 16777619) >>> 0;
}

export function canonicalChecksum(ticks, seed = 1337) {
  let state = (2166136261 ^ (seed >>> 0)) >>> 0;
  for (let tick = 0; tick < ticks; tick++) state = probeTick(state, tick, seed);
  return state.toString(16).padStart(8, '0');
}

export function runReplay(trace, { mode = 'adaptive', profile = 'balanced' } = {}) {
  if (!trace?.frames?.length) throw new TypeError('Replay requires a nonempty callback trace.');
  if (!MODES.includes(mode)) throw new RangeError(`Unknown mode: ${mode}`);
  const scheduler = new FrameScheduler({ mode, refreshHz: trace.refreshHz });
  const policy = new QualityPolicy({ mode, profile, refreshHz: trace.refreshHz });
  const intervals = [], service = [], cpuSamples = [], gpuSamples = [], resolution = [], timeline = [], changes = [];
  let checksum = (2166136261 ^ trace.seed) >>> 0;
  let probeTicks = 0, frames = 0, modeledOverBudget = 0, activeMs = 0, hiddenMs = 0, skipped = 0;
  let workMs = 0, previousMs = null, previousHidden = false, previousLevel = policy.level, maxSteps = 0;
  for (const event of trace.frames) {
    const visibilityChanged = previousMs !== null && previousHidden !== event.hidden;
    if (previousMs !== null) {
      const delta = Math.max(0, event.nowMs - previousMs);
      if (previousHidden) hiddenMs += delta; else activeMs += delta;
    }
    previousMs = event.nowMs; previousHidden = event.hidden;
    if (visibilityChanged) policy.suspend();
    scheduler.setVisible(!event.hidden, event.nowMs);
    const quality = policy.snapshot();
    scheduler.setTargetHz(quality.targetHz);
    const plan = scheduler.advance(event.nowMs);
    maxSteps = Math.max(maxSteps, plan.steps);
    for (let i = 0; i < plan.steps; i++) checksum = probeTick(checksum, probeTicks++, trace.seed);
    if (!plan.render) { if (!event.hidden) skipped++; continue; }
    // Hypothetical throughput model, shared by all policies. A draw's mandatory
    // CPU floor survives quality cuts; GPU fill follows backing-pixel area.
    const cpuMs = 1.1 + event.cpuBaseMs * (0.35 + 0.65 * quality.density);
    const gpuMs = 1.2 + event.gpuBaseMs * (0.2 + 0.8 * quality.scale ** 2);
    const serviceMs = Math.max(cpuMs, gpuMs);
    const budgetMs = 1000 / quality.targetHz;
    const overBudget = serviceMs > budgetMs;
    if (overBudget) modeledOverBudget++;
    if (plan.renderIntervalMs !== null) intervals.push(plan.renderIntervalMs);
    service.push(serviceMs); cpuSamples.push(cpuMs); gpuSamples.push(gpuMs); resolution.push(quality.scale ** 2);
    workMs += cpuMs + gpuMs; frames++;
    timeline.push({
      nowMs: round(event.nowMs), label: event.label, level: quality.level,
      scale: quality.scale, density: quality.density, targetHz: quality.targetHz,
      intervalMs: plan.renderIntervalMs === null ? null : round(plan.renderIntervalMs),
      cpuMs: round(cpuMs), gpuMs: round(gpuMs), serviceMs: round(serviceMs),
      overBudget, steps: plan.steps, alpha: round(plan.alpha), droppedMs: round(plan.droppedMs), simTick: plan.simTick,
    });
    const next = policy.observe({ nowMs: event.nowMs, cpuMs, gpuMs, callbackMs: plan.rawDeltaMs });
    if (next.level !== previousLevel) {
      changes.push({ nowMs: round(event.nowMs), from: previousLevel, to: next.level, reason: next.reason });
      previousLevel = next.level;
    }
  }
  const simulatedChecksum = checksum.toString(16).padStart(8, '0');
  const canonical = canonicalChecksum(probeTicks, trace.seed);
  const measuredSpan = intervals.reduce((sum, value) => sum + value, 0);
  const scheduledHz = round(intervals.length * 1000 / Math.max(1, measuredSpan));
  const histogram = {};
  for (const interval of intervals) {
    const key = (Math.round(interval * trace.refreshHz / 1000) || 1) + ' refreshes';
    histogram[key] = (histogram[key] ?? 0) + 1;
  }
  return {
    mode, profile, traceHash: trace.hash, evidence: 'Synthetic model only; no measured device FPS, GPU duration or energy',
    summary: {
      callbacks: trace.frames.length, frames, skipped, activeMs: round(activeMs), hiddenMs: round(hiddenMs),
      // Cadence of planned draw calls, not scanout or achieved device throughput.
      presentedHz: scheduledHz, scheduledHz,
      p50IntervalMs: round(percentile(intervals, 0.5)), p95IntervalMs: round(percentile(intervals, 0.95)),
      p99IntervalMs: round(percentile(intervals, 0.99)), maxIntervalMs: round(Math.max(0, ...intervals)),
      p95ServiceMs: round(percentile(service, 0.95)), p95CpuMs: round(percentile(cpuSamples, 0.95)),
      p95GpuMs: round(percentile(gpuSamples, 0.95)), modeledOverBudget,
      modeledOverBudgetPercent: round(modeledOverBudget * 100 / Math.max(1, frames)),
      workProxyMs: round(workMs), meanPixelFraction: round(mean(resolution)),
      qualityChanges: changes.length, finalLevel: policy.level, droppedMs: round(scheduler.totalDroppedMs),
      boundaryDiscardMs: round(scheduler.totalBoundaryDiscardMs), remainderMs: round(scheduler.accumulatorMs),
      simTicks: probeTicks, checksum: simulatedChecksum, canonicalChecksum: canonical,
      canonicalMatch: simulatedChecksum === canonical, maxSteps, cadenceHistogram: histogram,
    },
    timeline, changes,
  };
}

export function comparePolicies(options = {}) {
  const trace = options.trace ?? makeTrace(options);
  const modes = options.modes ?? MODES;
  const results = modes.map(mode => runReplay(trace, { mode, profile: options.profile ?? 'balanced' }));
  const tickCounts = new Set(results.map(result => result.summary.simTicks));
  const hashes = new Set(results.map(result => result.summary.checksum));
  const deterministic = tickCounts.size === 1 && hashes.size === 1 && results.every(result => result.summary.canonicalMatch);
  return {
    format: 'bon3dr-frame-lab-comparison-v1', trace, results, deterministic,
    integrity: { equalTickCounts: tickCounts.size === 1, equalChecksums: hashes.size === 1, canonicalMatch: results.every(r => r.summary.canonicalMatch) },
    caveats: [
      'Every policy receives identical exogenous callbacks; cost estimates do not reschedule the trace.',
      'Service cost, overloaded frames and work proxy are hypothetical model outputs, not device measurements.',
      'Checksum covers a scheduling probe, not game state or save compatibility.',
      '60 Hz rendering on a 90 Hz panel necessarily alternates refresh intervals; adaptive uses 45 Hz.',
      'Hidden time is suspended and long-task debt is bounded and reported.',
    ],
  };
}

export function comparisonCSV(report) {
  const fields = ['mode', 'frames', 'scheduledHz', 'p95IntervalMs', 'p99IntervalMs', 'maxIntervalMs', 'p95ServiceMs', 'modeledOverBudgetPercent', 'workProxyMs', 'meanPixelFraction', 'qualityChanges', 'hiddenMs', 'droppedMs', 'boundaryDiscardMs', 'simTicks', 'checksum'];
  return [fields.join(','), ...report.results.map(result => fields.map(field => field === 'mode' ? result.mode : result.summary[field]).join(','))].join('\n') + '\n';
}
