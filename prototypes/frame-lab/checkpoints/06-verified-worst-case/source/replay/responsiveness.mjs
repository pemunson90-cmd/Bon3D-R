import { FrameScheduler, MODES } from '../core/scheduler.mjs';
import { QualityPolicy, DEVICE_PROFILES } from '../core/quality.mjs';
import { makeTrace, hashText, probeTick, canonicalChecksum, percentile } from './replay.mjs';

const EPSILON = 1e-6;
const rounded = value => Math.round(value * 1000) / 1000;
const modeNames = { uncapped: 'Every callback', fixed60: 'Fixed 60', fixed30: 'Fixed 30', adaptive: 'Adaptive' };

/** A latest-value marker axis, not button edges, touch controls or game input. */
export function makeInputSchedule({ seed = 1337, durationMs = 30000 } = {}) {
  if (!Number.isFinite(seed) || !Number.isFinite(durationMs) || durationMs < 1000 || durationMs > 180000) throw new RangeError('Input schedule requires a finite seed and 1000..180000 ms duration.');
  let state = (seed >>> 0) ^ 0xa37f4921;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const events = [];
  let atMs = 37 + random() * 23;
  while (atMs < durationMs - 20) {
    const id = events.length;
    events.push({ id, atMs: rounded(atMs), value: id % 2 === 0 ? 1 : -1 });
    atMs += id % 16 >= 12 ? 8 + random() * 5 : 105 + random() * 70;
  }
  return { version: 1, kind: 'Timestamped alternating latest-value marker axis with brief input bursts', seed: seed >>> 0, durationMs, events, hash: hashText(JSON.stringify(events)) };
}

function visibilityTimeline(trace) {
  const transitions = [];
  let hidden = null, epoch = 0;
  for (const frame of trace.frames) {
    if (Boolean(frame.hidden) !== hidden) {
      hidden = Boolean(frame.hidden);
      transitions.push({ atMs: frame.nowMs, hidden, epoch: epoch++ });
    }
  }
  return atMs => {
    let low = 0, high = transitions.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (transitions[middle].atMs <= atMs + EPSILON) low = middle; else high = middle - 1;
    }
    return transitions[low] ?? { atMs: 0, hidden: false, epoch: 0 };
  };
}

function distribution(values) {
  if (!values.length) return { count: 0, p50: null, p95: null, max: null, mean: null };
  return {
    count: values.length, p50: rounded(percentile(values, 0.5)), p95: rounded(percentile(values, 0.95)),
    max: rounded(Math.max(...values)), mean: rounded(values.reduce((sum, value) => sum + value, 0) / values.length),
  };
}

function validateInputs(schedule, durationMs) {
  if (!Array.isArray(schedule?.events)) throw new TypeError('Input schedule must contain an events array.');
  if (schedule.events.length > 25000) throw new RangeError('Input schedule is limited to 25000 events.');
  let prior = -Infinity;
  const ids = new Set();
  for (const event of schedule.events) {
    if (!Number.isInteger(event.id) || event.id < 0 || ids.has(event.id) || !Number.isFinite(event.atMs) || event.atMs < 0 || event.atMs > durationMs || event.atMs < prior || !Number.isFinite(event.value)) throw new TypeError('Input events require unique nonnegative integer IDs, sorted in-range timestamps and finite values.');
    ids.add(event.id); prior = event.atMs;
  }
}

function validateTrace(trace) {
  if (!Array.isArray(trace?.frames) || trace.frames.length === 0 || trace.frames.length > 50000) throw new RangeError('Trace requires 1..50000 callback opportunities.');
  if (!Number.isFinite(trace.durationMs) || trace.durationMs < 1000 || trace.durationMs > 180000 || ![60, 90, 120].includes(trace.refreshHz) || !Number.isFinite(trace.seed)) throw new RangeError('Trace requires a finite seed, a 60/90/120 Hz panel and 1000..180000 ms duration.');
  let prior = -Infinity;
  for (const frame of trace.frames) {
    if (!Number.isFinite(frame.nowMs) || frame.nowMs < 0 || frame.nowMs > trace.durationMs || frame.nowMs <= prior || !Number.isFinite(frame.cpuBaseMs) || frame.cpuBaseMs < 0 || frame.cpuBaseMs > 1000 || !Number.isFinite(frame.gpuBaseMs) || frame.gpuBaseMs < 0 || frame.gpuBaseMs > 1000) throw new RangeError('Trace timestamps must increase within the duration; CPU/GPU service estimates must be finite and within 0..1000 ms.');
    prior = frame.nowMs;
  }
}

/**
 * Counterfactual CPU/GPU pipeline model. Callback opportunities and timestamped
 * input are exogenous; CPU blocking skips opportunities, unlike runReplay().
 * GPU service is serial and queue credit blocks the CPU at submission when full.
 */
export function runResponsiveness(trace, { mode = 'adaptive', profile = 'balanced', inputs, queueDepth = 2, id = mode, name = modeNames[mode] } = {}) {
  validateTrace(trace);
  if (!MODES.includes(mode)) throw new RangeError(`Unknown timing mode: ${mode}`);
  if (!DEVICE_PROFILES[profile]) throw new RangeError(`Unknown quality profile: ${profile}`);
  if (!Number.isInteger(queueDepth) || queueDepth < 1 || queueDepth > 3) throw new RangeError('GPU queue depth must be 1, 2 or 3.');
  const schedule = inputs ?? makeInputSchedule({ seed: trace.seed, durationMs: trace.durationMs });
  validateInputs(schedule, trace.durationMs);
  const inputHash = hashText(JSON.stringify(schedule.events));
  const visibilityAt = visibilityTimeline(trace);
  const records = schedule.events.map(event => ({
    ...event, hidden: visibilityAt(event.atMs).hidden,
    simulatedAtMs: null, submittedAtMs: null, estimatedVisibleAtMs: null,
    supersededAtMs: null, suspendedBeforeSimulation: false,
  }));
  const recordById = new Map(records.map(record => [record.id, record]));
  const scheduler = new FrameScheduler({ mode, refreshHz: trace.refreshHz });
  const policy = new QualityPolicy({ mode, profile, refreshHz: trace.refreshHz });
  const timeline = [], submissions = [], gpuQueue = [], changes = [];
  let inputCursor = 0, currentInput = null, cpuFreeMs = 0, gpuFreeMs = 0;
  let probeState = (2166136261 ^ trace.seed) >>> 0, simTicks = 0;
  let callbacks = 0, missedCallbacks = 0, maxQueueDepth = 0, previousHidden = null;
  let queueWaitTotalMs = 0, cpuBusyTotalMs = 0, previousLevel = policy.level;
  for (const opportunity of trace.frames) {
    const nowMs = opportunity.nowMs, hidden = Boolean(opportunity.hidden);
    if (hidden !== previousHidden) {
      scheduler.setVisible(!hidden, nowMs); policy.suspend();
      if (hidden) {
        // A visible input waiting when the page hides is cleared, not resurrected.
        while (inputCursor < records.length && records[inputCursor].atMs <= nowMs + EPSILON) {
          const record = records[inputCursor++];
          if (!record.hidden) record.suspendedBeforeSimulation = true;
        }
        currentInput = null;
      }
      previousHidden = hidden;
    }
    if (hidden) { scheduler.advance(nowMs); continue; }
    if (nowMs + EPSILON < cpuFreeMs) { missedCallbacks++; continue; }
    callbacks++;
    while (gpuQueue.length && gpuQueue[0].completeAtMs <= nowMs + EPSILON) gpuQueue.shift();
    const quality = policy.snapshot(); scheduler.setTargetHz(quality.targetHz);
    const plan = scheduler.advance(nowMs);
    const pollingMs = 0.15, perTickMs = 0.3;
    const simulationCpuMs = pollingMs + plan.steps * perTickMs;
    if (plan.steps > 0) {
      const inputSimulationAt = nowMs + pollingMs + perTickMs;
      while (inputCursor < records.length && records[inputCursor].atMs <= nowMs + EPSILON) {
        const record = records[inputCursor++];
        if (record.hidden || record.suspendedBeforeSimulation) continue;
        if (currentInput !== null) recordById.get(currentInput).supersededAtMs = inputSimulationAt;
        record.simulatedAtMs = inputSimulationAt; currentInput = record.id;
      }
    }
    for (let step = 0; step < plan.steps; step++) probeState = probeTick(probeState, simTicks++, trace.seed);
    let submitAtMs = null, completeAtMs = null, gpuMs = null, queueWaitMs = 0;
    const drawCpuMs = plan.render ? 1.1 + opportunity.cpuBaseMs * (0.35 + 0.65 * quality.density) : 0;
    cpuFreeMs = nowMs + simulationCpuMs + drawCpuMs;
    if (plan.render) {
      gpuMs = 1.2 + opportunity.gpuBaseMs * (0.2 + 0.8 * quality.scale ** 2);
      const firstCandidate = cpuFreeMs;
      while (gpuQueue.length && gpuQueue[0].completeAtMs <= cpuFreeMs + EPSILON) gpuQueue.shift();
      while (gpuQueue.length >= queueDepth) {
        cpuFreeMs = Math.max(cpuFreeMs, gpuQueue[0].completeAtMs);
        while (gpuQueue.length && gpuQueue[0].completeAtMs <= cpuFreeMs + EPSILON) gpuQueue.shift();
      }
      queueWaitMs = cpuFreeMs - firstCandidate; queueWaitTotalMs += queueWaitMs;
      submitAtMs = cpuFreeMs;
      completeAtMs = Math.max(submitAtMs, gpuFreeMs) + gpuMs; gpuFreeMs = completeAtMs;
      const job = { id: submissions.length, inputId: currentInput, submitAtMs, completeAtMs, epoch: visibilityAt(nowMs).epoch, estimatedDisplayAtMs: null };
      submissions.push(job); gpuQueue.push(job); maxQueueDepth = Math.max(maxQueueDepth, gpuQueue.length);
      if (currentInput !== null) {
        const record = recordById.get(currentInput);
        if (record.submittedAtMs === null) record.submittedAtMs = submitAtMs;
      }
      const next = policy.observe({ nowMs, cpuMs: cpuFreeMs - nowMs, gpuMs, callbackMs: plan.rawDeltaMs });
      if (next.level !== previousLevel) {
        changes.push({ nowMs: rounded(nowMs), from: previousLevel, to: next.level, reason: next.reason });
        previousLevel = next.level;
      }
    }
    cpuBusyTotalMs += cpuFreeMs - nowMs;
    timeline.push({
      nowMs: rounded(nowMs), simTick: plan.simTick, steps: plan.steps, render: plan.render,
      level: quality.level, scale: quality.scale, targetHz: quality.targetHz,
      cpuBusyMs: rounded(cpuFreeMs - nowMs), gpuMs: gpuMs === null ? null : rounded(gpuMs),
      queueWaitMs: rounded(queueWaitMs), queueDepth: gpuQueue.length, inputId: currentInput,
      submitAtMs: submitAtMs === null ? null : rounded(submitAtMs), completeAtMs: completeAtMs === null ? null : rounded(completeAtMs),
      droppedMs: rounded(plan.droppedMs),
    });
  }
  // Mailbox-style display: at each ideal physical refresh show the newest fully
  // completed frame. Intermediate completed frames may never become visible.
  const periodMs = 1000 / trace.refreshHz;
  const displayEndMs = Math.max(trace.durationMs, gpuFreeMs) + periodMs;
  let submissionCursor = 0, latestReady = null, lastDisplayedId = null, displayedFrames = 0;
  for (let displayTick = 0; displayTick * periodMs <= displayEndMs + EPSILON; displayTick++) {
    const atMs = displayTick * periodMs, visibility = visibilityAt(atMs);
    while (submissionCursor < submissions.length && submissions[submissionCursor].completeAtMs <= atMs + EPSILON) latestReady = submissions[submissionCursor++];
    if (visibility.hidden || !latestReady || latestReady.epoch !== visibility.epoch || latestReady.id === lastDisplayedId) continue;
    lastDisplayedId = latestReady.id; displayedFrames++; latestReady.estimatedDisplayAtMs = atMs;
    if (latestReady.inputId !== null) {
      const record = recordById.get(latestReady.inputId);
      if (record.estimatedVisibleAtMs === null) record.estimatedVisibleAtMs = atMs;
    }
  }
  for (const record of records) {
    record.status = record.hidden ? 'hidden' : record.suspendedBeforeSimulation ? 'suspended-before-simulation' : record.estimatedVisibleAtMs !== null ? 'estimated-visible' : record.submittedAtMs !== null ? 'submitted-not-visible' : record.simulatedAtMs !== null ? (record.supersededAtMs !== null ? 'coalesced-before-submit' : 'simulated-not-submitted') : 'unprocessed-at-window-end';
    record.inputToSimulationMs = record.simulatedAtMs === null ? null : rounded(record.simulatedAtMs - record.atMs);
    record.inputToSubmitMs = record.submittedAtMs === null ? null : rounded(record.submittedAtMs - record.atMs);
    record.estimatedVisibleMs = record.estimatedVisibleAtMs === null ? null : rounded(record.estimatedVisibleAtMs - record.atMs);
    for (const field of ['simulatedAtMs', 'submittedAtMs', 'estimatedVisibleAtMs', 'supersededAtMs']) if (record[field] !== null) record[field] = rounded(record[field]);
  }
  const count = status => records.filter(record => record.status === status).length;
  const visibleCandidates = records.filter(record => !record.hidden);
  const checksum = probeState.toString(16).padStart(8, '0'), canonical = canonicalChecksum(simTicks, trace.seed);
  const delays = field => distribution(records.map(record => record[field]).filter(value => value !== null));
  return {
    id, name, mode, profile, traceHash: trace.hash, inputHash,
    evidence: 'Counterfactual timing model. No measured physical input, GPU execution or device latency.',
    summary: {
      inputCount: records.length, hiddenInputs: count('hidden'), estimatedVisibleInputs: count('estimated-visible'),
      notVisibleInputs: visibleCandidates.filter(record => record.estimatedVisibleAtMs === null).length,
      coalescedInputs: count('coalesced-before-submit'), submittedNotVisibleInputs: count('submitted-not-visible'),
      suspendedInputs: count('suspended-before-simulation'), unprocessedInputs: count('unprocessed-at-window-end'),
      inputToSimulationMs: delays('inputToSimulationMs'), inputToSubmitMs: delays('inputToSubmitMs'), estimatedVisibleMs: delays('estimatedVisibleMs'),
      estimatedVisiblePercent: rounded(count('estimated-visible') * 100 / Math.max(1, visibleCandidates.length)),
      callbacks, missedCallbacks, submissions: submissions.length, estimatedDisplayedFrames: displayedFrames,
      maxQueueDepth, queueWaitMs: rounded(queueWaitTotalMs), cpuBusyMs: rounded(cpuBusyTotalMs),
      simTicks, checksum, canonicalChecksum: canonical, canonicalMatch: checksum === canonical,
      droppedMs: rounded(scheduler.totalDroppedMs), boundaryDiscardMs: rounded(scheduler.totalBoundaryDiscardMs),
      qualityChanges: changes.length, finalLevel: policy.level, displayObservationEndMs: rounded(displayEndMs),
    },
    inputs: records, timeline, changes,
    submissions: submissions.map(job => ({ ...job, submitAtMs: rounded(job.submitAtMs), completeAtMs: rounded(job.completeAtMs), estimatedDisplayAtMs: job.estimatedDisplayAtMs === null ? null : rounded(job.estimatedDisplayAtMs) })),
  };
}

export function compareResponsiveness(options = {}) {
  const trace = options.trace ?? makeTrace(options);
  const inputs = options.inputs ?? makeInputSchedule({ seed: trace.seed, durationMs: trace.durationMs });
  const contenders = options.contenders ?? MODES.map(mode => ({ id: mode, name: modeNames[mode], mode, profile: options.profile ?? 'balanced' }));
  if (!Array.isArray(contenders) || contenders.length < 1 || contenders.length > 8 || contenders.some(value => typeof value.id !== 'string' || !value.id) || new Set(contenders.map(value => value.id)).size !== contenders.length) throw new TypeError('One to eight contenders need unique nonempty string IDs.');
  const queueDepth = options.queueDepth ?? 2;
  const results = contenders.map(contender => runResponsiveness(trace, { ...contender, inputs, queueDepth }));
  const sameInputHash = new Set(results.map(result => result.inputHash)).size === 1;
  const canonicalPerRun = results.every(result => result.summary.canonicalMatch);
  return {
    format: 'bon3dr-frame-lab-responsiveness-v1', trace, traceHash: trace.hash, inputHash: results[0].inputHash,
    scenario: trace.scenario, seed: trace.seed, refreshHz: trace.refreshHz, durationMs: trace.durationMs,
    inputs, results,
    integrity: { sameInputHash, sameTraceHash: new Set(results.map(result => result.traceHash)).size === 1, canonicalPerRun, equalTickCounts: new Set(results.map(result => result.summary.simTicks)).size === 1 },
    assumptions: { queueDepth, perTickCpuMs: 0.3, pollingCpuMs: 0.15, display: 'Ideal periodic display with latest-completed-frame selection', input: 'Latest-value marker axis with an input revision stamp. Several values can be simulated in one tick; only the final value and revision are drawn.' },
    caveats: [
      'This is a deterministic model, not measured input latency, GPU timing, physical scanout or a device prediction.',
      'The same timestamped input and callback opportunity schedules feed every policy. CPU blocking skips callback opportunities.',
      'GPU service is serial with a bounded queue; a full queue blocks CPU submission. Real drivers and compositors may behave differently.',
      'Estimated visibility uses the newest completed frame at ideal periodic display ticks. Display processing and scanout are not modeled.',
      'Hidden inputs are ignored and queued visible inputs are cleared on hide. They are reported separately from visible delays.',
      'GPU jobs are not forcibly canceled on hide; completed images from an earlier visibility epoch are ineligible for presentation.',
      'Delay percentiles include only inputs reaching that stage. Read counts and not-visible inputs to avoid survivor bias.',
      'Different callback and tick totals are allowed under blocking. Each run checks its own fixed-tick probe against its canonical tick count.',
      'Quality presets change both detail and cadence; their modeled responsiveness is not an equal-image-quality comparison.',
    ],
  };
}

export function responsivenessCSV(report) {
  const cell = value => value === null || value === undefined ? '' : /[",\n\r]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value);
  const header = ['preset', 'mode', 'profile', 'input_count', 'p95_input_to_simulation_ms', 'p95_input_to_submit_ms', 'p95_estimated_visible_ms', 'estimated_visible_count', 'coalesced_count', 'not_visible_count', 'hidden_count', 'missed_callbacks', 'sim_ticks', 'canonical_match'];
  const rows = report.results.map(result => {
    const s = result.summary;
    return [result.id, result.mode, result.profile, s.inputCount, s.inputToSimulationMs.p95, s.inputToSubmitMs.p95, s.estimatedVisibleMs.p95, s.estimatedVisibleInputs, s.coalescedInputs, s.notVisibleInputs, s.hiddenInputs, s.missedCallbacks, s.simTicks, s.canonicalMatch].map(cell).join(',');
  });
  return [header.join(','), ...rows].join('\n') + '\n';
}
