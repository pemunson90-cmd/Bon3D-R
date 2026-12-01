import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Lab, RINGS, dt, freshInput } from '../src/lab.mjs';

const route = [];
const bypassRoute = [];
const results = [];

function describe(lab) {
  const player = lab.player;
  return {
    time: +lab.time.toFixed(2),
    position: Object.fromEntries(Object.entries(player.pos).map(([key, value]) => [key, +value.toFixed(2)])),
    form: player.form,
    speed: +player.speedH().toFixed(2),
    lessonProgress: lab.done,
    context: lab.context,
    cartSegment: lab.cart?.seg ?? null,
  };
}

function step(lab, input = {}) {
  lab.step({ ...freshInput(), ...input });
}

function until(lab, done, label, input = () => ({}), seconds = 8) {
  for (let frame = 0; frame < Math.ceil(seconds / dt) && !done(); frame++) step(lab, input(frame));
  assert.ok(done(), `${label}: ${JSON.stringify(describe(lab))}`);
}

function steer(lab, x, z, magnitude = 1) {
  const dx = x - lab.player.pos.x;
  const dz = z - lab.player.pos.z;
  const distance = Math.hypot(dx, dz);
  return distance > 0 ? { mx: dx / distance * magnitude, mz: dz / distance * magnitude } : {};
}

function moveTo(lab, x, z, radius = .5) {
  until(lab, () => Math.hypot(x - lab.player.pos.x, z - lab.player.pos.z) < radius,
    `Reach (${x}, ${z})`, () => steer(lab, x, z));
}

function mark(lab, action) {
  route.push({ action, ...describe(lab) });
}

function check(name, fixture, run) {
  try {
    run();
    results.push({ name, fixture, result: 'pass' });
  } catch (error) {
    results.push({ name, fixture, result: 'fail', error: error.message });
  }
}

const lab = new Lab();
check('Movement markers and brake', 'Fresh Lab, simulated ordinary inputs', () => {
  mark(lab, 'Fresh launch');
  for (const [index, [x, z]] of RINGS.entries()) {
    until(lab, () => lab.ring > index, `Pass marker ${index + 1}`, () => steer(lab, x, z));
    mark(lab, `Pass marker ${index + 1}`);
  }
  moveTo(lab, 13, 6);
  assert.ok(lab.player.speedH() > .8, 'Approach brake bay with momentum');
  until(lab, () => lab.braked, 'Brake in the bay', () => ({ charge: true }));
  assert.ok(lab.done[0]);
  mark(lab, 'Brake in the bay');
});

check('Poke cuts the brambles', 'Fresh route continued through simulation', () => {
  moveTo(lab, 17.4, 6, .28);
  assert.equal(lab.bramble.on, true, 'Barrier is still solid before Poke');
  step(lab, { mx: 1, attack: true });
  until(lab, () => lab.poked, 'Cut brambles', () => ({ mx: 1 }));
  assert.equal(lab.bramble.on, false, 'Cut removes the solid barrier');
  mark(lab, 'Cut the brambles');
});

check('Borrow legs, jump and swap', 'Fresh route continued through simulation', () => {
  moveTo(lab, 26, 6);
  assert.equal(lab.context, 'BORROW LEGS');
  step(lab, { interact: true });
  assert.equal(lab.legs, true);
  assert.equal(lab.player.form, 'upright');
  mark(lab, 'Borrow legs');
  moveTo(lab, 31, 6, .25);
  step(lab, { mx: 1, jump: true, jumpHeld: true });
  until(lab, () => lab.shelf, 'Land on the high shelf', () => ({ mx: 1, jumpHeld: true }));
  mark(lab, 'Land on the high shelf');
  moveTo(lab, 43, 6);
  step(lab, { form: true });
  assert.equal(lab.player.form, 'torso');
  assert.ok(lab.done[2]);
  mark(lab, 'Swap to torso');
});

check('Low roof blocks assembly and the torso shortcut connects', 'Fresh route inside the real practice cut', () => {
  moveTo(lab, 49, 6, .2);
  step(lab, { form: true });
  assert.equal(lab.player.form, 'torso');
  assert.ok(lab.history.at(-1).id === 'blocked' && /roof/i.test(lab.history.at(-1).text));
  mark(lab, 'Try to stand inside the low cut');
  moveTo(lab, 54, 6);
  assert.ok(lab.shortcut && lab.done[3]);
  mark(lab, 'Exit the low cut');
});

function ride(lab, choice, segment, destination, seconds = 25, hop = false) {
  step(lab, { interact: true });
  assert.ok(lab.cart, 'Board via the platform prompt');
  if (choice) step(lab, { railX: choice });
  until(lab, () => lab.cart?.seg === segment, `Take ${segment}`, undefined, seconds);
  mark(lab, `Enter ${segment}`);
  until(lab, () => lab.cart === null, `Arrive at ${destination}`, () => {
    const c=lab.cart;
    return { jump: hop && c?.seg==='seg_scenic' && c.hop===0 && lab.hopBars.some(b=>!c.hitBars.has(b.id)&&b.s-c.s<3&&b.s-c.s>1) };
  }, seconds);
  assert.equal(lab.context, destination);
  mark(lab, `Arrive at ${destination}`);
}

check('Express branch, return, and Scenic branch', 'Fresh route continued through simulation', () => {
  moveTo(lab, 59, 0);
  assert.equal(lab.context, 'RIDE TO BELFRY');
  ride(lab, 0, 'seg_direct', 'RETURN TO DEAD END');
  assert.ok(lab.ridden.has('seg_direct') && lab.complete);
  ride(lab, 0, 'seg_direct', 'RIDE TO BELFRY');
  ride(lab, 1, 'seg_scenic', 'RETURN TO DEAD END');
  assert.ok(lab.ridden.has('seg_scenic'));
  assert.equal(lab.player.health, 1, 'Three missed hop bars leave a safe arrival');
  assert.equal(lab.lastHops, 0);
  ride(lab, 0, 'seg_direct', 'RIDE TO BELFRY');
  ride(lab, 1, 'seg_scenic', 'RETURN TO DEAD END', 25, true);
  assert.equal(lab.lastHops, 3, 'Timed jump inputs clear every scenic bar');
  assert.equal(lab.player.health, 4);
  ride(lab, 0, 'seg_direct', 'RIDE TO BELFRY');
  assert.equal(lab.history.filter(event => event.id === 'complete').length, 1);
});

check('Recover to the current checkpoint', 'Fresh route, same method the pause menu invokes', () => {
  assert.ok(lab.complete);
  const checkpoint = { ...lab.checkpoint };
  moveTo(lab, 61, 4);
  assert.ok(lab.player.speedH() > 0);
  lab.resetPosition();
  assert.deepEqual(lab.player.pos, checkpoint);
  assert.equal(lab.player.speedH(), 0);
  assert.ok(lab.complete && lab.legs && lab.resets === 1);
  mark(lab, 'Recover to the platform checkpoint');
});

check('Reuse the low cut from the station side', 'Completed fresh route, simulated ordinary inputs', () => {
  assert.ok(lab.complete);
  const progress = [...lab.done];
  const finishedAt = lab.finishedAt;
  const checkpoint = { ...lab.checkpoint };
  moveTo(lab, 54, 6);
  moveTo(lab, 49, 6, .2);
  assert.equal(lab.player.form, 'torso');
  mark(lab, 'Enter the low cut from the station side');
  moveTo(lab, 44, 6);
  assert.deepEqual(lab.done, progress);
  assert.deepEqual(lab.checkpoint, checkpoint);
  assert.equal(lab.finishedAt, finishedAt);
  assert.equal(lab.history.filter(event => event.id === 'shortcut').length, 1);
  mark(lab, 'Exit the low cut on the shelf side');
});

check('Upright north bypass connects to the station', 'Isolated fixture places the player after the shelf, with legs already borrowed', () => {
  const fixture = new Lab();
  fixture.legs = true;
  fixture.player.teleport(43, .5, 6, Math.PI / 2);
  step(fixture, { form: true });
  bypassRoute.push({ action: 'Begin upright on the shelf side', ...describe(fixture) });
  moveTo(fixture, 44, -14);
  moveTo(fixture, 54, -14);
  bypassRoute.push({ action: 'Round the north end of the wall', ...describe(fixture) });
  moveTo(fixture, 59, 0);
  assert.equal(fixture.player.form, 'upright');
  assert.equal(fixture.context, 'RIDE TO BELFRY');
  assert.equal(fixture.shortcut, false);
  assert.equal(fixture.tunnelEntry, false);
  bypassRoute.push({ action: 'Reach the station entrance', ...describe(fixture) });
});

check('Rev Roll cannot cut brambles', 'Isolated fixture places a torso facing the barrier, then uses ordinary charge input', () => {
  const fixture = new Lab();
  fixture.player.teleport(17, .5, 6, Math.PI / 2);
  step(fixture);
  for (let frame = 0; frame < 45; frame++) step(fixture, { charge: true });
  step(fixture, { mx: 1 });
  assert.ok(fixture.player.isRamming());
  until(fixture, () => fixture.player.pos.x >= 18.99, 'Ram reaches the brambles', () => ({ mx: 1 }));
  step(fixture, { mx: 1 });
  assert.equal(fixture.bramble.on, true);
  assert.equal(fixture.poked, false);
  assert.ok(fixture.player.pos.x <= 19.01, 'The solid barrier stopped the ram');
});

const evidence = (file, value) => writeFileSync(new URL(`../evidence/${file}`, import.meta.url), `${JSON.stringify(value, null, 2)}\n`);
const scope = 'Synthetic fixed-step simulation using action inputs. Browser rendering and physical controls were outside this run.';
evidence('interaction-results.json', { scope, results });
evidence('route-trace.json', {
  scope,
  fiveLessonsCompleteSeconds: lab.finishedAt === null ? null : +lab.finishedAt.toFixed(2),
  fullRouteSeconds: +lab.time.toFixed(2),
  route,
  events: lab.history,
  uprightBypassFixture: bypassRoute,
});
for (const result of results) console.log(`${result.result.toUpperCase()} ${result.name}${result.error ? ` | ${result.error}` : ''}`);
if (results.some(result => result.result === 'fail')) process.exitCode = 1;
