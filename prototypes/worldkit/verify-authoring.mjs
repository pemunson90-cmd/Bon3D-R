// Focused pure authoring-model evidence. No browser, game, network or external packages.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';
const root = path.dirname(fileURLToPath(import.meta.url));
const context = vm.createContext({});
for (const file of ['core.js', 'authoring.js']) new vm.Script(await readFile(path.join(root, file), 'utf8'), { filename: file }).runInContext(context);
const C = context.WorldkitCore, A = context.WorldkitAuthoring;
const copy = value => JSON.parse(JSON.stringify(value));
const equal = (a, b) => assert.deepEqual(copy(a), copy(b));
const tests = [], test = (name, check) => tests.push({ name, check });

test('Each built-in inserts a reachable standalone segment with a real anchor route', () => {
  for (const prefab of A.templates()) {
    const base = C.newLayout(), before = C.canonical(base);
    const placed = A.instantiate(base, prefab.id, { prefix: 'first', x: 10, y: 2, z: -8, attachTo: 'start' });
    const report = C.validate(placed.model);
    assert.equal(report.valid, true, prefab.id);
    for (const id of placed.nodeIds) assert.ok(report.reachable.includes(id));
    assert.ok(placed.routeIds.includes('first_anchor'));
    assert.equal(C.canonical(base), before, 'Instantiation cannot mutate the input');
    assert.equal(C.canonical(placed.model), C.canonical(A.instantiate(base, prefab.id, { prefix: 'first', x: 10, y: 2, z: -8, attachTo: 'start' }).model));
  }
});
test('Repeated segments have independent IDs, grants and gate requirements', () => {
  const one = A.instantiate(C.newLayout(), 'reward-detour', { prefix: 'one', attachTo: 'start' });
  const two = A.instantiate(one.model, 'reward-detour', { prefix: 'two', x: 60, attachTo: one.exitId });
  const capIds = two.model.capabilities.map(c => c.id);
  equal(capIds, ['one_pass', 'two_pass']);
  equal(two.model.routes.find(r => r.id === 'two_shortcut').requires, ['two_pass']);
  equal(two.model.nodes.find(n => n.id === 'two_reward').grants, ['two_pass']);
  assert.equal(C.validate(two.model).valid, true);
});
test('Rotation and translation transform nodes and ordered bends around the entry', () => {
  const placed = A.instantiate(C.newLayout(), 'reward-detour', { prefix: 'turn', x: 100, y: 5, z: 200, rotation: 90 });
  const reward = placed.model.nodes.find(n => n.id === 'turn_reward');
  equal([reward.x, reward.y, reward.z], [86, 5, 212]);
  equal(placed.model.routes.find(r => r.id === 'turn_outbound').via, [{ x: 88, y: 5, z: 204 }]);
  equal(placed.model.nodes.find(n => n.id === 'turn_entry').grants, []);
  for (const rotation of [0, 90, 180, 270]) {
    const rotated = A.instantiate(C.newLayout(), 'vertical-return', { prefix: 'r', rotation });
    assert.equal(rotated.model.nodes.find(n => n.id === 'r_summit').y, 8);
  }
});
test('Failed collisions, invalid placement and size limits leave the source unchanged', () => {
  const base = A.instantiate(C.newLayout(), 'reward-detour', { prefix: 'repeat' }).model;
  const before = C.canonical(base);
  for (const options of [{ prefix: 'repeat' }, { prefix: 'good', attachTo: 'absent' }, { prefix: 'good', rotation: 45 }, { prefix: 'good', x: Infinity }, { prefix: 'good', x: 1000000 }, { prefix: 'a'.repeat(64) }]) assert.throws(() => A.instantiate(base, 'reward-detour', options));
  assert.equal(C.canonical(base), before);
  const crowded = C.newLayout();
  crowded.nodes = Array.from({ length: 399 }, (_, i) => ({ id: 'n' + i, label: 'Node ' + i, x: i, y: 0, z: 0, kind: 'waypoint', grants: [] }));
  crowded.start = 'n0';
  assert.throws(() => A.instantiate(crowded, 'reward-detour', { prefix: 'overflow' }), /at most 400/);
  assert.equal(crowded.nodes.length, 399);
});
test('Captured route survives deterministic prefab export, import and re-instantiation', () => {
  const original = A.instantiate(C.newLayout(), 'reward-detour', { prefix: 'old', x: 40, y: 3, z: 80 }).model;
  const captured = A.captureRoute(original, 'old_outbound', { id: 'saved_route', name: 'Saved reward approach' });
  assert.equal(captured.nodes.find(n => n.id === captured.entry).x, 0);
  assert.equal(captured.nodes.find(n => n.id === captured.entry).y, 0);
  assert.equal(captured.nodes.find(n => n.id === captured.entry).z, 0);
  const bytes = A.canonicalPrefab(captured);
  assert.equal(A.canonicalPrefab(A.parsePrefab(bytes)), bytes);
  const placed = A.instantiate(C.newLayout(), A.parsePrefab(bytes), { prefix: 'new', x: 10, rotation: 270, attachTo: 'start' });
  assert.ok(placed.model.nodes.some(n => n.grants.includes('new_old_pass')));
  assert.equal(C.validate(placed.model).valid, true);
});
test('Capture preserves external gate needs without inventing a reward provider', () => {
  const original = A.instantiate(C.newLayout(), 'reward-detour', { prefix: 'old' }).model;
  const saved = A.captureRoute(original, 'old_shortcut', { id: 'external_gate', name: 'Gate without detour' });
  equal(saved.capabilities.map(c => c.id), ['old_pass']);
  assert.ok(saved.nodes.every(n => !n.grants.length));
  const placed = A.instantiate(C.newLayout(), saved, { prefix: 'new', attachTo: 'start' });
  assert.ok(C.validate(placed.model).issues.some(i => i.code === 'CAPABILITY_UNOBTAINABLE'));
});
test('Prefab import rejects malformed fields and broken internal references', () => {
  const prefab = A.templates()[0];
  const malformed = copy(prefab); malformed.routes[0].to = 'missing';
  assert.throws(() => A.parsePrefab(JSON.stringify(malformed)), /omitted endpoint/);
  malformed.routes[0].to = prefab.routes[0].to; malformed.unknown = true;
  assert.throws(() => A.parsePrefab(JSON.stringify(malformed)), /Unsupported prefab field/);
  assert.throws(() => A.parsePrefab('{'), /Invalid prefab JSON/);
  const badCap = copy(prefab); badCap.capabilities = [];
  assert.throws(() => A.canonicalPrefab(badCap), /undeclared capability/);
});
test('History comparison reports additions, removals and meaningful before/after fields', () => {
  const before = A.instantiate(C.newLayout(), 'reward-detour', { prefix: 'p' }).model;
  const after = copy(before);
  after.name = 'Edited'; after.nodes.find(n => n.id === 'p_reward').x += 7;
  after.routes.find(r => r.id === 'p_shortcut').requires = [];
  after.routes = after.routes.filter(r => r.id !== 'p_finish');
  after.capabilities.push({ id: 'new_key', label: 'New key' });
  const comparison = A.compare(before, after);
  equal(comparison.summary, { added: 1, removed: 1, changed: 3 });
  const move = comparison.changes.find(c => c.entityId === 'p_reward');
  equal(move.fields, [{ field: 'x', before: 12, after: 19 }]);
  assert.ok(comparison.changes.some(c => c.entityType === 'route' && c.entityId === 'p_shortcut' && c.fields[0].field === 'requires'));
  assert.ok(comparison.changes.some(c => c.kind === 'removed' && c.entityId === 'p_finish'));
});
test('History ignores set/entity reordering but detects ordered bend changes', () => {
  const before = A.instantiate(C.newLayout(), 'vertical-return', { prefix: 'p' }).model;
  const after = copy(before);
  after.nodes.reverse(); after.routes.reverse(); after.capabilities.reverse();
  after.nodes.find(n => n.id === 'p_summit').grants.push('p_descent');
  equal(A.compare(before, after).summary, { added: 0, removed: 0, changed: 0 });
  after.routes.find(r => r.id === 'p_ground_return').via.reverse();
  const result = A.compare(before, after);
  assert.equal(result.changes.length, 1);
  assert.equal(result.changes[0].fields[0].field, 'via');
  assert.equal(JSON.stringify(A.compare(before, after)), JSON.stringify(result));
});
test('Ambiguous duplicate IDs fail comparison/capture without mutating repair candidates', () => {
  const base = C.newLayout(); base.nodes.push(copy(base.nodes[0]));
  const before = C.canonical(base);
  assert.throws(() => A.compare(base, base), /Duplicate node ID/);
  assert.throws(() => A.instantiate(base, 'reward-detour', { prefix: 'p' }), /Duplicate node ID/);
  assert.throws(() => A.captureRoute(base, 'missing', { id: 'p', name: 'P' }), /Duplicate node ID/);
  assert.equal(C.canonical(base), before);
});

let failed = 0;
for (const { name, check } of tests) {
  try { check(); console.log('PASS ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + '\n' + error.stack); }
}
console.log(`${tests.length - failed}/${tests.length} authoring model checks passed. Node only; no browser or game tests.`);
process.exitCode = failed ? 1 : 0;
