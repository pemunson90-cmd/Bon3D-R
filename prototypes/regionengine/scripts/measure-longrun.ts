// Explicit local CPU/simulation measurement. No browser, GPU or current game runtime is started.
// Run: node --experimental-transform-types --expose-gc prototypes/regionengine/scripts/measure-longrun.ts
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { BUILD_ID, type ChunkAdapter } from '../src/contracts.ts';
import { RegionEngine, idleControls, RESIDENT_LIMIT, BUILDS_PER_TICK, type Policy } from '../src/engine.ts';
import { REGIONS } from '../src/regions.ts';
import { SurveyDriver } from '../src/survey.ts';
import { createSceneAdapter, type ResourceMetrics } from '../src/view.ts';
import { MemoryKV, loadSave, writeSave } from '../src/save.ts';

const scriptPath = fileURLToPath(import.meta.url);
const evidenceDirectory = fileURLToPath(new URL('../evidence/', import.meta.url));
const MAX_STEPS = 600000;
const CYCLES = 6;
const fields = ['chunks', 'geometries', 'materials', 'meshes', 'geometryBytes'] as const;
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const collect = () => (globalThis as unknown as { gc?: () => void }).gc?.();
function quantiles(values: ArrayLike<number>) {
  const sorted = Array.from(values).sort((a, b) => a - b);
  const percentile = (p: number) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))] : 0;
  return { count: sorted.length, p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99), maxMs: sorted.at(-1) ?? 0,
    totalMs: sorted.reduce((sum, value) => sum + value, 0) };
}
function runWorker(policy: Policy) {
  // Fixed measurement buffers are allocated before baseline memory sampling for both policies.
  const stepTimes = new Float64Array(MAX_STEPS);
  const buildStepTimes: number[] = [], sceneBuildTimes: number[] = [], sceneDisposalTimes: number[] = [];
  const scene = createSceneAdapter();
  const peak = Object.fromEntries(fields.map(field => [field, 0])) as Record<typeof fields[number], number>;
  const handles = new Map<string, { active: boolean; region: string }>();
  const sampleResources = () => {
    const current = scene.metrics();
    for (const field of fields) peak[field] = Math.max(peak[field], current[field]);
    return current;
  };
  const adapter: ChunkAdapter = {
    create(data, region) {
      const begin = performance.now();
      const actual = scene.adapter.create(data, region);
      sceneBuildTimes.push(performance.now() - begin);
      const state = { active: true, region: region.id }; handles.set(data.key, state); sampleResources();
      return {
        setActive(active) { state.active = active; actual.setActive(active); },
        dispose() {
          const begin = performance.now(); actual.dispose(); sceneDisposalTimes.push(performance.now() - begin);
          handles.delete(data.key);
        },
      };
    },
  };
  collect(); const beforeStartup = process.memoryUsage();
  const startedAt = performance.now();
  const engine = new RegionEngine(adapter, policy);
  const startupMs = performance.now() - startedAt;
  collect(); const afterStartup = process.memoryUsage();
  const startupResources = sampleResources();
  const driver = new SurveyDriver({ cycles: CYCLES, excursions: true });
  const stateHash = createHash('sha256'), inputHash = createHash('sha256');
  let windowHash = createHash('sha256');
  const stateWindows: { throughTick: number; hash: string }[] = [];
  const windows: { tick: number; resources: ResourceMetrics; memory: NodeJS.MemoryUsage; stepLatency: ReturnType<typeof quantiles> }[] = [];
  let count = 0, peakActiveChunks = engine.activeChunks;
  const startedWork = performance.now();
  while (!driver.done) {
    assert(count < MAX_STEPS, 'Long run exceeds its explicit step bound');
    const controls = driver.next(engine);
    if (driver.done) break;
    const beforeBuilds = engine.stats.builds;
    const begin = performance.now(); engine.step(controls); const duration = performance.now() - begin;
    stepTimes[count] = duration;
    if (engine.stats.builds > beforeBuilds) buildStepTimes.push(duration);
    assert(engine.stats.builds - beforeBuilds <= BUILDS_PER_TICK, 'Build count per tick remains bounded');
    if (policy === 'streamed') assert(engine.resident.size <= RESIDENT_LIMIT, 'Resident budget');
    assert(engine.hasGround(engine.player.x, engine.player.z), 'No movement onto absent ground');
    assert.equal(engine.error, ''); assert.equal(handles.size, engine.resident.size);
    peakActiveChunks = Math.max(peakActiveChunks, engine.activeChunks);
    const semantic = JSON.stringify({ save: engine.snapshot(), player: engine.player,
      transition: engine.transition ? { target: engine.transition.target, arrival: engine.transition.arrival, age: engine.transition.age } : null,
      task: engine.taskStatus(), prompt: engine.prompt });
    stateHash.update(semantic).update('\n'); windowHash.update(semantic).update('\n');
    inputHash.update(JSON.stringify(controls)).update('\n');
    engine.drainEvents(); count++;
    if (count % 900 === 0) { stateWindows.push({ throughTick: count, hash: windowHash.digest('hex') }); windowHash = createHash('sha256'); }
    if (count % 300 === 0) {
      for (const handle of handles.values()) assert.equal(handle.active, handle.region === engine.region.id, 'Only committed region renders');
    }
    if (count % 9000 === 0) {
      collect();
      windows.push({ tick: count, resources: sampleResources(), memory: process.memoryUsage(), stepLatency: quantiles(stepTimes.subarray(count - 9000, count)) });
    }
  }
  stateWindows.push({ throughTick: count, hash: windowHash.digest('hex') });
  assert.equal(driver.error, '', driver.status);
  assert(count >= 60 * 60 * 20, 'At least twenty simulated minutes');
  assert(engine.stats.transitions >= 50, 'At least fifty physical transitions');
  for (const region of REGIONS) {
    assert(engine.visited.has(region.id));
    for (const pickup of region.pickups) assert(engine.collected.has(pickup.id));
    if (region.task) assert(engine.flags.has(region.task.rewardFlag), `${region.task.id} complete`);
  }
  assert.equal(engine.stats.blockedMoves, 0); assert.equal(engine.stats.droppedEvents, 0);
  const snapshot = engine.snapshot();
  const kv = new MemoryKV(); assert(writeSave(kv, snapshot).ok); assert.deepEqual(loadSave(kv).data, snapshot);
  const stats = { ...engine.stats }, finalResources = sampleResources();
  const workloadWallMs = performance.now() - startedWork;
  collect(); const beforeShutdown = process.memoryUsage();
  const shutdownStartedAt = performance.now(); engine.dispose(); scene.dispose(); const shutdownMs = performance.now() - shutdownStartedAt;
  engine.step(idleControls()); assert.equal(engine.stats.builds, stats.builds);
  const released = scene.metrics();
  for (const field of fields) assert.equal(released[field], 0, `Disposed ${field}`);
  assert.equal(handles.size, 0); assert.equal(engine.stats.bytes, 0);
  assert.equal(released.createdGeometries, released.disposedGeometries);
  assert.equal(released.createdMaterials, released.disposedMaterials);
  assert.equal(released.createdMeshes, released.disposedMeshes);
  collect(); const afterShutdown = process.memoryUsage();
  return {
    policy, cycles: CYCLES, frames: count, simulatedMinutes: count / 3600, regions: REGIONS.length,
    pickups: snapshot.collectedIds.length, tasks: REGIONS.filter(region => region.task).length,
    inputSequenceHash: inputHash.digest('hex'), stateSequenceHash: stateHash.digest('hex'), stateWindows,
    finalSnapshotHash: digest(snapshot), finalSnapshot: snapshot,
    startupMs, workloadWallMs, shutdownMs,
    stepLatency: quantiles(stepTimes.subarray(0, count)), buildStepLatency: quantiles(buildStepTimes),
    sceneBuildLatency: quantiles(sceneBuildTimes), sceneDisposalLatency: quantiles(sceneDisposalTimes),
    stats, startupResources, peakResources: { ...peak, activeChunks: peakActiveChunks }, finalResources, released,
    processMemory: { gcAvailable: typeof (globalThis as unknown as { gc?: () => void }).gc === 'function', beforeStartup, afterStartup, beforeShutdown, afterShutdown, windows },
  };
}

const workerIndex = process.argv.indexOf('--worker');
if (workerIndex >= 0) {
  const policy = process.argv[workerIndex + 1]; assert(policy === 'eager' || policy === 'streamed');
  const result = runWorker(policy);
  // Sample after the worker frame has released engine, scene and timing-buffer references.
  collect();
  console.log(JSON.stringify({ ...result, processMemory: { ...result.processMemory, afterScopeExit: process.memoryUsage() } }));
} else {
  mkdirSync(evidenceDirectory, { recursive: true });
  const results = [];
  for (const policy of ['eager', 'streamed'] as const) {
    const child = spawnSync(process.execPath, ['--experimental-transform-types', '--expose-gc', scriptPath, '--worker', policy],
      { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 120000 });
    if (child.status !== 0) {
      const failure = { status: 'failed', policy, exitCode: child.status, error: child.error?.message, stdout: child.stdout, stderr: child.stderr };
      writeFileSync(evidenceDirectory + 'longrun-failure-v02.json', JSON.stringify(failure, null, 2));
      throw Error(`Long run ${policy} failed: ${child.stderr || child.error?.message || child.stdout}`);
    }
    results.push(JSON.parse(child.stdout));
  }
  const [eager, streamed] = results;
  assert.equal(eager.frames, streamed.frames);
  assert.equal(eager.inputSequenceHash, streamed.inputSequenceHash, 'Identical ordinary-control input sequences');
  assert.equal(eager.stateSequenceHash, streamed.stateSequenceHash, 'Every serialized tick-state sequence agrees');
  assert.deepEqual(eager.stateWindows, streamed.stateWindows, 'All 900-frame state windows agree');
  assert.equal(eager.finalSnapshotHash, streamed.finalSnapshotHash);
  const result = { status: 'passed', build: BUILD_ID,
    command: 'node --experimental-transform-types --expose-gc prototypes/regionengine/scripts/measure-longrun.ts',
    comparison: 'Fresh isolated Node processes run the same ordinary-input survey on the same expanded candidate content.',
    limits: ['No browser, GPU, audio or physical input device was initialized.',
      'Geometry bytes are real owned CPU attribute buffers, not GPU memory or total heap.',
      'Memory snapshots include Node, Three, the fixed measurement buffers and the harness. They are GC-backed observations, not a proof of zero browser heap retention.',
      'Latency quantiles are instrumented local CPU wall times. Driver, hashing, periodic GC and report construction occur outside the measured step interval; spontaneous GC may occur inside.',
      'Each policy runs once in a fresh process. Startup/JIT and scene lifetime tradeoffs remain visible; this is not a statistically stable FPS benchmark.',
      'The current game runtime is unchanged and is not this baseline.'],
    eager, streamed,
    reduction: { peakChunks: eager.peakResources.chunks - streamed.peakResources.chunks,
      peakGeometryBytes: eager.peakResources.geometryBytes - streamed.peakResources.geometryBytes,
      peakGeometryPercent: 100 * (1 - streamed.peakResources.geometryBytes / eager.peakResources.geometryBytes) },
  };
  writeFileSync(evidenceDirectory + 'longrun-v02.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ status: result.status, frames: eager.frames, simulatedMinutes: eager.simulatedMinutes,
    transitions: eager.stats.transitions, eagerPeak: eager.peakResources, streamedPeak: streamed.peakResources,
    eagerStepLatency: eager.stepLatency, streamedStepLatency: streamed.stepLatency, reduction: result.reduction }, null, 2));
}
