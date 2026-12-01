// Bounded independent atlas-2 interaction replay. No browser or renderer is used.
// Run explicitly: node prototypes/necro/evidence/interaction-probe.mjs
import assert from 'node:assert/strict';
import { createState, step, interact, dismiss, chooseDestination, serialize, resetToSafe } from '../src/sim.mjs';
import { WORLD } from '../src/world.mjs';

let frames = 0;
function tick(state, input = {}, count = 1) {
  for (let i = 0; i < count; i++) { step(state, input, 1 / 60); frames++; }
}
function go(state, x, z, limit = 2400) {
  const from = [state.player.x, state.player.y, state.player.z];
  for (let i = 0; i < limit; i++) {
    const p = state.player, dx = x - p.x, dz = z - p.z, distance = Math.hypot(dx, dz);
    if (distance < 0.25) { tick(state, { brake: true }, 14); return; }
    tick(state, { moveX: dx / distance, moveZ: dz / distance, brake: distance < 1.5 });
  }
  throw Error(`Movement stopped: ${JSON.stringify({ from, target: [x, z], player: state.player, flags: state.flags })}`);
}
function waypoints(state, points) { for (const [x, z] of points) go(state, x, z); }
function use(state, id) {
  tick(state, {}, 20);
  assert.equal(interact(state, id), true, `${id}: ${state.toast}`);
  if (state.dialogue) dismiss(state);
  tick(state, {}, 20);
}
function finishRide(state) {
  for (let i = 0; i < 3000 && state.ride; i++) tick(state);
  assert.equal(state.ride, null, 'Transit must disembark within a bounded duration');
}

// No progression fixture: the civic objective starts from the ordinary fresh spawn.
const route = createState();
const routeStart = frames;
waypoints(route, [[-35, 15], [-35, 5], [-26, 3.1]]);
use(route, 'office_in'); go(route, 0, 4); use(route, 'clerk'); go(route, 0, 10); use(route, 'office_out');
waypoints(route, [[-35, 5], [-35, 14], [-43, 14], [-43, -9], [-33, -10], [-33, -18], [-24, -18], [-24, -28]]);
use(route, 'roof_mail'); go(route, -24, -18); go(route, -33, -18); use(route, 'roof_lever');
const lowerControl = WORLD.interactions.find(i => i.id === 'roof_down');
go(route, lowerControl.x, lowerControl.z); use(route, 'roof_down');
waypoints(route, [[-35, 5], [-35, 20], [-2, 21], [4, 21], [4, 8]]);
tick(route, { form: true }); go(route, 4, -18); use(route, 'canal_mail');
waypoints(route, [[4, -26], [4, -39], [-2, -39], [-2, -36], [-2, 5], [-26, 5]]);
tick(route, { form: true }); use(route, 'office_in'); go(route, 0, 4); use(route, 'clerk');
go(route, 0, 10); use(route, 'office_out');
waypoints(route, [[-35, 5], [-35, 23], [-42, 23], [-42, 40]]);
use(route, 'arrival'); assert.equal(chooseDestination(route, 'financial'), true); finishRide(route);
assert.equal(route.flags.permit, true);
assert.equal(route.flags.lift, true);
assert.equal(route.completedRides, 1);
assert.equal(route.recoveries, 0);
assert.equal(route.checkpoint.x, 40);
console.log(JSON.stringify({ check: 'fresh civic route', frames: frames - routeStart,
  flags: route.flags, discovered: route.discovered, checkpoint: route.checkpoint, recoveries: route.recoveries }));

// Open service and a genuinely unavailable destination are independently meaningful.
const train = createState();
assert.ok(Object.values(train.flags).every(value => value === false));
go(train, -42, 27); go(train, -42, 40); use(train, 'arrival');
assert.equal(chooseDestination(train, 'financial'), false);
assert.equal(train.ride, null);
assert.equal(chooseDestination(train, 'undertaking'), true); finishRide(train);
assert.equal(train.completedRides, 1); assert.equal(train.checkpoint.z, -42);
console.log(JSON.stringify({ check: 'fresh open transit and locked Financial destination', completedRides: train.completedRides }));

// Declared persistence fixture: completed objective, released lift, safe upper landing.
const saved = serialize(train);
saved.flags = { job: true, roofMail: true, canalMail: true, permit: true, lift: true, souvenir: false };
saved.checkpoint = { scene: 'city', x: -33, y: 6, z: -10 };
const restored = createState(JSON.stringify(saved));
assert.equal(restored.flags.permit, true); assert.equal(restored.flags.lift, true);
assert.equal(restored.menu, null); assert.equal(restored.ride, null); assert.equal(restored.dialogue, null);
assert.equal(restored.player.y, 6); use(restored, 'roof_down'); assert.equal(restored.player.y, 0);
use(restored, 'roof_lift'); assert.equal(restored.player.y, 6);
const invalid = createState({ ...saved, checkpoint: { scene: 'city', x: 9999, y: 0, z: 9999 } });
assert.equal(invalid.player.x, WORLD.spawn.x); assert.equal(invalid.flags.permit, true);
const otherGame = createState({ version: 1, prototype: 'bon3dr-main', flags: { permit: true } });
assert.equal(otherGame.flags.permit, false);
console.log(JSON.stringify({ check: 'safe save restoration, both lift directions, malformed checkpoint and isolated save identity' }));

// The low route changes actual passage, while a second ramp permits standing travel.
const duct = createState();
waypoints(duct, [[-35, 20], [-2, 21], [4, 21], [4, 8], [4, -2]]);
tick(duct, { moveZ: -1 }, 160);
assert.ok(duct.player.z > -4); assert.equal(duct.player.form, 'legs');
tick(duct, { form: true }); go(duct, 4, -5);
tick(duct, { form: true }); assert.equal(duct.player.form, 'torso'); assert.match(duct.toast, /Low ceiling/);
go(duct, 4, -18); use(duct, 'canal_mail'); assert.equal(duct.flags.canalMail, true);
tick(duct, { form: true }); assert.equal(duct.player.form, 'legs');
waypoints(duct, [[4, -26], [4, -39], [-2, -39], [-2, -36]]);
assert.ok(Math.abs(duct.player.y) < 0.01);
resetToSafe(duct); assert.equal(duct.flags.canalMail, true);
console.log(JSON.stringify({ check: 'duct collision, low-ceiling form refusal, north ramp and retained letter on retrieval' }));

// Declared valid roof checkpoint fixture isolates the optional jump, not quest progression.
const jumpSave = serialize(createState());
jumpSave.checkpoint = { scene: 'city', x: -16.7, y: 6, z: -29 };
const jumper = createState(jumpSave);
let roseAboveRoof = false;
for (let frame = 0; frame < 240; frame++) {
  const dx = -10 - jumper.player.x;
  tick(jumper, { moveX: Math.abs(dx) > 0.15 ? Math.sign(dx) : 0,
    brake: Math.abs(dx) < 1.2, jump: frame === 0, jumpHeld: frame < 100 });
  if (jumper.player.y > 7) roseAboveRoof = true;
  if (frame > 30 && jumper.player.grounded && Math.abs(dx) < 0.5) break;
}
assert.ok(roseAboveRoof); assert.ok(jumper.player.grounded); assert.equal(jumper.player.y, 6);
assert.ok(Math.abs(jumper.player.x + 10) < 0.5); assert.equal(interact(jumper, 'souvenir'), true);
assert.equal(jumper.flags.souvenir, true); assert.equal(jumper.recoveries, 0);
console.log(JSON.stringify({ check: 'ordinary jump and held glide to optional keepsake', position: [jumper.player.x, jumper.player.y, jumper.player.z] }));
console.log('Bounded interaction simulation passed. This is not browser, renderer, touch, physical controller or audio evidence.');
