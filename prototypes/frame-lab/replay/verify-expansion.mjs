import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { comparePolicies, makeTrace } from './replay.mjs';
import { compareResponsiveness, makeInputSchedule, runResponsiveness } from './responsiveness.mjs';
import { PLAYER_PRESETS } from '../core/presets.mjs';

const checks = [];
const check = (name, action) => { const detail = action(); checks.push({ name, passed: true, detail }); };
const responsivenessSummaries = [];

check('Original seeded trace compatibility', () => {
  for (const [scenario, hash] of Object.entries({ mixed: '60e73290', steady: 'e4727075', background: '5f50ea02' })) assert.equal(makeTrace({ scenario }).hash, hash);
  return 'Default mixed, steady and background trace hashes match the pre-expansion captures.';
});
check('Four worst-case trace integrity and bounded scheduling', () => {
  const receipts = [];
  for (const scenario of ['bursty', 'oscillation', 'overload', 'jitter']) {
    const report = comparePolicies({ scenario, refreshHz: 90, durationMs: 12000 });
    assert(report.deterministic);
    assert(report.trace.frames.every((frame, index, frames) => index === 0 || frame.nowMs > frames[index - 1].nowMs));
    assert(report.results.every(result => result.summary.maxSteps <= 5));
    assert(report.results.every(result => result.timeline.every(frame => frame.scale >= .55 && frame.scale <= 1)));
    receipts.push({ scenario, traceHash: report.trace.hash, simTicks: report.results[0].summary.simTicks, droppedMs: report.results[0].summary.droppedMs });
  }
  return receipts;
});
check('Same timestamped input, queue bounds, stage ordering and visibility accounting', () => {
  for (const scenario of ['steady', 'overload', 'background', 'bursty']) {
    const report = compareResponsiveness({ scenario, refreshHz: 120, durationMs: 12000, contenders: PLAYER_PRESETS });
    assert(report.integrity.sameInputHash && report.integrity.sameTraceHash && report.integrity.canonicalPerRun);
    for (const result of report.results) {
      const s = result.summary;
      assert(s.maxQueueDepth <= 2);
      assert.equal(s.inputCount, s.hiddenInputs + s.estimatedVisibleInputs + s.notVisibleInputs);
      assert.equal(s.inputToSimulationMs.count, result.inputs.filter(input => input.simulatedAtMs !== null).length);
      assert.equal(s.inputToSubmitMs.count, result.inputs.filter(input => input.submittedAtMs !== null).length);
      assert.equal(s.estimatedVisibleMs.count, s.estimatedVisibleInputs);
      for (const input of result.inputs) {
        if (input.hidden) assert(input.simulatedAtMs === null && input.submittedAtMs === null && input.estimatedVisibleAtMs === null);
        if (input.simulatedAtMs !== null) assert(input.simulatedAtMs >= input.atMs);
        if (input.submittedAtMs !== null) assert(input.submittedAtMs >= input.simulatedAtMs);
        if (input.estimatedVisibleAtMs !== null) assert(input.estimatedVisibleAtMs >= input.submittedAtMs);
      }
    }
    if (scenario === 'background') assert(report.results.every(result => result.summary.hiddenInputs > 0));
    if (scenario === 'overload') assert(report.results.some(result => result.summary.coalescedInputs > 0));
    responsivenessSummaries.push({ scenario, inputHash: report.inputHash, integrity: report.integrity, results: report.results.map(({ id, mode, profile, summary }) => ({ id, mode, profile, summary })) });
  }
  return 'Same inputs across four presets; hidden samples have no simulated/submitted/visible timestamps; all finite stage times are ordered; GPU queue never exceeds two.';
});
check('Responsiveness repeatability and independent timestamp schedule', () => {
  const options = { scenario: 'oscillation', refreshHz: 90, durationMs: 5000, contenders: PLAYER_PRESETS };
  const first = compareResponsiveness(options), second = compareResponsiveness(options);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.deepEqual(first.inputs, makeInputSchedule({ seed: 1337, durationMs: 5000 }));
  assert.notEqual(first.inputHash, makeInputSchedule({ seed: 1338, durationMs: 5000 }).hash);
  assert.deepEqual(first.trace, makeTrace(options));
  return 'Repeated whole report is byte-identical; input schedule depends on seed/time, not policy phases.';
});
check('Model boundary rejection and receipt reconstruction', () => {
  const trace = makeTrace({ scenario: 'steady', durationMs: 1000 });
  assert.throws(() => runResponsiveness(trace, { queueDepth: 4 }), /queue depth/i);
  assert.throws(() => runResponsiveness(trace, { inputs: { events: Array(25001) } }), /25000/);
  assert.throws(() => runResponsiveness({ ...trace, frames: [{ ...trace.frames[0], cpuBaseMs: Infinity }] }), /finite/i);
  assert.throws(() => runResponsiveness(trace, { profile: 'unknown' }), /profile/i);
  const report = compareResponsiveness({ trace, contenders: PLAYER_PRESETS });
  const restored = JSON.parse(JSON.stringify(report));
  const rerun = compareResponsiveness({ trace: restored.trace, inputs: restored.inputs, contenders: PLAYER_PRESETS });
  assert.deepEqual(rerun.results, report.results);
  return 'Invalid queue depth, oversized input array, nonfinite cost and unknown envelope rejected; serialized receipt includes the full trace and reproduces all results.';
});

const receipt = {
  format: 'bon3dr-frame-lab-expansion-verification-v1', createdAt: new Date().toISOString(),
  command: 'node prototypes/frame-lab/replay/verify-expansion.mjs', node: process.version,
  evidence: 'Local Node synthetic checks only. No browser, measured latency, GPU, handheld or game acceptance.',
  checks, responsivenessSummaries,
};
const output = new URL('./expansion-verification.json', import.meta.url);
await writeFile(output, JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify({ passed: checks.length, receipt: fileURLToPath(output), checks: checks.map(item => item.name) }, null, 2));
