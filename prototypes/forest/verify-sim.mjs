// Bounded offline interaction evidence. No renderer or device claims are made.
import assert from 'node:assert/strict';
import { createState, step, getPrompt, serialize, restore } from './sim.mjs';
import { OBJECTS, GROWTH_PATH, RETURN_PATH, CANOPY, terrainHeight } from './layout.mjs';

const s = createState();
const trail = [];
const dt = 1 / 60;
let frames = 0;
function tick(input = {}, count = 1) {
  for (let i = 0; i < count; i++) {
    step(s, i === 0 ? input : { ...input, interact: false, jump: false, form: false, recover: false }, dt);
    frames++;
    assert(Number.isFinite(s.player.x + s.player.y + s.player.z), 'player position stays finite');
  }
}
function note(label) {
  trail.push({ label, seconds: +s.time.toFixed(2), x: +s.player.x.toFixed(3), y: +s.player.y.toFixed(3), z: +s.player.z.toFixed(3), surface: s.player.surface });
}
function walk(x, z, limit = 1200) {
  for (let n = 0; n < limit; n++) {
    const dx = x - s.player.x, dz = z - s.player.z, d = Math.hypot(dx, dz);
    if (d < 0.12 && Math.hypot(s.player.vx, s.player.vz) < 0.5) { tick({}, 10); return; }
    const factor = Math.min(1, d * 1.5);
    tick({ mx: dx / Math.max(d, 0.001) * factor, mz: dz / Math.max(d, 0.001) * factor });
  }
  throw new Error(`Could not walk to ${x},${z}: ${JSON.stringify(s.player)}`);
}
function action(id) {
  assert.equal(getPrompt(s)?.id, id, `expected contextual action ${id}`);
  tick({ interact: true });
}
note('fresh trailhead');
walk(-12, 20); walk(-20, 13);
// Standing cannot enter a low root passage, while torso can.
const beforeTunnelZ = s.player.z;
tick({ mz: -1 }, 150);
assert(s.player.z > 9.9 && s.player.z < beforeTunnelZ, 'upright body stops at the low root opening');
tick({ form: true });
walk(-20, 0);
assert.equal(s.flags.rootVisited, true);
tick({ jump: true, jumpHeld: true }, 8);
assert(s.player.y <= terrainHeight(s.player.x, s.player.z) + 0.34, 'root roof limits a torso jump inside the passage');
tick({}, 40);
tick({ form: true });
assert.equal(s.player.form, 'torso', 'standing is refused under the log roof');
walk(-20, -6); tick({ form: true });
assert.equal(s.player.form, 'upright');
note('root route traversed');

walk(OBJECTS.seed.x, OBJECTS.seed.z);
action('seed-blocked');
assert.equal(s.growth, 0, 'growth stays locked without physical weight and wind');
walk(OBJECTS.plate.x, OBJECTS.plate.z); tick({}, 2);
assert(s.plateActive, 'the grounded player can demonstrate the root scale');
walk(OBJECTS.seed.x, OBJECTS.seed.z);
assert(!s.plateActive, 'a body does not hold the scale after leaving it');
walk(OBJECTS.weight.x, OBJECTS.weight.z); action('pickup');
assert(s.weight.carried);
walk(OBJECTS.plate.x, OBJECTS.plate.z); action('place');
assert(s.plateActive);
walk(OBJECTS.seed.x, OBJECTS.seed.z); action('seed-blocked');
assert.equal(s.growth, 0, 'weight alone cannot grow the stair');
walk(OBJECTS.vane.x, OBJECTS.vane.z); action('vane');
assert.equal(s.vane, 1);
walk(OBJECTS.seed.x, OBJECTS.seed.z); action('grow'); tick({}, 240);
assert(s.flags.grown);
note('weight and wind grew traversable route');

for (const p of GROWTH_PATH) walk(p.x, p.z);
assert(s.player.y > 10.5, 'ordinary walking climbs the grown ramp to canopy height');
note('canopy reached by grown path');
let angle = Math.atan2(s.player.x, s.player.z);
for (let a = angle; a >= -Math.PI; a -= 0.12) walk(Math.sin(a) * CANOPY.radius, Math.cos(a) * CANOPY.radius);
walk(OBJECTS.reward.x, OBJECTS.reward.z); action('reward');
assert(s.flags.canopyVisited && s.flags.canopyReward);
note('north crown seed gathered');
for (let a = -Math.PI; a >= -Math.PI * 1.5; a -= 0.12) walk(Math.sin(a) * CANOPY.radius, Math.cos(a) * CANOPY.radius);
for (const p of RETURN_PATH) walk(p.x, p.z);
walk(OBJECTS.home.x, OBJECTS.home.z); action('return');
assert(s.flags.returned);
note('east return route and trailhead planting complete');
const completedAt = +s.time.toFixed(2);

// Optional discoveries remain reachable after finishing, including the other wind setting.
walk(-12, 20); walk(-26, 12); walk(-24, -13);
assert(s.spores.includes('nursery'));
walk(OBJECTS.vane.x, OBJECTS.vane.z); action('vane');
assert.equal(s.vane, 0);
walk(20, -13); walk(23, 8);
const draftStart = s.player.y;
tick({ jump: true, jumpHeld: true }, 150);
assert(s.player.y > draftStart + 4, 'stream wind lifts an upright player holding glide');
note('alternate stream draft lifts the player');
walk(25, 18); tick({}, 180);
assert.equal(s.spores.length, 6, 'all six optional spores remain reachable');
note('six optional spores collected');

const loaded = restore(serialize(s));
assert(loaded.flags.returned && loaded.flags.canopyReward && loaded.flags.grown);
assert(loaded.player.grounded, 'reload always places the player on a safe checkpoint surface');
assert.equal(loaded.player.y, loaded.checkpoint === 'canopy' ? 11 : terrainHeight(loaded.player.x, loaded.player.z));
assert.equal(loaded.spores.length, s.spores.length);
const carrying = createState();
carrying.weight.carried = true;
const safe = restore(serialize(carrying));
assert.equal(safe.weight.carried, false);
assert.equal(safe.weight.x, OBJECTS.weight.x);
assert.equal(safe.weight.z, OBJECTS.weight.z);
const invalid = restore({ version: 1, flags: { returned: true }, weight: { x: NaN, z: 300 }, spores: ['fake', 'root-heart', 'root-heart'] });
assert(invalid.flags.grown && invalid.flags.canopyReward);
assert.deepEqual(invalid.spores, ['root-heart']);
console.log(JSON.stringify({
  evidence: 'Pure simulation with ordinary movement/form/interact input. No teleport or injected progress in the completion run.',
  source: 'prototypes/forest/sim.mjs + layout.mjs',
  elapsedSimSeconds: +s.time.toFixed(2), completedAt, frames, spores: s.spores.length,
  flags: s.flags, milestones: trail,
  questionsAnswered: ['Root passage distinguishes upright and torso and stops jumps at its roof', 'Body pressure opens the shutter only while the player stays on the scale', 'Growth requires physical weight plus directed wind', 'Grown path reaches canopy by ordinary controls', 'Canopy reward opens traversable return route', 'Return goal completes at trailhead', 'Alternate wind setting physically lifts the gliding player', 'All six optional spores remain reachable after completion', 'Save/reload retains discoveries and recovers carried weight safely'],
  notVerified: ['GPU rendering', 'camera comfort', 'live touch', 'physical gamepad', 'audio', 'real-time feel', 'owner acceptance'],
}, null, 2));
