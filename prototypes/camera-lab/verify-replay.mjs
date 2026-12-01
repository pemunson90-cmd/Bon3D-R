import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { world, BUILD } from './world.mjs';
import { createPlayer, stepPlayer, moveIntent } from './sim.mjs';
import { createOrientation, stepOrientation } from './orientation.mjs';
import { createCamera, stepCamera } from './camera.mjs';
import { createRecording, recordFrame, finalizeRecording, createPlayback, nextPlayback, comparisonReport } from './replay.mjs';

const dt = 1 / 120;
const live = { player: createPlayer(), orientation: createOrientation(),
  cameras: [createCamera('classic'), createCamera('recovery')], practice: false };
const options = { distance: 5.4, sensitivity: 1, recoveryStrength: 0.8, returnSpeed: 1.75,
  invertX: false, invertY: false, autoFollow: false, turnRate: 1.05, fov: 62, aspect: 0.9 };
function advance(state, controls, settings) {
  stepOrientation(state.orientation, state.player, controls, world.beacons, world.boxes, settings, dt);
  const move = moveIntent(controls.x, controls.z, state.orientation.yaw);
  stepPlayer(state.player, { ...move, jump: controls.jump, precision: controls.precision }, dt);
  for (const camera of state.cameras) stepCamera(camera, state.player, state.orientation, world.boxes, settings, dt);
}
const tape = createRecording(live, { build: BUILD });
for (let i = 0; i < 600; i++) {
  const controls = { x: i > 300 && i < 400 ? 0.5 : 0, z: i < 500 ? 0.7 : 0,
    lookX: i >= 120 && i < 150 ? 0.006 : 0, lookY: i >= 150 && i < 180 ? 0.002 : 0,
    jump: i === 45 || i === 260, precision: i >= 400,
    toggleLock: i === 10 || i === 100, recenter: i === 320 };
  const perStep = { ...options, invertX: i >= 120 && i < 240,
    recoveryStrength: i >= 420 ? 0.35 : 0.8, distance: i >= 480 ? 4.3 : 5.4 };
  advance(live, controls, perStep);
  assert.equal(recordFrame(tape, controls, perStep, live.player, live.cameras), true);
  controls.x = 999; perStep.distance = 999;
}
finalizeRecording(tape, live.player);
assert.equal(tape.frames.length, 600);
assert.equal(tape.elapsedSeconds, 5);
assert.equal(recordFrame(tape, {}, {}, live.player, live.cameras), false);
assert.equal(tape.frames[0].controls.x, 0);
assert.equal(tape.frames[0].options.distance, 5.4);
assert.equal(tape.initial.player.time, 0);
const playback = createPlayback(JSON.parse(JSON.stringify(tape)));
const replayed = playback.initial;
for (let frame; (frame = nextPlayback(playback));) advance(replayed, frame.controls, frame.options);
assert.deepEqual(replayed.player, live.player);
assert.deepEqual(replayed.orientation, live.orientation);
assert.deepEqual(replayed.cameras, live.cameras);
assert.deepEqual(playback.endPlayer, live.player);
assert.equal(nextPlayback(playback), null);
assert.equal(tape.initial.player.time, 0);
const tiny = createRecording(live, { stepHz: 120, maxSeconds: 3 / 120 });
assert.equal(recordFrame(tiny, {}, options, live.player, live.cameras), true);
assert.equal(recordFrame(tiny, {}, options, live.player, live.cameras), true);
assert.equal(recordFrame(tiny, {}, options, live.player, live.cameras), false);
assert.equal(tiny.frames.length, 3);
assert.equal(tiny.finishReason, 'capacity');
assert.equal(recordFrame(tiny, {}, options, live.player, live.cameras), false);
assert.equal(createRecording(live, { maxSeconds: 1000 }).maxFrames, 10800);
const report = comparisonReport(tape);
assert.equal(report.cameras[0].frames, 600);
assert.equal(report.cameras[1].frames, 600);
assert.equal(report.cameras[0].sideAngleMotionDegrees, 0);
assert.equal(report.evidenceType, 'runtime telemetry');
assert.ok(report.cameras.every(c => Number.isFinite(c.averageDistance) && Number.isFinite(c.averageSampledVisibility)));
const evidence = { evidenceType: 'synthetic Node verification', build: BUILD, passed: true,
  fixedSteps: 600, stepHz: 120, result: 'Exact player, orientation and both camera states after JSON roundtrip replay.',
  answered: ['Fixed-step controls and changing settings roundtrip deterministically',
    'Snapshots and recorded frames are isolated from caller mutation',
    'Capacity and finalized recordings refuse additional frames', 'Telemetry summaries contain finite results'],
  report, limits: 'No browser, GPU, physical input or perceptual comfort observation.' };
writeFileSync(new URL('./evidence/replay-verification.json', import.meta.url), JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify({ passed: true, steps: 600, stepHz: 120,
  replayExact: ['player', 'orientation', 'classic camera', 'recovery camera'], capacityChecked: true }));
