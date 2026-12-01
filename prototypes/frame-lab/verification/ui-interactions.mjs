// Bounded wiring verification: actual app, timing core and replay in a Node VM.
// DOM, canvas, RAF, renderer and browser downloads are explicit synthetic stubs.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createContext, Script } from 'node:vm';
import { labPath, localDependencies } from '../scripts/paths.mjs';

const html = await readFile(labPath('index.html'), 'utf8');
const elements = new Map(), downloads = [], blobs = new Map();
const rafCallbacks = new Map(), windowListeners = new Map(), documentListeners = new Map();
let nextId = 1, clockMs = 0;
const canvasContext = Object.fromEntries(['setTransform', 'clearRect', 'beginPath', 'moveTo', 'lineTo', 'stroke', 'fillText', 'fillRect', 'closePath', 'fill', 'setLineDash'].map(name => [name, () => {}]));

class Element {
  constructor(tag) { this.tagName = tag; this.children = []; this.listeners = new Map(); this.value = ''; this.textContent = ''; this.disabled = false; this.checked = false; this.width = 0; this.height = 0; this.clientWidth = 700; }
  set id(value) { this._id = value; elements.set(value, this); }
  get id() { return this._id; }
  setAttribute(name, value) { this[name] = value; }
  append(child) { this.children.push(child); if (this.tagName === 'select' && this.children.length === 1) this.value = child.value; }
  replaceChildren(...children) { this.children = [...children]; }
  replaceWith(child) { elements.set(this.id, child); this.replacedBy = child; }
  remove() { this.removed = true; }
  addEventListener(name, callback) { const list = this.listeners.get(name) || []; list.push(callback); this.listeners.set(name, list); }
  dispatch(name) { for (const callback of this.listeners.get(name) || []) callback({ target: this, type: name }); }
  click() { if (this.tagName === 'a') downloads.push({ name: this.download, blob: blobs.get(this.href) }); else if (!this.disabled) this.dispatch('click'); }
  getBoundingClientRect() { return { width: 700, height: 400 }; }
  getContext(type) { assert.equal(type, '2d', 'Only chart canvas is accessible in the DOM stub'); return canvasContext; }
  get selectedOptions() { return this.children.filter(child => child.value === this.value); }
}
for (const match of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)) {
  const element = new Element(match[1]); element.id = match[3];
  element.value = /\bvalue="([^"]*)"/.exec(match[2])?.[1] || '';
  element.disabled = /\bdisabled\b/.test(match[2]); element.checked = /\bchecked\b/.test(match[2]);
}
for (const match of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/gi)) {
  for (const optionMatch of match[2].matchAll(/<option\b[^>]*\bvalue="([^"]*)"[^>]*>([^<]*)<\/option>/gi)) {
    const option = new Element('option'); option.value = optionMatch[1]; option.textContent = optionMatch[2]; elements.get(match[1]).append(option);
  }
}
const document = {
  hidden: false, body: new Element('body'),
  getElementById: id => { assert.ok(elements.has(id), `Element ${id} exists in actual index.html`); return elements.get(id); },
  createElement: tag => new Element(tag),
  addEventListener: (name, callback) => documentListeners.set(name, callback),
};
class LocalURL extends URL {
  static createObjectURL(blob) { const id = `blob:synthetic-${nextId++}`; blobs.set(id, blob); return id; }
  static revokeObjectURL(id) { blobs.delete(id); }
}
const context = createContext({
  document, window: { devicePixelRatio: 2, addEventListener: (name, callback) => windowListeners.set(name, callback) },
  console, URL: LocalURL, Blob, performance: { now: () => { clockMs += 0.05; return clockMs; } },
  requestAnimationFrame: callback => { const id = nextId++; rafCallbacks.set(id, callback); return id; },
  cancelAnimationFrame: id => rafCallbacks.delete(id),
  setTimeout: (callback, delay) => { if (delay === 0) queueMicrotask(callback); return nextId++; },
  __sceneRecords: [],
});
const stubScene = `
export const sceneData = {surfaces: [], props: [], collectibles: [], landmarks: [], provenance: {source:'synthetic scene adapter',sourceCommit:'renderer-stub'}};
export async function createScene(canvas, options) {
  const record={canvas,options,renders:0,disposed:false,quality:null,sizes:[]}; globalThis.__sceneRecords.push(record);
  return {
    backend:'Synthetic renderer stub',
    setQuality(q){record.quality={...q};},
    resize(...size){record.sizes.push(size);},
    render(frame){record.renders++;record.lastFrame={...frame};},
    stats(){return {backend:'Synthetic renderer stub',bufferWidth:700,bufferHeight:400,decorativeInstances:10,drawCalls:2,triangles:40,view:'Synthetic view'};},
    async dispose(){record.disposed=true;}
  };
}`;
const { rolldown } = await import(pathToFileURL(join(localDependencies(), 'rolldown', 'dist', 'index.mjs')).href);
const build = await rolldown({
  input: labPath('app.mjs'), platform: 'browser',
  plugins: [{ name: 'explicit-synthetic-renderer', resolveId(source) { return source === './scene/stress-scene.mjs' ? '\0synthetic-scene' : null; }, load(id) { return id === '\0synthetic-scene' ? stubScene : null; } }],
});
let script;
try { const result = await build.generate({ format: 'iife', inlineDynamicImports: true }); assert.equal(result.output.length, 1); script = result.output[0].code; }
finally { await build.close(); }
new Script(script, { filename: 'actual-app-synthetic-environment.js' }).runInContext(context);
const $ = id => document.getElementById(id);
async function settle() { for (let i = 0; i < 16; i++) await Promise.resolve(); }
function frames(count) { for (let i = 0; i < count; i++) { clockMs += 1000 / 60; const callbacks = [...rafCallbacks.values()]; rafCallbacks.clear(); for (const callback of callbacks) callback(clockMs); } }
async function exportJSON(id) { $(id).click(); await settle(); assert.ok(downloads.length); const download = downloads.at(-1); assert.ok(download.blob); return { name: download.name, type: download.blob.type, data: JSON.parse(await download.blob.text()) }; }
const cases = [];

async function runCase(name, fn) {
  try { const observations = await fn(); cases.push({ name, passed: true, observations }); }
  catch (error) { cases.push({ name, passed: false, error: error.stack }); }
}

await runCase('Boot, live pause/resume and reset', async () => {
  await settle(); assert.equal(context.__sceneRecords.length, 1); assert.equal($('backend').textContent, 'Synthetic renderer stub');
  assert.equal($('comparison').children.length, 4); assert.match($('replay-status').textContent, /^Integrity matched:/);
  assert.equal($('comparison').children[0].children.length,9,'Worst interval and later metrics align with all nine table headers');
  const renderer = context.__sceneRecords[0]; frames(45); assert.ok(renderer.renders > 0);
  $('pause').click(); assert.equal($('pause').textContent, 'Resume live'); const pausedCount = renderer.renders;
  frames(20); assert.equal(renderer.renders, pausedCount); $('pause').click(); frames(20); assert.ok(renderer.renders > pausedCount);
  $('reset').click(); const exported = await exportJSON('export-live');
  assert.equal(exported.data.summary.simTicks, 0); assert.equal(exported.data.summary.sampleCount, 0); assert.equal(exported.data.summary.totalRenders, 0);
  return { initialComparisonRows: 4, pauseSuppressedSubmits: true, resumeRestoredSubmits: true, resetClearedLiveCounters: true, liveJSONSchema: exported.data.schema };
});
await runCase('Presets, response beacon and frame-graph controls reach their adapters', async () => {
  $('policy').value = 'fixed30'; $('policy').dispatch('change'); $('profile').value = 'budget'; $('profile').dispatch('change');
  const q = context.__sceneRecords[0].quality;
  assert.equal(q.mode, 'fixed30'); assert.equal(q.profile, 'budget'); assert.equal(q.detail, q.density); assert.equal(q.targetHz, 30);
  const exported = await exportJSON('export-live'); assert.equal(exported.data.summary.options.mode, 'fixed30'); assert.equal(exported.data.summary.options.profile, 'budget');
  assert.match($('replay-status').textContent, /Inputs changed/);
  $('preset').value='responsive';$('preset').dispatch('change');
  assert.equal($('policy').value,'uncapped');assert.equal($('profile').value,'budget');
  frames(3);$('pulse').click();frames(3);
  const live=await exportJSON('export-live');assert.equal(live.data.inputs.length,1);const input=live.data.inputs[0];
  assert.equal(input.status,'submitted');assert.ok(input.inputMs<=input.appliedMs&&input.appliedMs<=input.submittedMs);
  assert.equal(context.__sceneRecords[0].lastFrame.response.sequence,1);
  $('freeze-graph').click();assert.equal($('freeze-graph').textContent,'Unfreeze graph');
  $('graph-range').value='250';$('graph-range').dispatch('change');assert.match($('graph-summary').textContent,/Frozen capture/);
  $('freeze-graph').click();assert.equal($('freeze-graph').textContent,'Freeze graph');
  $('pause').click();assert.equal($('pulse').disabled,true);$('pause').click();
  return { selectedMode: q.mode, selectedProfile: q.profile, targetHz: q.targetHz, detailForwarded: q.detail, responsivePresetForwarded:true, pulseReachesRenderer:true,inputStageOrderValid:true,graphFreezeWorks:true,pausedPulseDisabled:true };
});
await runCase('Replay, invalid seed handling and JSON/CSV downloads', async () => {
  $('seed').value = '4242';$('scenario').value='bursty'; $('compare').click(); await settle();
  assert.match($('replay-status').textContent, /^Integrity matched:/); assert.equal($('compare').disabled, false);
  const valid = await exportJSON('export-replay'); assert.equal(valid.data.trace.seed, 4242); assert.equal(valid.data.results.length, 4); assert.equal(valid.data.deterministic, true);
  $('export-csv').click(); const csv = downloads.at(-1); const csvText = await csv.blob.text();
  assert.equal(csv.blob.type, 'text/csv'); assert.equal(csvText.trim().split('\n').length, 5); assert.match(csvText, /^mode,frames,/);
  $('replay-cursor').value='0';$('replay-cursor').dispatch('input');const firstReadout=$('replay-cursor-note').textContent;
  $('replay-cursor').value='1000';$('replay-cursor').dispatch('input');assert.notEqual($('replay-cursor-note').textContent,firstReadout);
  $('compare-response').click();await settle();assert.equal($('response-comparison').children.length,4);
  assert.match($('response-status').textContent,/Shared input verified/);
  const response=await exportJSON('export-response');assert.equal(response.data.results.length,4);
  assert.ok(response.data.integrity.sameInputHash&&response.data.integrity.canonicalPerRun);
  assert.ok(response.data.trace.frames.length);assert.equal(response.data.inputs.events.length,response.data.results[0].inputs.length);
  $('seed').value = '0'; $('compare').click(); await settle();
  assert.match($('replay-status').textContent, /Comparison failed: Seed must be an integer/); assert.equal($('compare').disabled, false); assert.equal($('pause').textContent, 'Pause live');
  const retained = await exportJSON('export-replay'); assert.equal(retained.data.trace.hash, valid.data.trace.hash);
  return { seed: valid.data.trace.seed, traceHash: valid.data.trace.hash, jsonResults: valid.data.results.length, csvRows: 5, invalidSeedRejected: true, priorValidReceiptPreserved: true, liveResumedAfterComparison: true,responseRows:4,responseInputHash:response.data.inputHash,selfContainedResponseReceipt:true,replayScrubChangesReadout:true };
});
await runCase('Renderer restart replaces canvas and preserves forced backend choice', async () => {
  const previous = $('scene'), first = context.__sceneRecords[0]; $('force-gl').checked = true; $('restart-renderer').click(); await settle();
  assert.equal(context.__sceneRecords.length, 2); const second = context.__sceneRecords[1];
  assert.notEqual($('scene'), previous); assert.equal(first.disposed, true); assert.equal(second.canvas, $('scene')); assert.equal(second.options.forceWebGL, true);
  assert.ok(second.sizes.length); assert.equal($('restart-renderer').disabled, false); frames(20); assert.ok(second.renders > 0);
  windowListeners.get('pagehide')({ persisted: false }); await settle(); assert.equal(second.disposed, true); assert.equal(rafCallbacks.size, 0);
  return { oldCanvasReplaced: true, previousRendererDisposed: true, forceWebGLForwarded: true, submitsResumed: true, pageExitDisposesAndCancelsRAF: true };
});

const hashes = {};
for (const path of ['app.mjs', 'index.html', 'ui/session.mjs', 'ui/frame-graph.mjs', 'core/scheduler.mjs', 'core/quality.mjs', 'core/presets.mjs', 'replay/replay.mjs', 'replay/responsiveness.mjs']) hashes[path] = createHash('sha256').update(await readFile(labPath(path))).digest('hex');
const receipt = {
  generatedAt: new Date().toISOString(), tool: `Node ${process.version} VM with locally bundled actual app`,
  evidence: 'Synthetic interaction wiring only. DOM/canvas/RAF/renderer/downloads were stubs. Actual browser, GPU, rendering, pointer input, display pacing and handheld behavior were not observed.',
  cases, passed: cases.every(result => result.passed), sourceSHA256: hashes,
};
await mkdir(labPath('evidence'), { recursive: true });
await writeFile(labPath('evidence', 'ui-interactions-v04.json'), `${JSON.stringify(receipt, null, 2)}\n`);
console.log(JSON.stringify({ passed: receipt.passed, cases }, null, 2));
if (!receipt.passed) process.exitCode = 1;
