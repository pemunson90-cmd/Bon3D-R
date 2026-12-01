import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { root, vite } from './local-tools.mjs';
import { driver, require } from './gauntlet-drivers.mjs';

const tag = process.argv[2] || 'candidate';
if (!/^[a-z0-9-]+$/.test(tag)) throw new Error('Use a simple lowercase evidence tag.');
const scope = process.argv[3] || 'all';
const evidence = join(root, 'evidence'); mkdirSync(evidence, { recursive: true });
const { build } = await vite();
const runtime = join(evidence, `gauntlet-runtime-${tag}`);
await build({ configFile: false, root, logLevel: 'error', cacheDir: join(root, '.vite'), build: {
  lib: { entry: join(root, 'src/lab.ts'), formats: ['es'], fileName: () => 'lab-evidence.mjs' },
  outDir: runtime, emptyOutDir: false, minify: false,
} });
const { EncounterLab } = await import(pathToFileURL(join(runtime, 'lab-evidence.mjs')).href + `?${Date.now()}`);
const results = [], trace = [], inputs = []; let frame = 0, caseName = '';
const sourceSha256 = createHash('sha256').update(readFileSync(join(root, 'src/lab.ts'))).digest('hex');
function record(lab, input) {
  frame++; inputs.push([frame, input]);
  if (frame % 15 === 0 || lab.events.length) trace.push({ frame, case: caseName, active: lab.active,
    position: { ...lab.player.pos }, form: lab.player.form, phase: lab.states[lab.active]?.phase,
    hits: lab.states.map(s => s.hits), routes: lab.routes.map(route => ({ id: route.id, complete: route.complete })),
    retry: structuredClone(lab.retryPoint), recoveries: lab.recoveries,
    hazards: lab.hazards.map(h => ({ id: h.id, state: h.state, progress: h.progress, radius: h.radius })), events: [...lab.events] });
}
function check(name, fn) {
  if (scope === 'routes' && !name.startsWith('Ordinary-input connected gauntlet:') && !name.startsWith('Leave and ordinary')) return;
  if (scope === 'high' && !(name.startsWith('Ordinary-input connected gauntlet:') && name.endsWith('scaffold')) && !name.startsWith('Leave and ordinary')) return;
  caseName = name; const start = frame;
  try { const detail = structuredClone(fn()); results.push({ name, pass: true, frames: frame - start, detail }); }
  catch (error) { results.push({ name, pass: false, frames: frame - start, error: String(error) }); }
}
const route = (lab, id) => lab.routes.find(route => route.id === id);
const maintenanceTarget = lab => lab.targets.find(target => target.routeId === 'maintenance');
const scaffoldTarget = lab => lab.targets.find(target => target.routeId === 'scaffold');
function maintenance(lab, d) {
  d.form('torso'); d.go(8, 8); d.go(8, 17); d.go(15, 17);
  let clear = false;
  for (let i = 0; i < 650; i++) {
    const hazard = lab.hazards.find(h => Math.abs(h.pos.x - 17) < .1 && Math.abs(h.pos.z - 17) < .1);
    if (!hazard) { clear = true; break; } d.step();
  }
  require(clear, 'Maintenance throat never cleared');
  const beforeRecoveries = lab.recoveries;
  d.go(20, 17); require(lab.recoveries === beforeRecoveries, 'Crossing maintenance during advertised clear time caused recovery');
  const target = maintenanceTarget(lab); require(target, 'Maintenance route target missing');
  d.go(21.3, 17); d.pokeTarget(target.id);
  require(route(lab, 'maintenance')?.complete, 'Maintenance Poke did not earn route reward');
  d.go(28, 17); d.go(28, 8); d.go(32, 8); d.step({ interact: true });
  require(lab.active === 1, 'Maintenance path did not return to Squeeze arrival');
}
function scaffold(lab, d) {
  d.go(32, 8); d.go(48, 8); d.step({ interact: true });
  d.form('upright'); d.go(48, 13);
  d.hop(50, 18, .32); d.hop(56, 21, .38); d.hop(62, 17, .38);
  const target = scaffoldTarget(lab); require(target, 'Scaffold counterweight missing');
  d.pokeTarget(target.id);
  require(route(lab, 'scaffold')?.complete, 'Counterweight Poke did not earn high approach');
  const high = lab.retryPoint.pos;
  d.hop(high.x, high.z, .35); d.step({ interact: true });
  require(lab.active === 2, 'Raised approach did not enter Double Take');
  require(lab.player.pos.y > 3, 'Raised approach started at ground arrival');
}
function doubleFromHigh(lab, d) {
  // Keep the second jump for the apex so the glide clears both approaching waves.
  d.form('upright'); d.hop(60, 3, .30); d.hop(66, -1, .38); d.hop(64, -5.1, .36); d.doubleCore();
}
const snapshots = {};
for (const [useMaintenance, useScaffold] of [[false, false], [true, false], [false, true], [true, true]]) {
  const name = `${useMaintenance ? 'maintenance' : 'direct'} + ${useScaffold ? 'scaffold' : 'direct'}`;
  check(`Ordinary-input connected gauntlet: ${name}`, () => {
    const lab = new EncounterLab(), d = driver(lab, record); lab.resetRun(); lab.start(0);
    d.clapper(); d.go(0, 8);
    if (useMaintenance) maintenance(lab, d); else d.walkToNext(1);
    require(lab.states[1].hits === 0, 'Traversal detour advanced encounter objectives');
    d.form('torso'); d.relay(0); d.relay(1);
    const cycle = lab.states[1].duration;
    // Capture cycle while first entering the bars separately below; clear state duration is 1.
    if (useScaffold) scaffold(lab, d); else d.walkToNext(2);
    snapshots[name] = lab.exportProgress();
    if (useScaffold) doubleFromHigh(lab, d); else d.doubleTake();
    require(lab.finished && lab.states.every(state => state.complete), 'Connected gauntlet did not finish');
    require(Boolean(route(lab, 'maintenance')?.complete) === useMaintenance, 'Maintenance reward was compulsory or spuriously granted');
    require(Boolean(route(lab, 'scaffold')?.complete) === useScaffold, 'Scaffold reward was compulsory or spuriously granted');
    return { flags: lab.routes.map(route => ({ id: route.id, complete: route.complete })), hits: lab.states.map(s => s.hits), recoveries: lab.recoveries, simulatedSeconds: lab.elapsed, finish: lab.player.pos, cycleAfterClear: cycle };
  });
}

check('Earned maintenance reward lengthens the same Squeeze cycle by exactly two seconds', () => {
  const measured = [];
  for (const withReward of [false, true]) {
    const lab = new EncounterLab(), d = driver(lab, record); lab.resetRun(); lab.start(0); d.clapper(); d.go(0, 8);
    if (withReward) maintenance(lab, d); else d.walkToNext(1);
    d.go(32, 4);
    for (let i = 0; i < 240 && lab.states[1].phase !== 'bars'; i++) d.step();
    require(lab.states[1].phase === 'bars', 'Squeeze cycle never began');
    measured.push(lab.states[1].duration);
  }
  require(Math.abs(measured[1] - measured[0] - 2) < .0001, `Reward did not add exactly 2 seconds: ${measured}`);
  return { originalCycleSeconds: measured[0], earnedCycleSeconds: measured[1], addedClearSeconds: measured[1] - measured[0] };
});

check('New save restores earned route choices and high retry without changing campaign data', () => {
  require(snapshots['maintenance + scaffold'], 'Both-detour route did not produce an earned save');
  const lab = new EncounterLab(), d = driver(lab, record);
  require(lab.restoreProgress(snapshots['maintenance + scaffold']), 'New earned save rejected');
  require(lab.routes.every(route => route.complete) && lab.states[0].complete && lab.states[1].complete, 'Earned routes or prior encounters lost');
  lab.retry(); d.wait(.2);
  require(lab.player.pos.y > 3 && lab.player.pos.z >= 6, 'High retry was not retained');
  require(lab.hazards.length === 0 && lab.player.invuln > 1, 'High retry had immediate hazard');
  return { retry: lab.retryPoint, restoredPosition: lab.player.pos, schema: lab.exportProgress().schema };
});

check('Ordinary maintenance fall returns to nearby safe entry and traversal remains usable', () => {
  const lab = new EncounterLab(), d = driver(lab, record); lab.resetRun(); lab.start(0); d.clapper();
  d.go(0, 8); d.go(8, 8); d.go(8, 17);
  require(lab.retryPoint.id === 'maintenance-entry', `Wrong local entry checkpoint: ${lab.retryPoint.id}`);
  const before = lab.recoveries;
  for (let i = 0; i < 240 && lab.recoveries === before; i++) d.step({ mx: -1 });
  require(lab.recoveries === before + 1 && lab.player.pos.x === 8 && lab.player.pos.z === 12, 'Maintenance fall did not return to its nearby entry');
  require(lab.states[0].complete && !route(lab, 'maintenance').complete && lab.player.invuln > 1, 'Branch fall lost prior clear, granted reward, or omitted grace');
  d.go(8, 17); d.go(15, 17);
  require(lab.player.grounded && lab.recoveries === before + 1, 'Maintenance retry could not traverse to next waiting pocket');
  return { retry: lab.retryPoint, resumedPosition: lab.player.pos, recoveries: lab.recoveries };
});

check('Ordinary scaffold fall returns to nearby entry and the first raised jump remains usable', () => {
  const lab = new EncounterLab(), d = driver(lab, record); lab.resetRun(); lab.start(1);
  d.form('torso'); d.relay(0); d.relay(1); d.go(32, 8); d.go(48, 8); d.step({ interact: true });
  require(lab.retryPoint.id === 'service', 'ACT did not activate central service checkpoint');
  d.form('upright'); d.go(48, 13);
  require(lab.retryPoint.id === 'scaffold-entry', `Wrong scaffold entry checkpoint: ${lab.retryPoint.id}`);
  const before = lab.recoveries;
  for (let i = 0; i < 240 && lab.recoveries === before; i++) d.step({ mx: -1 });
  require(lab.recoveries === before + 1 && lab.player.pos.x === 48 && lab.player.pos.z === 12, 'Scaffold fall did not return to local entry');
  require(lab.states[1].complete && !route(lab, 'scaffold').complete && lab.player.invuln > 1, 'Scaffold fall lost clear, granted reward, or omitted grace');
  d.go(48, 13); d.hop(50, 18, .32);
  require(lab.player.pos.y > 1 && lab.recoveries === before + 1, 'Retry could not reach first raised pad');
  return { retry: lab.retryPoint, resumedPosition: lab.player.pos, recoveries: lab.recoveries };
});

check('Leave and ordinary direct return preserve earned detours and reopen the high Double approach', () => {
  require(snapshots['maintenance + scaffold'], 'Both-detour route did not produce an earned save');
  const lab = new EncounterLab(), d = driver(lab, record);
  require(lab.restoreProgress(snapshots['maintenance + scaffold']), 'Earned save rejected');
  lab.leave(); require(lab.active === -1 && lab.routes.every(route => route.complete), 'Leave lost route rewards');
  d.go(64, 8); d.step({ interact: true });
  require(lab.active === 2 && lab.player.pos.y > 3 && lab.retryPoint.id === 'high-perch', 'Returning via direct path failed to apply earned high approach');
  doubleFromHigh(lab, d); require(lab.finished, 'Returned high approach could not finish gauntlet');
  return { flags: lab.routes.map(route => ({ id: route.id, complete: route.complete })), hits: lab.states.map(s => s.hits), finalPosition: lab.player.pos };
});

check('Legacy v1 save migrates original clears and relays without granting new route rewards', () => {
  require(snapshots['direct + direct'], 'Direct route did not produce a save');
  const earned = snapshots['direct + direct'];
  const legacy = { schema: 'bon3dr-encounter-lab-1', hits: earned.hits, relays: earned.relays, active: earned.active, elapsed: earned.elapsed, recoveries: earned.recoveries };
  const lab = new EncounterLab(); require(lab.restoreProgress(legacy), 'Valid preserved v1 save rejected');
  require(lab.states[0].complete && lab.states[1].complete && lab.routes.every(route => !route.complete), 'Migration lost old clears or invented detour rewards');
  return { migratedSchema: lab.exportProgress().schema, hits: lab.states.map(s => s.hits), routes: lab.routes.map(route => ({ id: route.id, complete: route.complete })), retry: lab.retryPoint };
});

const output = { date: new Date().toISOString(), tag, scope, sourceSha256,
  kind: 'Focused deterministic connected-gauntlet simulation evidence; no browser, GPU, physical-device or feel observation',
  noRouteTeleportsOrStateEdits: true, fixedHz: 60, frames: frame,
  passed: results.filter(result => result.pass).length, failed: results.filter(result => !result.pass).length, results };
writeFileSync(join(evidence, `gauntlet-results-${tag}.json`), JSON.stringify(output, null, 2) + '\n');
writeFileSync(join(evidence, `gauntlet-trace-${tag}.json`), JSON.stringify({ inputs, trace }, null, 2) + '\n');
console.log(JSON.stringify(output, null, 2)); process.exitCode = output.failed ? 1 : 0;
