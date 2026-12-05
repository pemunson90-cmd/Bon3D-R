import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {resolve, relative, dirname, isAbsolute, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SELF = 'scripts/test-applicability.mjs';
const CONTEXT = 'BON3D_REVIEWED_LAUNCH';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const nonempty = x => typeof x === 'string' && x.trim().length > 0;
function need(ok, message) { if (!ok) throw new Error(message); }
function local(path) {
  need(nonempty(path) && !isAbsolute(path) && !path.includes('\\') && !path.split('/').some(x => !x || x === '.' || x === '..'), 'invalid repository-relative path');
  let current = ROOT;
  for (const part of path.split('/')) {
    current = resolve(current, part);
    need(!lstatSync(current).isSymbolicLink(), `symlink setup is not reviewed: ${path}`);
  }
  return current;
}
function inventory(path, result) {
  const absolute = local(path), stat = lstatSync(absolute);
  if (stat.isDirectory()) {
    for (const name of readdirSync(absolute).sort()) inventory(`${path}/${name}`, result);
  } else {
    need(stat.isFile(), `not a regular input: ${path}`);
    result[path] = hash(readFileSync(absolute));
  }
}
export function preflight(profilePath) {
  const bytes = readFileSync(local(profilePath));
  const p = JSON.parse(bytes);
  need(p.schema === 1 && p.status === 'reviewed' && nonempty(p.id), 'profile is not reviewed');
  need(nonempty(p.review?.by) && nonempty(p.review?.reason), 'missing expectation review');
  need(Array.isArray(p.review.expectations) && p.review.expectations.length > 0 && p.review.expectations.every(nonempty), 'missing reviewed expectations');
  need(Array.isArray(p.review.basis) && p.review.basis.length > 0, 'missing design/fixture basis');
  need(p.node === process.versions.node, 'Node setup differs from reviewed version');
  need(p.command && nonempty(p.command.entry) && Array.isArray(p.command.args) && p.command.args.every(x => typeof x === 'string'), 'missing exact Node command');
  need(Array.isArray(p.coverage) && p.coverage.length > 0, 'missing source/fixture coverage');
  need(p.files && typeof p.files === 'object' && !Array.isArray(p.files), 'missing byte ledger');
  need(p.env && typeof p.env === 'object' && !Array.isArray(p.env), 'missing explicit environment');
  for (const [key,value] of Object.entries(p.env)) {
    need(/^[A-Z][A-Z0-9_]*$/.test(key) && typeof value === 'string', 'invalid environment');
    need(![CONTEXT,'NODE_OPTIONS','NODE_PATH'].includes(key), 'unreviewable environment override');
  }
  const got = {};
  for (const path of p.coverage) inventory(path, got);
  need(JSON.stringify(Object.keys(got).sort()) === JSON.stringify(Object.keys(p.files).sort()), 'stale input membership');
  for (const [path,digest] of Object.entries(p.files)) {
    need(typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest), `invalid reviewed digest: ${path}`);
    need(got[path] === digest, `stale reviewed bytes: ${path}`);
  }
  for (const path of [SELF, p.command.entry, ...p.review.basis]) need(Object.hasOwn(got, path), `unbound runner, entry or basis: ${path}`);
  const entry = p.command.entry;
  if (entry === 'node_modules/vitest/vitest.mjs') {
    need(p.coverage.includes('src') && p.coverage.includes('tests'), 'Vitest requires source and test membership coverage');
    const args = p.command.args;
    // Native config loading avoids transient files inside the reviewed setup ledger.
    const selected = args[1] === '--configLoader=native' && args[2] === '--no-cache' ? args.slice(3) : args.slice(1);
    need(args[0] === 'run' && selected.length > 0 && selected.every(x => /^tests\/[A-Za-z0-9_/-]+\.test\.ts$/.test(x) && Object.hasOwn(got,x)), 'select explicit reviewed test files, not the whole suite or unbound flags');
    need(Object.hasOwn(got,'vitest.config.mjs'), 'missing reviewed Vitest guard');
  }
  if (entry.startsWith('scripts/review-')) need(p.coverage.includes('src') && Object.keys(got).some(x => x.startsWith('build/') && x.endsWith('.html')), 'browser review needs source coverage and a bound standalone');
  if (entry.startsWith('node_modules/')) need(Object.hasOwn(got,'package.json') && Object.hasOwn(got,'package-lock.json'), 'missing package/tool setup ledger');
  need(lstatSync(local(entry)).isFile(), 'missing child setup');
  return {profile:p, profilePath, digest:hash(bytes), entry:local(p.command.entry)};
}
function refusal(error, childLaunched = false) {
  console.log(JSON.stringify({status:'NOT RUN', childLaunched, reason:error.message}));
  return 2;
}
/** Guards direct review-script and Vitest entry before their bodies can run. */
export function requireReviewedLaunch(moduleUrl) {
  try {
    need(process.env[CONTEXT], 'use the applicability wrapper with a reviewed profile');
    const context = JSON.parse(process.env[CONTEXT]);
    const checked = preflight(context.profilePath), p = checked.profile;
    need(context.digest === checked.digest, 'review profile changed after preflight');
    const modulePath = relative(ROOT, fileURLToPath(moduleUrl)).split(sep).join('/');
    need(Object.hasOwn(p.files, modulePath), 'launch guard is outside reviewed coverage');
    need(resolve(process.argv[1]) === checked.entry && JSON.stringify(process.argv.slice(2)) === JSON.stringify(p.command.args), 'command differs from reviewed launch');
  } catch (error) { process.exit(refusal(error)); }
}
export function run(profilePath) {
  let checked;
  try { checked = preflight(profilePath); } catch (error) { return refusal(error); }
  const {profile:p,digest} = checked;
  // Do not inherit arbitrary artifact, scenario, tape or Node injection overrides.
  const env = {};
  for (const key of ['PATH','Path','SystemRoot','WINDIR','COMSPEC','TEMP','TMP','HOME','USERPROFILE','LOCALAPPDATA','APPDATA']) {
    if (process.env[key] !== undefined) env[key] = process.env[key];
  }
  Object.assign(env,p.env,{[CONTEXT]:JSON.stringify({profilePath,digest})});
  console.log(JSON.stringify({status:'RUNNING',id:p.id,profileSha256:digest}));
  const child = spawnSync(process.execPath,[checked.entry,...p.command.args],{cwd:ROOT,env,stdio:'inherit',shell:false});
  if (child.error) return refusal(child.error);
  const passed = child.status === 0 && !child.signal;
  console.log(JSON.stringify({status:passed?'PASS':'FAIL',id:p.id,childLaunched:true,childExit:child.status,signal:child.signal,profileSha256:digest}));
  // Every launched child's nonzero status remains failure, never a pass or stale waiver.
  return passed ? 0 : 1;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let path;
  if (args.length === 1 && /^[a-z0-9-]+$/.test(args[0])) path = `test-profiles/${args[0]}.json`;
  else if (args.length === 2 && args[0] === '--profile') path = args[1];
  else { process.exitCode = refusal(new Error('select exactly one reviewed profile; extra arguments are not reviewed')); }
  if (path) process.exitCode = run(path);
}
