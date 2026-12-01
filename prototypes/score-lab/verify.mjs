import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { REGIONS, STATES, MOTIFS } from './motifs.mjs';
import { arrangeBar, transitionEvents, CUE_SEQUENCE } from './arrangement.mjs';
import { ScoreTransport, TOUR_BARS, settingsFor, buildCueScore, encodeMidi, LAYERS } from './transport.mjs';
import { Synth, renderWav, VOICES } from './synth.mjs';

const checks = [];
const metrics = {};
async function check(question, action) {
  try { await action(); checks.push({ question, result: 'pass' }); }
  catch (error) { checks.push({ question, result: 'fail', error: error.stack }); }
}
const hash = data => createHash('sha256').update(data).digest('hex');
const score = buildCueScore();

await check('Do the ten atlas regions have distinct reusable motifs and valid arrangements in every selectable state?', () => {
  assert.equal(REGIONS.length, 10); assert.equal(Object.keys(MOTIFS).length, 11); assert.equal(STATES.length, 8);
  assert.equal(new Set(REGIONS.map(r => r.id)).size, 10);
  assert.equal(new Set(REGIONS.map(r => r.motifId)).size, 10);
  assert.equal(new Set(REGIONS.map(r => JSON.stringify(MOTIFS[r.motifId].notes.map(n => [n.beat, n.duration, n.degree])))).size, 10);
  let phrases = 0, events = 0, minimum = Infinity, maximum = -Infinity;
  for (const region of REGIONS) for (const state of STATES) for (const transpose of [-12, 0, 12]) for (let bar = 0; bar < 4; bar++) {
    const notes = arrangeBar({ regionId: region.id, stateId: state.id, bar, transpose });
    assert.ok(notes.length); phrases++;
    for (const e of notes) {
      for (const key of ['beat', 'duration', 'midi', 'velocity']) assert.ok(Number.isFinite(e[key]), `${region.id}/${state.id}/${key}`);
      assert.ok(e.beat >= 0 && e.beat < 4); assert.ok(e.duration > 0 && e.duration <= 4);
      assert.ok(e.midi >= 12 && e.midi <= 108, `${region.id}/${state.id}: ${e.midi}`);
      assert.ok(e.velocity > 0 && e.velocity <= 1); assert.ok(VOICES.includes(e.voice)); assert.ok(LAYERS.includes(e.layer));
      if (e.layer === 'lead') assert.equal(e.motifId, region.motifId);
      minimum = Math.min(minimum, e.midi); maximum = Math.max(maximum, e.midi); events++;
    }
  }
  metrics.arrangements = { phrases, events, minimumMidi: minimum, maximumMidi: maximum };
});

await check('Do state changes change musical writing beyond velocity, while retaining the regional melodic cell?', () => {
  const strip = events => JSON.stringify(events.map(({ velocity, ...e }) => e));
  for (const region of REGIONS) {
    const phrases = STATES.map(state => strip(Array.from({ length: 4 }, (_, bar) => arrangeBar({ regionId: region.id, stateId: state.id, bar })).flat()));
    assert.equal(new Set(phrases).size, STATES.length, region.id);
    const rest = Array.from({ length: 4 }, (_, bar) => arrangeBar({ regionId: region.id, stateId: 'rest', bar })).flat().filter(e => e.layer === 'lead').map(e => e.midi);
    const alert = arrangeBar({ regionId: region.id, stateId: 'alert', bar: 0 }).filter(e => e.layer === 'lead').map(e => e.midi);
    assert.deepEqual(alert, rest.slice(0, 3), region.id);
  }
  const battle = arrangeBar({ regionId: 'necropolis', stateId: 'encounter', bar: 0 }).filter(e => e.motifId === 'oldFlame');
  const reunion = arrangeBar({ regionId: 'necropolis', stateId: 'reunion', bar: 0 }).filter(e => e.motifId === 'oldFlame');
  assert.ok(battle.length && reunion.length);
  assert.deepEqual(battle.map(e => e.midi), reunion.map(e => e.midi));
  assert.ok(battle.every(e => e.voice === 'pluck')); assert.ok(reunion.every(e => e.voice === 'bell'));
});

await check('Is the entire deterministic tour identical to the live transport transcript and repeatable?', () => {
  assert.equal(TOUR_BARS, 56); assert.equal(score.bars, TOUR_BARS); assert.equal(CUE_SEQUENCE.length, 15);
  assert.deepEqual(score, buildCueScore());
  assert.equal(new Set(CUE_SEQUENCE.map(cue => cue.regionId)).size, REGIONS.length);
  const live = new ScoreTransport(); live.start('tour'); const events = [];
  for (let bar = 0; bar < TOUR_BARS; bar++) {
    const frame = live.nextBar(); assert.equal(frame.bar, bar);
    events.push(...frame.events.map(e => ({ ...e, beat: e.beat + bar * 4, regionId: frame.regionId, stateId: frame.stateId })));
  }
  assert.deepEqual(events, score.events);
  assert.equal(live.nextBar(), null); assert.equal(live.running, false); assert.equal(live.ended, true);
  live.loopTour = true; live.start('tour'); assert.equal(live.nextBar().bar, 0);
  live.bar = TOUR_BARS; assert.equal(live.nextBar().bar, 0); assert.equal(live.running, true);
  metrics.tour = { bars: score.bars, cues: score.cues.length, events: score.events.length, durationSeconds: score.totalSeconds, transcriptSha256: hash(JSON.stringify(score.events)) };
});

await check('Are scene and arrangement edits queued atomically, bounded and applied on the next emitted bar?', () => {
  const transport = new ScoreTransport(); transport.start('manual'); transport.nextBar();
  transport.requestScene({ regionId: 'mourning-wood' }); transport.requestScene({ stateId: 'glide' }); transport.requestScene({ stateId: 'rail' });
  transport.requestSettings({ bpm: 999 }); transport.requestSettings({ transpose: -99, density: .35 });
  assert.equal(transport.scene.regionId, 'dead-end'); assert.equal(transport.scene.stateId, 'rest'); assert.equal(transport.settings.bpm, 104);
  const next = transport.nextBar(); assert.equal(next.regionId, 'mourning-wood'); assert.equal(next.stateId, 'rail'); assert.equal(next.phraseBar, 0);
  assert.equal(next.bpm, 160); assert.equal(next.transpose, -12); assert.equal(next.density, .35); assert.equal(next.changed, true);
  assert.equal(next.events.filter(e => e.layer === 'transition').length, 4); assert.equal(transport.pending, null);
  assert.equal(transport.nextBar().events.filter(e => e.layer === 'transition').length, 0);
  transport.pause(); const before = transport.bar; assert.equal(transport.nextBar(), null); assert.equal(transport.bar, before);
  transport.restart(); transport.start(); assert.equal(transport.nextBar().bar, 0);
  assert.throws(() => transport.requestScene({ stateId: 'missing' }), /Unknown/);
  assert.throws(() => transport.requestScene({ regionId: 'missing' }), /Unknown/);
  assert.throws(() => transport.start('missing'), /Unknown/);
  assert.deepEqual(settingsFor({ bpm: NaN, transpose: Infinity, density: NaN }), { bpm: 104, transpose: 0, density: 1 });
  assert.deepEqual(transitionEvents({ fromRegionId: 'dead-end', toRegionId: 'dead-end', fromStateId: 'rest', toStateId: 'rest' }), []);
  const bridge = transitionEvents({ fromRegionId: 'dead-end', toRegionId: 'necropolis', fromStateId: 'roll', toStateId: 'rail' });
  assert.equal(bridge[0].midi, REGIONS[0].root); assert.equal(bridge.length, 4);
});

function decodeMidi(data) {
  const buffer = Buffer.from(data); assert.equal(buffer.toString('ascii', 0, 4), 'MThd'); assert.equal(buffer.readUInt32BE(4), 6);
  assert.equal(buffer.readUInt16BE(8), 1); assert.equal(buffer.readUInt16BE(12), 480);
  let at = 14; const tracks = []; const expected = buffer.readUInt16BE(10);
  const variable = () => { let n = 0, b, length = 0; do { b = buffer[at++]; assert.ok(++length <= 4); n = (n << 7) | (b & 127); } while (b & 128); return n; };
  for (let track = 0; track < expected; track++) {
    assert.equal(buffer.toString('ascii', at, at + 4), 'MTrk'); const end = at + 8 + buffer.readUInt32BE(at + 4); at += 8;
    let tick = 0, ons = 0, offs = 0, endSeen = false;
    while (at < end) {
      tick += variable(); const status = buffer[at++];
      if (status === 255) { const kind = buffer[at++], count = variable(); at += count; if (kind === 47) endSeen = true; }
      else if ((status & 240) === 192) { assert.ok(buffer[at++] < 128); }
      else { assert.ok([128, 144].includes(status & 240)); assert.ok(buffer[at++] < 128); assert.ok(buffer[at++] < 128); if ((status & 240) === 144) ons++; else offs++; }
      assert.ok(at <= end);
    }
    assert.equal(at, end); assert.equal(ons, offs); assert.ok(endSeen); tracks.push({ ons, offs, lastTick: tick });
  }
  assert.equal(at, data.length); return tracks;
}
await check('Are MIDI files structurally valid with matched note on/off events and selected layers?', () => {
  const midi = encodeMidi(score); const tracks = decodeMidi(midi);
  assert.equal(tracks.length, 7); assert.equal(tracks.reduce((n, t) => n + t.ons, 0), score.events.length);
  const melody = decodeMidi(encodeMidi(score, ['lead'])); assert.equal(melody.length, 2);
  assert.equal(melody[1].ons, score.events.filter(e => e.layer === 'lead').length);
  metrics.midi = { bytes: midi.length, tracks: tracks.length, noteOns: score.events.length, sha256: hash(midi) };
});

await check('Does the shared renderer produce repeatable non-silent unclipped PCM and honor stem selection?', () => {
  const excerpt = score.events.filter(e => e.beat < 16);
  const wav = renderWav(excerpt, { sampleRate: 8000 }); assert.deepEqual(wav, renderWav(excerpt, { sampleRate: 8000 }));
  const data = new DataView(wav.buffer); assert.equal(Buffer.from(wav).toString('ascii', 0, 4), 'RIFF'); assert.equal(data.getUint32(4, true), wav.length - 8);
  assert.equal(data.getUint32(24, true), 8000); assert.equal(data.getUint32(40, true), wav.length - 44);
  let peak = 0, energy = 0, clipped = 0;
  for (let i = 44; i < wav.length; i += 2) { const v = data.getInt16(i, true) / 32768; peak = Math.max(peak, Math.abs(v)); energy += v * v; if (Math.abs(v) >= 32767 / 32768) clipped++; }
  assert.ok(peak > .01); assert.equal(clipped, 0); assert.ok(energy > 0);
  const silence = renderWav(excerpt, { sampleRate: 8000, layers: [] }); assert.ok(silence.slice(44).every(v => v === 0));
  assert.throws(() => renderWav(excerpt, { maxSeconds: 1 }), /exceeds/);
  metrics.pcmExcerpt = { bytes: wav.length, peak, rms: Math.sqrt(energy / ((wav.length - 44) / 2)), clippedSamples: clipped, sha256: hash(wav) };
});

class FakeParam {
  constructor(value = 1) { this.value = value; this.events = []; }
  cancelScheduledValues(t) { this.events.push(['cancel', t]); }
  setTargetAtTime(value, t) { this.value = value; this.events.push(['target', value, t]); }
  setValueAtTime(value, t) { this.value = value; this.events.push(['set', value, t]); }
  linearRampToValueAtTime(value, t) { this.value = value; this.events.push(['ramp', value, t]); }
}
class FakeNode {
  constructor() { this.connections = []; this.disconnected = false; }
  connect(other) { this.connections.push(other); }
  disconnect() { this.disconnected = true; this.connections = []; }
}
class FakeContext {
  static instances = [];
  constructor() { this.state = 'suspended'; this.currentTime = 10; this.sampleRate = 8000; this.destination = {}; this.sources = []; this.gains = []; FakeContext.instances.push(this); }
  createGain() { const node = new FakeNode(); node.gain = new FakeParam(); this.gains.push(node); return node; }
  createBuffer(channels, length, sampleRate) { const data = new Float32Array(length); return { channels, length, sampleRate, data, copyToChannel: a => data.set(a) }; }
  createBufferSource() { const node = new FakeNode(); node.start = t => { node.startAt = t; }; node.stop = t => { node.stopAt = t; node.onended?.(); }; this.sources.push(node); return node; }
  async resume() { if (this.rejectResume) throw new Error('gesture denied'); if (!this.staySuspended) this.state = 'running'; this.onstatechange?.(); }
  async close() { this.state = 'closed'; this.onstatechange?.(); }
}
await check('Does live synthesis require explicit unlock, handle denied resume, select stems and clean up stopped voices?', async () => {
  const oldContext = globalThis.AudioContext;
  try {
    globalThis.AudioContext = undefined; const unavailable = new Synth(); assert.equal(await unavailable.unlock(), false); assert.equal(unavailable.state, 'unavailable');
    globalThis.AudioContext = FakeContext; const synth = new Synth(); assert.equal(synth.state, 'locked'); assert.equal(synth.context, null);
    assert.equal(synth.schedule(score.events.slice(0, 2), 0, .5), 0); assert.equal(await synth.unlock(), true);
    const ctx = synth.context; ctx.state = 'suspended'; ctx.rejectResume = true; assert.equal(await synth.unlock(), false); assert.match(synth.error, /denied/);
    ctx.rejectResume = false; ctx.staySuspended = true; assert.equal(await synth.unlock(), false);
    ctx.staySuspended = false; assert.equal(await synth.unlock(), true);
    const bar = arrangeBar({ regionId: 'dead-end', stateId: 'roll', bar: 0 });
    assert.equal(synth.schedule(bar, ctx.currentTime + .1, .5, { layers: ['lead'] }), bar.filter(e => e.layer === 'lead').length);
    assert.ok(ctx.sources.every(s => s.buffer.data.some(x => x !== 0))); assert.ok(ctx.sources.every(s => s.startAt >= 10.1));
    const sources = [...ctx.sources]; synth.stop(); assert.equal(synth.active.size, 0); assert.ok(sources.every(s => s.stopAt === 10.015 && s.disconnected));
    synth.stop(); synth.setVolume(2); assert.equal(synth.volume, 1); synth.setVolume(-1); assert.equal(synth.volume, 0);
    assert.equal(synth.audition(60), 1); await synth.dispose(); assert.equal(synth.state, 'closed'); assert.equal(synth.active.size, 0);
    assert.equal(await synth.unlock(), true); assert.notEqual(synth.context, ctx); await synth.dispose();
  } finally { globalThis.AudioContext = oldContext; }
});

class FakeElement {
  constructor(tag, document) { this.tagName = tag.toUpperCase(); this.ownerDocument = document; this.children = []; this.listeners = new Map(); this.attributes = {}; this.value = ''; this.checked = false; this.disabled = false; this._text = ''; this.classSet = new Set(); this.style = { setProperty() {} }; this.classList = { add: c => this.classSet.add(c), remove: c => this.classSet.delete(c), toggle: (c, force) => { const on = force ?? !this.classSet.has(c); on ? this.classSet.add(c) : this.classSet.delete(c); return on; } }; }
  set id(value) { this.attributes.id = value; this.ownerDocument.ids.set(value, this); }
  get id() { return this.attributes.id; }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  append(...nodes) { for (const node of nodes) { this.children.push(node); node.parent = this; } }
  replaceChildren(...nodes) { this.children = []; this._text = ''; this.append(...nodes); }
  setAttribute(name, value) { this.attributes[name] = String(value); if (name === 'id') this.id = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  removeAttribute(name) { delete this.attributes[name]; }
  addEventListener(type, fn) { const list = this.listeners.get(type) || []; list.push(fn); this.listeners.set(type, list); }
  emit(type, patch = {}) { const event = { type, target: this, preventDefault() { this.defaultPrevented = true; }, ...patch }; for (const fn of this.listeners.get(type) || []) fn(event); return event; }
  click() { if (!this.disabled) { if (this.tagName === 'A' && this.download) this.ownerDocument.downloads.push({ filename: this.download, url: this.href }); this.emit('click'); } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); }
  closest(selector) { return selector.split(',').some(s => s.trim() === this.tagName.toLowerCase() || (s.includes('contenteditable') && this.attributes.contenteditable === 'true')) ? this : this.parent?.closest(selector) || null; }
}
async function packedHarness({ deferredResume = false } = {}) {
  const packed = await readFile(new URL('./score-lab.html', import.meta.url), 'utf8');
  const document = { ids: new Map(), listeners: new Map(), downloads: [], hidden: false };
  document.createElement = tag => new FakeElement(tag, document); document.createElementNS = (_, tag) => document.createElement(tag);
  document.getElementById = id => { const result = document.ids.get(id); assert.ok(result, `Missing DOM id ${id}`); return result; };
  document.documentElement = document.createElement('html'); document.body = document.createElement('body');
  const lamps = Array.from({ length: 4 }, () => document.createElement('span'));
  document.querySelectorAll = selector => { assert.equal(selector, '.beats span'); return lamps; };
  document.addEventListener = (name, fn) => { const list = document.listeners.get(name) || []; list.push(fn); document.listeners.set(name, list); };
  document.emit = (name, patch = {}) => { const event = { target: document.body, preventDefault() { this.defaultPrevented = true; }, ...patch }; for (const fn of document.listeners.get(name) || []) fn(event); return event; };
  for (const match of packed.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)) {
    const element = document.createElement(match[1]); element.id = match[3];
    const value = /\bvalue="([^"]*)"/.exec(match[2]); if (value) element.value = value[1];
    const type = /\btype="([^"]*)"/.exec(match[2]); if (type) element.type = type[1];
  }
  const timers = new Map(), timeouts = new Map(); let timerId = 0;
  const resumes = [], blobs = [];
  class AppContext extends FakeContext {
    async resume() { if (deferredResume) await new Promise(resolve => resumes.push(resolve)); this.state = 'running'; this.onstatechange?.(); }
  }
  const sandbox = {
    document, AudioContext: AppContext, console, Blob, Uint8Array, Float32Array, DataView,
    URL: { createObjectURL: blob => { blobs.push(blob); return `blob:synthetic-${blobs.length}`; }, revokeObjectURL() {} },
    setInterval: fn => { timers.set(++timerId, fn); return timerId; }, clearInterval: id => timers.delete(id),
    setTimeout: fn => { timeouts.set(++timerId, fn); return timerId; }, clearTimeout: id => timeouts.delete(id),
    window: { matchMedia: () => ({ matches: false }), addEventListener() {} },
  };
  const source = packed.match(/<script>([\s\S]*?)<\/script>/)[1];
  const injected = source.replace(/\}\)\(\);\s*$/, 'globalThis.__scoreLabTest = { instrument, transport, get scheduled(){return scheduled}, get audible(){return audible}, get selectedRegion(){return selectedRegion}, get selectedState(){return selectedState}, get layers(){return [...enabledLayers]} };\n})();');
  vm.runInNewContext(injected, sandbox, { filename: 'score-lab-packed-synthetic.js' });
  const settle = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
  const lab = sandbox.__scoreLabTest; assert.ok(lab);
  const step = time => { lab.instrument.context.currentTime = time; for (const timer of [...timers.values()]) timer(); };
  return { document, lab, step, settle, timers, timeouts, resumes, blobs, byId: document.getElementById };
}

await check('Do packed workstation controls perform start, bar-queued changes, stem isolation, note-pad audition and safe stop?', async () => {
  const h = await packedHarness(); const { lab, byId } = h;
  assert.equal(lab.instrument.context, null); assert.equal(h.timers.size, 0);
  assert.equal(byId('regions').children.length, 10); assert.equal(byId('states').children.length, 8); assert.equal(byId('cues').children.length, 15); assert.equal(byId('note-pads').children.length, 8);
  assert.equal(byId('shortcuts').checked, false);
  byId('play-manual').click(); await h.settle(); assert.equal(lab.transport.running, true); assert.equal(h.timers.size, 1); assert.equal(lab.scheduled.length, 1);
  h.step(10.1); assert.equal(lab.audible.row.regionId, 'dead-end');
  byId('regions').children[2].click(); byId('states').children[1].click(); byId('states').children[2].click();
  byId('tempo').value = 120; byId('tempo').emit('input'); byId('motif-only').click();
  assert.equal(lab.audible.row.regionId, 'dead-end'); assert.equal(lab.transport.pending.stateId, 'glide'); assert.equal(lab.transport.settings.bpm, 104);
  assert.deepEqual(Array.from(lab.layers), ['lead']); assert.equal(byId('layer-bass').checked, false);
  const boundary = lab.audible.end; for (let t = 10.15; t <= boundary + .1; t += .05) h.step(t);
  assert.equal(lab.audible.row.regionId, 'mourning-wood'); assert.equal(lab.audible.row.stateId, 'glide'); assert.equal(lab.audible.row.bpm, 120);
  const before = lab.instrument.context.sources.length; byId('note-pads').children[0].click(); await h.settle(); assert.equal(lab.instrument.context.sources.length, before + 1);
  byId('all-parts').click(); assert.equal(lab.layers.length, 6); byId('stop').click(); assert.equal(lab.transport.running, false); assert.equal(lab.transport.bar, 0); assert.equal(lab.instrument.active.size, 0); assert.equal(h.timers.size, 0);
  assert.equal(byId('playhead').getAttribute('visibility'), 'hidden');
});

await check('Are keyboard shortcuts opt-in, native controls protected, Escape stopping and hidden-tab playback rewound?', async () => {
  const h = await packedHarness(); const { lab, byId, document } = h;
  document.emit('keydown', { key: ' ' }); await h.settle(); assert.equal(lab.instrument.context, null);
  byId('shortcuts').checked = true;
  for (const id of ['play-tour', 'tempo', 'shortcuts']) { document.emit('keydown', { key: 'r', target: byId(id) }); await h.settle(); assert.equal(lab.instrument.context, null); }
  document.emit('keydown', { key: ' ', ctrlKey: true }); await h.settle(); assert.equal(lab.instrument.context, null);
  document.emit('keydown', { key: '2' }); assert.equal(lab.selectedState, 'roll');
  document.emit('keydown', { key: ' ' }); await h.settle(); assert.equal(lab.transport.running, true);
  document.emit('keydown', { key: 'Escape', target: byId('tempo') }); assert.equal(lab.transport.running, false);
  document.emit('keydown', { key: 'r' }); await h.settle(); assert.equal(lab.transport.mode, 'tour');
  document.hidden = true; document.emit('visibilitychange'); assert.equal(lab.transport.running, false); assert.equal(lab.transport.bar, 0); assert.equal(lab.instrument.active.size, 0);
  document.hidden = false; document.emit('visibilitychange'); assert.equal(lab.transport.running, false); assert.match(byId('status').textContent, /Hidden tab/);
});

await check('Does the packed cue tour finish without extra bars, support cue jumps and repeat only when selected?', async () => {
  const h = await packedHarness(); const { lab, byId } = h;
  byId('cues').children[14].click(); await h.settle(); assert.equal(lab.scheduled[0].row.bar, 52);
  for (let t = 10.05; t < 20; t += .05) h.step(t);
  assert.equal(lab.transport.running, false); assert.equal(h.timers.size, 0); assert.match(byId('status').textContent, /finished/); assert.equal(lab.transport.bar, 0);
  byId('loop-tour').checked = true; byId('loop-tour').emit('change'); byId('cues').children[14].click(); await h.settle();
  const start = lab.instrument.now; for (let t = start + .05; t < start + 10; t += .05) h.step(t);
  assert.equal(lab.transport.running, true); assert.ok(lab.audible.row.bar < 4); assert.equal(lab.audible.row.regionId, 'dead-end'); byId('stop').click();
});

await check('Can a delayed older Play completion neither revive stopped playback nor silence a newer successful Play?', async () => {
  const h = await packedHarness({ deferredResume: true }); const { lab, byId } = h;
  byId('play-tour').click(); assert.equal(h.resumes.length, 1); byId('stop').click(); h.resumes.shift()(); await h.settle(); assert.equal(lab.transport.running, false); assert.equal(h.timers.size, 0);
  lab.instrument.context.state = 'suspended'; byId('play-tour').click(); byId('play-manual').click(); assert.equal(h.resumes.length, 2);
  h.resumes[1](); await h.settle(); assert.equal(lab.transport.running, true); assert.equal(lab.transport.mode, 'manual'); assert.ok(lab.instrument.active.size > 0);
  const active = lab.instrument.active.size; h.resumes[0](); await h.settle(); assert.equal(lab.instrument.active.size, active); assert.equal(h.timers.size, 1); byId('stop').click();
});

await check('Do packed reset and export controls honor settings, selected stems and exclusive WAV rendering?', async () => {
  const h = await packedHarness(); const { lab, byId, document } = h;
  byId('tempo').value = 160; byId('tempo').emit('input'); byId('transpose').value = 7; byId('transpose').emit('input'); byId('density').value = 0; byId('density').emit('input'); byId('motif-only').click();
  byId('export-json').click(); const exported = JSON.parse(await h.blobs[0].text());
  assert.equal(exported.bpm, 160); assert.equal(exported.transpose, 7); assert.equal(exported.regions.length, 10); assert.equal(exported.events.length, buildCueScore({ bpm: 160, transpose: 7, density: 0 }).events.length); assert.deepEqual(exported.selectedLayers, ['lead']);
  byId('export-midi').click(); const midi = new Uint8Array(await h.blobs[1].arrayBuffer()); assert.equal(decodeMidi(midi).length, 2);
  byId('export-wav').click(); await h.settle(); assert.equal(byId('export-wav').disabled, true); assert.equal(byId('play-tour').disabled, true);
  byId('cues').children[0].click(); byId('note-pads').children[0].click(); await h.settle(); assert.equal(lab.transport.running, false); assert.equal(lab.instrument.context, null);
  for (const [id, fn] of [...h.timeouts]) { h.timeouts.delete(id); fn(); } await h.settle();
  assert.equal(byId('export-wav').disabled, false); assert.equal(byId('play-tour').disabled, false); assert.equal(document.downloads.length, 3); assert.equal(h.blobs[2].type, 'audio/wav');
  assert.deepEqual(document.downloads.map(d => d.filename), ['bon3dr-atlas-160bpm.json', 'bon3dr-atlas-160bpm.mid', 'bon3dr-atlas-160bpm.wav']);
  byId('reset').click(); assert.equal(lab.transport.pendingSettings.bpm, 104); assert.equal(lab.transport.pendingSettings.transpose, 0); assert.equal(lab.transport.pendingSettings.density, 1); assert.equal(lab.layers.length, 6);
  for (const layer of LAYERS) { byId(`layer-${layer}`).checked = false; byId(`layer-${layer}`).emit('change'); }
  byId('export-midi').click(); assert.equal(document.downloads.length, 3); assert.match(byId('status').textContent, /at least one part/);
  metrics.packedArtifact = { bytes: Buffer.byteLength(await readFile(new URL('./score-lab.html', import.meta.url), 'utf8')), sha256: hash(await readFile(new URL('./score-lab.html', import.meta.url))), execution: 'Actual packed script in Node VM with synthetic DOM, clock and AudioContext. No browser rendering or listening.' };
});

const receipt = { scope: 'Bounded synthetic score-lab verification only', browserUsed: false, listeningObserved: false, checks, metrics };
await mkdir(new URL('./evidence/', import.meta.url), { recursive: true });
await writeFile(new URL('./evidence/verification.json', import.meta.url), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt, null, 2));
if (checks.some(c => c.result !== 'pass')) process.exitCode = 1;
