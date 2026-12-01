// Focused, explicitly invoked evidence for the standalone Worldkit candidate editor.
// Uses installed Node only. Does not launch a browser or exercise the game loader.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = path.dirname(fileURLToPath(import.meta.url));
const source = await readFile(path.join(root, 'core.js'), 'utf8');
const context = vm.createContext({ console });
new vm.Script(source, { filename: 'core.js' }).runInContext(context);
const core = context.WorldkitCore;
assert.ok(core, 'core.js must expose WorldkitCore');

const copy = value => JSON.parse(JSON.stringify(value));
const node = (id, extra = {}) => ({ id, label: id, x: 0, y: 0, z: 0, kind: 'waypoint', grants: [], ...extra });
const route = (id, from, to, extra = {}) => ({ id, from, to, bidirectional: false, kind: 'walk', requires: [], via: [], ...extra });
const layout = (extra = {}) => ({
  format: 'bon3d-worldkit-candidate', version: 1, id: 'verification', name: 'Verification candidate', notes: '',
  start: 'start', initialCapabilities: [], capabilities: [{ id: 'key', label: 'Key' }, { id: 'wing', label: 'Bone Wing' }],
  nodes: [node('start', { kind: 'checkpoint' }), node('finish', { kind: 'checkpoint' })],
  routes: [route('path', 'start', 'finish')], ...extra,
});
const reached = (report, id) => Array.from(report.reachable).includes(id);
const errorFor = (report, id) => report.issues.some(issue => issue.severity === 'error' && issue.entityId === id);
const tests = [];
const test = (name, check) => tests.push({ name, check });

test('Basic directed route reaches its checkpoint', () => {
  const report = core.validate(layout());
  assert.equal(report.valid, true);
  assert.ok(reached(report, 'finish'));
});

test('Returning capability detour opens a gate and preserves loop reachability', () => {
  const input = layout({
    nodes: [node('start'), node('cache', { grants: ['key'] }), node('finish', { kind: 'checkpoint' })],
    routes: [route('detour', 'start', 'cache', { bidirectional: true }), route('gate', 'start', 'finish', { requires: ['key'] })],
  });
  const report = core.validate(input);
  assert.ok(reached(report, 'finish'));
  assert.ok(Array.from(report.acquired).includes('key'));
});

test('Capability behind its own gate does not unlock itself', () => {
  const input = layout({
    nodes: [node('start'), node('finish', { kind: 'checkpoint', grants: ['key'] })],
    routes: [route('gate', 'start', 'finish', { requires: ['key'] })],
  });
  const report = core.validate(input);
  assert.equal(reached(report, 'finish'), false);
  assert.ok(errorFor(report, 'finish'));
  assert.ok(Array.from(report.blocked).includes('gate'));
});

test('Circular capability dependency keeps both grants inaccessible', () => {
  const input = layout({
    nodes: [node('start'), node('left', { grants: ['key'], kind: 'checkpoint' }), node('right', { grants: ['wing'], kind: 'checkpoint' })],
    routes: [route('left_gate', 'start', 'left', { requires: ['wing'] }), route('right_gate', 'start', 'right', { requires: ['key'] })],
  });
  const report = core.validate(input);
  assert.equal(reached(report, 'left'), false);
  assert.equal(reached(report, 'right'), false);
  assert.ok(errorFor(report, 'left') && errorFor(report, 'right'));
});

test('Mutually exclusive one-way branches cannot pool their capabilities', () => {
  const input = layout({
    nodes: [node('start'), node('left', { grants: ['key'] }), node('right'), node('finish', { kind: 'checkpoint' })],
    routes: [route('choose_left', 'start', 'left'), route('choose_right', 'start', 'right'), route('gate', 'right', 'finish', { requires: ['key'] })],
  });
  assert.equal(reached(core.validate(input), 'finish'), false);
});

test('Unknown gate requirement and missing route endpoint are actionable errors', () => {
  const input = layout({ routes: [route('bad_gate', 'start', 'finish', { requires: ['typo'] }), route('bad_target', 'start', 'absent')] });
  const parsed = core.parse(JSON.stringify(input));
  const report = core.validate(parsed);
  assert.equal(report.valid, false);
  assert.ok(errorFor(report, 'bad_gate'));
  assert.ok(errorFor(report, 'bad_target'));
});

test('Duplicate node and route identifiers are rejected as invalid data', () => {
  const input = layout();
  input.nodes.push(node('finish'));
  input.routes.push(route('path', 'finish', 'start'));
  const report = core.validate(input);
  assert.equal(report.valid, false);
  assert.ok(errorFor(report, 'finish'));
  assert.ok(errorFor(report, 'path'));
});

test('A disconnected checkpoint is reported by identifier', () => {
  const input = layout({ routes: [] });
  const report = core.validate(input);
  assert.equal(reached(report, 'finish'), false);
  assert.ok(errorFor(report, 'finish'));
});

test('Malformed coordinate types cannot enter through JSON import', () => {
  for (const value of ['12', null, true, {}, []]) {
    const input = layout();
    input.nodes[0].x = value;
    assert.throws(() => core.parse(JSON.stringify(input)), `Coordinate ${JSON.stringify(value)} must be rejected`);
  }
  const input = layout();
  input.nodes[0].x = Number.POSITIVE_INFINITY;
  assert.equal(core.validate(input).valid, false);
});

test('Canonical output is byte-stable under set and entity reordering', () => {
  const first = layout({ initialCapabilities: ['wing', 'key'] });
  first.nodes[0].grants = ['wing', 'key'];
  first.routes[0].requires = ['wing', 'key'];
  const second = copy(first);
  second.nodes.reverse();
  second.routes.reverse();
  second.capabilities.reverse();
  second.initialCapabilities.reverse();
  second.nodes.find(item => item.id === 'start').grants.reverse();
  second.routes[0].requires.reverse();
  assert.equal(core.canonical(first), core.canonical(second));
  assert.equal(core.canonical(core.parse(core.canonical(first))), core.canonical(first));
});

test('Route control-point order survives deterministic export and reimport', () => {
  const input = layout();
  input.routes[0].via = [{ x: 8, y: 1, z: 2 }, { x: 3, y: 4, z: 5 }];
  const output = core.parse(core.canonical(input));
  assert.deepEqual(copy(output.routes[0].via), input.routes[0].via);
});

test('Validation and canonical export leave the edited document untouched', () => {
  const input = layout();
  const original = JSON.stringify(input);
  core.validate(input);
  core.canonical(input);
  assert.equal(JSON.stringify(input), original);
});

const sampleFiles = (await readdir(path.join(root, 'samples'))).filter(name => name.endsWith('.json')).sort();
assert.ok(sampleFiles.length >= 3, 'At least three documented representative local samples are required');
for (const filename of sampleFiles) {
  test(`Local sample ${filename}: intended findings and deterministic roundtrip`, async () => {
    const input = core.parse(await readFile(path.join(root, 'samples', filename), 'utf8'));
    const report = core.validate(input);
    assert.ok(Array.isArray(report.issues));
    assert.equal(report.complete, true);
    if (filename === 'opening-act.json' || filename === 'interior-loops.json') {
      assert.equal(report.valid, true);
      assert.equal(report.reachable.length, input.nodes.length);
      assert.equal(report.issues.length, 0);
    }
    if (filename === 'broken-gates.json') {
      assert.equal(report.valid, false);
      for (const code of ['UNKNOWN_CAPABILITY', 'UNKNOWN_ENDPOINT', 'CAPABILITY_UNOBTAINABLE', 'CAPABILITY_LOCK', 'UNREACHABLE_CHECKPOINT']) {
        assert.ok(report.issues.some(item => item.code === code), `Repair sample must expose ${code}`);
      }
      assert.equal(reached(report, 'cp_island'), false);
      assert.equal(reached(report, 'cp_locked'), false);
    }
    if (filename === 'one-way-trap.json') {
      assert.equal(reached(report, 'cp_locked'), false);
      assert.ok(Array.from(report.blocked).includes('key_gate'));
      const repaired = copy(input);
      repaired.routes.find(item => item.id === 'key_drop').bidirectional = true;
      const fixed = core.validate(repaired);
      assert.equal(fixed.valid, true);
      assert.ok(reached(fixed, 'cp_locked'));
      assert.deepEqual(Array.from(fixed.paths.cp_locked), ['key_drop', 'key_drop', 'right_path', 'key_gate']);
    }
    if (filename === 'survey-yard.json') {
      assert.equal(input.nodes.length, 80, 'Expanded survey yard has 80 nodes');
      assert.equal(input.routes.length, 125, 'Expanded survey yard has 125 authored routes');
      assert.equal(report.reachable.length, 75);
      assert.equal(report.issues.filter(item => item.severity === 'error').length, 8);
      assert.equal(report.issues.filter(item => item.severity === 'warning').length, 2);
      const unreachable = input.nodes.filter(item => !reached(report, item.id)).map(item => item.id).sort();
      assert.deepEqual(Array.from(unreachable), ['A_cistern', 'B_garage', 'C_sealed', 'D_island', 'D_pump']);
      for (const [code, id] of [['UNKNOWN_ENDPOINT', 'A_missing_exit'], ['UNKNOWN_CAPABILITY', 'B_garage_gate'], ['BLOCKED_GATE', 'C_sky_gate'], ['CAPABILITY_LOCK', 'D_pump_lock']]) {
        assert.ok(report.issues.some(item => item.code === code && item.entityId === id), `${code} must locate ${id}`);
      }
      const repaired = copy(input);
      repaired.routes.find(item => item.id === 'A_missing_exit').to = 'A_cistern';
      repaired.routes.find(item => item.id === 'B_garage_gate').requires = ['rail_pass'];
      repaired.routes.find(item => item.id === 'C_key_drop').bidirectional = true;
      repaired.routes.push(route('D_island_bridge', 'D_44', 'D_island', { bidirectional: true }));
      repaired.routes.find(item => item.id === 'D_pump_lock').requires = [];
      const fixed = core.validate(repaired);
      assert.equal(fixed.complete, true);
      assert.equal(fixed.valid, true);
      assert.equal(fixed.reachable.length, 80);
      assert.equal(fixed.issues.length, 0, 'All five documented repairs restore full graph access');
      assert.equal(core.canonical(core.parse(core.canonical(repaired))), core.canonical(repaired));
    }
    const output = core.canonical(input);
    assert.equal(core.canonical(core.parse(output)), output);
    console.log(`  ${filename}: ${report.reachable.length}/${input.nodes.length} nodes reachable; ${report.issues.filter(item => item.severity === 'error').length} errors; ${report.issues.filter(item => item.severity === 'warning').length} warnings`);
  });
}

if (process.argv.includes('--artifact')) {
  const html = await readFile(path.join(root, 'Worldkit.html'), 'utf8');
  test('Standalone output has inline scripts, styles and all local samples', async () => {
    assert.equal(/\/\* WORLDKIT_/.test(html), false, 'Build placeholders must be filled');
    assert.equal(/<script\b[^>]*\bsrc\s*=/i.test(html), false, 'Scripts must not depend on other files');
    assert.equal(/<(?:link|img|iframe)\b[^>]*(?:href|src)\s*=/i.test(html), false, 'No external asset tags');
    assert.equal(/@import\b|url\(\s*['"]?https?:/i.test(html), false, 'No remote CSS dependencies');
    assert.match(html, /connect-src 'none'/);
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(match => match[1]);
    assert.equal(scripts.length, 4, 'Core, authoring, embedded samples and app must be present');
    for (const [index, script] of scripts.entries()) new vm.Script(script, { filename: `Worldkit.html:inline-${index + 1}` });
    const embeddedContext = vm.createContext({});
    for (const script of scripts.slice(0, 3)) new vm.Script(script).runInContext(embeddedContext);
    assert.ok(embeddedContext.WorldkitCore, 'Packed model API is available');
    assert.ok(embeddedContext.WorldkitAuthoring, 'Packed template and comparison API is available');
    assert.deepEqual(Array.from(embeddedContext.WorldkitSamples, item => item.file), sampleFiles);
    for (const sample of embeddedContext.WorldkitSamples) {
      assert.equal(core.canonical(sample.layout), core.canonical(JSON.parse(await readFile(path.join(root, 'samples', sample.file), 'utf8'))));
    }
  });
}

let failures = 0;
for (const item of tests) {
  try {
    await item.check();
    console.log(`PASS ${item.name}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${item.name}\n  ${error.stack ?? error}`);
  }
}
console.log(`Worldkit focused evidence: ${tests.length - failures}/${tests.length} checks passed. No browser or game tests run.`);
process.exitCode = failures ? 1 : 0;
