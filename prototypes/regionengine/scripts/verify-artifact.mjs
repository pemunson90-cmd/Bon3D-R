// Parse and compare packaged bytes only. No browser, DOM execution, or renderer startup.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { SourceTextModule } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const digest = value => createHash('sha256').update(value).digest('hex');
const scriptTags = html => [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
const moduleTags = html => scriptTags(html).filter(match => /\btype\s*=\s*["']module["']/i.test(match[1]));
const markup = html => html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '');
const ids = html => [...markup(html).matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(match => match[1]);
const errors = [];
function check(label, callback) {
  try { callback(); return { label, passed: true }; }
  catch (error) { errors.push(`${label}: ${error.message}`); return { label, passed: false, error: error.message }; }
}
const [html, dist, index, artifact] = await Promise.all([
  read('build/RegionEngine.html'), read('dist/index.html'), read('index.html'),
  read('build/artifact.json').then(JSON.parse),
]);
const bytes = Buffer.byteLength(html), sha256 = digest(html);
const modules = moduleTags(html), checks = [];
checks.push(check('Artifact identity matches the build manifest', () => {
  assert.equal(artifact.file, 'build/RegionEngine.html'); assert.equal(artifact.bytes, bytes); assert.equal(artifact.sha256, sha256);
}));
checks.push(check('Exactly one inline module and no external script tags', () => {
  assert.equal(modules.length, 1); assert.equal(scriptTags(html).length, 1);
  assert(!scriptTags(html).some(match => /\bsrc\s*=/i.test(match[1])));
}));
let dependencySpecifiers = [], jsBytes = 0;
checks.push(check('Inline JavaScript parses without static or dynamic imports', () => {
  assert.equal(modules.length, 1);
  const source = modules[0][2]; jsBytes = Buffer.byteLength(source);
  const parsed = new SourceTextModule(source, { identifier: 'RegionEngine.html:inline-module' });
  dependencySpecifiers = [...parsed.dependencySpecifiers]; assert.deepEqual(dependencySpecifiers, []);
  assert(!/\bimport\s*\(/.test(source), 'Dynamic import remains in the offline module');
}));
const distScripts = moduleTags(dist);
assert.equal(distScripts.length, 1, 'Expected one dist JavaScript entry');
const distScriptPath = /\bsrc="([^"]+)"/.exec(distScripts[0][1])?.[1];
assert(distScriptPath, 'Missing dist script URL');
const distJS = await read('dist/' + distScriptPath);
checks.push(check('Inline JavaScript equals dist bytes with only closing-tag escaping', () => {
  assert.equal(modules.length, 1);
  assert.equal(modules[0][2], distJS.replace(/<\/script/gi, '<\\/script'));
  assert.equal(modules[0][2].replace(/<\\\/script/gi, '</script'), distJS);
}));
const distStyles = [...dist.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];
const expectedCSS = await Promise.all(distStyles.map(match => read('dist/' + match[1])));
const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)];
checks.push(check('Stylesheets are inlined byte-for-byte', () => {
  assert(expectedCSS.length > 0); assert.equal(styles.length, expectedCSS.length);
  for (let i = 0; i < expectedCSS.length; i++) assert.equal(styles[i][1], expectedCSS[i]);
}));
checks.push(check('No local or external asset references remain in HTML or CSS', () => {
  const refs = [...markup(html).matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map(match => match[1]);
  assert.deepEqual(refs.filter(ref => !ref.startsWith('#') && !ref.startsWith('data:')), []);
  for (const style of styles) assert(!/(?:@import\b|url\s*\((?!\s*["']?data:))/i.test(style[1]), 'CSS references a separate resource');
}));
const sourceNames = (await readdir(new URL('src/', root))).filter(name => name.endsWith('.ts'));
const sources = await Promise.all(sourceNames.map(name => read('src/' + name)));
const expectedIds = [...new Set(sources.flatMap(source =>
  [...source.matchAll(/(?:\bel(?:<[^>]+>)?|\bdocument\.getElementById)\(\s*(['"])([^'"]+)\1/g)].map(match => match[2])))].sort();
const indexIds = ids(index), outputIds = ids(html);
checks.push(check('Every literal app element lookup resolves to one source and output ID', () => {
  assert(expectedIds.length > 20, 'Expected application ID references were not discovered');
  assert.equal(new Set(indexIds).size, indexIds.length, 'Duplicate source HTML IDs');
  assert.equal(new Set(outputIds).size, outputIds.length, 'Duplicate output HTML IDs');
  assert.deepEqual([...indexIds].sort(), [...outputIds].sort(), 'Source and output IDs differ');
  for (const id of expectedIds) { assert(indexIds.includes(id), `Source HTML missing ${id}`); assert(outputIds.includes(id), `Output HTML missing ${id}`); }
}));

// Preserve and report the old milestone independently. A broken old checkpoint must not be described as playable.
let milestone;
try {
  const old = await read('checkpoints/RegionEngine-m1.html'), oldModules = moduleTags(old);
  const record = { file: 'checkpoints/RegionEngine-m1.html', bytes: Buffer.byteLength(old), sha256: digest(old) };
  try {
    assert.equal(oldModules.length, 1, 'Expected one milestone inline module');
    const parsed = new SourceTextModule(oldModules[0][2], { identifier: 'RegionEngine-m1.html:inline-module' });
    assert.deepEqual([...parsed.dependencySpecifiers], []);
    milestone = { ...record, status: 'syntax-passed', note: 'Syntax parsing only; no rendering or interaction observed.' };
  } catch (error) {
    milestone = { ...record, status: 'syntax-failed', error: `${error.name}: ${error.message}`,
      note: 'Historical milestone retained unchanged. It is not a usable standalone artifact. The earlier string replacement packer could expand JavaScript dollar replacement tokens.' };
  }
} catch (error) { milestone = { file: 'checkpoints/RegionEngine-m1.html', status: 'unavailable', error: error.message }; }
const result = {
  status: errors.length ? 'failed' : 'passed', bytes, sha256, inlineJavaScriptBytes: jsBytes,
  staticModuleDependencies: dependencySpecifiers, expectedElementIds: expectedIds,
  htmlElementIds: outputIds.length, checks, milestone,
  limitations: ['No browser code was executed', 'No GPU rendering, interaction, device, or audio acceptance'],
};
await mkdir(new URL('evidence/', root), { recursive: true });
const reportName = process.argv.includes('--expanded') ? 'evidence/artifact-check-v02.json' : 'evidence/artifact-check.json';
await writeFile(new URL(reportName, root), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
if (errors.length) process.exitCode = 1;
