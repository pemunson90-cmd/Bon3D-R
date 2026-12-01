import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AudioSys } from '../src/audio/audio';
import { audioCue, type AudioScene, type GainFade } from '../src/audio/mix';
import { defaultSettings } from '../src/ui/settings';

// A recording graph, not a DSP renderer: evaluate gain automation and connections only.
// It cannot establish clipping, timbre, perceived loudness, browser support or listening quality.
type Event = { kind: 'set' | 'linear' | 'exponential'; value: number; time: number };
class Param {
  private initial = 1;
  events: Event[] = [];
  constructor(private clock: Context) {}
  set value(value: number) { this.initial = value; }
  get value() { return this.at(this.clock.currentTime); }
  at(time: number) {
    let value = this.initial, previous = 0;
    for (const event of this.events) {
      if (time < event.time) {
        if (event.kind === 'set') return value;
        const portion = (time - previous) / (event.time - previous);
        return event.kind === 'linear' ? value + (event.value - value) * portion
          : value * Math.pow(event.value / value, portion);
      }
      value = event.value; previous = event.time;
    }
    return value;
  }
  cancelScheduledValues(time: number) { this.events = this.events.filter(event => event.time < time); return this; }
  setValueAtTime(value: number, time: number) { return this.add('set', value, time); }
  linearRampToValueAtTime(value: number, time: number) { return this.add('linear', value, time); }
  exponentialRampToValueAtTime(value: number, time: number) { return this.add('exponential', value, time); }
  private add(kind: Event['kind'], value: number, time: number) {
    expect(Number.isFinite(value) && Number.isFinite(time)).toBe(true);
    this.events.push({ kind, value, time }); this.events.sort((a, b) => a.time - b.time); return this;
  }
}
class Node {
  connections: (Node | Param)[] = [];
  gain: Param; frequency: Param; detune: Param; Q: Param; delayTime: Param;
  threshold: Param; ratio: Param; attack: Param; release: Param;
  type = ''; loop = false; buffer: unknown; started: number | null = null; stopped: number | null = null;
  constructor(readonly kind: string, private clock: Context) {
    this.gain = new Param(clock); this.frequency = new Param(clock); this.detune = new Param(clock);
    this.Q = new Param(clock); this.delayTime = new Param(clock); this.threshold = new Param(clock);
    this.ratio = new Param(clock); this.attack = new Param(clock); this.release = new Param(clock);
  }
  connect(node: Node | Param) { this.connections.push(node); return node; }
  disconnect() { this.connections = []; }
  start(time = this.clock.currentTime) { this.started = time; }
  stop(time: number) { this.stopped = time; }
}
class Context {
  currentTime = 0; sampleRate = 48000; state = 'suspended';
  onstatechange: (() => void) | null = null;
  nodes: Node[] = [];
  destination = this.node('destination');
  private operations = Promise.resolve();
  private node(kind: string) { const node = new Node(kind, this); this.nodes.push(node); return node; }
  createGain() { return this.node('gain'); }
  createDynamicsCompressor() { return this.node('compressor'); }
  createDelay() { return this.node('delay'); }
  createBiquadFilter() { return this.node('filter'); }
  createOscillator() { return this.node('oscillator'); }
  createBufferSource() { return this.node('buffer'); }
  createBuffer(_channels: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  suspend() { return this.transition('suspended'); }
  resume() { return this.transition('running'); }
  private transition(state: string) {
    this.operations = this.operations.then(() => { this.state = state; this.onstatechange?.(); });
    return this.operations;
  }
}

interface Deck { id: string; fade: GainFade; next: number; step: number }
interface Graph {
  decks: Deck[]; cur: Deck | null;
  musicVolume: GainFade; musicScene: GainFade; musicDuck: GainFade; output: GainFade;
  effectsVolume: GainFade; speechVolume: GainFade; railBus: GainFade;
  glideGain: GainFade | null; railGain: GainFade | null;
}
let audio: AudioSys, graph: Graph, ctx: Context;
beforeEach(() => {
  vi.useFakeTimers();
  ctx = new Context();
  vi.stubGlobal('window', { AudioContext: function () { return ctx; }, setInterval });
  audio = new AudioSys(); graph = audio as unknown as Graph;
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });
function tick(time: number) { ctx.currentTime = time; vi.advanceTimersByTime(25); }
async function settled() { for (let i = 0; i < 8; i++) await Promise.resolve(); }
const stopped = { charging: false, charge: 0, gliding: false, rail: false, railSpeed: 0 };
const rail = { ...stopped, rail: true, railSpeed: 10 };
const level = (fade: GainFade) => fade.node.gain.value;
const sources = () => ctx.nodes.filter(node => node.kind === 'oscillator' || node.kind === 'buffer');

// Enumerate simple signal paths. Feedback cycles are excluded; their output still crosses these gates.
function pathGains(node: Node, seen = new Set<Node>()): number[] {
  if (node === ctx.destination) return [1];
  if (seen.has(node)) return [];
  const visited = new Set(seen).add(node), gain = node.kind === 'gain' ? node.gain.value : 1;
  return node.connections.flatMap(next => next instanceof Node ? pathGains(next, visited).map(v => gain * v) : []);
}

it('keeps all preview cue priorities and defaults, with independent indoor/combat/transit/menu trims', () => {
  const base: AudioScene = { title: false, menu: false, mode: 'play', zone: 'town', boss: null, reunited: false };
  const zones: Record<string, string> = { town: 'town', yard: 'town', pub: 'town', commons: 'arena', attic: 'hollow',
    works: 'works', belfry: 'works', terraces: 'works', hollow: 'hollow', threshold: 'hollow', rail: 'rail', arena: 'arena' };
  for (const [zone, track] of Object.entries(zones)) expect(audioCue({ ...base, zone }).track).toBe(track);
  expect(audioCue({ ...base, zone: 'pub' })).toEqual({ track: 'town', level: 0.9 });
  expect(audioCue({ ...base, zone: 'attic' })).toEqual({ track: 'hollow', level: 0.9 });
  expect(audioCue({ ...base, mode: 'rail' })).toEqual({ track: 'rail', level: 0.92 });
  for (const boss of ['francis', 'bat', 'lilith']) {
    expect(audioCue({ ...base, boss, mode: 'rail' })).toEqual({ track: `boss_${boss}`, level: 0.9 });
    expect(audioCue({ ...base, boss, menu: true })).toEqual({ track: `boss_${boss}`, level: 0.65 });
  }
  expect(audioCue({ ...base, mode: 'cutscene', boss: 'francis' })).toEqual({ track: 'hollow', level: 1 });
  expect(audioCue({ ...base, mode: 'complete' }).track).toBe('reunion');
  expect(audioCue({ ...base, zone: 'threshold', reunited: true }).track).toBe('reunion');
  expect(audioCue({ ...base, title: true, menu: true, boss: 'bat' })).toEqual({ track: 'title', level: 1 });
  expect(defaultSettings()).toMatchObject({ music: 0.7, sfx: 0.8, voice: 0.8, renderScale: 1, retro: false });
});

it('remembers locked settings and cue without an initial unity-volume burst or duplicate graph', async () => {
  audio.setVolumes(0, 0, 0); audio.setScene(0.9); audio.music('town');
  expect(audio.ctx).toBeNull(); expect(audio.waiting).toBe(true);
  expect(await audio.unlock()).toBe(true);
  expect(graph.cur?.id).toBe('town');
  expect(level(graph.musicVolume)).toBe(0); expect(level(graph.effectsVolume)).toBe(0);
  expect(level(graph.speechVolume)).toBe(0); expect(level(graph.musicScene)).toBe(0.9);
  const count = ctx.nodes.length;
  audio.sfx('complete'); audio.chirp('Lilith'); await audio.unlock();
  expect(ctx.nodes).toHaveLength(count); expect(vi.getTimerCount()).toBe(1);
  audio.music('constructor'); expect(graph.cur?.id).toBe('town');
});

it('routes both dry and echo through mute, and a pending fanfare recovery cannot restore stale volume', async () => {
  audio.music('town'); await audio.unlock(); tick(1);
  const deck = graph.cur!.fade.node as unknown as Node;
  const delay = ctx.nodes.find(node => node.kind === 'delay')!;
  expect(pathGains(deck)).toHaveLength(2);
  expect(pathGains(deck)[0]).toBeCloseTo(0.7 * 0.72 * 0.9);
  expect(pathGains(deck)[1]).toBeCloseTo(0.7 * 0.72 * 0.9 * 0.18);
  audio.sfx('complete'); tick(2); audio.sfx('boss_hit');
  tick(2.6); expect(level(graph.musicDuck)).toBeCloseTo(0.3); // short hit must not shorten the completion duck
  audio.setVolumes(0, 0.8, 0.8); tick(3);
  expect(pathGains(deck)).toEqual([0, 0]); expect(pathGains(delay)).toEqual([0]);
  tick(5.1); tick(5.5);
  expect(level(graph.musicDuck)).toBe(1); expect(pathGains(delay)).toEqual([0]);
  audio.setVolumes(0.4, 0.8, 0.8); tick(5.6);
  expect(level(graph.musicVolume)).toBeCloseTo(0.4 * 0.72);
  expect(level(graph.effectsVolume)).toBeCloseTo(0.8 * 0.9);
  expect(level(graph.speechVolume)).toBeCloseTo(0.8 * 0.7);
});

it('holds current gains across interrupted slider, scene and duck ramps without rewriting other stages', async () => {
  await audio.unlock(); tick(1);
  audio.setVolumes(0, 0.8, 0.8); ctx.currentTime = 1.02;
  const before = level(graph.musicVolume); audio.setVolumes(0.9, 0.8, 0.8);
  expect(level(graph.musicVolume)).toBeCloseTo(before);
  audio.setScene(0.65); tick(1.12);
  const scene = level(graph.musicScene); audio.setScene(0.9);
  expect(level(graph.musicScene)).toBeCloseTo(scene);
  audio.sfx('boss_hit'); tick(1.2); audio.setVolumes(0.5, 0, 0);
  expect(level(graph.musicDuck)).toBeCloseTo(0.3);
  tick(1.7); tick(2);
  expect(level(graph.musicVolume)).toBeCloseTo(0.5 * 0.72);
  expect(level(graph.musicScene)).toBe(0.9); expect(level(graph.musicDuck)).toBe(1);
  const count = sources().length; audio.sfx('complete'); audio.chirp('Francis');
  expect(sources()).toHaveLength(count); expect(graph.musicDuck.target).toBe(1);
});

it('keeps rapid track crossfades within unity, continues outgoing phrases, and retires them on the audio clock', async () => {
  audio.music('hollow'); await audio.unlock(); tick(1);
  const old = graph.cur!, step = old.step;
  audio.music('town'); tick(1.3);
  expect(old.step).toBeGreaterThan(step); expect(old.fade.node.gain.value).toBeGreaterThan(0);
  const ids = ['town', 'hollow', 'arena', 'rail', 'boss_francis', 'boss_bat', 'boss_lilith', 'reunion', 'title', 'works'];
  for (let i = 0; i < 120; i++) {
    tick(1.31 + i * 0.025); audio.music(ids[i % ids.length]);
    const total = graph.decks.reduce((sum, deck) => sum + level(deck.fade), 0);
    expect(total).toBeGreaterThanOrEqual(0); expect(total).toBeLessThanOrEqual(1.000001);
    expect(graph.decks.length).toBeLessThanOrEqual(ids.length);
  }
  const current = graph.cur; audio.music(current!.id); audio.setScene(0.9);
  expect(graph.cur).toBe(current); // town/pub and menu level changes do not restart the phrase
  tick(5.5); expect(graph.decks).toEqual([current]); expect(level(current!.fade)).toBe(1);
  expect((old.fade.node as unknown as Node).connections).toHaveLength(0);
});

it('skips missed subdivisions after a scheduling stall instead of bunching old notes', async () => {
  audio.music('boss_lilith'); await audio.unlock(); tick(0.1);
  let resumedCount = 0;
  for (const time of [12, 12.12, 12.24, 12.36]) {
    const count = sources().length; tick(time);
    const resumed = sources().slice(count); resumedCount += resumed.length;
    for (const node of resumed) expect(node.started).toBeGreaterThanOrEqual(time);
  }
  expect(resumedCount).toBeGreaterThan(0); expect(resumedCount).toBeLessThan(40);
});

it('cancels the second rail clack on exit, stop and mute, and reuses continuous sources', async () => {
  await audio.unlock(); audio.loops(0.3, rail);
  const first = sources().length;
  ctx.currentTime = 0.04; audio.loops(0.016, stopped); tick(0.3);
  expect(sources()).toHaveLength(first); expect(level(graph.railBus)).toBe(0);
  audio.loops(0.3, rail); const second = sources().length;
  audio.setVolumes(0.7, 0, 0.8); tick(0.5);
  expect(sources()).toHaveLength(second); expect(level(graph.railBus)).toBe(0);
  audio.setVolumes(0.7, 0.8, 0.8); audio.loops(0.3, rail); const third = sources().length;
  audio.loops(0.016, { ...rail, railSpeed: 0 }); tick(0.7);
  expect(sources()).toHaveLength(third);
  const buffers = ctx.nodes.filter(node => node.kind === 'buffer' && node.stopped === null);
  expect(buffers).toHaveLength(2);
  audio.loops(0.3, rail); const fourth = sources().length; tick(0.8);
  expect(sources().length).toBeGreaterThan(fourth); // an uninterrupted pair still has its second clack
});

it('cancels queued fanfare and speech sources on their own mute or suspension without reviving them', async () => {
  await audio.unlock(); tick(1);
  audio.sfx('complete'); const effects = sources().slice();
  audio.chirp('Lilith'); const speech = sources().slice(effects.length);
  expect(effects.some(node => node.started! > 2)).toBe(true);
  audio.setVolumes(0.7, 0, 0.8);
  for (const node of effects) expect(node.stopped).toBeLessThanOrEqual(1.05);
  expect(speech.some(node => node.stopped! > 1.05)).toBe(true);
  tick(1.1); audio.setVolumes(0.7, 0.8, 0);
  for (const node of speech) expect(node.stopped).toBeLessThanOrEqual(1.15);
  audio.setVolumes(0.7, 0.8, 0.8); audio.sfx('acquire');
  const all = sources(); audio.suspend();
  for (const node of all) expect(node.stopped).toBeLessThanOrEqual(1.125);
  tick(1.14); await settled(); audio.resume(); await settled(); tick(1.2);
  for (const node of all) expect(node.stopped).toBeLessThanOrEqual(1.125);
  expect(graph.musicDuck.target).toBe(1);
});

it('fades to silence before suspension, retains frozen track fades, and resumes only the latest cue', async () => {
  audio.music('town'); await audio.unlock(); tick(1); audio.music('hollow'); tick(1.1);
  audio.loops(0.3, { ...rail, gliding: true }); audio.suspend();
  const retired = graph.decks.find(deck => deck.id === 'town')!;
  expect(await audio.unlock()).toBe(false); expect(audio.waiting).toBe(false);
  tick(1.14); await settled(); expect(ctx.state).toBe('suspended'); expect(level(graph.output)).toBe(0);
  vi.advanceTimersByTime(10000);
  expect((retired.fade.node as unknown as Node).connections).toHaveLength(1);
  const count = sources().length; audio.music('rail'); audio.sfx('hurt'); audio.chirp('Lilith'); audio.loops(1, rail);
  expect(sources()).toHaveLength(count); expect(graph.cur!.id).toBe('hollow');
  audio.resume(); await settled(); expect(audio.running).toBe(true); expect(graph.cur!.id).toBe('rail');
  tick(1.2); expect(level(graph.output)).toBe(1);
  expect(level(graph.railGain!)).toBe(0); expect(level(graph.glideGain!)).toBe(0); expect(level(graph.railBus)).toBe(0);
  tick(2); expect(graph.decks).toHaveLength(1);
});

it('handles quick hide/show and pending suspend races, and keeps fatal suspension silent', async () => {
  await audio.unlock(); tick(1);
  audio.suspend(); audio.resume(); await settled(); tick(1.1);
  expect(audio.running).toBe(true); expect(level(graph.output)).toBe(1);
  audio.suspend(); tick(1.14); audio.resume(); await settled(); tick(1.2);
  expect(audio.running).toBe(true); expect(level(graph.output)).toBe(1);
  audio.suspend(true); tick(1.24); await settled(); audio.resume();
  expect(await audio.unlock()).toBe(false); expect(audio.running).toBe(false); expect(audio.waiting).toBe(false);
  expect(level(graph.output)).toBe(0);
});

it('clears movement loops on external interruption and keeps the gesture notice on resume rejection', async () => {
  await audio.unlock(); audio.loops(0.3, rail); tick(0.1);
  ctx.state = 'interrupted'; ctx.onstatechange?.();
  expect(level(graph.railBus)).toBe(0); expect(level(graph.output)).toBe(0); expect(audio.waiting).toBe(true);
  const resume = vi.spyOn(ctx, 'resume').mockRejectedValueOnce(new Error('gesture needed'));
  expect(await audio.unlock()).toBe(false); expect(audio.waiting).toBe(true);
  resume.mockRestore(); expect(await audio.unlock()).toBe(true); tick(0.2);
  expect(level(graph.output)).toBe(1); expect(level(graph.railBus)).toBe(0);
});
