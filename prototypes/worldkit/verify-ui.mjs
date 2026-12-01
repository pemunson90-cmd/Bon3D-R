// Node-only action smoke: a purpose-built DOM stub, never a browser or renderer.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = path.dirname(fileURLToPath(import.meta.url));
const [html, core, app] = await Promise.all(['index.html', 'core.js', 'app.js'].map(name => readFile(path.join(root, name), 'utf8')));
const samples = [];
for (const file of (await readdir(path.join(root, 'samples'))).filter(f => f.endsWith('.json')).sort()) {
  samples.push({ file, layout: JSON.parse(await readFile(path.join(root, 'samples', file), 'utf8')) });
}
const decode = text => String(text).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function attributes(text) {
  const result = Object.create(null);
  for (const m of text.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) result[m[1]] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  return result;
}
const elements = new Map(), downloads = [], blobs = new Map(), storage = new Map(), globalEvents = new Map();
let allowConfirm = true, blobId = 0;
class Element {
  constructor(tag, attrs = {}) {
    this.tagName = tag.toUpperCase(); this.id = attrs.id || ''; this.value = attrs.value || ''; this.checked = Object.hasOwn(attrs, 'checked');
    this.disabled = false; this.style = {}; this.dataset = {}; this.textContent = ''; this.className = attrs.class || '';
    this.attrs = attrs; this.listeners = new Map(); this.children = []; this.files = []; this.open = false; this.capture = new Set();
    for (const [key, value] of Object.entries(attrs)) if (key.startsWith('data-')) this.dataset[key.slice(5)] = value;
  }
  set innerHTML(value) {
    this._html = String(value);
    for (const child of this.children) if (elements.get(child.id) === child) elements.delete(child.id);
    this.children = register(this._html);
    if (this.tagName === 'SELECT') this.setOptions(this._html);
  }
  get innerHTML() { return this._html || ''; }
  setOptions(source) {
    this.options = [...source.matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/g)].map(m => {
      const attrs = attributes(m[1]); return { value: attrs.value ?? decode(m[2]), selected: Object.hasOwn(attrs, 'selected') };
    });
    this.value = (this.options.find(o => o.selected) || this.options[0])?.value || '';
  }
  setAttribute(key, value) { this.attrs[key] = String(value); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  async click() {
    if (this.disabled) return;
    if (this.tagName === 'A') { downloads.push({ name: this.download, blob: blobs.get(this.href) }); return; }
    if (this.onclick) return await this.onclick({ target: this, preventDefault() {} });
  }
  append() {}
  remove() {}
  focus() { document.activeElement = this; }
  closest(selector) {
    const attr = selector.match(/^\[data-([\w-]+)\]$/)?.[1];
    return attr && Object.hasOwn(this.dataset, attr) ? this : null;
  }
  getBoundingClientRect() { return { width: 900, height: 560, left: 0, top: 0 }; }
  setPointerCapture(id) { this.capture.add(id); }
  hasPointerCapture(id) { return this.capture.has(id); }
  releasePointerCapture(id) { this.capture.delete(id); }
  showModal() { this.open = true; }
  close() { this.open = false; }
}
function register(source) {
  const made = [];
  for (const match of source.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)) {
    const attrs = attributes(match[2]); if (!attrs.id) continue;
    const element = new Element(match[1], attrs);
    const tail = source.slice(match.index + match[0].length);
    const body = tail.slice(0, Math.max(0, tail.indexOf(`</${match[1]}>`)));
    if (element.tagName === 'TEXTAREA') element.value = decode(body);
    if (element.tagName === 'SELECT') element.setOptions(body);
    elements.set(element.id, element); made.push(element);
  }
  return made;
}
const document = {
  activeElement: null, body: new Element('body'), listeners: new Map(),
  getElementById(id) { return elements.get(id) || null; },
  querySelector(selector) {
    assert.equal(selector, '.swatch.unreachable', 'Stub only supports the known legend selector');
    return { parentElement: { lastChild: { textContent: '' } } };
  },
  createElement(tag) { return new Element(tag); },
  addEventListener(name, callback) { this.listeners.set(name, callback); }
};
register(html);
const context = vm.createContext({
  document, Blob, console, WorldkitSamples: samples,
  URL: { createObjectURL(blob) { const key = `stub:blob/${++blobId}`; blobs.set(key, blob); return key; }, revokeObjectURL() {} },
  localStorage: { setItem(k, v) { storage.set(k, v); }, getItem(k) { return storage.get(k) ?? null; } },
  confirm() { return allowConfirm; },
  setTimeout() {},
  addEventListener(name, callback) { globalEvents.set(name, callback); },
  ResizeObserver: class { observe() {} }
});
vm.runInContext(core, context, { filename: 'core.js' });
vm.runInContext(app, context, { filename: 'app.js' });

const $ = id => { const e = elements.get(id); assert.ok(e, `Expected rendered element ${id}`); return e; };
const click = id => $(id).click();
const set = (id, value) => { $(id).value = String(value); };
const change = async (id, value) => { set(id, value); await $(id).onchange?.({ target: $(id) }); };
const target = data => Object.assign(new Element('button'), { dataset: data });
const choose = (type, index) => $('outline').onclick({ target: target({ type, index: String(index) }) });
async function exported() {
  const before = downloads.length; await click('export-layout'); assert.equal(downloads.length, before + 1, $('status').textContent);
  const result = downloads.at(-1); assert.ok(result.blob instanceof Blob); return result.blob.text();
}
const candidate = async () => JSON.parse(await exported());
async function openText(text, name = 'smoke.candidate.json') {
  $('file-input').files = [{ name, size: Buffer.byteLength(text), text: async () => text }];
  await $('file-input').onchange();
}
async function sample(file) {
  const index = samples.findIndex(s => s.file === file); assert.ok(index >= 0);
  set('sample-select', index); await click('load-sample');
}
const checks = [];
async function test(name, action) {
  try { await action(); checks.push(name); console.log(`PASS ${name}`); }
  catch (error) { console.error(`FAIL ${name}: ${error.message}`); throw error; }
}

await test('default opens the documented opening-act graph', async () => {
  assert.equal((await candidate()).id, 'opening_act');
  assert.match($('status').textContent, /Candidate download requested/);
  assert.match($('validation-summary').textContent, /15 \/ 15 nodes reached/);
  assert.match($('map').innerHTML, /cp_spawn/);
});
await test('sample selection loads a repairable invalid graph', async () => {
  await sample('broken-gates.json'); assert.equal((await candidate()).id, 'broken_gates');
  assert.match($('issues').innerHTML, /UNKNOWN_CAPABILITY/);
  assert.match($('issues').innerHTML, /UNREACHABLE_CHECKPOINT/);
});
await test('node rename updates start and existing route references', async () => {
  await sample('opening-act.json'); const before = await candidate();
  choose('node', before.nodes.findIndex(n => n.id === 'cp_spawn'));
  // Export is sorted; outline indexes follow imported sample order.
  const liveIndex = samples.find(s => s.file === 'opening-act.json').layout.nodes.findIndex(n => n.id === 'cp_spawn');
  choose('node', liveIndex); set('edit-id', 'renamed_spawn'); await click('apply-object');
  const after = await candidate(); assert.equal(after.start, 'renamed_spawn');
  assert.ok(after.routes.some(r => r.from === 'renamed_spawn'));
  assert.ok(after.routes.every(r => r.from !== 'cp_spawn' && r.to !== 'cp_spawn'));
});
await test('new layout and inspector create node plus gated bent route', async () => {
  await click('new-layout'); assert.equal((await candidate()).nodes.length, 1);
  await click('add-center'); set('edit-label', 'Arrival'); set('edit-x', 12); set('edit-y', 4); set('edit-z', 18); await click('apply-object');
  set('cap-catalog', 'roll = Torso roll\nkey = Route key'); set('initial-caps', 'roll'); await click('apply-caps');
  await click('tool-route'); set('create-from', 'start'); set('create-to', 'cp_1'); await click('create-route');
  set('edit-kind', 'roll'); set('edit-requires', 'roll'); set('edit-via', '4, 1, 6\n8, 2, 12'); $('edit-bidi').checked = false; await click('apply-object');
  const model = await candidate(), route = model.routes[0];
  assert.equal(model.nodes.find(n => n.id === 'cp_1').label, 'Arrival');
  assert.deepEqual(route.requires, ['roll']); assert.equal(route.bidirectional, false);
  assert.deepEqual(route.via, [{ x: 4, y: 1, z: 6 }, { x: 8, y: 2, z: 12 }]);
});
await test('undo and redo restore the complete route edit', async () => {
  const edited = await exported(); await click('undo');
  const prior = (await candidate()).routes[0]; assert.deepEqual(prior.requires, []); assert.deepEqual(prior.via, []);
  await click('redo'); assert.equal(await exported(), edited);
});
await test('bend insertion and reversal retain ordered geometry', async () => {
  await click('add-bend'); const added = (await candidate()).routes[0]; assert.equal(added.via.length, 3);
  await click('reverse-route'); const reversed = (await candidate()).routes[0];
  assert.equal(reversed.from, added.to); assert.equal(reversed.to, added.from); assert.deepEqual(reversed.via, [...added.via].reverse());
  await click('undo'); await click('undo');
});
await test('malformed bends reject the edit without mutating data', async () => {
  const before = await exported(); set('edit-via', '1, nope, 3'); await click('apply-object');
  assert.match($('status').textContent, /three finite numbers/); assert.equal(await exported(), before);
  choose('route', 0);
});
await test('out-of-range node input rolls back and inspector remains live', async () => {
  choose('node', 1); const before = await exported(); set('edit-x', 1000001); await click('apply-object');
  assert.match($('status').textContent, /finite coordinate/); assert.equal(await exported(), before);
  assert.equal($('edit-x').value, '12'); set('edit-label', 'Arrival after rollback'); await click('apply-object');
  assert.equal((await candidate()).nodes.find(n => n.id === 'cp_1').label, 'Arrival after rollback');
});
await test('invalid catalog rolls back data and rendered fields', async () => {
  const before = await exported(); set('cap-catalog', 'invalid id = Broken'); await click('apply-caps');
  assert.match($('status').textContent, /ID must start/); assert.equal(await exported(), before);
  assert.match($('cap-catalog').value, /roll = Torso roll/);
});
await test('keyboard map movement updates the selected node and undo', async () => {
  choose('node', 1); const before = await exported(); $('map').focus();
  document.listeners.get('keydown')({ key: 'ArrowRight', shiftKey: true, preventDefault() {} });
  assert.equal((await candidate()).nodes.find(n => n.id === 'cp_1').x, 22);
  await click('undo'); assert.equal(await exported(), before);
});
await test('out-of-range drag rolls back rather than poisoning export', async () => {
  const before = await exported(), map = $('map');
  map.listeners.get('pointerdown')({ button: 0, pointerId: 3, clientX: 100, clientY: 100, target: target({ node: '1' }), preventDefault() {} });
  map.listeners.get('pointermove')({ pointerId: 3, clientX: 1e12, clientY: 100 });
  map.listeners.get('pointerup')({ pointerId: 3 });
  assert.equal(await exported(), before); assert.equal(map.hasPointerCapture(3), false);
});
await test('candidate export and reopening produce identical bytes', async () => {
  const before = await exported(); await openText(before); assert.equal(await exported(), before);
});
await test('local draft save and restore preserve the exact candidate', async () => {
  const before = await exported(); await click('save-draft');
  assert.equal(storage.get('bon3d.worldkit.candidate.v1'), before);
  await click('new-layout'); assert.notEqual(await exported(), before); await click('restore-draft');
  assert.equal(await exported(), before);
});
await test('malformed file and unsupported fields preserve the active document', async () => {
  const before = await exported(); await openText('{broken');
  assert.match($('status').textContent, /Current layout preserved/); assert.equal(await exported(), before);
  const extra = JSON.parse(before); extra.runtimeHook = 'never executed'; await openText(JSON.stringify(extra));
  assert.match($('status').textContent, /unsupported field/); assert.equal(await exported(), before);
});
await test('validation report includes the exact exported candidate', async () => {
  const before = await candidate(); await click('export-report');
  const report = JSON.parse(await downloads.at(-1).blob.text());
  assert.deepEqual(report.candidate, before); assert.equal(report.layoutId, before.id); assert.equal(report.validation.complete, true);
});
await test('replacement cancellation preserves unsaved edits', async () => {
  await change('layout-name', 'Unsaved smoke draft'); const before = await exported(); allowConfirm = false;
  await click('new-layout'); assert.equal(await exported(), before); allowConfirm = true;
});

console.log(`\n${checks.length}/${checks.length} Node DOM-stub action checks passed.`);
console.log('Evidence scope: actual application event handlers and serialized data only. No browser, rendering, native downloads, touch, layout or human acceptance was exercised.');
