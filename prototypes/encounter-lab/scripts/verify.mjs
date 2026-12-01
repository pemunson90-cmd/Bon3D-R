import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root, vite } from './local-tools.mjs';

const evidence = join(root, 'evidence');
mkdirSync(evidence, { recursive: true });
const { build } = await vite();
await build({ configFile: false, root, logLevel: 'error', cacheDir: join(root, '.vite'), build: {
  lib: { entry: join(root, 'src/lab.ts'), formats: ['es'], fileName: () => 'lab-evidence.mjs' },
  outDir: join(evidence, 'runtime'), emptyOutDir: false, minify: false,
} });
const { EncounterLab } = await import(pathToFileURL(join(evidence, 'runtime/lab-evidence.mjs')).href + `?${Date.now()}`);
const empty = () => ({ mx: 0, mz: 0, jump: false, jumpHeld: false, attack: false, charge: false, interact: false, ability: false, form: false, railX: 0, menuY: 0, skip: false });
const results = [], trace = [];
let frames = 0;
function step(lab, input = {}) {
  lab.step(1 / 60, { ...empty(), ...input }); frames++;
  if (frames % 15 === 0 || lab.events.length) trace.push({ frame: frames, active: lab.active, position: { ...lab.player.pos }, form: lab.player.form, phase: lab.states[lab.active]?.phase, hits: lab.states.map(s => s.hits), recoveries: lab.recoveries, input, hazards: lab.hazards.map(h => ({ id: h.id, state: h.state, progress: h.progress, radius: h.radius })), events: [...lab.events] });
  lab.events.length = 0;
}
function require(condition, message) { if (!condition) throw new Error(message); }
function check(name, fn) {
  const before = frames;
  try { const detail = structuredClone(fn()); results.push({ name, pass: true, frames: frames - before, detail }); }
  catch (error) { results.push({ name, pass: false, frames: frames - before, error: String(error) }); }
}
function steer(lab, x, z, scale = 1) {
  const dx = x - lab.player.pos.x, dz = z - lab.player.pos.z, distance = Math.hypot(dx, dz);
  const speed = Math.min(scale, distance * 1.6);
  return distance < .10 ? {} : { mx: dx / distance * speed, mz: dz / distance * speed };
}
function at(lab, x, z, radius = .24) { return Math.hypot(lab.player.pos.x - x, lab.player.pos.z - z) < radius; }
function go(lab, x, z, limit = 900) {
  for (let i = 0; i < limit; i++) {
    step(lab, steer(lab, x, z));
    if (at(lab, x, z) && lab.player.speedH() < .8) return;
  }
  throw new Error(`Could not reach ${x},${z}. Actual ${JSON.stringify(lab.player.pos)}`);
}
function wait(lab, seconds) { for (let i = 0; i < seconds * 60; i++) step(lab); }
function poke(lab, x, z) {
  const move = steer(lab, x, z, .4), desired = Math.atan2(x - lab.player.pos.x, z - lab.player.pos.z);
  const aligned = Math.cos(desired - lab.player.yaw) > .98;
  return { ...move, attack: aligned && lab.player.thrustCd <= 0 };
}
function clapper(lab) {
  go(lab, 0, 1);
  let oldPhase = '', evade = { x: 4, z: 0 };
  for (let i = 0; i < 2400 && !lab.states[0].complete; i++) {
    const s = lab.states[0];
    if (s.phase === 'warning' && oldPhase !== 'warning') evade = { x: lab.player.pos.x > 0 ? -4 : 4, z: -2 };
    oldPhase = s.phase;
    let input;
    if (s.phase === 'warning' || s.phase === 'slam') input = steer(lab, evade.x, evade.z);
    else if (s.phase === 'recovery') input = Math.hypot(lab.player.pos.x, lab.player.pos.z + 4) < 2.25 ? poke(lab, 0, -4) : steer(lab, 0, -2.1);
    else input = steer(lab, 0, 0);
    step(lab, input);
  }
  require(lab.states[0].complete, `Clapper did not clear: ${JSON.stringify(lab.states[0])}`);
}
function relay(lab, which) {
  const approach = which ? -2.4 : 3.5, exit = which ? -5.9 : .4;
  go(lab, 32, approach);
  let crossing = false;
  for (let i = 0; i < 1200; i++) {
    const target = lab.targets[which + 1];
    if (target.complete) return;
    const bar = lab.hazards.find(h => h.id === `bar-${which}`);
    if (!bar && lab.states[1].phase === 'bars') crossing = true;
    let input = {};
    if (crossing) {
      if (lab.player.pos.z > exit + .2) input = steer(lab, 32, exit);
      else input = poke(lab, target.pos.x, target.pos.z);
    }
    step(lab, input);
    if (lab.player.pos.z > approach + .5) { go(lab, 32, approach); crossing = false; }
  }
  throw new Error(`Relay ${which} did not latch, ${JSON.stringify(lab.player.pos)}`);
}
function hop(lab, x, z, extraAt = .32, limit = 240) {
  const startRecoveries = lab.recoveries;
  for (let i = 0; i < limit; i++) {
    const input = steer(lab, x, z, .95);
    const flying = !lab.player.grounded;
    step(lab, { ...input, jump: i === 0 || i === Math.round(extraAt * 60), jumpHeld: flying || i === 0 });
    require(lab.recoveries === startRecoveries, `Hop to ${x},${z} recovered at frame ${i}`);
    if (i > 15 && lab.player.grounded && at(lab, x, z, 1.35)) return;
  }
  throw new Error(`Hop failed ${x},${z}. Actual ${JSON.stringify(lab.player.pos)}`);
}
function doubleTake(lab) {
  if (lab.player.form !== 'upright') step(lab, { form: true });
  go(lab, 60, 7.2);
  hop(lab, 60, 3, .30);
  hop(lab, 66, -1, .38);
  hop(lab, 64, -5.1, .36);
  for (let i = 0; i < 1200 && !lab.states[2].complete; i++) {
    const s = lab.states[2];
    let input = {};
    if (s.phase === 'recovery') input = poke(lab, 64, -6);
    else if (s.phase === 'warning' && s.phaseTime > 1.75 && lab.player.grounded) input = { jump: true, jumpHeld: true };
    else if (!lab.player.grounded) input = { jumpHeld: true, jump: lab.player.airJumps === 0 && lab.player.vel.y < 0 };
    step(lab, input);
  }
  require(lab.states[2].complete, `Double Take did not clear: ${JSON.stringify(lab.player.pos)}`);
}

const run = new EncounterLab();
run.resetRun(); run.start(0);
check('Integrated route: Clapper uses ordinary input and two separate recovery openings', () => { clapper(run); return { hits: run.states[0].hits, recoveries: run.recoveries, position: run.player.pos }; });
check('Integrated route: walk first bridge and enter Squeeze Play', () => { require(run.states[0].complete, 'Earlier route failed'); go(run, 0, 8); go(run, 32, 8); step(run, { interact: true }); require(run.active === 1, 'Did not activate second encounter'); return { position: run.player.pos }; });
check('Integrated route: low throat, timed first bar, Poke Relay A', () => { require(run.active === 1, 'Earlier route failed'); if (run.player.form !== 'torso') step(run, { form: true }); relay(run, 0); return { hits: run.states[1].hits, position: run.player.pos }; });
check('Relay checkpoint survives retry and valid isolated save', () => {
  require(run.targets[1].complete, 'Route has no relay checkpoint');
  const data = run.exportProgress(); const resumed = new EncounterLab(); require(resumed.restoreProgress(data), 'Valid save rejected');
  resumed.retry(); require(resumed.targets[1].complete && resumed.states[0].complete && resumed.player.pos.z === -1.4 && resumed.player.invuln >= 1.5, 'Latched goals or safe pocket lost');
  require(resumed.states[1].phase === 'ready', 'Recovery did not restart warning preparation');
  return { restoredSafePosition: resumed.player.pos, hitCounts: resumed.states.map(s => s.hits) };
});
check('Integrated route: timed second throat and Poke Relay B', () => { require(run.active === 1 && run.targets[1].complete, 'Earlier route failed'); relay(run, 1); require(run.states[1].complete, 'Second encounter not complete'); return { recoveries: run.recoveries, position: run.player.pos }; });
check('Integrated route: walk second bridge and enter Double Take', () => { require(run.states[1].complete, 'Earlier route failed'); go(run, 32, 8); go(run, 64, 8); step(run, { interact: true }); require(run.active === 2, 'Did not activate final encounter'); return { position: run.player.pos }; });
check('Integrated route: raised traversal, double wave, recovery Poke, all three complete', () => { require(run.active === 2, 'Earlier route failed'); doubleTake(run); require(run.finished, 'All encounters not complete'); return { hits: run.states.map(s => s.hits), recoveries: run.recoveries, seconds: run.elapsed }; });

check('Malformed isolated saves are rejected without changing progress', () => {
  const lab = new EncounterLab(); const before = JSON.stringify(lab.exportProgress());
  const bad = [null, {}, { ...lab.exportProgress(), hits: [9, 0, 0] }, { ...lab.exportProgress(), relays: [false, true], hits: [0, 1, 0] }, { ...lab.exportProgress(), elapsed: Infinity }, { ...lab.exportProgress(), active: 12 }];
  for (const save of bad) { require(!lab.restoreProgress(save), 'Bad save accepted'); require(JSON.stringify(lab.exportProgress()) === before, 'Rejected save mutated state'); }
  return { rejected: bad.length };
});
check('Ordinary walk off slab recovers to safe pad with full warning preparation', () => {
  const lab = new EncounterLab(); lab.start(0); for (let i = 0; i < 240 && lab.recoveries === 0; i++) step(lab, { mz: 1 });
  require(lab.recoveries === 1 && lab.player.pos.z === 8 && lab.player.invuln > 1, 'Fall did not recover safely');
  require(lab.states[0].phase === 'ready' && lab.hazards.length === 0, 'Fall recovery had active hazard'); return { position: lab.player.pos };
});
check('Locked slam warns before damage, then recovers once and pauses safely at arrival', () => {
  const lab = new EncounterLab(); lab.start(0); go(lab, 0, 1);
  for (let i = 0; i < 300 && lab.states[0].phase !== 'warning'; i++) step(lab);
  require(lab.states[0].phase === 'warning', 'No warning appeared');
  const footprint = lab.hazards.find(h => h.id === 'clapper-slam');
  require(footprint && footprint.state === 'warning', 'Warning has no collision-matched shape');
  const locked = { ...footprint.pos }; let warningFrames = 0;
  while (lab.states[0].phase === 'warning' && warningFrames < 130) {
    require(lab.recoveries === 0, 'Warning dealt damage');
    require(lab.hazards[0].pos.x === locked.x && lab.hazards[0].pos.z === locked.z, 'Warning footprint tracked after locking');
    warningFrames++; step(lab);
  }
  require(warningFrames >= 107, `Warning too short: ${warningFrames} frames`);
  require(lab.recoveries === 1 && lab.states[0].phase === 'ready' && lab.hazards.length === 0, 'Active slam did not recover to fresh preparation');
  wait(lab, 3);
  require(lab.recoveries === 1 && lab.states[0].phaseTime === 0 && lab.hazards.length === 0, 'Arrival is not an indefinitely safe pause');
  return { warningFrames, warningSeconds: warningFrames / 60, recoveries: lab.recoveries, position: lab.player.pos };
});
check('Low ceiling refuses standing, ordinary movement exits passage', () => {
  const lab = new EncounterLab(); lab.start(1); go(lab, 32, 3.5);
  for (let i = 0; i < 700; i++) {
    const bar = lab.hazards.find(h => h.id === 'bar-0');
    if (!bar && lab.states[1].phase === 'bars') break; step(lab);
  }
  go(lab, 32, 2, 160); step(lab, { form: true }); require(lab.player.form === 'torso', 'Standing fit through low roof');
  go(lab, 32, .1, 180); step(lab, { form: true }); require(lab.player.form === 'upright', 'Standing remained blocked outside roof');
  return { position: lab.player.pos, form: lab.player.form };
});

const output = { date: new Date().toISOString(), kind: 'Focused deterministic simulation evidence; no browser, GPU, input-device or feel observation', noRouteTeleportsOrStateEdits: true, fixedHz: 60, frames, passed: results.filter(r => r.pass).length, failed: results.filter(r => !r.pass).length, results };
writeFileSync(join(evidence, 'route-results.json'), JSON.stringify(output, null, 2) + '\n');
writeFileSync(join(evidence, 'route-trace.json'), JSON.stringify(trace, null, 2) + '\n');
console.log(JSON.stringify(output, null, 2));
process.exitCode = output.failed ? 1 : 0;
