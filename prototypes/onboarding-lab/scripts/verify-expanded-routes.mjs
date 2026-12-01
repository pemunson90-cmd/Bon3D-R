import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Lab, RINGS, dt, freshInput } from '../src/lab.mjs';
import { REV_MARKERS } from '../src/routes.mjs';

const results = [];
const traces = {};
const round = value => value === null ? null : +value.toFixed(2);

function snapshot(lab) {
  const { x, y, z } = lab.player.pos;
  return {
    seconds: round(lab.time),
    position: [x, y, z].map(round),
    form: lab.player.form,
    speed: round(lab.player.speedH()),
    context: lab.context,
    progress: [...lab.done],
    cart: lab.cart?.seg ?? null,
  };
}

function step(lab, input = {}) {
  lab.step({ ...freshInput(), ...input });
}

function until(lab, label, predicate, input = () => ({}), maxSeconds = 9) {
  for (let frame = 0; frame < Math.ceil(maxSeconds / dt) && !predicate(); frame++) {
    step(lab, input());
  }
  assert.ok(predicate(), `${label}: ${JSON.stringify(snapshot(lab))}`);
}

function steer(lab, x, z) {
  const dx = x - lab.player.pos.x;
  const dz = z - lab.player.pos.z;
  const distance = Math.hypot(dx, dz);
  return distance > 0 ? { mx: dx / distance, mz: dz / distance } : {};
}

function moveTo(lab, x, z, radius = .45) {
  until(lab, `Reach (${x}, ${z})`,
    () => Math.hypot(x - lab.player.pos.x, z - lab.player.pos.z) < radius,
    () => steer(lab, x, z));
}

function follow(lab, points) {
  for (const [x, z] of points) moveTo(lab, x, z);
}

function interact(lab, context) {
  assert.equal(lab.context, context, JSON.stringify(snapshot(lab)));
  step(lab, { interact: true });
}

function brake(lab, label, condition) {
  until(lab, label, condition, () => ({ charge: true }));
}

function begin(lab, mark) {
  mark('Fresh launch');
  for (const [index, [x, z]] of RINGS.entries()) {
    until(lab, `Reach movement ring ${index + 1}`, () => lab.ring > index, () => steer(lab, x, z));
  }
  moveTo(lab, 13, 6);
  brake(lab, 'Brake in the first bay', () => lab.braked);
  assert.ok(lab.movementDone);
  mark('Braked at the original bay');
  moveTo(lab, 14, 24);
}

function cut(lab, approach, z) {
  const barrier = lab.barriers.find(item => item.col.id === `${approach}_bramble`);
  moveTo(lab, 37.4, z, .22);
  assert.ok(barrier.col.on);
  step(lab, { mx: 1, attack: true });
  until(lab, `Poke the ${approach} brambles`, () => !barrier.col.on, () => ({ mx: 1 }));
  assert.deepEqual([...lab.approaches], [approach]);
  assert.equal(lab.barriers.filter(item => !item.col.on).length, 1);
}

function borrow(lab) {
  moveTo(lab, 51, 48, .9);
  interact(lab, 'BORROW LEGS');
  assert.equal(lab.player.form, 'upright');
}

function jumpShelf(lab, startX, targetX) {
  moveTo(lab, startX, 48, .22);
  const onShelf = () => lab.player.pos.x > targetX && lab.player.pos.y - lab.player.r > 1.2 && lab.player.grounded;
  step(lab, { mx: 1, jump: true, jumpHeld: true });
  until(lab, `Land on the shelf beyond x=${targetX}`, onShelf, () => ({ mx: 1, jumpHeld: true }), 1.4);
}

function railRoundTrip(lab, mark, scenic) {
  follow(lab, [[59, 24], [59, 0]]);
  interact(lab, 'RIDE TO BELFRY');
  assert.equal(lab.cart?.seg, 'seg_a');
  if (scenic) step(lab, { railX: 1 });
  const segment = scenic ? 'seg_scenic' : 'seg_direct';
  until(lab, `Enter ${segment}`, () => lab.cart?.seg === segment, undefined, 20);
  mark(scenic ? 'Enter Scenic Skull Loop' : 'Enter Belfry Express');
  until(lab, 'Arrive at Belfry Works', () => lab.cart === null, () => {
    const cart = lab.cart;
    const jump = scenic && cart.seg === 'seg_scenic' && cart.hop === 0 &&
      lab.hopBars.some(bar => !cart.hitBars.has(bar.id) && bar.s - cart.s > 1 && bar.s - cart.s < 3);
    return { jump };
  }, 25);
  assert.equal(lab.lastHops, scenic ? 3 : 0);
  assert.equal(lab.railBest, scenic ? 3 : 0);
  assert.equal(lab.player.health, 4);
  assert.deepEqual([...lab.ridden], [segment]);
  mark('Arrive at Belfry Works');
  interact(lab, 'RETURN TO DEAD END');
  until(lab, 'Return to Dead End', () => lab.cart === null, undefined, 25);
  assert.ok(lab.returned);
  mark('Return to Dead End');
}

function closeLoop(lab, mark) {
  moveTo(lab, 44, 24);
  assert.ok(lab.returnGate.on);
  interact(lab, 'OPEN RETURN CUT');
  assert.ok(lab.returnOpen && !lab.returnGate.on);
  mark('Open the return cut from the station side');
  follow(lab, [[40, 24], [14, 24], [14, 7]]);
  brake(lab, 'Brake at home and close the loop', () => lab.loopClosed);
  assert.ok(lab.complete);
  mark('Close the first-visit loop at the starting bay');
  for (let frame = 0; frame < 20; frame++) step(lab, { charge: true });
  for (const event of ['legs', 'cut', 'shelf', 'shortcut', 'passage', 'branch', 'return_cut', 'complete', 'loop_complete']) {
    assert.equal(lab.history.filter(record => record.id === event).length, 1, `One ${event} event`);
  }
  assert.equal(lab.history.filter(record => record.id === 'arrive').length, 2);
  assert.equal(lab.history.filter(record => record.id === 'sign').length, 0);
  assert.equal(lab.signRead, false);
  assert.equal(lab.resets, 0);
}

function scenario(id, fixture, run) {
  const lab = new Lab();
  const waypoints = [];
  const mark = action => waypoints.push({ action, ...snapshot(lab) });
  try {
    run(lab, mark);
    results.push({ id, fixture, result: 'pass' });
  } catch (error) {
    results.push({ id, fixture, result: 'fail', error: error.message });
    mark('Last state before the failed assertion');
  }
  traces[id] = {
    fixture,
    seconds: round(lab.time),
    loopClosedSeconds: round(lab.loopFinishedAt),
    fiveActionsSeconds: round(lab.finishedAt),
    revBestSeconds: round(lab.revBest),
    bodyBestSeconds: round(lab.bodyBest),
    approaches: [...lab.approaches],
    scenicHopsBest: lab.railBest,
    waypoints,
    events: lab.history,
  };
}

scenario('outer-first-visit', 'Fresh Lab and ordinary action inputs, with optional timed practice', (lab, mark) => {
  begin(lab, mark);
  moveTo(lab, 5, 24);
  interact(lab, 'START REV CIRCUIT');
  until(lab, 'Face the first Rev marker', () => Math.abs(lab.player.yaw) < .2, () => ({ mz: 1 }), 1);
  until(lab, 'Charge the Rev Roll', () => lab.player.charge > .95, () => ({ charge: true }), 2);
  step(lab, { mz: 1 });
  assert.ok(lab.revRun?.boosted && lab.player.boostT > 0);
  for (const [index, [x, z]] of REV_MARKERS.entries()) {
    until(lab, `Pass Rev marker ${index + 1}`, () => lab.revRun?.marker > index, () => steer(lab, x, z));
  }
  moveTo(lab, 31, 66);
  brake(lab, 'Finish the Rev circuit with a brake', () => lab.revCompleted === 1);
  assert.ok(lab.revBest > 0);
  mark('Finish the Rev circuit');
  cut(lab, 'outer', 66);
  mark('Poke the outer brambles');
  follow(lab, [[43, 66], [51, 61]]);
  borrow(lab);
  moveTo(lab, 54, 54);
  interact(lab, 'START BODY RELAY');
  jumpShelf(lab, 56.9, 59);
  assert.ok(lab.shelf && lab.bodyRun?.stage === 1);
  mark('Land on the first relay shelf');
  moveTo(lab, 66, 48);
  step(lab, { form: true });
  assert.equal(lab.player.form, 'torso');
  moveTo(lab, 77, 48);
  assert.ok(lab.bodyRun?.stage === 2);
  assert.deepEqual([...lab.passages], ['practice']);
  assert.ok(lab.history.some(event => event.id === 'passage' && event.text === 'practice crossed from west'));
  mark('Roll through the relay pipe west to east');
  step(lab, { form: true });
  jumpShelf(lab, 80.9, 83);
  moveTo(lab, 85.5, 48, .2);
  step(lab, { mx: 1, attack: true });
  until(lab, 'Poke the elevated relay target', () => lab.bodyCompleted === 1, () => ({ mx: 1 }), 2);
  assert.ok(lab.bodyBest > 0);
  mark('Finish the Body Relay on the high target');
  follow(lab, [[90, 57], [97.5, 61], [97.5, 74], [95, 74]]);
  mark('Skirt the outlook and round the outer path');
  follow(lab, [[97.5, 61], [95, 46], [88, 26]]);
  railRoundTrip(lab, mark, false);
  moveTo(lab, 59, 24);
  closeLoop(lab, mark);
});

scenario('inner-no-coaching', 'Fresh Lab and ordinary action inputs, no sign or coaching interaction', (lab, mark) => {
  begin(lab, mark);
  follow(lab, [[25, 30], [31, 40]]);
  cut(lab, 'inner', 40);
  mark('Poke the inner brambles');
  follow(lab, [[43, 40], [51, 40]]);
  borrow(lab);
  jumpShelf(lab, 56.9, 59);
  assert.ok(lab.shelf);
  follow(lab, [[65, 48], [65, 36], [82, 36], [82, 24]]);
  assert.equal(lab.player.form, 'upright');
  assert.equal(lab.shortcut, false);
  mark('Stay upright around the north bypass');
  railRoundTrip(lab, mark, true);
  follow(lab, [[59, 24], [82, 24], [82, 36], [78, 48]]);
  step(lab, { form: true });
  assert.equal(lab.player.form, 'torso');
  moveTo(lab, 66, 48);
  assert.deepEqual([...lab.passages], ['practice']);
  assert.ok(lab.shortcut);
  assert.ok(lab.history.some(event => event.id === 'passage' && event.text === 'practice crossed from east'));
  mark('Earn first passage credit from the east');
  follow(lab, [[66, 36], [44, 36]]);
  closeLoop(lab, mark);
  assert.equal(lab.revBest, null);
  assert.equal(lab.bodyBest, null);
});

scenario('interrupted-passage', 'Isolated positioning fixture, then ordinary action inputs', (lab, mark) => {
  lab.player.teleport(66, .5, 48, Math.PI / 2);
  moveTo(lab, 71, 48);
  assert.equal(lab.passageTracking.get('practice'), 'west');
  mark('Enter from the west without crossing');
  follow(lab, [[66, 48], [65, 36], [82, 36], [79, 48]]);
  assert.ok(lab.player.pos.x > 75.5, 'Reach the east side by the detour');
  assert.equal(lab.passageTracking.has('practice'), false);
  assert.equal(lab.shortcut, false);
  assert.equal(lab.passages.size, 0);
  assert.ok(lab.history.every(event => event.id !== 'passage' && event.id !== 'shortcut'));
  mark('Reach the east mouth with no passage credit');
});

const scope = 'Synthetic 60 Hz lab inputs with scripted steering. Prompt presentation, rendering, audio, physical devices, and human pacing are outside this run.';
const write = (path, value) => writeFileSync(new URL(path, import.meta.url), `${JSON.stringify(value, null, 2)}\n`);
write('../evidence/expanded-results.json', { scope, results });
write('../evidence/expanded-traces.json', { scope, traces });
for (const result of results) console.log(`${result.result.toUpperCase()} ${result.id}${result.error ? ` | ${result.error}` : ''}`);
if (results.some(result => result.result === 'fail')) process.exitCode = 1;
