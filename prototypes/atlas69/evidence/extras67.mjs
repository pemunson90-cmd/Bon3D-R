// Four unresolved traversal questions, exercised only with normal simulation inputs.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createState, step, DT } from '../src/sim.js';
import denile from '../src/worlds/denile.js';
import industrial from '../src/worlds/industrial.js';

const results = [];
const tick = (s, input = {}, count = 1) => { for (let i = 0; i < count; i++) step(s, input, DT); };
const pos = s => ({ x: +s.player.x.toFixed(3), y: +s.player.y.toFixed(3), z: +s.player.z.toFixed(3), ground: s.groundId });
function go(s, x, z, jump = false) {
  const initialDeaths = s.deaths;
  for (let n = 0; n < 1080; n++) {
    const dx = x - s.player.x, dz = z - s.player.z, distance = Math.hypot(dx, dz);
    if (distance < .22 && s.player.grounded && Math.hypot(s.player.vx, s.player.vz) < .45) return;
    const amount = Math.min(1, distance / .75);
    tick(s, {
      x: distance > .08 ? dx / distance * amount : 0,
      z: distance > .08 ? dz / distance * amount : 0,
      jump: jump && s.player.grounded && distance > .8,
    });
    assert.equal(s.deaths, initialDeaths, `Unexpected recovery approaching ${x},${z}`);
  }
  throw new Error(`Timed out at ${JSON.stringify(pos(s))}, target ${x},${z}`);
}
function optionalAuthenticity() {
  const s = createState(denile);
  tick(s, {}, 5);
  tick(s, { form: true });
  go(s, 0, 2);
  go(s, 0, -4, true);
  tick(s, { form: true });
  go(s, -4.2, -4);
  go(s, -8, -4, true);
  assert(s.collected.has('counterfeit-stamp'), 'Authenticity stamp is reachable');
  assert.equal(s.deaths, 0);
  assert.equal(s.groundId, 'counterfeit-pedestal');
  return { pickup: 'counterfeit-stamp', simSeconds: +s.time.toFixed(2), landing: pos(s), deaths: s.deaths };
}
function optionalUnionCard() {
  const s = createState(industrial);
  tick(s, {}, 5);
  go(s, 2, 14);
  go(s, 4.6, 14, true);
  assert(s.collected.has('union-card'), 'Union card is reachable');
  assert.equal(s.deaths, 0);
  assert.equal(s.groundId, 'union-plinth');
  return { pickup: 'union-card', simSeconds: +s.time.toFixed(2), landing: pos(s), deaths: s.deaths };
}
function idleSandRecovery() {
  const s = createState(denile);
  tick(s, {}, 5);
  tick(s, { form: true });
  go(s, 0, 3);
  assert(s.collected.has('silt-stamp'));
  assert.equal(s.groundId, 'silt-crossing');
  const started = s.time;
  for (let n = 0; n < 240 && s.deaths === 0; n++) tick(s);
  assert.equal(s.deaths, 1, 'Idle quicksand causes one recovery');
  assert.match(s.lastRecovery, /burial queue/);
  assert(s.collected.has('silt-stamp'), 'Hazard recovery retains pickup');
  assert.equal(s.sink, 0);
  assert.equal(s.checkpointId, 'customs-quay');
  return { idleSecondsUntilRecovery: +(s.time - started).toFixed(2), recoveredAt: pos(s), pickupRetained: true, recoveryReason: s.lastRecovery };
}
function beltClampComparison() {
  function sample(clamped) {
    const s = createState(industrial);
    tick(s, {}, 5);
    go(s, 0, 10.7);
    if (clamped) tick(s, { ability: true });
    tick(s, { z: -1 }, 45);
    assert.equal(s.deaths, 0);
    assert.equal(s.groundId, 'crossfeed-belt');
    return pos(s);
  }
  const free = sample(false), clamped = sample(true);
  assert(free.x > 1, 'Unclamped input drifts more than 1m east');
  assert(Math.abs(clamped.x) < .001, 'Clamp cancels conveyor drift');
  return { identicalNorthInputSeconds: .75, unclamped: free, clamped, lateralDriftPrevented: +(free.x - clamped.x).toFixed(3) };
}
for (const [question, run] of [
  ['optional authenticity stamp', optionalAuthenticity],
  ['optional union card', optionalUnionCard],
  ['idle sand recovery', idleSandRecovery],
  ['clamp resists conveyor', beltClampComparison],
]) {
  try { results.push({ question, passed: true, ...run() }); }
  catch (error) { results.push({ question, passed: false, error: error.message }); }
}
writeFileSync(new URL(process.argv[2] || './extras67.json', import.meta.url), JSON.stringify({
  recordedAt: new Date().toISOString(),
  evidenceKind: 'Ordinary input simulation only; no browser, render or device observation',
  results,
}, null, 2) + '\n');
for (const result of results) console.log(JSON.stringify(result));
if (results.some(r => !r.passed)) process.exitCode = 1;
