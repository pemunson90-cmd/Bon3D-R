// Focused fixtures for elevated placement. These are not ordinary-input route evidence.
import assert from 'node:assert/strict';
import { createState, step, serialize, restore, getPrompt, chooseLore } from './sim.mjs';
import { OBJECTS, GROVE, terrainHeight, surfacesAt } from './layout.mjs';

function carryingAt(x, y, z, yaw) {
  const s = createState();
  s.flags.grown = true; s.growth = 1; s.flags.canopyReward = true;
  Object.assign(s.player, { x, y, z, yaw, grounded: true });
  s.weight.carried = true;
  return s;
}
const canopy = carryingAt(9, 11, 0, 0);
step(canopy, { interact: true });
assert.equal(canopy.weight.carried, false);
assert.equal(canopy.weight.y, 11);
assert.equal(canopy.weight.surface, 'canopy');
assert.equal(restore(serialize(canopy)).weight.y, 11, 'canopy weight placement survives reload');

const ramp = carryingAt(-13, 4, -1, 0);
step(ramp, { interact: true });
assert.equal(ramp.weight.surface, 'growth');
assert(ramp.weight.y >= 4 && ramp.weight.y < 4.65);
assert.equal(restore(serialize(ramp)).weight.y, ramp.weight.y, 'sloped route placement survives reload');

const edge = carryingAt(10.6, 11, 0, Math.PI / 2);
step(edge, { interact: true });
assert.equal(edge.weight.x, 10.6, 'unsupported forward placement falls back to the player footing');
assert.equal(edge.weight.y, 11);

const airborne = carryingAt(9, 13, 0, 0);
airborne.player.grounded = false;
assert.equal(getPrompt(airborne)?.id, 'carry-air');
step(airborne, { interact: true });
assert(airborne.weight.carried, 'airborne placement clearly waits for landing');

const floating = createState();
Object.assign(floating.weight, { x: OBJECTS.plate.x, z: OBJECTS.plate.z, y: terrainHeight(OBJECTS.plate.x, OBJECTS.plate.z) + 8 });
step(floating, {});
assert.equal(floating.plateActive, false, 'wrong-height stone cannot press the root scale');
const repaired = restore(serialize(floating));
assert(surfacesAt(repaired.weight.x, repaired.weight.z, repaired).some(surface => Math.abs(surface.y - repaired.weight.y) < 0.001), 'invalid saved weight is restored to an actual surface');

const switched = createState();
switched.flags.groveAccepted = true; switched.flags.groveComplete = true;
switched.grove.choice = 'bridge'; switched.grove.dialogue = true;
Object.assign(switched.player, { x: GROVE.npc.x, z: GROVE.npc.z, y: terrainHeight(GROVE.npc.x, GROVE.npc.z), grounded: true });
Object.assign(switched.weight, { x: 21, z: -16, y: 9, surface: 'grove-bridge', carried: false });
assert(chooseLore(switched, 'memorial'));
assert.equal(switched.weight.surface, 'ground', 'removing the chosen bridge cannot strand a floating seedstone');
assert.equal(switched.weight.x, OBJECTS.weight.x);
assert.equal(switched.weight.z, OBJECTS.weight.z);

console.log(JSON.stringify({
  bridgeRetraction: 'Unsupported seedstone returns safely to the nursery when memorial replaces bridge.',
  evidence: 'Focused state fixtures for stone placement and persistence, separate from ordinary-input completion evidence.',
  passed: ['Canopy placement', 'Growing-path slope placement', 'Elevated save restore', 'Edge fallback at player feet', 'Airborne placement prompt', 'Wrong-height plate rejection', 'Invalid saved height repaired to real support'],
  notVerified: ['Rendering', 'Live controls', 'Device performance'],
}, null, 2));
