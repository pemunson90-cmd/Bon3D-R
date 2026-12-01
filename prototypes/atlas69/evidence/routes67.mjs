// Bounded input-driven verification. No player teleports or injected progression.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createState, step, DT, requiredPickups } from '../src/sim.js';
import denile from '../src/worlds/denile.js';
import industrial from '../src/worlds/industrial.js';

const results = [];
const tick = (s, input = {}, count = 1) => { for (let i = 0; i < count; i++) step(s, input, DT); };
function position(s) {
  return { x: +s.player.x.toFixed(3), y: +s.player.y.toFixed(3), z: +s.player.z.toFixed(3), ground: s.groundId, deaths: s.deaths };
}
function go(s, x, z, { jump = false, maxSeconds = 18, radius = .22 } = {}) {
  const initialDeaths = s.deaths;
  const limit = Math.ceil(maxSeconds / DT);
  for (let n = 0; n < limit; n++) {
    const dx = x - s.player.x, dz = z - s.player.z, distance = Math.hypot(dx, dz);
    if (distance < radius && s.player.grounded && Math.hypot(s.player.vx, s.player.vz) < .45) return;
    const amount = Math.min(1, distance / .75);
    tick(s, {
      x: distance > .08 ? dx / distance * amount : 0,
      z: distance > .08 ? dz / distance * amount : 0,
      jump: jump && s.player.grounded && distance > .8,
    });
    if (s.deaths !== initialDeaths) throw new Error(`Unexpected recovery approaching (${x},${z}): ${JSON.stringify(position(s))}`);
  }
  throw new Error(`Route timed out approaching (${x},${z}): ${JSON.stringify(position(s))}`);
}
const settle = s => tick(s, {}, 80);
function use(s, id) {
  const target = s.world.interactables.find(i => i.id === id);
  assert(target, `Interaction ${id} exists`);
  go(s, target.x, target.z);
  tick(s, { interact: true });
}
function finishEvidence(s) {
  assert.equal(s.complete, true, `${s.world.id}: goal completion`);
  const goal = s.world.interactables.find(i => i.kind === 'goal');
  assert(s.events.some(e => e.type === 'dialogue' && e.text.includes(goal.lines[0])), 'First completion dialogue is delivered');
  tick(s, { interact: true });
  assert(s.events.at(-1).text.includes(goal.doneLines[0]), 'Repeat goal uses completion response');
  for (const p of requiredPickups(s.world)) assert(s.collected.has(p.id), `${p.id} collected`);
  const before = [...s.collected].sort();
  const flags = [...s.flags].sort();
  tick(s, { recover: true });
  assert.deepEqual([...s.collected].sort(), before, 'Recovery retains collected items');
  assert.deepEqual([...s.flags].sort(), flags, 'Recovery retains opened geometry');
  assert(s.complete, 'Recovery retains completion');
  const fresh = createState(s.world);
  assert.equal(fresh.collected.size, 0, 'Fresh reset clears items');
  assert.equal(fresh.flags.size, 0, 'Fresh reset clears flags');
  assert.equal(fresh.complete, false, 'Fresh reset clears completion');
  const returnPoint = s.world.interactables.find(i => i.kind === 'return');
  tick(fresh, {}, 5);
  go(fresh, returnPoint.x, returnPoint.z);
  tick(fresh, { interact: true });
  assert(fresh.returnRequested, 'Physical return works in fresh run');
  return {
    world: s.world.id, passed: true, simSeconds: +s.completedAt.toFixed(2),
    collected: before, flags, mechanicUses: s.mechanicUses, recoveryCount: s.deaths,
    completionAndRecoveryAndResetAndReturn: true, firstAndRepeatGoalDialogue: true,
    sourceHashes: Object.fromEntries(['../src/sim.js', `../src/worlds/${s.world.id}.js`].map(path=>[path,createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex')])),
    evidenceKind: 'Node simulation with ordinary input, no browser or rendered observation',
  };
}
function routeDeNile() {
  const s = createState(denile);
  tick(s, {}, 5);
  tick(s, { form: true });
  go(s, 0, 2);
  assert(s.collected.has('silt-stamp'));
  go(s, 0, -4, { jump: true });
  use(s, 'relocation-desk');
  assert(s.flags.has('tomb-aligned'));
  go(s, 4, -4);
  tick(s, { ability: true, x: 1 });
  go(s, 15, -4);
  go(s, 20, -4, { jump: true });
  assert(s.collected.has('burial-stamp'));
  go(s, 2, -4);
  tick(s, { form: true });
  go(s, 0, -6);
  go(s, 0, -9, { jump: true });
  go(s, 0, -12.5, { jump: true });
  go(s, 0, -16, { jump: true });
  use(s, 'file-arrival');
  return finishEvidence(s);
}
function routeIndustrial() {
  const s = createState(industrial);
  tick(s, {}, 5);
  tick(s, { ability: true });
  go(s, 0, .7);
  go(s, 0, -3, { jump: true });
  settle(s);
  assert(s.collected.has('west-relay'));
  go(s, 11.2, -3);
  go(s, 15, -3, { jump: true });
  settle(s);
  assert(s.collected.has('east-relay'));
  use(s, 'assembly-console');
  assert(s.flags.has('assembly-raised'));
  tick(s, { ability: true });
  go(s, 15, -4.8);
  go(s, 15, -7, { jump: true });
  go(s, 15, -10, { jump: true });
  go(s, 15, -13.3, { jump: true });
  use(s, 'quality-inspector');
  return finishEvidence(s);
}
for (const [world, route] of [['denile', routeDeNile], ['industrial', routeIndustrial]]) {
  try { results.push(route()); }
  catch (error) { results.push({ world, passed: false, error: error.message, evidenceKind: 'Input simulation, no browser' }); }
}
writeFileSync(new URL('./routes67.json', import.meta.url), JSON.stringify({ recordedAt: new Date().toISOString(), results }, null, 2) + '\n');
for (const result of results) console.log(JSON.stringify(result));
if (results.some(r => !r.passed)) process.exitCode = 1;
