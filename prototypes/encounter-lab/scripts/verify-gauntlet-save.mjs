import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { root } from './local-tools.mjs';
import { emptyInput, require } from './gauntlet-drivers.mjs';

// Structural save fixtures match flags independently earned by the ordinary-input
// high-timing routes. This is save/retry evidence, not another playable-route run.
const runtime = join(root, 'evidence/gauntlet-runtime-high-timing/lab-evidence.mjs');
const { EncounterLab } = await import(pathToFileURL(runtime).href);
const results = [];
function check(name, fn) { try { results.push({ name, pass: true, detail: structuredClone(fn()) }); } catch (error) { results.push({ name, pass: false, error: String(error) }); } }
const saved = { schema: 'bon3dr-encounter-lab-2', hits: [2, 2, 0], relays: [true, true], active: 2, elapsed: 60, recoveries: 0,
  routeFlags: { maintenance: true, scaffold: true }, retryId: 'high-perch' };
check('Relocated high retry restores and settles safely with earned rewards intact', () => {
  const lab = new EncounterLab(); require(lab.restoreProgress(saved), 'Current earned save rejected'); lab.retry();
  for (let i = 0; i < 12; i++) lab.step(1 / 60, emptyInput());
  require(lab.retryPoint.id === 'high-perch' && lab.player.pos.x === 59 && lab.player.pos.z === 12 && lab.player.pos.y >= 3.4, 'Save used the old high platform');
  require(lab.hazards.length === 0 && lab.player.invuln > 1 && lab.player.grounded, 'Restored high retry is not immediately usable');
  require(lab.routes.every(route => route.complete) && lab.states[0].complete && lab.states[1].complete, 'Restore lost earned flags or goals');
  return { position: lab.player.pos, retry: lab.retryPoint, routeFlags: lab.exportProgress().routeFlags, grace: lab.player.invuln };
});
check('Malformed route flags and impossible retry IDs reject without mutation', () => {
  const lab = new EncounterLab(); require(lab.restoreProgress(saved), 'Valid fixture rejected'); const before = JSON.stringify(lab.exportProgress());
  const invalid = [
    { ...saved, routeFlags: null }, { ...saved, routeFlags: [true, true] },
    { ...saved, routeFlags: { maintenance: true, scaffold: 'yes' } },
    { ...saved, routeFlags: { maintenance: true, scaffold: true, invented: true } },
    { ...saved, routeFlags: { maintenance: false, scaffold: false } },
    { ...saved, retryId: 'missing-platform' },
    { ...saved, hits: [2, 0, 0], relays: [false, false], retryId: 'relay-a' },
  ];
  for (const fixture of invalid) {
    require(!lab.restoreProgress(fixture), 'Impossible save accepted'); require(JSON.stringify(lab.exportProgress()) === before, 'Rejected save changed state');
  }
  return { rejectedFixtures: invalid.length };
});
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const output = { date: new Date().toISOString(), kind: 'Two bounded structural save/retry checks, not browser or ordinary-input route evidence',
  sourceHashes: { lab: hash(join(root, 'src/lab.ts')), gauntlet: hash(join(root, 'src/gauntlet.ts')), compiledRuntime: hash(runtime) },
  passed: results.filter(result => result.pass).length, failed: results.filter(result => !result.pass).length, results };
writeFileSync(join(root, 'evidence/gauntlet-save-results.json'), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify(output, null, 2)); process.exitCode = output.failed ? 1 : 0;
