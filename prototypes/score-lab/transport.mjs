import { REGIONS, STATES } from './motifs.mjs';
import { arrangeBar, transitionEvents, CUE_SEQUENCE } from './arrangement.mjs';

export const BUILD_ID = 'score-lab-0.3.0-20261201';
export const LAYERS = ['lead', 'answer', 'harmony', 'bass', 'pulse', 'transition'];
export const DEFAULT_SETTINGS = { bpm: 104, transpose: 0, density: 1 };
export function settingsFor(value = {}) {
  const finite = (key, low, high) => Math.max(low, Math.min(high, Number.isFinite(Number(value[key])) ? Number(value[key]) : DEFAULT_SETTINGS[key]));
  return { bpm: finite('bpm', 60, 160), transpose: Math.round(finite('transpose', -12, 12)), density: finite('density', 0, 1) };
}
export function cueForBar(bar) {
  let start = 0;
  for (let index = 0; index < CUE_SEQUENCE.length; index++) {
    const cue = CUE_SEQUENCE[index];
    if (bar >= start && bar < start + cue.bars) return { ...cue, index, start, localBar: bar - start };
    start += cue.bars;
  }
  return null;
}
export const TOUR_BARS = CUE_SEQUENCE.reduce((n, cue) => n + cue.bars, 0);
const validRegion = id => REGIONS.some(r => r.id === id);
const validState = id => STATES.some(s => s.id === id);
const sameScene = (a, b) => a && b && a.regionId === b.regionId && a.stateId === b.stateId;
function bridge(from, to, settings) {
  if (!from || sameScene(from, to)) return [];
  return transitionEvents({ fromRegionId: from.regionId, toRegionId: to.regionId, fromStateId: from.stateId, toStateId: to.stateId })
    .map(e => ({ ...e, midi: e.midi + settings.transpose }));
}
export function buildCueScore(options = {}) {
  const settings = settingsFor(options);
  const events = [];
  let previous = null;
  for (let bar = 0; bar < TOUR_BARS; bar++) {
    const cue = cueForBar(bar);
    const notes = arrangeBar({ ...settings, ...cue, bar: cue.localBar });
    if (cue.localBar === 0) notes.push(...bridge(previous, cue, settings));
    events.push(...notes.map(e => ({ ...e, beat: e.beat + bar * 4, regionId: cue.regionId, stateId: cue.stateId })));
    previous = cue;
  }
  return { build: BUILD_ID, ...settings, events, bars: TOUR_BARS, cues: CUE_SEQUENCE, totalSeconds: TOUR_BARS * 240 / settings.bpm };
}

// Pure bar state machine shared by audition, transcript export and synthetic checks.
// Requests replace the pending scene atomically. There is no unplayed UI-only state.
export class ScoreTransport {
  constructor() { this.reset(); }
  reset() {
    this.mode = 'manual'; this.bar = 0; this.phraseBar = 0;
    this.scene = { regionId: REGIONS[0].id, stateId: 'rest' };
    this.pending = null; this.settings = { ...DEFAULT_SETTINGS }; this.pendingSettings = null;
    this.previous = null; this.running = false; this.loopTour = false; this.ended = false;
  }
  requestScene(patch) {
    const next = { ...(this.pending || this.scene), ...patch };
    if (!validRegion(next.regionId) || !validState(next.stateId)) throw new Error('Unknown region or movement state.');
    this.pending = next;
    return { ...next };
  }
  requestSettings(patch) { this.pendingSettings = settingsFor({ ...(this.pendingSettings || this.settings), ...patch }); }
  start(mode = this.mode, restart = false) {
    if (!['manual', 'tour'].includes(mode)) throw new Error('Unknown transport mode.');
    if (restart || this.ended || mode !== this.mode) { this.bar = 0; this.phraseBar = 0; this.previous = null; }
    this.mode = mode; this.running = true; this.ended = false;
    if (mode === 'tour') this.pending = null;
  }
  pause() { this.running = false; }
  restart() { this.bar = 0; this.phraseBar = 0; this.previous = null; this.ended = false; }
  nextBar() {
    if (!this.running) return null;
    if (this.mode === 'tour' && this.bar >= TOUR_BARS) {
      if (this.loopTour) { this.bar = 0; this.previous = null; }
      else { this.running = false; this.ended = true; return null; }
    }
    if (this.pendingSettings) { this.settings = this.pendingSettings; this.pendingSettings = null; }
    let cue = null;
    if (this.mode === 'tour') { cue = cueForBar(this.bar); this.scene = { regionId: cue.regionId, stateId: cue.stateId }; this.phraseBar = cue.localBar; }
    else if (this.pending) {
      if (!sameScene(this.scene, this.pending)) this.phraseBar = 0;
      this.scene = this.pending; this.pending = null;
    }
    const changed = this.previous && !sameScene(this.previous, this.scene);
    const events = arrangeBar({ ...this.settings, ...this.scene, bar: this.phraseBar });
    events.push(...bridge(this.previous, this.scene, this.settings));
    const result = { ...this.scene, ...this.settings, bar: this.bar, phraseBar: this.phraseBar, events, cue, changed: !!changed };
    this.previous = { ...this.scene }; this.bar++; this.phraseBar++;
    return result;
  }
}

export function midiName(midi) {
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const rounded = Math.round(midi);
  return names[((rounded % 12) + 12) % 12] + (Math.floor(rounded / 12) - 1);
}

// Standard MIDI type 1. Voice identity is an audition suggestion, not a sample asset.
export function encodeMidi(score, layers = LAYERS) {
  const ppq = 480, bytes = [];
  const be16 = n => [(n >> 8) & 255, n & 255];
  const be32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const ascii = text => [...text].map(c => c.charCodeAt(0));
  const variable = n => { const out = [n & 127]; while ((n >>>= 7)) out.unshift((n & 127) | 128); return out; };
  const track = data => [...ascii('MTrk'), ...be32(data.length), ...data];
  const tempo = Math.round(60000000 / score.bpm);
  const tracks = [track([0, 255, 81, 3, ...be32(tempo).slice(1), 0, 255, 88, 4, 4, 2, 24, 8, 0, 255, 47, 0])];
  for (let channel = 0; channel < layers.length; channel++) {
    const layer = layers[channel], raw = [], label = ascii(layer);
    for (const event of score.events.filter(e => e.layer === layer)) {
      const midi = Math.max(0, Math.min(127, Math.round(event.midi)));
      raw.push({ tick: Math.round(event.beat * ppq), on: true, midi, velocity: Math.max(1, Math.round(event.velocity * 100)) });
      raw.push({ tick: Math.round((event.beat + event.duration) * ppq), on: false, midi });
    }
    raw.sort((a, b) => a.tick - b.tick || Number(a.on) - Number(b.on) || a.midi - b.midi);
    const data = [0, 255, 3, ...variable(label.length), ...label, 0, 192 + channel, [71, 10, 89, 32, 115, 14][LAYERS.indexOf(layer)] || 0];
    let last = 0;
    for (const e of raw) { data.push(...variable(e.tick - last), (e.on ? 144 : 128) + channel, e.midi, e.on ? e.velocity : 0); last = e.tick; }
    data.push(0, 255, 47, 0); tracks.push(track(data));
  }
  bytes.push(...ascii('MThd'), ...be32(6), ...be16(1), ...be16(tracks.length), ...be16(ppq));
  return new Uint8Array([...bytes, ...tracks.flat()]);
}
