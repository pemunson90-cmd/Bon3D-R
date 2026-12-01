// Focused packaging and provenance evidence. Parses JavaScript; never runs a DOM or browser.
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const lab = dirname(fileURLToPath(import.meta.url));
const root = resolve(lab, '../..');
const digest = text => createHash('sha256').update(text).digest('hex');
const html = await readFile(resolve(lab, 'dist/Bon3D-Save-Lab.html'), 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length, 1, 'Artifact must contain exactly one inline script');
new Script(scripts[0][1], { filename: 'Bon3D-Save-Lab.html:inline-script' });
assert(!/<(?:script|link|img|iframe|audio|video|source)\b[^>]*\b(?:src|href)\s*=/i.test(html), 'Artifact must not depend on resource tags');
assert(!/\b(?:fetch|WebSocket|XMLHttpRequest|EventSource)\s*\(/.test(scripts[0][1]), 'Artifact must not initiate network connections');
assert(!/@import\s|url\s*\(/i.test(html.match(/<style>([\s\S]*?)<\/style>/i)?.[1] ?? ''), 'Styles must be self-contained');
assert(html.includes("connect-src 'none'"), 'Artifact CSP must block connections');
assert(!/<script\b[^>]*\bsrc\s*=/i.test(html), 'External module marker was not replaced');

const source = await readFile(resolve(root, 'src/sim/save.ts'), 'utf8');
const baseline = await readFile(resolve(lab, 'baseline.mjs'), 'utf8');
assert.equal(baseline, '// Generated from src/sim/save.ts by build.mjs. Do not edit.\n' + stripTypeScriptTypes(source, { mode: 'strip' }), 'Baseline must be the actual save implementation with types stripped');

const manifest = JSON.parse(await readFile(resolve(lab, 'SOURCE-MANIFEST.json'), 'utf8'));
assert.equal(digest(html), manifest.artifact.sha256, 'Packaged artifact differs from build manifest');
assert.equal(Buffer.byteLength(html), manifest.artifact.bytes, 'Packaged artifact size differs from manifest');
const stale = [];
for (const [path, expected] of Object.entries(manifest.sources)) {
  const current = await readFile(resolve(root, path));
  if (digest(current) !== expected.sha256 || current.length !== expected.bytes) stale.push(path);
}
assert.deepEqual(stale, [], 'Source changed after the last build; rebuild the lab before delivery');
assert(manifest.sources['src/sim/game.ts'], 'Actual Game source must appear in manifest');
assert(manifest.sources['src/sim/save.ts'], 'Actual save source must appear in manifest');
assert(manifest.sources['prototypes/save-lab/app.mjs'], 'Interactive app must appear in manifest');

// Static wiring checks only. This inspects literal selectors and authored panel
// templates without executing JavaScript, creating a DOM or opening a browser.
const [appSource, viewSource, templateSource] = await Promise.all([
  readFile(resolve(lab, 'app.mjs'), 'utf8'),
  readFile(resolve(lab, 'timeline-view.mjs'), 'utf8'),
  readFile(resolve(lab, 'index.html'), 'utf8'),
]);
const declaredIds = new Set();
for (const sourceText of [appSource, templateSource]) {
  for (const match of sourceText.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)) {
    for (const lane of ['baseline', 'candidate']) declaredIds.add(match[1].replaceAll('${name}', lane));
  }
}
const literalReferences = new Set();
for (const sourceText of [appSource, viewSource]) {
  for (const match of sourceText.matchAll(/\$\(\s*(['"])([^'"]+)\1\s*\)/g)) literalReferences.add(match[2]);
}
assert.deepEqual([...literalReferences].filter(id => !declaredIds.has(id)), [], 'A literal UI lookup has no HTML or generated panel target');
const requiredControls = ['journey-case', 'journey-start', 'journey-next', 'journey-run', 'timeline-latest', 'timeline-body', 'timeline-inspector', 'timeline-details', 'recovery-baseline', 'recovery-candidate'];
for (const id of requiredControls) assert(declaredIds.has(id), `Required expansion control is missing: ${id}`);
for (const [id, handler] of [['journey-start', 'onclick'], ['journey-next', 'onclick'], ['journey-run', 'onclick'], ['journey-case', 'onchange'], ['timeline-latest', 'onclick']]) {
  assert(new RegExp(`\\$\\(['"]${id}['"]\\)\\.${handler}\\s*=`).test(appSource), `Required expansion handler is missing: ${id}`);
}
for (const path of ['timeline.mjs', 'timeline-view.mjs', 'journey.mjs']) {
  assert(manifest.sources[`prototypes/save-lab/${path}`], `Expansion source missing from build manifest: ${path}`);
  assert(scripts[0][1].includes(`__modules["prototypes/save-lab/${path}"]`), `Expansion module missing from packaged registry: ${path}`);
}

console.log(JSON.stringify({
  status: 'passed', bytes: Buffer.byteLength(html), sha256: digest(html),
  sourceHashesMatched: Object.keys(manifest.sources).length,
  literalUITargetsMatched: literalReferences.size, requiredExpansionControls: requiredControls.length,
  evidence: ['single inline script parses', 'no external resources or connection APIs', 'network-blocking CSP', 'baseline equals actual stripped save.ts', 'source manifest matches current files', 'literal UI targets and required expansion handlers exist', 'timeline and journey modules are bundled'],
  limit: 'No JavaScript execution, DOM, browser, rendered-play, audio or physical device claim.',
}, null, 2));
