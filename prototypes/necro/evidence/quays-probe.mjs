// Explicit bounded replay: node prototypes/necro/evidence/quays-probe.mjs
// Source-state and ordinary-input evidence only. No browser or device claims.
// Recorded first run: direct delivery, full roof return, valve, shortcut and Quays-to-Central
// ride completed. The probe then attempted reboarding after 20 ticks (0.33 s), before
// the existing 0.5 s disembark cooldown elapsed. The driver now waits the actual cooldown.
// Relay attempt then exposed a real step-down overlap at the old canal/new branch seam.
// A 0.46 m support drop caused the old axis solver to select the distant face of the
// previous ramp and then adjacent foundations. A 200-tick trace jumped from x6.82,z9.71
// to x0.62,z-41.42 without a recovery. The solver now uses the prior position and nearest
// face for a sweep that starts overlapped. A 220-tick targeted seam probe then reached
// (11.943519717746902,-3,10.986244846795964), maximum single displacement0.30015m,
// zero recoveries. No world coordinates were changed to hide this defect.
// Recorded commands after correction:
// node prototypes/necro/evidence/quays-probe.mjs --relay-only
// Passed 4,808 fixed ticks, no recoveries, relay choice saved, two completed train rides,
// Financial permit still false, old v1 save defaults and recovery persistence passed.
// node prototypes/necro/evidence/quays-probe.mjs --token-only
// Passed 745 fixed ticks from a declared valid terrace checkpoint, token saved and returned
// to the terrace, no recoveries. The full integration replay also includes that detour
// after an ordinary-input direct delivery. Root owns the final combined replay.
import assert from 'node:assert/strict';
import { WORLD } from '../src/world.mjs';
import { createState, step, interact, dismiss, chooseDestination, serialize, resetToSafe } from '../src/sim.mjs';

let frames = 0;
const results = [];
function tick(state, input = {}, count = 1) {
  for (let i = 0; i < count; i++) { step(state, input, 1 / 60); frames++; }
}
function go(state, point) {
  const [x, y, z] = point, start = [state.player.x, state.player.y, state.player.z];
  for (let frame = 0; frame < 2400; frame++) {
    const p = state.player, dx = x - p.x, dz = z - p.z, distance = Math.hypot(dx, dz);
    if (distance < 0.23) {
      tick(state, { brake: true }, 14);
      for (let settle = 0; settle < 90 && !p.grounded; settle++) tick(state, { brake: true });
      assert.ok(Math.abs(p.y - y) < 0.38, `Wrong floor at ${JSON.stringify({ target: point, player: p })}`);
      return;
    }
    tick(state, { moveX: dx / distance, moveZ: dz / distance, brake: distance < 1.5 });
  }
  throw Error(`Stopped route ${JSON.stringify({ start, target: point, player: state.player })}`);
}
function route(state, name) {
  assert.ok(WORLD.routes[name], `Missing route ${name}`);
  for (const point of WORLD.routes[name]) go(state, point);
}
function use(state, id) {
  tick(state, {}, 20);
  while (state.interactionCooldown > 0) tick(state);
  assert.equal(interact(state, id), true, `${id}: ${state.toast}`);
  const dialogue = state.dialogue?.lines.join(' ') || '';
  if (state.dialogue) dismiss(state);
  tick(state, {}, 20);
  return dialogue;
}
function finishRide(state) {
  for (let frame = 0; frame < 3000 && state.ride; frame++) tick(state);
  assert.equal(state.ride, null, 'Train must complete its journey');
}
function startFavor(state) {
  route(state, 'quayUpper'); use(state, 'quay_keeper');
  assert.equal(state.flags.quayJob, true); assert.equal(state.flags.quayParcel, true);
  assert.equal(state.flags.permit, false, 'Quay favor is independent of the postal permit');
}
function restoreAndRide(state) {
  route(state, 'quayValve'); use(state, 'quay_valve');
  assert.equal(state.flags.quayRestored, true);
  route(state, 'quayShortcut'); route(state, 'quayStation');
  use(state, 'quays');
  assert.equal(chooseDestination(state, 'financial'), false, 'Quay repair must not unlock Financial Crypt');
  assert.equal(chooseDestination(state, 'arrival'), true); finishRide(state);
  assert.equal(state.completedRides, 1);
  use(state, 'arrival'); assert.equal(chooseDestination(state, 'quays'), true); finishRide(state);
  assert.equal(state.completedRides, 2); assert.equal(state.checkpoint.z, 48);
  const restored = createState(serialize(state));
  assert.equal(restored.flags.quayRestored, true); assert.equal(restored.scene, 'city');
  assert.equal(restored.player.y, -4); assert.equal(restored.player.z, 48);
  assert.equal(restored.menu, null); assert.equal(restored.ride, null);
}
function jumpTo(state, point, wingJump = false) {
  const [x, y, z] = point;
  for (let frame = 0; frame < 360; frame++) {
    const p = state.player, dx = x - p.x, dz = z - p.z, distance = Math.hypot(dx, dz);
    tick(state, { moveX: distance > 0.13 ? dx / distance : 0,
      moveZ: distance > 0.13 ? dz / distance : 0, brake: distance < 1.3,
      jump: frame === 0 || (wingJump && frame === 24), jumpHeld: frame < 180 });
    if (frame > 30 && p.grounded && distance < 0.3) {
      assert.ok(Math.abs(p.y - y) < 0.25, `Jump landed on wrong floor: ${JSON.stringify({ point, player: p })}`);
      tick(state, { brake: true }, 12);
      return;
    }
  }
  throw Error(`Jump target unreachable: ${JSON.stringify({ point, player: state.player })}`);
}
function tokenDetour(state) {
  go(state, [-18.7, 8, 87.5]);
  jumpTo(state, [-17, 9, 90.5]);
  jumpTo(state, [-15, 10, 98], true);
  go(state, [-12, 10, 97]); use(state, 'quay_token');
  assert.equal(state.flags.quayToken, true);
  go(state, [-15.3, 10, 97]);
  jumpTo(state, [-17, 9, 90.5]); jumpTo(state, [-18.7, 8, 87.5]);
  go(state, [-21, 8, 84]);
}

// Full direct handover, with the upper approach and south rooftop return loop.
function runFavorRoutes() {
const direct = createState(), directStart = frames;
if (!process.argv.includes('--relay-only')) {
startFavor(direct);
route(direct, 'quayDirect'); use(direct, 'quay_nurse');
assert.equal(direct.flags.quayDirect, true); assert.equal(direct.flags.quayRelay, false);
assert.equal(direct.flags.quayParcel, false);
tokenDetour(direct);
route(direct, 'quayRoofReturn');
go(direct, [0, -3, 82]); use(direct, 'quay_ferryman');
assert.equal(direct.flags.quayDirect, true); assert.equal(direct.flags.quayRelay, false, 'Later recipient must not overwrite first handover');
restoreAndRide(direct);
assert.equal(direct.recoveries, 0);
results.push({ route: 'direct / upper bridge / rooftop loop / restored shortcut / return train',
  frames: frames - directStart, flags: direct.flags, discovered: direct.discovered, recoveries: direct.recoveries });
}

// Full relay handover, returning to the old canal and entering through the culvert.
const relay = createState(), relayStart = frames;
startFavor(relay);
go(relay, [-24, 0, 31]); go(relay, [-24, 0, 20]); go(relay, [4, 0, 21]);
route(relay, 'quayLower');
assert.equal(interact(relay, 'quay_nurse'), false, 'The upper nurse cannot receive from the lower floor');
go(relay, [1, -3, 96]); use(relay, 'quay_valve');
assert.equal(relay.flags.quayRestored, false, 'Valve must require a handover');
go(relay, [0, -3, 82]); use(relay, 'quay_ferryman');
assert.equal(relay.flags.quayRelay, true); assert.equal(relay.flags.quayDirect, false);
assert.equal(relay.flags.quayParcel, false);
restoreAndRide(relay);
assert.equal(relay.recoveries, 0);
results.push({ route: 'relay / old canal / dry culvert / restored shortcut / return train',
  frames: frames - relayStart, flags: relay.flags, discovered: relay.discovered, recoveries: relay.recoveries });

// Declared old-save fixture: new fields absent, existing civic rewards retained.
const old = serialize(createState());
for (const key of Object.keys(old.flags)) if (key.startsWith('quay')) delete old.flags[key];
old.flags.permit = true; old.flags.lift = true; old.flags.souvenir = true;
const migrated = createState(old);
for (const key of ['quayJob', 'quayParcel', 'quayDirect', 'quayRelay', 'quayRestored', 'quayToken']) assert.equal(migrated.flags[key], false);
assert.equal(migrated.flags.permit, true); assert.equal(migrated.flags.lift, true); assert.equal(migrated.flags.souvenir, true);
const keepFirst = createState(serialize(relay));
assert.equal(keepFirst.flags.quayRelay, true); assert.equal(keepFirst.flags.quayDirect, false);
resetToSafe(keepFirst); assert.equal(keepFirst.flags.quayRelay, true); assert.equal(keepFirst.flags.quayRestored, true);
// A declared later-visit checkpoint isolates the reciprocal no-double-handover rule.
const laterVisit = serialize(relay);
laterVisit.checkpoint = { scene: 'city', x: -21, y: 8, z: 84 };
const laterNurse = createState(laterVisit);
use(laterNurse, 'quay_nurse');
assert.equal(laterNurse.flags.quayRelay, true); assert.equal(laterNurse.flags.quayDirect, false);
assert.equal(laterNurse.flags.quayParcel, false);
results.push({ check: 'same v1 save defaults, durable first delivery and recovery persistence' });
// Imported partial pass must not advertise a parcel that neither recipient will accept.
const partial = serialize(createState());
partial.flags.quayParcel = true; partial.flags.quayJob = false;
partial.checkpoint = { scene: 'city', x: -21, y: 8, z: 84 };
const repaired = createState(partial);
assert.equal(repaired.flags.quayJob, true); use(repaired, 'quay_nurse');
assert.equal(repaired.flags.quayDirect, true); assert.equal(repaired.flags.quayParcel, false);
results.push({ check: 'partial imported parcel pass normalizes to an actionable handover' });
}

if (process.argv.includes('--token-only')) {
  const saved = serialize(createState());
  saved.checkpoint = { scene: 'city', x: -21, y: 8, z: 84 };
  const tokenState = createState(saved);
  tokenDetour(tokenState);
  assert.equal(tokenState.recoveries, 0);
  results.push({ check: 'optional water-tower jump/glide and return from declared valid terrace checkpoint',
    frames, flags: tokenState.flags, recoveries: tokenState.recoveries });
} else runFavorRoutes();

console.log(JSON.stringify({ results, totalFrames: frames, evidence: 'simulation only; no browser, GPU, touch, physical controller or audio observation' }, null, 2));
