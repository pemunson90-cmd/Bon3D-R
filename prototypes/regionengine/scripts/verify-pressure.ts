// Explicit bounded transition and pressure probes. No browser or GPU is initialized.
// Run: node --experimental-transform-types prototypes/regionengine/scripts/verify-pressure.ts
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILD_ID, type Controls, type Point } from '../src/contracts.ts';
import { RegionEngine, idleControls, RESIDENT_LIMIT, TIMEOUT_TICKS } from '../src/engine.ts';
import { REGIONS, regionById } from '../src/regions.ts';
import { freshSave, MemoryKV, loadSave, writeSave } from '../src/save.ts';
import { createSceneAdapter } from '../src/view.ts';

const reports: { name: string; result: 'passed'; details: unknown }[] = [];
function fixture(regionId = 'dead-end') {
  const scene = createSceneAdapter();
  const save = { ...freshSave(), regionId, visitedRegions: [regionId] };
  const engine = new RegionEngine(scene.adapter, 'streamed', save);
  return { engine, scene };
}
type Fixture = ReturnType<typeof fixture>;
function step(f: Fixture, input: Controls = idleControls()) {
  f.engine.step(input);
  assert(f.engine.resident.size <= RESIDENT_LIMIT);
  assert(f.engine.hasGround(f.engine.player.x, f.engine.player.z));
  const debug = f.engine.debugSnapshot();
  assert(debug.queue.length <= RESIDENT_LIMIT); assert(debug.history.length <= 180); assert(debug.journal.length <= 64);
  assert.equal(new Set(debug.queue.map(job => job.key)).size, debug.queue.length, 'No duplicate queued chunk');
  assert.equal(f.scene.metrics().chunks, f.engine.resident.size);
  f.engine.drainEvents();
}
function advance(f: Fixture, ticks: number) { for (let i = 0; i < ticks; i++) step(f); }
function walk(f: Fixture, target: Point) {
  let ticks = 0;
  while (Math.hypot(f.engine.player.x - target.x, f.engine.player.z - target.z) > .2) {
    assert(++ticks <= 6000, 'Bounded ordinary movement');
    const x = target.x - f.engine.player.x, z = target.z - f.engine.player.z, length = Math.max(1, Math.hypot(x, z));
    step(f, { ...idleControls(), x: x / length, z: z / length, sprint: true });
  }
  advance(f, 15);
}
function finish(f: Fixture) {
  const stats = { ...f.engine.stats }, before = f.scene.metrics();
  f.engine.dispose(); f.engine.dispose(); f.scene.dispose();
  const builds = f.engine.stats.builds; f.engine.step();
  assert.equal(f.engine.stats.builds, builds); assert.equal(f.engine.queued, 0); assert.equal(f.engine.transition, null);
  const after = f.scene.metrics();
  for (const field of ['chunks', 'geometries', 'materials', 'meshes', 'geometryBytes'] as const) assert.equal(after[field], 0);
  assert.equal(after.createdGeometries, after.disposedGeometries); assert.equal(after.createdMaterials, after.disposedMaterials);
  return { stats, before, after };
}
function probe(name: string, action: () => unknown) { reports.push({ name, result: 'passed', details: action() }); }

probe('Constrained service prioritizes landing and preserves a safe source save', () => {
  const f = fixture(); f.engine.configureStreaming({ buildsPerTick: 0, serviceInterval: 6 });
  f.engine.requestTransition('necropolis', { x: 24, z: 24 }); advance(f, 25);
  const waiting = f.engine.debugSnapshot();
  assert.equal(waiting.queue[0].priority, 0); assert.equal(waiting.queue[0].region, 'necropolis');
  assert(waiting.queue[0].ageTicks >= 25); assert.equal(f.engine.snapshot().regionId, 'dead-end');
  const kv = new MemoryKV(); assert(writeSave(kv, f.engine.snapshot()).ok); assert.equal(loadSave(kv).data?.regionId, 'dead-end');
  const builds = f.engine.stats.builds;
  f.engine.configureStreaming({ buildsPerTick: 1, serviceInterval: 6 }); advance(f, 6);
  assert.equal(f.engine.region.id, 'necropolis'); assert(f.engine.stats.builds - builds <= 1);
  return { waitingQueue: waiting.queue, ...finish(f) };
});
probe('Stalled destination times out without moving or losing source progression', () => {
  const f = fixture(); advance(f, 8); f.engine.collected.add('dead-end:stamp');
  const before = f.engine.snapshot(); f.engine.configureStreaming({ buildsPerTick: 0, serviceInterval: 1 });
  f.engine.requestTransition('archive', { x: 0, z: 0 }); advance(f, TIMEOUT_TICKS + 10);
  assert.equal(f.engine.transition, null); assert.equal(f.engine.region.id, before.regionId);
  assert.deepEqual(f.engine.snapshot().position, before.position); assert.deepEqual(f.engine.snapshot().collectedIds, before.collectedIds);
  assert.equal(f.engine.stats.timeouts, 1); assert.match(f.engine.error, /timed out/);
  assert([...f.engine.resident.values()].every(value => value.data.region === before.regionId));
  f.engine.configureStreaming({ buildsPerTick: 2, serviceInterval: 1 }); f.engine.requestTransition('archive', { x: 0, z: 0 }); advance(f, 10);
  assert.equal(f.engine.region.id, 'archive'); assert.equal(f.engine.error, '');
  return finish(f);
});
probe('One hundred superseded destinations coalesce into bounded latest demand', () => {
  const f = fixture(); advance(f, 8); f.engine.configureStreaming({ buildsPerTick: 0, serviceInterval: 1 });
  let last = REGIONS[1];
  for (let i = 0; i < 100; i++) {
    last = REGIONS[1 + i % (REGIONS.length - 1)];
    f.engine.requestTransition(last.id, { x: 0, z: 0 }); step(f);
  }
  const queued = f.engine.debugSnapshot();
  assert.equal(queued.queue[0].region, last.id); assert.equal(queued.queue[0].priority, 0);
  assert.equal(f.engine.stats.cancellations, 99); assert(f.engine.stats.droppedJobs >= 90);
  f.engine.configureStreaming({ buildsPerTick: 2, serviceInterval: 1 }); advance(f, 12);
  assert.equal(f.engine.region.id, last.id); assert.equal(f.engine.stats.transitions, 1);
  assert([...f.engine.resident.values()].every(value => value.data.region === last.id));
  return { superseded: 99, ...finish(f) };
});
probe('Absent terrain blocks movement safely, then recovers when service resumes', () => {
  const f = fixture(); f.engine.configureStreaming({ buildsPerTick: 0, serviceInterval: 1 });
  for (let i = 0; i < 240; i++) step(f, { ...idleControls(), x: 1, sprint: true });
  assert(f.engine.stats.blockedMoves > 0); assert(f.engine.player.x < 12);
  const blockedAt = f.engine.player.x; f.engine.configureStreaming({ buildsPerTick: 1, serviceInterval: 6 });
  walk(f, { x: 30, z: 0 }); assert(f.engine.player.x > 29);
  return { blockedAt, ...finish(f) };
});
probe('Paused pending travel does not age; disposal cannot leave late work', () => {
  const f = fixture(); advance(f, 8);
  f.engine.requestTransition('coast', { x: 0, z: 0 }); step(f);
  const before = f.engine.debugSnapshot(); f.engine.paused = true; advance(f, 100);
  assert.equal(f.engine.ticks, before.tick); assert.equal(f.engine.transition?.age, before.transition?.age);
  return finish(f);
});
probe('Injected destination failure releases partial work and permits retry', () => {
  const f = fixture(); advance(f, 8); const source = f.engine.snapshot();
  f.engine.failNextDestination(); f.engine.requestTransition('industry', { x: 0, z: 0 }); step(f);
  assert.equal(f.engine.region.id, source.regionId); assert.equal(f.engine.transition, null); assert.equal(f.engine.stats.failedBuilds, 1);
  assert.match(f.engine.error, /Injected/); assert.equal(f.engine.visited.has('industry'), false);
  assert([...f.engine.resident.values()].every(value => value.data.region === source.regionId));
  f.engine.requestTransition('industry', { x: 0, z: 0 }); advance(f, 8);
  assert.equal(f.engine.region.id, 'industry'); assert.equal(f.engine.error, ''); return finish(f);
});
probe('Completed activity unlocks a same-region far-arrival portal through ordinary controls', () => {
  const region = REGIONS.find(region => region.portals.some(portal => portal.target === region.id && portal.requires));
  assert(region?.task, 'Content has a task-gated local transfer');
  const portal = region.portals.find(portal => portal.target === region.id && portal.requires)!;
  const f = fixture(region.id); advance(f, 8); walk(f, portal);
  step(f, { ...idleControls(), interact: true }); assert.equal(f.engine.transition, null); assert.match(f.engine.prompt, /Complete/);
  while (!f.engine.flags.has(region.task.rewardFlag)) {
    const status = f.engine.taskStatus(); assert(status?.target);
    if (status.target.form && f.engine.player.form !== status.target.form) step(f, { ...idleControls(), form: true });
    const previous = status.stage; walk(f, status.target); assert((f.engine.taskStatus()?.stage ?? 0) > previous);
  }
  const saved = f.engine.snapshot(), kv = new MemoryKV(); assert(writeSave(kv, saved).ok); assert(loadSave(kv).data?.flags.includes(region.task.rewardFlag));
  walk(f, portal); const before = f.engine.stats.transitions;
  step(f, { ...idleControls(), interact: true }); advance(f, 7);
  assert.equal(f.engine.region.id, region.id); assert.equal(f.engine.stats.transitions, before + 1);
  assert(Math.hypot(f.engine.player.x - portal.arrival.x, f.engine.player.z - portal.arrival.z) < .001);
  assert(f.engine.hasGround(f.engine.player.x, f.engine.player.z));
  return { region: region.id, portal: portal.id, arrival: portal.arrival, ...finish(f) };
});
probe('Cancel a prepared destination retains source and clears pending destination ownership', () => {
  const f = fixture(); advance(f, 8); f.engine.requestTransition('beyond', { x: 50, z: 50 }); step(f);
  assert([...f.engine.resident.values()].some(value => value.data.region === 'beyond'));
  f.engine.cancelTransition(); advance(f, 8);
  assert.equal(f.engine.region.id, 'dead-end'); assert.equal(f.engine.visited.has('beyond'), false);
  assert([...f.engine.resident.values()].every(value => value.data.region === 'dead-end')); return finish(f);
});
probe('Invalid requests and profiles cannot replace a valid pending request', () => {
  const f = fixture(); f.engine.requestTransition('necropolis', { x: 0, z: 0 }); const id = f.engine.transition!.id;
  assert.equal(f.engine.requestTransition('missing', { x: 0, z: 0 }), false);
  assert.equal(f.engine.requestTransition('coast', { x: Infinity, z: 0 }), false);
  assert.equal(f.engine.requestTransition('archive', { x: 1e6, z: 0 }), false);
  assert.throws(() => f.engine.configureStreaming({ buildsPerTick: 3, serviceInterval: 1 }));
  assert.throws(() => f.engine.configureStreaming({ buildsPerTick: 1, serviceInterval: 0 }));
  assert.equal(f.engine.transition!.id, id); advance(f, 8); assert.equal(f.engine.region.id, 'necropolis'); return finish(f);
});

const result = { status: 'passed', build: BUILD_ID,
  command: 'node --experimental-transform-types prototypes/regionengine/scripts/verify-pressure.ts',
  passed: reports.length, cases: reports,
  limits: ['CPU scene ownership and ordinary-input simulation only.', 'No browser, rendered output, GPU memory, device or real-time input acceptance.'] };
const evidence = fileURLToPath(new URL('../evidence/', import.meta.url)); mkdirSync(evidence, { recursive: true });
writeFileSync(evidence + 'pressure-v02.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, passed: reports.length, cases: reports.map(report => report.name) }, null, 2));
