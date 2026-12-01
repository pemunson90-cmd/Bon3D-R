import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { DT, GATES, HZ, LIMIT, FixedClock, Trial, exportTape, importTape, poseOf, timeText, type Attempt } from '../core';
import { emptyInput } from '../../../src/sim/player';

function countdown(t: Trial) { for (let i = 0; i < 180; i++) t.step(emptyInput()); }

// This is an ordinary-input route follower. It points the production Player motor at the next
// ordered ring and uses one real jump over the hop-bar; it never teleports or edits trial state.
function runRoute(t: Trial, maxTicks = LIMIT): Attempt {
  if (t.mode === 'ready' || t.mode === 'finished') t.start();
  countdown(t);
  let jumpSpent = false;
  for (let n = 0; n < maxTicks && t.mode === 'running'; n++) {
    const p = t.player;
    const target = GATES[t.nextGate];
    const dx = target.x - p.pos.x, dz = target.z - p.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    const i = emptyInput();
    const scale = Math.min(1, d / 2.2);
    i.mx = dx / d * scale; i.mz = dz / d * scale;
    // The hop-bar spans z=0.65..1.35. Jump once, on approach from the north.
    const atBar = t.nextGate === 5 && p.pos.x > 17 && p.pos.x < 25 && p.pos.z > -1 && p.pos.z < 4.2;
    if (atBar && !jumpSpent && p.grounded) { i.jump = true; i.jumpHeld = true; jumpSpent = true; }
    else if (!p.grounded && jumpSpent && p.vel.y > -0.5) i.jumpHeld = true;
    if (p.grounded && p.pos.z < -3) jumpSpent = false;
    t.step(i);
  }
  assert.equal(t.mode, 'finished', `route did not terminate; tick=${t.ticks}, next gate=${t.nextGate}, pose=${JSON.stringify(poseOf(t.player))}`);
  return t.result!;
}

test('ordinary inputs complete all eight gates in order with exact tick and split accounting', () => {
  const t = new Trial();
  const a = runRoute(t);
  assert.equal(a.finished, true, `${a.reason}; tick=${a.ticks}, splits=${a.splits.join(',')}, pose=${JSON.stringify(a.poses.at(-1))}`);
  assert.equal(a.reason, 'Finished');
  assert.equal(a.frames.length, a.ticks);
  assert.equal(a.poses.length, a.ticks + 1);
  assert.equal(a.splits.length, GATES.length);
  assert.ok(a.splits.every((v, i) => Number.isInteger(v) && v > (a.splits[i - 1] ?? 0) && v <= a.ticks));
  assert.equal(a.splits.at(-1), a.ticks);
  assert.ok(a.frames.some(f => f[2] & 1), 'the route must contain a real jump input');
  assert.deepEqual(t.history[0], a);
  assert.equal(t.best?.ticks, a.ticks);
  assert.equal(t.newBest, true);
  writeFileSync('qa/reference-attempt.json', exportTape(a));
  writeFileSync('qa/route-evidence.json', JSON.stringify({ source: 'Scripted ordinary-input route follower, not a human record', ticks: a.ticks, time: timeText(a.ticks), splits: a.splits, ringNames: GATES.map(g => g.name), inputFrames: a.frames.length, poses: a.poses.length, finished: a.finished }, null, 2) + '\n');
});

test('pause, countdown, reset and personal best keep elapsed race time and incomplete attempts separate', () => {
  const t = new Trial();
  t.start();
  t.step(emptyInput());
  assert.equal(t.countdown, 179);
  assert.equal(t.ticks, 0);
  t.pause();
  for (let i = 0; i < 30; i++) t.step({ ...emptyInput(), mx: 1 });
  assert.equal(t.countdown, 179);
  t.pause();
  for (let i = 0; i < 178; i++) t.step(emptyInput());
  assert.equal(t.mode, 'countdown');
  t.step(emptyInput());
  assert.equal(t.mode, 'running');
  for (let i = 0; i < 12; i++) t.step({ ...emptyInput(), mz: -1 });
  const scoredTicks = t.ticks;
  t.pause();
  for (let i = 0; i < 20; i++) t.step({ ...emptyInput(), mz: 1 });
  assert.equal(t.ticks, scoredTicks);
  t.pause();
  t.reset();
  assert.equal(t.mode, 'ready');
  assert.equal(t.ticks, 0);
  assert.equal(t.last?.finished, false);
  assert.equal(t.last?.reason, 'Reset');
  assert.equal(t.best, null);
  assert.equal(t.newBest, false);

  const best = runRoute(t);
  assert.equal(t.best?.ticks, best.ticks);
  assert.equal(t.newBest, true);
  t.start();
  assert.equal(t.raceGhost?.ticks, best.ticks);
  const second = runRoute(t);
  assert.equal(second.ticks, best.ticks);
  assert.equal(t.newBest, false, 'an equal time is not a new PB');
  assert.equal(t.best?.ticks, best.ticks);
});

test('the same per-frame tape replays identical rev, form, jump and glide motor states', () => {
  const frames: ReturnType<typeof emptyInput>[] = [];
  for (let n = 0; n < 220; n++) {
    const i = emptyInput();
    i.mx = n < 45 ? 0.6 : 0.15; i.mz = n < 45 ? -0.8 : -0.99;
    i.charge = n < 45;
    if (n === 75) i.form = true;
    if (n === 82 || n === 100) i.jump = true;
    if (n >= 82 && n < 145) i.jumpHeld = true;
    frames.push(i);
  }
  const simulate = () => {
    const t = new Trial(); t.start(); countdown(t);
    const states: unknown[] = [];
    for (const i of frames) {
      t.step(i);
      states.push({ pose: poseOf(t.player), vel: { ...t.player.vel }, grounded: t.player.grounded, airJumps: t.player.airJumps, glideT: t.player.glideT, boostT: t.player.boostT });
    }
    assert.deepEqual(importTape(exportTape(t.snapshot(false, 'Verification'))).poses, t.poses);
    return states;
  };
  assert.deepEqual(simulate(), simulate());
  const observed = simulate() as { pose: { form: string; gliding: boolean; charge: number }; grounded: boolean; airJumps: number; boostT: number }[];
  assert.ok(observed.some(s => s.pose.charge > 0.9));
  assert.ok(observed.some(s => s.boostT > 0));
  assert.ok(observed.some(s => s.pose.form === 'upright'));
  assert.ok(observed.some(s => s.airJumps === 1));
  assert.ok(observed.some(s => s.pose.gliding), 'the held jump tape should exercise glide');
});

test('FixedClock partitions preserve all ordinary ticks and a long hitch pauses cleanly', () => {
  const make = () => { const t = new Trial(); t.start(); return { t, c: new FixedClock() }; };
  const runParts = (parts: number[]) => {
    const { t, c } = make(); let inputTick = 0;
    for (const seconds of parts) c.advance(seconds, t, () => {
      const i = emptyInput(); i.mx = inputTick++ < 75 ? 0.4 : -0.2; i.mz = -0.8; return i;
    });
    return { t, c, inputTick };
  };
  const a = runParts(Array(480).fill(1 / 120));
  const b = runParts(Array(120).fill(1 / 30));
  assert.equal(a.t.countdown, b.t.countdown);
  assert.equal(a.t.ticks, b.t.ticks);
  assert.deepEqual(a.t.frames, b.t.frames);
  assert.deepEqual(a.t.poses, b.t.poses);
  assert.equal(a.inputTick, b.inputTick);
  assert.equal(DT, 1 / HZ);
  assert.equal(a.t.mode, 'running');
  assert.ok(a.t.ticks > 0, 'partition comparison must include live motor ticks after countdown');

  const before = a.t.ticks;
  assert.equal(a.c.advance(0.75, a.t, () => ({ ...emptyInput(), mx: 1 })), 0);
  assert.equal(a.t.mode, 'paused');
  assert.equal(a.t.ticks, before);
  assert.equal(a.c.remainder, 0);
});

test('import re-simulates a valid tape and rejects invalid or state-forged tapes', () => {
  const original = runRoute(new Trial());
  const rebuilt = importTape(exportTape(original));
  assert.equal(rebuilt.finished, true);
  assert.equal(rebuilt.ticks, original.ticks);
  assert.deepEqual(rebuilt.splits, original.splits);
  assert.deepEqual(rebuilt.poses, original.poses);
  assert.throws(() => importTape(JSON.stringify({ version: 1, course: 'other-course', hz: HZ, frames: original.frames })), /Incompatible/);
  assert.throws(() => importTape(JSON.stringify({ version: 1, course: original.course, hz: HZ, frames: [[2, 0, 0]] })), /Invalid movement/);
  assert.throws(() => importTape(JSON.stringify({ version: 1, course: original.course, hz: HZ, frames: [[0, 0, 4294967296]] })), /Invalid movement/);
  const withForgedScore = JSON.stringify({ version: 1, course: original.course, hz: HZ, frames: original.frames, finished: true, ticks: 1, splits: [1] });
  const forged = importTape(withForgedScore);
  assert.equal(forged.finished, true);
  assert.equal(forged.ticks, original.ticks);
  assert.deepEqual(forged.splits, original.splits);
  assert.throws(() => importTape(JSON.stringify({ version: 1, course: original.course, hz: HZ, frames: [...original.frames, [0, 0, 0]] })), /terminal state/);
});
