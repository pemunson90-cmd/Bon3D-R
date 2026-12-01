// Run from repository root: node --experimental-transform-types prototypes/regionengine/scripts/measure-engine.ts
// Explicit candidate evidence only. No browser automation, renderer initialization or current game runtime.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { BUILD_ID, type ChunkAdapter, type Controls } from '../src/contracts.ts';
import { RegionEngine, idleControls, RESIDENT_LIMIT, BUILDS_PER_TICK, type Policy } from '../src/engine.ts';
import { REGIONS, buildChunk } from '../src/regions.ts';
import { createSceneAdapter, type ResourceMetrics } from '../src/view.ts';
import { MemoryKV, writeSave, loadSave } from '../src/save.ts';

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const evidencePath = fileURLToPath(new URL('../evidence/', import.meta.url));
const route = ['dead-end', 'necropolis', 'archive', 'canopy', 'mourning-wood', 'coast', 'necropolis', 'dead-end'];
const tape: Controls[] = [];
const expected: string[] = [];
const checkpoints: { tick: number; label: string; stateHash: string }[] = [];
const liveFields = ['chunks', 'activeChunks', 'geometries', 'materials', 'meshes', 'geometryBytes'] as const;

function fixture() {
  const scene = createSceneAdapter();
  const handles = new Map<string, { region: string; active: boolean }>();
  const peak = Object.fromEntries(liveFields.map(key => [key, 0])) as Record<typeof liveFields[number], number>;
  const sample = (committedStep = false) => {
    const values = scene.metrics();
    // Allocation peaks include intra-tick construction. Active scenes are sampled at renderable boundaries.
    for (const key of liveFields) if (key !== 'activeChunks' || committedStep) peak[key] = Math.max(peak[key], values[key]);
  };
  const adapter: ChunkAdapter = {
    create(data, region) {
      const handle = scene.adapter.create(data, region);
      const state = { region: data.region, active: true };
      handles.set(data.key, state); sample();
      return {
        setActive(active) { handle.setActive(active); state.active = active; sample(); },
        dispose() { handle.dispose(); handles.delete(data.key); },
      };
    },
  };
  return { scene, adapter, handles, peak, sample };
}
type Fixture = ReturnType<typeof fixture>;
function verifyStep(engine: RegionEngine, f: Fixture, beforeBuilds: number) {
  assert.ok(engine.stats.builds - beforeBuilds <= BUILDS_PER_TICK, 'Per-tick procedural build bound');
  assert.ok(engine.hasGround(engine.player.x, engine.player.z), 'Player never enters absent ground');
  assert.equal(f.handles.size, engine.resident.size, 'Engine/renderer ownership count agrees');
  assert.equal(f.scene.metrics().chunks, engine.resident.size, 'No detached renderer chunks');
  if (engine.policy === 'streamed') assert.ok(engine.resident.size <= RESIDENT_LIMIT, 'Resident cap');
  for (const handle of f.handles.values()) assert.equal(handle.active, handle.region === engine.region.id, 'Only committed region is active');
  assert.equal(engine.error, '', 'Route has no construction errors');
  f.sample(true); engine.drainEvents();
}
function semanticState(engine: RegionEngine) {
  return { save: engine.snapshot(), player: { ...engine.player },
    transition: engine.transition ? { target: engine.transition.target, arrival: engine.transition.arrival, age: engine.transition.age } : null,
    prompt: engine.prompt };
}
function shutdown(engine: RegionEngine, f: Fixture): ResourceMetrics {
  engine.dispose(); engine.dispose(); f.scene.dispose();
  const builds = engine.stats.builds;
  for (let i = 0; i < 10; i++) engine.step(idleControls());
  assert.equal(engine.stats.builds, builds, 'No late procedural work after shutdown');
  assert.equal(engine.requestTransition('necropolis', { x: 0, z: 0 }), false);
  assert.equal(engine.queued, 0); assert.equal(engine.transition, null);
  const metrics = f.scene.metrics();
  for (const key of liveFields) assert.equal(metrics[key], 0, `Shutdown ${key}`);
  assert.equal(metrics.createdGeometries, metrics.disposedGeometries);
  assert.equal(metrics.createdMaterials, metrics.disposedMaterials);
  assert.equal(metrics.createdMeshes, metrics.disposedMeshes);
  assert.equal(engine.stats.bytes, 0); assert.equal(engine.resident.size, 0); assert.equal(f.handles.size, 0);
  return metrics;
}

function runPolicy(policy: Policy) {
  const f = fixture();
  const start = performance.now();
  const engine = new RegionEngine(f.adapter, policy);
  const startupWallMs = performance.now() - start;
  const startup = { engine: { ...engine.stats }, scene: f.scene.metrics() };
  f.sample(true);
  const workloadStart = performance.now();
  let tapeIndex = 0;
  const step = (input: Controls) => {
    const before = engine.stats.builds; engine.step(input); verifyStep(engine, f, before);
    const digest = hash(semanticState(engine));
    if (policy === 'eager') { tape.push({ ...input }); expected.push(digest); }
    else assert.equal(digest, expected[tapeIndex], `Identical state at replay tick ${tapeIndex + 1}`);
    tapeIndex++;
  };
  const idle = (ticks: number) => { for (let i = 0; i < ticks; i++) step(idleControls()); };
  const walkTo = (x: number, z: number, jump = false) => {
    let walked = 0;
    while (Math.hypot(x - engine.player.x, z - engine.player.z) > .17) {
      assert.ok(walked < 1800, 'Waypoint reached in bounded time');
      const dx = x - engine.player.x, dz = z - engine.player.z;
      const length = Math.max(1, Math.hypot(dx, dz));
      step({ ...idleControls(), x: dx / length, z: dz / length, sprint: true, jump: jump && walked === 0 });
      walked++;
    }
    idle(24);
  };
  if (policy === 'eager') {
    idle(12);
    for (let loop = 0; loop < 3; loop++) {
      for (let index = 0; index < route.length; index++) {
        assert.equal(engine.region.id, route[index]);
        step({ ...idleControls(), form: true });
        for (const pickup of engine.region.pickups) {
          walkTo(pickup.x, pickup.z, true);
          assert.ok(engine.collected.has(pickup.id), `Ordinary movement collects ${pickup.id}`);
        }
        if (engine.region.theme !== 'interior') { walkTo(50, 40); walkTo(-50, -40); walkTo(0, 0); }
        else { walkTo(29, 25); walkTo(-29, -25); walkTo(0, 0); }
        checkpoints.push({ tick: engine.ticks, label: `loop ${loop + 1}: ${engine.region.id}`, stateHash: hash(semanticState(engine)) });
        if (index < route.length - 1) {
          const portal = engine.region.portals.find(portal => portal.target === route[index + 1]);
          assert.ok(portal, 'Route follows a declared physical portal');
          walkTo(portal.x, portal.z);
          assert.equal(engine.nearestPortal()?.id, portal.id);
          step({ ...idleControls(), interact: true }); idle(12);
          assert.equal(engine.region.id, route[index + 1]); assert.equal(engine.transition, null);
        }
      }
    }
  } else {
    for (const input of tape) step(input);
  }
  assert.equal(engine.collected.size, 12); assert.equal(engine.visited.size, 6);
  assert.equal(engine.stats.transitions, 21); assert.equal(engine.stats.blockedMoves, 0);
  assert.equal(engine.stats.droppedEvents, 0);
  assert.ok(engine.stats.maxBuildsPerTick <= BUILDS_PER_TICK);
  const finalSnapshot = engine.snapshot();
  const kv = new MemoryKV(); assert.equal(writeSave(kv, finalSnapshot).ok, true);
  const loaded = loadSave(kv); assert.ok(loaded.data); assert.deepEqual(loaded.data, finalSnapshot);
  const resumedFixture = fixture(); const resumed = new RegionEngine(resumedFixture.adapter, policy, loaded.data);
  assert.deepEqual(resumed.snapshot(), finalSnapshot, 'Save roundtrip resumes progress and region at same safe position');
  shutdown(resumed, resumedFixture);
  const output = {
    policy, startupWallMs, workloadWallMs: performance.now() - workloadStart, startup,
    ticks: engine.ticks, controlFrames: tapeIndex, finalStateHash: hash(semanticState(engine)),
    finalSnapshot, engine: { ...engine.stats }, scenePeak: { ...f.peak },
    finalBeforeShutdown: f.scene.metrics(), shutdown: shutdown(engine, f), saveRoundtrip: 'passed',
  };
  return output;
}

function lifecycleProbes() {
  const cases: { name: string; result: string; [key: string]: unknown }[] = [];
  {
    const f = fixture(); const engine = new RegionEngine(f.adapter);
    for (let i = 0; i < 8; i++) engine.step();
    const source = engine.region.id;
    engine.requestTransition('necropolis', { x: 0, z: 0 }); engine.step();
    assert.ok(engine.resident.has('necropolis/0/0')); assert.equal(engine.snapshot().regionId, source);
    engine.cancelTransition();
    for (let i = 0; i < 8; i++) engine.step();
    assert.equal(engine.region.id, source); assert.equal(engine.visited.has('necropolis'), false);
    assert.ok([...engine.resident.values()].every(r => r.data.region === source));
    cases.push({ name: 'Cancel a prepared transition and save its safe source', result: 'passed', shutdown: shutdown(engine, f) });
  }
  {
    const f = fixture(); const engine = new RegionEngine(f.adapter);
    for (let i = 0; i < 8; i++) engine.step();
    engine.requestTransition('necropolis', { x: 0, z: 0 }); engine.step();
    engine.requestTransition('coast', { x: 3, z: 4 });
    assert.equal(engine.resident.has('necropolis/0/0'), false);
    for (let i = 0; i < 8; i++) engine.step();
    assert.equal(engine.region.id, 'coast'); assert.equal(engine.visited.has('necropolis'), false);
    assert.equal(engine.player.x, 3); assert.equal(engine.player.z, 4);
    assert.equal(engine.stats.transitions, 1); assert.equal(engine.stats.cancellations, 1);
    cases.push({ name: 'Supersede destination after its chunk is prepared', result: 'passed', shutdown: shutdown(engine, f) });
  }
  {
    const f = fixture(); const engine = new RegionEngine(f.adapter);
    for (let i = 0; i < 8; i++) engine.step();
    engine.requestTransition('archive', { x: 0, z: 0 }); engine.step();
    const before = engine.ticks; engine.paused = true; engine.step(); assert.equal(engine.ticks, before);
    engine.paused = false;
    assert.ok(engine.transition);
    cases.push({ name: 'Pause and dispose with prepared destination pending', result: 'passed', shutdown: shutdown(engine, f) });
  }
  for (const point of ['create', 'activation'] as const) {
    const f = fixture(); let fail = true;
    const adapter: ChunkAdapter = {
      create(data, region) {
        if (data.region === 'necropolis' && fail && point === 'create') { fail = false; throw new Error('Injected construction failure'); }
        const handle = f.adapter.create(data, region);
        return { dispose: () => handle.dispose(), setActive(active) {
          if (data.region === 'necropolis' && fail && point === 'activation') { fail = false; throw new Error('Injected activation failure'); }
          handle.setActive(active);
        } };
      },
    };
    const engine = new RegionEngine(adapter);
    for (let i = 0; i < 8; i++) engine.step();
    engine.requestTransition('necropolis', { x: 0, z: 0 }); engine.step();
    assert.match(engine.error, /Injected/); assert.equal(engine.region.id, 'dead-end'); assert.equal(engine.transition, null);
    assert.equal(engine.visited.has('necropolis'), false); assert.equal(f.scene.metrics().chunks, engine.resident.size);
    assert.ok([...f.handles.values()].every(handle => handle.region === 'dead-end'));
    engine.requestTransition('necropolis', { x: 0, z: 0 });
    for (let i = 0; i < 8; i++) engine.step();
    assert.equal(engine.region.id, 'necropolis'); assert.equal(engine.error, '');
    cases.push({ name: `Injected ${point} failure retains source and permits retry`, result: 'passed', shutdown: shutdown(engine, f) });
  }
  {
    const scene = createSceneAdapter();
    const bad = buildChunk(REGIONS[0], 0, 0);
    Object.defineProperty(bad, 'pickups', { get() { throw new Error('Injected partial scene construction failure'); } });
    assert.throws(() => scene.adapter.create(bad, REGIONS[0]), /Injected partial/);
    const after = scene.metrics();
    for (const key of liveFields) assert.equal(after[key], 0);
    assert.equal(after.createdGeometries, after.disposedGeometries); assert.equal(after.createdMaterials, after.disposedMaterials);
    assert.equal(after.createdMeshes, after.disposedMeshes); scene.dispose();
    cases.push({ name: 'Partial renderer scene construction rolls back its resources', result: 'passed', after });
  }
  return cases;
}

mkdirSync(evidencePath, { recursive: true });
try {
  const eager = runPolicy('eager');
  const streamed = runPolicy('streamed');
  assert.equal(eager.finalStateHash, streamed.finalStateHash);
  assert.equal(eager.scenePeak.chunks, REGIONS.reduce((sum, region) => sum + (region.radius * 2 + 1) ** 2, 0));
  assert.equal(eager.scenePeak.chunks, 134); assert.ok(streamed.scenePeak.chunks <= RESIDENT_LIMIT);
  const output = {
    build: BUILD_ID, result: 'passed', command: 'node --experimental-transform-types prototypes/regionengine/scripts/measure-engine.ts',
    comparison: 'Actual eager versus streamed construction of the same standalone candidate content. This is not a benchmark of the current game runtime.',
    limits: ['No browser or GPU was initialized.', 'Geometry bytes count owned CPU attribute ArrayBuffers, not browser heap or GPU memory.',
      'Resident bytes count terrain payload arrays and overlap geometryBytes; do not add them together.',
      'Resource peaks include allocations inside transitions; activeChunks peaks are sampled only after constructor or complete simulation ticks.',
      'Wall times include instrumentation and are advisory, not FPS or deterministic performance evidence.',
      'The route uses ordinary simulation controls; it does not establish human playability, touch/controller response, audio or device acceptance.'],
    route, loops: 3, tapeHash: hash(tape), perTickStateHashesCompared: expected.length,
    checkpointHashes: checkpoints, eager, streamed,
    reductions: { residentChunks: eager.scenePeak.chunks - streamed.scenePeak.chunks,
      peakGeometryBytes: eager.scenePeak.geometryBytes - streamed.scenePeak.geometryBytes,
      peakGeometryBytesPercent: (1 - streamed.scenePeak.geometryBytes / eager.scenePeak.geometryBytes) * 100,
      peakResidentPayloadBytes: eager.engine.peakBytes - streamed.engine.peakBytes },
    lifecycle: lifecycleProbes(),
  };
  writeFileSync(`${evidencePath}/engine.json`, JSON.stringify(output, null, 2) + '\n');
  console.log(JSON.stringify({ result: output.result, ticks: expected.length, tapeHash: output.tapeHash,
    eager: eager.scenePeak, streamed: streamed.scenePeak, reductions: output.reductions, lifecycleCases: output.lifecycle.length }, null, 2));
} catch (error) {
  writeFileSync(`${evidencePath}/engine-failure.json`, JSON.stringify({ result: 'failed', message: String(error), stack: error instanceof Error ? error.stack : '' }, null, 2) + '\n');
  throw error;
}
