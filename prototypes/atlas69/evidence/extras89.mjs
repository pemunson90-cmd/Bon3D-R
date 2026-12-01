// Bounded optional-pickup evidence. Fresh states, ordinary action inputs only.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { createState, step, DT } from '../src/sim.js';
import appetit from '../src/worlds/appetit.js';
import beyond from '../src/worlds/beyond.js';

const { values: options } = parseArgs({ options: { world: { type:'string' }, output: { type:'string', default:'./extras89.json' } } });
const selection = options.world;
if(selection&&!['appetit','beyond'].includes(selection))throw new Error('Unknown world selection; no verification performed.');
const report = { generatedAt: new Date().toISOString(), method: 'Fresh-state ordinary-input routes. No coordinates, velocities, flags, charge or pickups injected.', caveats: ['Simulation only. No browser, visual readability, real-time feel, audio or physical device verification.'], routes: [] };
if (selection) {
  try { report.routes = JSON.parse(readFileSync(new URL(options.output, import.meta.url), 'utf8')).routes.filter(r => r.id !== selection); } catch {}
}
function route(world, optionalId, execute) {
  if (selection && world.id !== selection) return;
  const s = createState(world), notes = []; let steps = 0;
  const tick = input => { step(s, input, DT); steps++; };
  const wait = n => { for (let i = 0; i < n; i++) tick({ brake: true }); };
  const snap = () => ({ x: +s.player.x.toFixed(2), y: +s.player.y.toFixed(2), z: +s.player.z.toFixed(2), ground: s.groundId, deaths: s.deaths });
  const mark = name => notes.push({ name, seconds: +s.time.toFixed(2), ...snap() });
  function go(x, z, limit = 720) {
    for (let i = 0; i < limit; i++) {
      const dx = x - s.player.x, dz = z - s.player.z, d = Math.hypot(dx, dz);
      if (d < .16 && s.player.grounded) { wait(6); return; }
      const speed = s.player.form === 'torso' ? 7.2 : 5.5;
      const scale = Math.min(1, d * 2.8 / speed) / (d || 1);
      tick({ x: dx * scale, z: dz * scale });
    }
    throw new Error(`Cannot reach (${x}, ${z}): ${JSON.stringify(snap())}`);
  }
  function leap(x, z) {
    assert.ok(s.player.grounded);
    if (!s.ability) tick({ ability: true });
    const dx = x - s.player.x, dz = z - s.player.z, d = Math.hypot(dx, dz);
    tick({ jump: true, x: dx / d, z: dz / d });
    go(x, z); tick({ ability: true }); wait(130);
  }
  try {
    wait(3); execute({ s, tick, go, leap, wait, mark });
    assert.ok(s.collected.has(optionalId));
    assert.equal(s.deaths, 0, 'No fall recovery should be required for the route.');
    assert.ok(s.player.grounded, 'Route ends on solid ground.');
    const completedRouteSeconds = +s.time.toFixed(2);
    tick({ recover: true }); wait(3);
    assert.ok(s.collected.has(optionalId), 'Recovery must keep the optional collectible.');
    assert.ok(s.player.grounded, 'Recovery ends at a supported checkpoint.');
    const hashes = Object.fromEntries(['../src/sim.js', `../src/worlds/${world.id}.js`].map(p => [p, createHash('sha256').update(readFileSync(new URL(p, import.meta.url))).digest('hex')]));
    report.routes.push({ id: world.id, optionalId, pass: true, completedRouteSeconds, steps, routeDeaths: 0, manualRecoveryRetainedOptional: true, recoveryCheckpoint: s.checkpointId, hashes, notes });
  } catch (error) {
    report.routes.push({ id: world.id, optionalId, pass: false, error: error.message, steps, state: snap(), collected: [...s.collected], notes, lastEvents: s.events.slice(-10) });
  }
}

route(appetit, 'pepper', ({ s, tick, go, mark }) => {
  // Approach with heat off. A running northwest launch from the vent's western
  // half supplies the lateral range needed by this deliberately optional route.
  go(9, 5.7); go(10.5, .7); tick({ form: true });
  for (let i = 0; i < 180 && s.player.x > 7.35; i++) tick({ x: -.848, z: -.53 });
  assert.equal(s.groundId, 'stock-steamer');
  const dx = .5 - s.player.x, dz = -4.6 - s.player.z, d = Math.hypot(dx, dz);
  tick({ ability: true, x: dx / d, z: dz / d });
  go(.5, -4.6); assert.ok(s.collected.has('pepper')); mark('Steam launch landed on pepper mill');
  tick({ ability: true }); go(-3, -4.6); go(-3, 12.5); go(-3.5, 14);
  tick({ interact: true }); assert.ok(s.returnRequested); mark('Physical kitchen return after pepper');
});

route(beyond, 'comet-stamp', ({ s, tick, go, leap, mark }) => {
  go(0, 10.1); leap(0, 1.1); go(0, 0);
  go(3.8, -3.2); leap(10.6, -7.5); go(12, -9);
  go(15.7, -5.2); leap(21, 1); go(22, 2);
  assert.ok(s.collected.has('comet-stamp')); mark('Low-gravity landing on comet perch');
  go(20.2, .2); leap(15.2, -6); go(12, -9); mark('Returned to second observation island');
  // The optional route reconnects to the normal route without invoking recover.
  assert.equal(s.groundId, 'second-observation');
  assert.equal(s.ability, false); assert.ok(s.charge > 5.9);
});

writeFileSync(new URL(options.output, import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
if (report.routes.some(r => !r.pass)) process.exitCode = 1;
