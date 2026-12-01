// Bounded atlas #1 expansion evidence using ordinary controls from a fresh trailhead.
import assert from 'node:assert/strict';
import { createState, step, getPrompt, chooseLore, serialize, restore } from './sim.mjs';
import { GROVE, GROVE_RETURN_PATH, OBJECTS, RETURN_PATH, CANOPY, terrainHeight, surfacesAt } from './layout.mjs';

const s = createState(), dt = 1 / 60, milestones = [];
let frames = 0;
function tick(input = {}, count = 1) {
  for (let i = 0; i < count; i++) {
    step(s, i ? { ...input, jump: false, interact: false, form: false } : input, dt); frames++;
    assert(Number.isFinite(s.player.x + s.player.y + s.player.z));
  }
}
function note(label) {
  milestones.push({ label, seconds: +s.time.toFixed(2), x: +s.player.x.toFixed(2), y: +s.player.y.toFixed(2), z: +s.player.z.toFixed(2), surface: s.player.surface });
}
function walk(x, z, limit = 1800) {
  for (let i = 0; i < limit; i++) {
    const dx = x - s.player.x, dz = z - s.player.z, distance = Math.hypot(dx, dz);
    if (distance < 0.12 && Math.hypot(s.player.vx, s.player.vz) < 0.5) { tick({}, 10); return; }
    const scale = Math.min(1, distance * 1.5) / Math.max(0.001, distance);
    tick({ mx: dx * scale, mz: dz * scale });
  }
  throw new Error(`Walking stalled toward ${x},${z}: ${JSON.stringify(s.player)}`);
}
function talk(choice) {
  assert.equal(getPrompt(s)?.id, 'grove-talk');
  tick({ interact: true });
  assert(s.grove.dialogue);
  assert(chooseLore(s, choice), `conversation choice ${choice} was available`);
}
function fly(point, finished, limit = 900) {
  for (let i = 0; i < limit; i++) {
    if (finished()) return;
    const dx = point.x - s.player.x, dz = point.z - s.player.z, d = Math.hypot(dx, dz);
    const scale = Math.min(1, d * 2) / Math.max(0.001, d);
    tick({ mx: dx * scale, mz: dz * scale, jumpHeld: true });
    if (!s.grove.active && !s.flags.groveComplete) throw new Error(`Flight failed: ${JSON.stringify(s.player)} / ${s.message}`);
  }
  throw new Error(`Flight did not reach ${JSON.stringify(point)}: ${JSON.stringify(s.player)} rings=${s.grove.ring}`);
}
walk(16, 20); walk(29, -12); walk(GROVE.npc.x, GROVE.npc.z);
note('grove reached by ground approach');
talk('leave');
assert(!s.flags.groveAccepted, 'declining preserves optional scope');
talk('accept');
assert(s.flags.groveAccepted);
walk(GROVE.pad.x, GROVE.pad.z);
// Miss the route, land safely and use the actual conversation retry.
tick({ jump: true }, 150);
assert(s.player.grounded && !s.grove.active && !s.flags.groveComplete, 'an abandoned launch fails safely without granting the echo');
assert.equal(s.grove.ring, 0, 'landing off the nest clears incomplete echo progress');
note('missed flight landed safely without losing the accepted request');
walk(GROVE.npc.x, GROVE.npc.z);
talk('retry');
assert(s.flags.groveAccepted && !s.flags.groveComplete);
walk(GROVE.pad.x, GROVE.pad.z);
tick({ jump: true, jumpHeld: true });
assert(s.grove.active);
for (let i = 0; i < GROVE.rings.length; i++) {
  fly(GROVE.rings[i], () => s.grove.ring > i);
  note(`airborne echo ${i + 1}`);
}
fly(GROVE.landing, () => s.flags.groveComplete);
assert.equal(s.player.surface, 'grove-landing');
note('ordered echo flight landed on high listening nest');
walk(GROVE.npc.x, GROVE.npc.z);
talk('bridge');
assert.equal(s.grove.choice, 'bridge');
for (const p of GROVE_RETURN_PATH) walk(p.x, p.z);
assert(s.player.y > 10.8);
note('chosen bridge walked back to central canopy');
const savedBridge = restore(serialize(s));
assert(savedBridge.flags.groveAccepted && savedBridge.flags.groveComplete);
assert.equal(savedBridge.grove.choice, 'bridge');
assert.equal(savedBridge.player.y, terrainHeight(savedBridge.player.x, savedBridge.player.z));

// The new area can be played first. Its canopy return does not silently complete the old growth puzzle.
walk(OBJECTS.reward.x, OBJECTS.reward.z);
assert.equal(getPrompt(s)?.id, 'reward'); tick({ interact: true });
assert(s.flags.canopyReward && !s.flags.grown);
for (let a = Math.PI; a >= Math.PI / 2; a -= 0.12) walk(Math.sin(a) * CANOPY.radius, Math.cos(a) * CANOPY.radius);
for (const p of RETURN_PATH) walk(p.x, p.z);
walk(OBJECTS.home.x, OBJECTS.home.z);
assert.equal(getPrompt(s)?.id, 'return'); tick({ interact: true });
const groveFirst = restore(serialize(s));
assert(groveFirst.flags.returned && groveFirst.flags.canopyReward && !groveFirst.flags.grown);
assert.equal(groveFirst.growth, 0, 'grove-first crown return does not grant the ungrown original stair on reload');
note('grove-first crown and original return preserve unsolved growth on reload');

// Revisit with ordinary walking, keeping the existing bridge while reconsidering.
walk(16, 20); walk(29, -12); walk(GROVE.npc.x, GROVE.npc.z);
talk('rechoose');
assert(s.grove.reconsidering && s.grove.choice === 'bridge');
assert(chooseLore(s, 'leave'));
assert.equal(s.grove.choice, 'bridge');
talk('rechoose');
assert(chooseLore(s, 'memorial'));
assert.equal(s.grove.choice, 'memorial');
assert(!surfacesAt(21, -16, s).some(p => p.id === 'grove-bridge'));
walk(GROVE.pad.x, GROVE.pad.z);
tick({ jump: true, jumpHeld: true }, 390);
assert(s.player.y > 25, 'memorial draft has a real traversal effect');
assert(!s.grove.active, 'using the reward does not restart the completed echo quest');
note('memorial alternative lifted held glide above grove');
fly(GROVE_RETURN_PATH.at(-1), () => s.player.grounded && s.player.surface === 'canopy');
note('memorial flight returned to central canopy');
const restoredMemorial = restore(serialize(s));
assert.equal(restoredMemorial.grove.choice, 'memorial');
assert(!restoredMemorial.grove.active, 'reload clears an unfinished aerial attempt');
const legacy = restore({ version: 1, flags: { grown: true }, spores: ['root-heart'], growth: 1 });
assert.equal(legacy.grove.choice, 'none');
assert.equal(legacy.flags.groveAccepted, false);
assert.deepEqual(legacy.spores, ['root-heart']);

console.log(JSON.stringify({
  evidence: 'Fresh ordinary-control ground approach, missed launch and in-game retry, airborne ordered echoes, high landing, two reversible rewards and return traversal. No injected player teleport or progression flags in the playable run.',
  failedFlightRecovery: 'Missed launch safely reset and the real dialogue retry preserved the accepted request.',
  simulatedSeconds: +s.time.toFixed(2), frames, attempts: s.grove.attempts, milestones,
  passed: ['Optional decline and explicit acceptance', 'Three ordered airborne echo rings', 'High landing completion', 'Bridge return to central canopy', 'Grove-first crown and original return preserve unsolved growth across reload', 'Reconsider keeps previous reward until replacement', 'Memorial draft physically lifts player and returns to central canopy', 'Completed quest stays complete while using reward', 'Reward save/restore and legacy save defaults'],
  unverified: ['Rendered scene', 'Touchscreen', 'Physical controller', 'Audio feel', 'Owner acceptance'],
}, null, 2));
