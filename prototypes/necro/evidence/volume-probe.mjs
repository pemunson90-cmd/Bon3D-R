// Scoped reproduction after world/render volume coherence inspection.
// Run explicitly: node prototypes/necro/evidence/volume-probe.mjs
import assert from 'node:assert/strict';
import { createState, step, serialize } from '../src/sim.mjs';
function fixture(scene, x, y, z) {
  const saved = serialize(createState());
  saved.checkpoint = { scene, x, y, z };
  return createState(saved);
}
const side = fixture('city', -48, 0, -5);
for (let i = 0; i < 50; i++) step(side, { moveX: 1 }, 1 / 60);
assert.ok(side.player.x <= -47.42); assert.equal(side.player.y, 0);
const ramp = fixture('city', -43, 0, 14);
for (let i = 0; i < 240; i++) step(ramp, { moveZ: -1 }, 1 / 60);
assert.ok(ramp.player.y >= 6); assert.ok(ramp.player.z < -8);
const ceiling = fixture('office', -10.8, 0, -2);
let apex = 0;
for (let i = 0; i < 100; i++) {
  step(ceiling, { jump: i === 0 }, 1 / 60);
  apex = Math.max(apex, ceiling.player.y);
}
assert.ok(apex <= 1.78); assert.equal(ceiling.player.y, 0);
const base = fixture('city', -13, 0, -2);
for (let i = 0; i < 100; i++) step(base, { moveX: i < 31 ? 1 : 0, jump: i === 0, brake: i >= 31 }, 1 / 60);
assert.equal(base.player.grounded, true); assert.equal(base.player.y, 1.2);
console.log(JSON.stringify({ probe: 'shared rendered volume collision',
  rampSide: [side.player.x, side.player.y, side.player.z],
  rampAscent: [ramp.player.x, ramp.player.y, ramp.player.z],
  galleryUndersideApex: apex, solidTopLanding: [base.player.x, base.player.y, base.player.z] }));
