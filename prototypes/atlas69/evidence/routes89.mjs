// Bounded integration evidence: ordinary action inputs only, no state injection.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createState, step, DT } from '../src/sim.js';
import appetit from '../src/worlds/appetit.js';
import beyond from '../src/worlds/beyond.js';

const evidence = { generatedAt: new Date().toISOString(), method: 'Fixed-step simulation through ordinary movement, jump, form, ability, interact and recovery inputs. No teleport, flags or pickup injection.', caveats: ['No browser rendering, real-time human input, audio, device or subjective-feel evidence.', 'Optional pepper and comet routes are not part of this bounded completion check.'], routes: [] };
const selection = process.argv[2];
if (selection) {
  try { evidence.routes = JSON.parse(readFileSync(new URL('./routes89.json', import.meta.url), 'utf8')).routes.filter(r => r.id !== selection); } catch {}
}

function run(world, script) {
  if (selection && selection !== world.id) return;
  const state = createState(world), notes = [];
  let steps = 0;
  const tick = input => { step(state, input, DT); steps++; };
  const wait = count => { for (let i = 0; i < count; i++) tick({ brake: true }); };
  const snapshot = () => ({ x: +state.player.x.toFixed(2), y: +state.player.y.toFixed(2), z: +state.player.z.toFixed(2), ground: state.groundId, deaths: state.deaths });
  const mark = label => { notes.push({ label, seconds: +state.time.toFixed(2), ...snapshot() }); };
  function go(x, z, opts = {}) {
    const limit = opts.limit || 720;
    for (let frame = 0; frame < limit; frame++) {
      const dx = x - state.player.x, dz = z - state.player.z, dist = Math.hypot(dx, dz);
      if (dist < .16 && (opts.airOK || state.player.grounded)) { wait(6); return; }
      const speed = state.player.form === 'torso' ? 7.2 : 5.5;
      const gain = opts.full ? 10 : 2.8;
      const scale = Math.min(1, dist * gain / speed) / (dist || 1);
      tick({ x: dx * scale, z: dz * scale });
    }
    throw new Error(`Cannot reach (${x}, ${z}): ${JSON.stringify(snapshot())}`);
  }
  function jumpTo(x, z) {
    assert.ok(state.player.grounded, 'Jump must start on real ground.');
    if (!state.ability) tick({ ability: true });
    const dx = x - state.player.x, dz = z - state.player.z, d = Math.hypot(dx, dz);
    tick({ jump: true, x: dx / d, z: dz / d });
    go(x, z);
    tick({ ability: true });
    wait(130);
  }
  try {
    wait(3);
    script({ state, tick, wait, go, jumpTo, mark });
    assert.equal(state.complete, true, 'Goal interaction must complete the vignette.');
    const goal=world.interactables.find(i=>i.kind==='goal');
    assert.ok(state.events.some(e=>e.type==='dialogue'&&e.text.includes(goal.lines[0])), 'First completion dialogue is delivered.');
    assert.equal(state.returnRequested, true, 'Physical return portal must request picker.');
    assert.equal(state.deaths, 0, 'Ordinary completion route should need no recovery.');
    const kept = [...state.collected];
    tick({ recover: true }); wait(3);
    assert.deepEqual([...state.collected], kept, 'Manual recovery must retain pickups.');
    const reset = createState(world);
    assert.equal(reset.collected.size, 0); assert.equal(reset.complete, false); assert.equal(reset.flags.size, 0);
    const hashes = Object.fromEntries(['../src/sim.js', `../src/worlds/${world.id}.js`].map(path => [path, createHash('sha256').update(readFileSync(new URL(path, import.meta.url))).digest('hex')]));
    evidence.routes.push({ id: world.id, pass: true, seconds: +state.time.toFixed(2), steps, complete: state.complete, physicalReturn: state.returnRequested, requiredPickups: [...state.collected], mechanicUses: state.mechanicUses, recoveryRetainedItems: true, resetWasFresh: true, hashes, notes });
  } catch (error) {
    evidence.routes.push({ id: world.id, pass: false, error: error.message, seconds: +state.time.toFixed(2), steps, snapshot: snapshot(), pickups: [...state.collected], notes, lastEvents: state.events.slice(-10) });
  }
}

run(appetit, ({ state, tick, go, mark }) => {
  go(0, 2); assert.ok(state.collected.has('butter')); mark('Butter collected');
  go(-5.2, 6.8); go(-9, 6.8);
  tick({ form: true }); go(-9, -3.4); assert.ok(state.collected.has('crumb')); mark('Torso dough bounce reached toast');
  go(-5.1, -3.4); go(-5.1, 5.7); go(9, 5.7);
  tick({ ability: true }); go(9, -5.6); assert.ok(state.collected.has('stock')); mark('Active steam reached stock pan');
  tick({ ability: true }); go(5.1, -5.6); go(5.1, 10.6); go(0, 15.2);
  tick({ interact: true }); mark('Ingredients plated');
  go(-3.5, 14); tick({ interact: true }); mark('Physical kitchen return');
});

run(beyond, ({ state, tick, go, jumpTo, mark }) => {
  go(0, 10.1); jumpTo(0, 1.1); go(0, 0); assert.ok(state.collected.has('chart-rise')); mark('First gravity crossing and refill');
  go(3.8, -3.2); jumpTo(10.6, -7.5); go(12, -9); assert.ok(state.collected.has('chart-drift')); mark('Second gravity crossing and refill');
  go(8.2, -12.4); jumpTo(1.3, -16.4); go(-1, -16.4); assert.ok(state.collected.has('chart-return')); mark('Third gravity crossing and refill');
  go(-3.5, -19.4); tick({ interact: true }); assert.ok(state.flags.has('home-gallery')); mark('Return gallery materialized');
  go(1.8, -19.4); tick({ interact: true }); mark('Boundary desk cleared');
  go(-10, -18); go(-13, -18); go(-13, -8); go(-13, 5); go(-13, 13); go(-4.2, 13); go(-3.7, 15.3);
  tick({ interact: true }); mark('Unpowered physical return gallery');
});

writeFileSync(new URL('./routes89.json', import.meta.url), JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify(evidence, null, 2));
if (evidence.routes.some(r => !r.pass)) process.exitCode = 1;
