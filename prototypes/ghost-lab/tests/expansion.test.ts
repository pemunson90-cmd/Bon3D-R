import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { emptyInput, TUNE } from '../../../src/sim/player';
import { BUILD, LIMIT, Trial, describeDelta, exportTape, importTape, splitComparison, timeText, unpack, type Attempt } from '../core';
import { CLASSIC, LONG, type Course } from '../routes';

const approaches = [
  { barId: 'west-hop', gateId: 'west-hop', axis: 'z', sign: 1 },
  { barId: 'north-hop', gateId: 'northwest', axis: 'x', sign: -1 },
  { barId: 'hop-bar', gateId: 'hop', axis: 'z', sign: 1 },
] as const;

function startClock(trial: Trial) {
  assert.equal(trial.mode, 'countdown');
  for (let tick = 0; tick < 180; tick++) trial.step(emptyInput());
  assert.equal(trial.mode, 'running');
  assert.equal(trial.ticks, 0);
  assert.equal(trial.frames.length, 0);
  assert.equal(trial.poses.length, 1);
}

// Steer with ordinary movement inputs. Release each jump after its ascent.
function followRoute(trial: Trial) {
  const jumped = new Set<string>();
  return () => {
    const player = trial.player;
    const gate = trial.course.gates[trial.nextGate];
    const dx = gate.x - player.pos.x;
    const dz = gate.z - player.pos.z;
    const divisor = Math.max(2.2, Math.hypot(dx, dz));
    const input = { ...emptyInput(), mx: dx / divisor, mz: dz / divisor };
    input.jumpHeld = !player.grounded && player.vel.y > -0.5;
    const approach = approaches.find(bar => bar.gateId === gate.id);
    if (approach && player.grounded && !jumped.has(approach.barId)) {
      const bar = trial.course.colliders.find(collider => collider.id === approach.barId);
      assert.ok(bar, `missing ${approach.barId}`);
      const beforeBar = (bar.c[approach.axis] - player.pos[approach.axis]) * approach.sign;
      if (beforeBar > 0 && beforeBar <= 2) {
        input.jump = true;
        input.jumpHeld = true;
        jumped.add(approach.barId);
      }
    }
    trial.step(input);
  };
}

function completeRoute(trial: Trial, observe?: () => void): Attempt {
  const advance = followRoute(trial);
  while (trial.mode === 'running' && trial.ticks < LIMIT) {
    advance();
    observe?.();
  }
  assert.equal(trial.mode, 'finished');
  const result = trial.result;
  assert.ok(result?.finished, JSON.stringify({ reason: result?.reason, ticks: trial.ticks, nextGate: trial.nextGate, pose: trial.displayPose() }));
  assert.equal(result.frames.length, result.ticks);
  assert.equal(result.poses.length, result.ticks + 1);
  assert.equal(result.splits.length, trial.course.gates.length);
  assert.ok(result.splits.every((tick, index) => tick > (result.splits[index - 1] ?? 0)));
  assert.equal(result.splits.at(-1), result.ticks);
  return result;
}

function assertSameRun(actual: Attempt, expected: Attempt) {
  assert.equal(actual.course, expected.course);
  assert.equal(actual.finished, expected.finished);
  assert.equal(actual.ticks, expected.ticks);
  assert.deepEqual(actual.splits, expected.splits);
  assert.deepEqual(actual.frames, expected.frames);
  assert.deepEqual(actual.poses, expected.poses);
}

function distance(attempt: Attempt) {
  let meters = 0;
  for (let tick = 1; tick < attempt.poses.length; tick++) {
    const before = attempt.poses[tick - 1];
    const after = attempt.poses[tick];
    meters += Math.hypot(after.x - before.x, after.z - before.z);
  }
  return Math.round(meters * 100) / 100;
}

function summarize(attempt: Attempt, course: Course) {
  return {
    course: attempt.course,
    finished: attempt.finished,
    reason: attempt.reason,
    ticks: attempt.ticks,
    time: timeText(attempt.ticks),
    frames: attempt.frames.length,
    poses: attempt.poses.length,
    distanceMeters: distance(attempt),
    routeLengthMeters: Math.round(course.length * 100) / 100,
    splits: attempt.splits.map((tick, index) => ({ gate: course.gates[index].id, tick, ...splitComparison(attempt.splits, attempt.reference, index) })),
    reference: attempt.reference ?? null,
  };
}

function jumpClearances(attempt: Attempt) {
  assert.equal(attempt.frames.filter(frame => frame[2] & 1).length, approaches.length);
  return approaches.map(approach => {
    const bar = LONG.colliders.find(collider => collider.id === approach.barId);
    assert.ok(bar, `missing ${approach.barId}`);
    const sideAxis = approach.axis === 'z' ? 'x' : 'z';
    for (let tick = 1; tick <= attempt.ticks; tick++) {
      const before = attempt.poses[tick - 1];
      const after = attempt.poses[tick];
      const from = (before[approach.axis] - bar.c[approach.axis]) * approach.sign;
      const to = (after[approach.axis] - bar.c[approach.axis]) * approach.sign;
      if (from >= 0 || to < 0) continue;
      const proportion = -from / (to - from);
      const across = before[sideAxis] + (after[sideAxis] - before[sideAxis]) * proportion;
      if (Math.abs(across - bar.c[sideAxis]) > bar.h[sideAxis]) continue;
      const height = before.y + (after.y - before.y) * proportion;
      const clearance = height - TUNE.torsoR - bar.c.y - bar.h.y;
      if (clearance <= 0) continue;
      return { bar: bar.id, tick, clearanceMeters: Math.round(clearance * 1000) / 1000 };
    }
    assert.fail(`the player did not jump above ${bar.id}`);
  });
}

const classicTape = readFileSync('qa/reference-attempt.json', 'utf8');
const classic = importTape(classicTape);
let normal: Attempt;
let normalEvidence: object | undefined;
let resetEvidence: object | undefined;
let isolationEvidence: object | undefined;

test('the longer route clears all nineteen gates and all three bars with an exact prior ghost', () => {
  assert.equal(classic.finished, true);
  assert.equal(classic.ticks, 1317);
  assert.equal(LONG.gates.length, 19);
  const trial = new Trial(LONG.id);
  trial.start();
  startClock(trial);
  normal = completeRoute(trial);
  assert.equal(normal.reference, null);
  assert.equal(trial.best, normal);
  assert.ok(LONG.length >= CLASSIC.length * 2);
  assert.ok(distance(normal) >= distance(classic) * 2);
  assert.ok(normal.ticks >= classic.ticks * 2);
  const bars = jumpClearances(normal);

  trial.retry();
  assert.equal(trial.raceGhost, normal);
  startClock(trial);
  const repeated = completeRoute(trial, () => {
    assert.deepEqual(trial.ghostPose(), trial.displayPose());
  });
  assertSameRun(repeated, normal);
  assert.equal(trial.newBest, false);
  assert.equal(trial.best, normal);
  assert.ok(repeated.reference);
  for (const [index, tick] of repeated.splits.entries()) {
    assert.deepEqual(splitComparison(repeated.splits, repeated.reference, index), {
      sector: tick - (repeated.splits[index - 1] ?? 0), cumulativeDelta: 0, sectorDelta: 0,
    });
  }
  assert.equal(describeDelta(0), 'Level with ghost');
  assert.equal(describeDelta(0, true), 'Same sector time');
  normalEvidence = { classic: summarize(classic, CLASSIC), first: summarize(normal, LONG), repeated: summarize(repeated, LONG), bars };
});

test('pause freezes a live ghost and reset keeps only the partial tape for a fresh, full-score retry', () => {
  const trial = new Trial(LONG.id);
  trial.start(normal, 'Completed reference');
  startClock(trial);
  const advance = followRoute(trial);
  while (trial.mode === 'running' && trial.nextGate < 4) advance();
  assert.equal(trial.nextGate, 4);
  for (let tick = 0; tick < 15; tick++) advance();
  const pausedTick = trial.ticks;
  const pausedSnapshot = trial.snapshot(false, 'Paused');
  const pausedPose = trial.displayPose();
  const pausedGhostPose = trial.ghostPose();
  assert.ok(pausedGhostPose);
  trial.pause();
  for (let tick = 0; tick < 120; tick++) trial.step({ ...emptyInput(), mx: 1, jump: true });
  assert.equal(trial.mode, 'paused');
  assertSameRun(trial.snapshot(false, 'Paused'), pausedSnapshot);
  assert.deepEqual(trial.displayPose(), pausedPose);
  assert.deepEqual(trial.ghostPose(), pausedGhostPose);
  assert.equal(trial.history.length, 0);
  assert.equal(trial.best, null);

  trial.reset();
  assert.equal(trial.mode, 'ready');
  assert.equal(trial.ticks, 0);
  assert.equal(trial.nextGate, 0);
  assert.equal(trial.result, null);
  const partial = trial.last;
  assert.ok(partial);
  assert.equal(partial.reason, 'Reset');
  assertSameRun(partial, pausedSnapshot);
  assert.equal(trial.ghostChoice, 'last');
  assert.equal(trial.ghost, partial);
  assert.deepEqual(trial.history, [partial]);
  assert.equal(trial.best, null);

  trial.retry();
  assert.equal(trial.raceGhost, partial);
  startClock(trial);
  let finalGhostPoseTick = 0;
  let firstMissingGhostPoseTick = 0;
  const rerun = completeRoute(trial, () => {
    if (trial.ticks === partial.ticks) {
      assert.deepEqual(trial.ghostPose(), partial.poses.at(-1));
      finalGhostPoseTick = trial.ticks;
    }
    if (trial.ticks === partial.ticks + 1) {
      assert.equal(trial.ghostPose(), null);
      firstMissingGhostPoseTick = trial.ticks;
    }
  });
  assert.equal(finalGhostPoseTick, pausedTick);
  assert.equal(firstMissingGhostPoseTick, pausedTick + 1);
  assertSameRun(rerun, normal);
  assert.equal(trial.best, rerun);
  assert.equal(trial.newBest, true);
  assert.deepEqual(trial.history, [rerun, partial]);
  assert.equal(rerun.reference?.finished, false);
  assert.equal(rerun.reference?.ticks, partial.ticks);
  for (const [index, tick] of rerun.splits.entries()) {
    const delta = index < partial.splits.length ? 0 : null;
    assert.deepEqual(splitComparison(rerun.splits, rerun.reference, index), {
      sector: tick - (rerun.splits[index - 1] ?? 0), cumulativeDelta: delta, sectorDelta: delta,
    });
  }
  resetEvidence = {
    pausedInputFrames: 120,
    pausedAtTick: pausedTick,
    pausedPlayerPose: pausedPose,
    pausedGhostPose,
    pausePreservedClockFramesSplitsAndPoses: true,
    partial: summarize(partial, LONG),
    finalGhostPoseTick,
    firstMissingGhostPoseTick,
    rerunMatchesNormalFramesAndPoses: true,
    scoredRuns: trial.history.filter(attempt => attempt.finished).length,
    rerun: summarize(rerun, LONG),
  };
});

test('classic and alternate tapes replay deterministically with separate records and signed deltas', () => {
  const trial = new Trial();
  trial.start();
  startClock(trial);
  for (const frame of classic.frames) trial.step(unpack(frame));
  const classicBest = trial.best;
  assert.ok(classicBest);
  assertSameRun(classicBest, classic);
  const longTape = exportTape(normal);
  assert.equal(exportTape(classic), classicTape.trim());
  assertSameRun(importTape(exportTape(classic)), classic);
  assertSameRun(importTape(longTape), normal);
  const outdated = JSON.parse(longTape); outdated.course = 'long-way-home-1';
  assert.throws(() => importTape(JSON.stringify(outdated)), /Incompatible/);

  assert.equal(trial.setCourse(LONG.id), true);
  assert.equal(trial.ghost, null);
  assert.equal(trial.last, null);
  assert.equal(trial.best, null);
  assert.deepEqual(trial.history, []);
  trial.start(classicBest);
  assert.equal(trial.raceGhost, null);
  startClock(trial);
  assert.equal(trial.setCourse(CLASSIC.id), false);
  for (const frame of normal.frames) trial.step(unpack(frame));
  const longBest = trial.best;
  assert.ok(longBest);
  assertSameRun(longBest, normal);
  assert.deepEqual(trial.history, [longBest]);
  assert.equal(trial.setCourse(CLASSIC.id), true);
  assert.equal(trial.best, classicBest);
  assert.equal(trial.ghost, classicBest);
  assert.deepEqual(trial.history, [classicBest]);
  assert.equal(trial.setCourse(LONG.id), true);
  assert.equal(trial.ghost, longBest);
  assert.equal(trial.last, longBest);
  assert.deepEqual(trial.history, [longBest]);

  const reference = { label: 'Known split offset', ticks: 330, splits: [150, 330], finished: true };
  const playerSplits = [120, 360];
  const quicker = splitComparison(playerSplits, reference, 0);
  const slower = splitComparison(playerSplits, reference, 1);
  assert.deepEqual(quicker, { sector: 120, cumulativeDelta: -30, sectorDelta: -30 });
  assert.deepEqual(slower, { sector: 240, cumulativeDelta: 30, sectorDelta: 60 });
  assert.equal(describeDelta(-30), '0.50s ahead');
  assert.equal(describeDelta(30), '0.50s behind');
  assert.equal(describeDelta(-30, true), '0.50s quicker');
  assert.equal(describeDelta(60, true), '1.00s slower');
  isolationEvidence = { classicBestTicks: classicBest.ticks, longBestTicks: longBest.ticks, rejectedCrossCourseReference: true, identicalImportedFramesAndPoses: [CLASSIC.id, LONG.id], quicker, slower };
});

after(() => {
  if (!normalEvidence || !resetEvidence || !isolationEvidence) return;
  writeFileSync('qa/long-reference-attempt.json', exportTape(normal));
  writeFileSync('qa/expansion-comparison.json', JSON.stringify({
    build: BUILD,
    source: 'Scripted movement inputs through the production Player motor and Ghost Lab trial simulation.',
    normal: normalEvidence,
    pauseResetRetry: resetEvidence,
    isolation: isolationEvidence,
  }, null, 2) + '\n');
});
