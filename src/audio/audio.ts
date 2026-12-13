// All sound is synthesised at runtime with Web Audio: original note sequences, envelopes, noise and
// filters. No samples, no downloads (PDD §7.4, P13).
import { makeRegionalJourneyScore } from './regional-journey-score';
import { GainFade } from './mix';
import { makeRootSeat } from './root-seat';
import { makeBoneFoley } from './bone-foley';

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(tok: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(tok);
  if (!m) return -1;
  return 12 * (parseInt(m[3], 10) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface Ev { step: number; midi: number; len: number; drum?: string }
interface Part { inst: string; vol: number; evs: Ev[]; len: number }
interface Track { bpm: number; parts: Part[] }

function part(inst: string, vol: number, src: string): Part {
  const toks = src.split(/\s+/).filter(t => t && t !== '|');
  const evs: Ev[] = [];
  let last: Ev | null = null;
  toks.forEach((t, i) => {
    if (t === '.') { last = null; return; }
    if (t === '-') { if (last) last.len++; return; }
    if (inst === 'drums') { evs.push({ step: i, midi: 0, len: 1, drum: t }); last = null; return; }
    const m = midi(t);
    if (m < 0) { last = null; return; }
    last = { step: i, midi: m, len: 1 }; evs.push(last);
  });
  return { inst, vol, evs, len: toks.length };
}
const rep = (s: string, n: number) => new Array(n).fill(s).join(' ');

// ── original motifs ──
const A_LEAD = `D4 - F4 - A4 - - G#4 A4 - F4 - D4 - . . | C#4 - E4 - G4 - - F#4 G4 - E4 - C#4 - . . |
  D4 - F4 - A4 - D5 - C5 - A4 - F4 - G4 - | A4 - - - . . A3 A3 D4 - - - . . . .`;
const A_BASS = `D2 . . D2 . . A2 . D2 . . D2 . . A2 . | A1 . . A1 . . E2 . A1 . . A1 . . E2 . |
  D2 . . D2 . . F2 . G2 . . G2 . . A2 . | A1 . . . A1 . A2 . D2 . . . D2 . . .`;
const A_ARP = `D3 . A3 . F3 . A3 . D3 . A3 . F3 . A3 . | C#3 . A3 . E3 . A3 . C#3 . A3 . E3 . G3 . |
  D3 . A3 . F3 . A3 . D3 . Bb3 . G3 . Bb3 . | E3 . A3 . C#4 . A3 . D3 . A3 . F3 . . .`;
const B_LEAD = `F4 - A4 - C5 - - B4 C5 - A4 - F4 - . . | E4 - G4 - Bb4 - - A4 Bb4 - G4 - E4 - . . |
  F4 - A4 - C5 - F5 - E5 - C5 - A4 - Bb4 - | A4 - - - . . E4 - A4 - - - . . . .`;
const B_BASS = `F2 . . F2 . . C3 . F2 . . F2 . . C3 . | C2 . . C2 . . G2 . C2 . . C2 . . G2 . |
  F2 . . F2 . . A2 . Bb2 . . Bb2 . . C3 . | A1 . . . A1 . E2 . A1 . . . C#2 . E2 .`;
const L_LEAD = `E5 - - D5 C5 - B4 - A4 - - - C5 - E5 - | F5 - - E5 D5 - C5 - B4 - - - . . G#4 - |
  A4 - - B4 C5 - D5 - E5 - - A5 G5 - F5 - | E5 - - - D5 - B4 - A4 - - - - - . .`;
const L_BASS = `A2 . . E3 A3 . E3 . A2 . . E3 A3 . E3 . | D2 . . A2 D3 . A2 . E2 . . B2 E3 . G#2 . |
  A2 . . E3 A3 . E3 . F2 . . C3 F3 . C3 . | E2 . . B2 E3 . G#2 . A2 . . E3 A2 . . .`;
const W_LEAD = `E4 . . G4 . . B4 . . Bb4 . . A4 . G4 . | E4 . . G4 . . B4 . . D5 . . C5 . B4 . |
  C4 . . E4 . . G4 . . F#4 . . E4 . D4 . | B3 . . D#4 . . F#4 . A4 . . F#4 . D#4 B3 .`;
const W_BASS = `E2 . . E2 . . E2 . . E2 . . G2 . A2 . | E2 . . E2 . . E2 . . E2 . . G2 . A2 . |
  C2 . . C2 . . C2 . . C2 . . D2 . D#2 . | B1 . . B1 . . B1 . B1 . . F#2 . B1 . .`;

const TRACKS: Record<string, Track> = {
  ...makeRegionalJourneyScore(part),
  title: { bpm: 112, parts: [part('brass', 0.5, A_LEAD), part('bass', 0.55, A_BASS), part('pluck', 0.3, A_ARP), part('drums', 0.5, rep('k . h . r . h . k . h r r . h .', 4))] },
  arena: {
    bpm: 92, parts: [part('bassoon', 0.5, A_LEAD + ' ' + B_LEAD), part('bass', 0.5, A_BASS + ' ' + B_BASS),
      part('pluck', 0.26, A_ARP + ' ' + `F3 . C4 . A3 . C4 . F3 . C4 . A3 . C4 . | E3 . C4 . G3 . Bb3 . E3 . C4 . G3 . Bb3 . | F3 . C4 . A3 . C4 . F3 . D4 . Bb3 . D4 . | E3 . A3 . C#4 . A3 . E3 . A3 . C#4 . . .`),
      part('drums', 0.32, rep('. . h . r . . . . . h . r . r .', 8))],
  },
  town: {
    bpm: 104, parts: [
      part('accord', 0.42, `G4 . Bb4 . D5 . Bb4 . G4 . A4 . Bb4 - - . | F4 . A4 . C5 . A4 . F4 . G4 . A4 - - . | Eb4 . G4 . Bb4 . G4 . Eb4 . F4 . G4 . A4 . | D4 . F#4 . A4 . C5 . D5 - - - . . D4 .`),
      part('bass', 0.55, `${rep('G2 . D3 .', 4)} | ${rep('F2 . C3 .', 4)} | ${rep('Eb2 . Bb2 .', 4)} | D2 . A2 . D2 . A2 . D2 . F#2 . A2 . D3 .`),
      part('pluck', 0.24, `. . G3 . . . Bb3 . . . G3 . . . D4 . | . . F3 . . . A3 . . . F3 . . . C4 . | . . Eb3 . . . G3 . . . Eb3 . . . Bb3 . | . . F#3 . . . A3 . . . C4 . . . . .`),
      part('drums', 0.45, rep('k . c . s . c . k . c c s . c .', 4))],
  },
  rail: {
    bpm: 132, parts: [
      part('brass', 0.46, `D4 - F#4 - A4 - - G4 A4 - F#4 - D4 - A4 - | B4 - - A4 G4 - F#4 - E4 - - - . . A3 - | D4 - F#4 - A4 - D5 - C#5 - A4 - F#4 - G4 - | A4 - - B4 C#5 - E5 - D5 - - - - - . .`),
      part('bass', 0.55, `D2 D2 . D2 A2 . D2 . D2 D2 . D2 A2 . F#2 . | G2 G2 . G2 D3 . G2 . A2 A2 . A2 E2 . A2 . | D2 D2 . D2 A2 . D2 . D2 D2 . D2 A2 . F#2 . | A2 A2 . A2 E2 . A2 . D2 D2 . D2 A2 . D2 .`),
      part('pluck', 0.24, `${rep('D3 A3 F#3 A3', 4)} | ${rep('G3 B3 D4 B3', 2)} ${rep('A3 C#4 E4 C#4', 2)} | ${rep('D3 A3 F#3 A3', 4)} | ${rep('A3 C#4 E4 C#4', 2)} ${rep('D3 A3 F#3 A3', 2)}`),
      part('drums', 0.5, rep('kh h h h sh h h h kh h h h sh h kh h', 4))],
  },
  works: {
    bpm: 100, parts: [part('mallet', 0.5, W_LEAD), part('bass', 0.55, W_BASS),
      part('choir', 0.22, `E3 ${rep('-', 31)} C3 ${rep('-', 15)} B2 ${rep('-', 15)}`), part('drums', 0.42, rep('k . . h . . s . . h . . k . s .', 4))],
  },
  hollow: {
    bpm: 84, parts: [part('bassoon', 0.38, L_LEAD.replace(/5/g, '4')), part('pluck', 0.3, L_BASS),
      part('choir', 0.16, `A2 ${rep('-', 15)} D3 ${rep('-', 7)} E3 ${rep('-', 7)} A2 ${rep('-', 7)} F2 ${rep('-', 7)} E3 ${rep('-', 7)} A2 ${rep('-', 7)}`)],
  },
  reunion: {
    bpm: 78, parts: [
      part('mallet', 0.42, `E5 - - D5 C5 - - - G4 - - - C5 - E5 - | F5 - - E5 D5 - - - C5 - - - . . . . | E5 - - D5 C5 - - - A4 - - - C5 - D5 - | C5 - - - - - - - . . . . . . . .`),
      part('choir', 0.24, `C3 ${rep('-', 15)} F3 ${rep('-', 15)} A2 ${rep('-', 15)} C3 ${rep('-', 15)}`),
      part('choir', 0.2, `E3 ${rep('-', 15)} A3 ${rep('-', 15)} E3 ${rep('-', 15)} G3 ${rep('-', 15)}`),
      part('pluck', 0.26, `${rep('C3 . G3 . E3 . G3 .', 2)} | ${rep('F3 . C4 . A3 . C4 .', 2)} | ${rep('A2 . E3 . C3 . E3 .', 2)} | ${rep('C3 . G3 . E3 . G3 .', 2)}`)],
  },
  boss_francis: {
    bpm: 138, parts: [part('brass', 0.5, A_LEAD), part('bass', 0.62, `D2 . D2 . . . D2 . D2 . D2 . . . A1 . | A1 . A1 . . . A1 . A1 . A1 . . . E2 . | D2 . D2 . . . F2 . G2 . G2 . . . A2 . | A1 . A1 . . . A2 . D2 . D2 . . D2 D2 .`),
      part('pluck', 0.22, A_ARP), part('drums', 0.6, rep('k . h . s . h . k k h . s . h s', 4))],
  },
  boss_bat: {
    bpm: 150, parts: [part('accord', 0.4, W_LEAD), part('bass', 0.58, W_BASS),
      part('pluck', 0.26, `${rep('E3 B3 E4 B3 G3 B3 E4 B3', 4)} | ${rep('C3 G3 C4 G3 E3 G3 C4 G3', 2)} | ${rep('B2 F#3 B3 F#3 D#3 F#3 B3 F#3', 2)}`),
      part('drums', 0.58, rep('k . h k . h s . k . h k . h s h', 4))],
  },
  boss_lilith: {
    bpm: 126, parts: [part('accord', 0.46, L_LEAD), part('bass', 0.6, L_BASS),
      part('pluck', 0.24, `${rep('A3 . C4 E4', 4)} | ${rep('D3 . F3 A3', 2)} ${rep('E3 . G#3 B3', 2)} | ${rep('A3 . C4 E4', 2)} ${rep('F3 . A3 C4', 2)} | ${rep('E3 . G#3 B3', 2)} ${rep('A3 . C4 E4', 2)}`),
      part('drums', 0.55, rep('k . . s k . s . k . . s k . s s', 4))],
  },
};

const VOICES: Record<string, { type: OscillatorType; f: number; spread: number; glide: number; dur: number }> = {
  Francis: { type: 'square', f: 120, spread: 30, glide: -10, dur: 0.07 },
  'Nose Fur Alpha 2': { type: 'square', f: 880, spread: 420, glide: 0, dur: 0.035 },
  Lilith: { type: 'triangle', f: 430, spread: 110, glide: 40, dur: 0.06 },
  'The Custodian': { type: 'sawtooth', f: 190, spread: 40, glide: -15, dur: 0.06 },
  Mortimer: { type: 'sine', f: 330, spread: 90, glide: 30, dur: 0.08 },
  Barb: { type: 'sawtooth', f: 150, spread: 25, glide: -8, dur: 0.07 },
  Gourdon: { type: 'triangle', f: 250, spread: 60, glide: 12, dur: 0.06 },
  'Count Overdraft': { type: 'square', f: 200, spread: 50, glide: -40, dur: 0.08 },
};

interface MusicDeck { id: string; fade: GainFade; step: number; next: number }

export class AudioSys {
  ctx: AudioContext | null = null;
  private master!: GainNode; private musicBus!: GainNode; private sfxBus!: GainNode; private voiceBus!: GainNode;
  private noise!: AudioBuffer;
  private rootSeat: AudioBuffer | null = null;
  private vol = { music: 0.7, sfx: 0.8, voice: 0.8 };
  private musicVolume!: GainFade; private effectsVolume!: GainFade; private speechVolume!: GainFade;
  private musicDuck!: GainFade; private musicScene!: GainFade; private output!: GainFade;
  private sceneLevel = 1; private duckUntil = 0;
  private cur: MusicDeck | null = null;
  private decks: MusicDeck[] = [];
  private timer: number | null = null;
  private wantTrack = '';
  private glideGain: GainFade | null = null; private railGain: GainFade | null = null;
  private railBus!: GainFade;
  private railActive = false; private nextClack: number | null = null;
  private suspended = false; private stopped = false; private suspending = false;
  private effects = new Map<AudioScheduledSourceNode, number>(); private speech = new Map<AudioScheduledSourceNode, number>();
  private rollBeat: number | null = null;
  private revPhase = 0; private clackPhase = 0;
  private lastSfx: Record<string, number> = {};
  private r = 1;

  get running(): boolean { return !this.suspended && !!this.ctx && this.ctx.state === 'running'; }
  /** Sound exists on this browser but has not started (no gesture yet, or the browser is holding it back). */
  get waiting(): boolean { return !this.suspended && !this.running && typeof window !== 'undefined' && !!((window as any).AudioContext || (window as any).webkitAudioContext); }

  /** Call from a user gesture. Safe to call repeatedly. Returns whether audio is actually running. */
  async unlock(): Promise<boolean> {
    if (this.suspended) return false;
    try {
      if (!this.ctx) {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AC) return false;
        const ctx: AudioContext = new AC({ latencyHint: 'interactive' });
        this.ctx = ctx;
        this.master = ctx.createGain(); this.master.gain.value = 0.9;
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
        this.output = new GainFade(ctx.createGain(), 0);
        this.master.connect(comp); comp.connect(this.output.node); this.output.node.connect(ctx.destination);
        this.musicBus = ctx.createGain(); this.sfxBus = ctx.createGain(); this.voiceBus = ctx.createGain();
        this.musicVolume = new GainFade(ctx.createGain(), this.vol.music * 0.72);
        this.effectsVolume = new GainFade(this.sfxBus, this.vol.sfx * 0.9);
        this.speechVolume = new GainFade(this.voiceBus, this.vol.voice * 0.7);
        this.musicDuck = new GainFade(ctx.createGain(), 1);
        this.musicScene = new GainFade(ctx.createGain(), this.sceneLevel);
        this.railBus = new GainFade(ctx.createGain(), 0); this.railBus.node.connect(this.sfxBus);
        // a touch of slap-back so it doesn't sound like a bare oscillator
        const delay = ctx.createDelay(0.5); delay.delayTime.value = 0.21; const fb = ctx.createGain(); fb.gain.value = 0.22; const wet = ctx.createGain(); wet.gain.value = 0.18;
        // Dry and wet both pass through state, duck and user volume, so zero really mutes music.
        this.musicBus.connect(this.musicScene.node); this.musicBus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(this.musicScene.node);
        this.musicScene.node.connect(this.musicDuck.node); this.musicDuck.node.connect(this.musicVolume.node); this.musicVolume.node.connect(this.master);
        this.sfxBus.connect(this.master); this.voiceBus.connect(this.master);
        const len = ctx.sampleRate * 1.5; this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = this.noise.getChannelData(0); let s = 12345;
        for (let i = 0; i < len; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; }
        ctx.onstatechange = () => {
          if (ctx.state !== 'running') {
            this.resetMotion(); this.stopTransients(this.effects); this.stopTransients(this.speech);
            this.output.to(0, ctx.currentTime, 0);
          }
          else if (!this.suspended) this.output.to(1, ctx.currentTime, 0.04);
        };
        this.timer = window.setInterval(() => this.schedule(), 25);
      }
      if (this.ctx.state !== 'running') await this.ctx.resume();
    } catch { return false; }
    if (this.running) { this.output.to(1, this.ctx!.currentTime, 0.04); this.music(this.wantTrack); }
    return this.running;
  }
  suspend(permanent = false) {
    this.suspended = true; this.stopped ||= permanent;
    if (!this.ctx) return;
    const fade = this.ctx.state === 'running' ? 0.025 : 0;
    this.resetMotion(fade); this.stopTransients(this.effects, fade); this.stopTransients(this.speech, fade);
    this.lastSfx = {};
    this.output.to(0, this.ctx.currentTime, fade);
  }
  // (asked for whatever the current state: a quick hide-and-show used to arrive while the suspend was still
  //  settling, find the state still 'running', do nothing, and leave the game silent)
  resume() {
    if (this.stopped) return;
    this.suspended = false;
    const ctx = this.ctx;
    if (ctx && ctx.state !== 'closed') void ctx.resume().then(() => {
      if (this.running) { this.output.to(1, ctx.currentTime, 0.04); this.music(this.wantTrack); }
    }).catch(() => { /* needs a gesture */ });
  }

  setVolumes(music: number, sfx: number, voice: number) {
    const safe = (v: number) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
    this.vol = { music: safe(music), sfx: safe(sfx), voice: safe(voice) }; this.applyVol();
    if (this.vol.sfx === 0) { this.resetMotion(0.05); this.stopTransients(this.effects, 0.05); }
    if (this.vol.voice === 0) this.stopTransients(this.speech, 0.05);
  }
  private applyVol() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicVolume.to(this.vol.music * 0.72, t, 0.05);
    this.effectsVolume.to(this.vol.sfx * 0.9, t, 0.05);
    this.speechVolume.to(this.vol.voice * 0.7, t, 0.05);
  }
  setScene(level: number) {
    if (!Number.isFinite(level)) return;
    this.sceneLevel = Math.max(0, Math.min(1, level));
    if (this.ctx) this.musicScene.to(this.sceneLevel, this.ctx.currentTime, 0.25);
  }
  private resetMotion(seconds = 0) {
    this.rollBeat = null;
    this.railActive = false; this.nextClack = null; this.clackPhase = this.revPhase = 0;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.glideGain?.to(0, t, seconds); this.railGain?.to(0, t, seconds); this.railBus.to(0, t, seconds);
  }
  private watchTransient(source: AudioScheduledSourceNode, bus: AudioNode, end: number) {
    const voices = bus === this.voiceBus ? this.speech : bus === this.sfxBus || bus === this.railBus.node ? this.effects : null;
    if (!voices) return;
    voices.set(source, end); source.onended = () => { voices.delete(source); };
  }
  private stopTransients(voices: Map<AudioScheduledSourceNode, number>, fade = 0) {
    if (!this.ctx) return;
    const stop = this.ctx.currentTime + fade;
    for (const [source, end] of voices) if (end > stop) { source.stop(stop); voices.set(source, stop); }
    if (voices === this.effects) { this.duckUntil = 0; this.musicDuck.to(1, this.ctx.currentTime, 0.25); }
  }
  private rnd() { this.r = (this.r * 1103515245 + 12345) >>> 0; return (this.r >>> 8) / 16777216; }

  // ───────────────────────── synthesis primitives ─────────────────────────
  private tone(bus: AudioNode, type: OscillatorType, f: number, t0: number, dur: number, vol: number,
    o: { a?: number; s?: number; d?: number; r?: number; f2?: number; lp?: number; q?: number; vib?: number; det?: number } = {}) {
    const ctx = this.ctx!; if (vol <= 0) return;
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + dur);
    if (o.det) osc.detune.value = o.det;
    const g = ctx.createGain();
    const a = o.a ?? 0.006, r = o.r ?? 0.05, s = o.s ?? 0.7, d = o.d ?? 0.08;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + a);
    g.gain.linearRampToValueAtTime(Math.max(0.0001, vol * s), t0 + a + d);
    g.gain.setValueAtTime(Math.max(0.0001, vol * s), Math.max(t0 + a + d, t0 + dur));
    g.gain.linearRampToValueAtTime(0.0001, Math.max(t0 + a + d, t0 + dur) + r);
    let node: AudioNode = osc;
    if (o.lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = o.q ?? 0.7; node.connect(fl); node = fl; }
    if (o.vib) { const l = ctx.createOscillator(); l.frequency.value = 5.2; const lg = ctx.createGain(); lg.gain.value = o.vib; l.connect(lg); lg.connect(osc.detune); l.start(t0 + 0.08); const end = t0 + dur + r + 0.05; l.stop(end); this.watchTransient(l, bus, end); }
    node.connect(g); g.connect(bus);
    const end = Math.max(t0 + a + d, t0 + dur) + r + 0.03;
    osc.start(t0); osc.stop(end); this.watchTransient(osc, bus, end);
  }
  private nz(bus: AudioNode, t0: number, dur: number, vol: number, kind: BiquadFilterType, freq: number, q = 1, f2?: number, a = 0.002) {
    const ctx = this.ctx!; if (vol <= 0) return;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = kind; fl.frequency.setValueAtTime(freq, t0); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + a); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(fl); fl.connect(g); g.connect(bus);
    src.start(t0, this.rnd() * 1.2); src.stop(t0 + dur + 0.03);
    this.watchTransient(src, bus, t0 + dur + 0.03);
  }
  private rattle(bus: AudioNode, t0: number, n: number, vol: number, f = 2400, gap = 0.035) {
    for (let i = 0; i < n; i++) this.nz(bus, t0 + i * gap * (0.8 + this.rnd() * 0.4), 0.03, vol * (0.7 + this.rnd() * 0.3), 'bandpass', f * (0.8 + this.rnd() * 0.5), 6);
  }

  // ───────────────────────── music ─────────────────────────
  private playNote(bus: AudioNode, inst: string, m: number, t: number, dur: number, v: number) {
    const f = hz(m);
    switch (inst) {
      case 'bassoon': this.tone(bus, 'sawtooth', f, t, dur * 0.92, v, { a: 0.025, s: 0.8, lp: 950, q: 2.5, vib: 7, r: 0.07 }); break;
      case 'brass': this.tone(bus, 'square', f, t, dur * 0.9, v * 0.7, { a: 0.03, s: 0.75, lp: 1700, q: 1.2, vib: 5, r: 0.06 }); this.tone(bus, 'sawtooth', f, t, dur * 0.9, v * 0.4, { a: 0.03, s: 0.7, lp: 1300, r: 0.06, det: 6 }); break;
      case 'accord': this.tone(bus, 'square', f, t, dur * 0.88, v * 0.6, { a: 0.02, s: 0.85, lp: 2300, vib: 9, r: 0.05 }); this.tone(bus, 'square', f * 2, t, dur * 0.88, v * 0.18, { a: 0.02, s: 0.85, lp: 2600, r: 0.05, det: -8 }); break;
      case 'pluck': this.tone(bus, 'triangle', f, t, 0.02, v, { a: 0.003, s: 0.0001, d: 0.26, r: 0.02, lp: 2600 }); break;
      case 'mallet': this.tone(bus, 'sine', f, t, 0.02, v, { a: 0.002, s: 0.0001, d: 0.42, r: 0.02 }); this.tone(bus, 'sine', f * 4, t, 0.01, v * 0.25, { a: 0.001, s: 0.0001, d: 0.09, r: 0.01 }); break;
      case 'choir': this.tone(bus, 'triangle', f, t, dur, v, { a: 0.2, s: 0.9, r: 0.35, lp: 1100, det: 7 }); this.tone(bus, 'triangle', f, t, dur, v, { a: 0.2, s: 0.9, r: 0.35, lp: 1100, det: -7 }); break;
      case 'bass': this.tone(bus, 'triangle', f, t, dur * 0.85, v, { a: 0.006, s: 0.75, r: 0.05 }); this.tone(bus, 'square', f, t, dur * 0.85, v * 0.22, { a: 0.006, s: 0.6, lp: 420, r: 0.05 }); break;
    }
  }
  private playDrum(bus: AudioNode, d: string, t: number, v: number) {
    for (const ch of d) {
      if (ch === 'k') this.tone(bus, 'sine', 150, t, 0.1, v * 1.2, { f2: 42, a: 0.002, s: 0.5, d: 0.07, r: 0.05 });
      else if (ch === 's') { this.nz(bus, t, 0.13, v * 0.8, 'bandpass', 1900, 0.8); this.tone(bus, 'triangle', 190, t, 0.04, v * 0.5, { a: 0.001, s: 0.2, d: 0.04, r: 0.03 }); }
      else if (ch === 'h') this.nz(bus, t, 0.035, v * 0.35, 'highpass', 7200, 0.7);
      else if (ch === 'c') { this.tone(bus, 'square', 820, t, 0.015, v * 0.25, { a: 0.001, s: 0.1, d: 0.03, r: 0.02 }); this.tone(bus, 'square', 1237, t, 0.015, v * 0.18, { a: 0.001, s: 0.1, d: 0.04, r: 0.02 }); }
      else if (ch === 'r') this.rattle(bus, t, 3, v * 0.7, 2600, 0.028);
    }
  }
  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (this.suspended) {
      if (t >= this.output.end && !this.suspending) {
        this.suspending = true;
        void ctx.suspend().catch(() => { /* output remains silent if suspension is refused */ })
          .finally(() => { this.suspending = false; });
      }
      return;
    }
    this.music(this.wantTrack);
    if (this.duckUntil && t >= this.duckUntil) { this.duckUntil = 0; this.musicDuck.to(1, t, 0.25); }
    if (this.nextClack !== null && t >= this.nextClack) {
      if (this.railActive && this.vol.sfx > 0) this.railClack(t, 0.5);
      this.nextClack = null;
    }
    // Retire on the audio clock: hiding a tab must not disconnect a frozen fade early.
    this.decks = this.decks.filter(deck => {
      if (deck !== this.cur && t >= deck.fade.end) { deck.fade.node.disconnect(); return false; }
      return true;
    });
    for (const deck of this.decks) {
      const tr = TRACKS[deck.id], stepDur = 60 / tr.bpm / 4;
      // Skip missed subdivisions after a stalled frame instead of bunching notes in the past.
      if (deck.next < t) { const missed = Math.ceil((t - deck.next) / stepDur); deck.step += missed; deck.next += missed * stepDur; }
      const horizon = deck === this.cur ? t + 0.14 : Math.min(t + 0.14, deck.fade.end);
      while (deck.next < horizon) {
        for (const p of tr.parts) {
          const s = deck.step % p.len;
          for (const e of p.evs) {
            if (e.step !== s) continue;
            if (e.drum) this.playDrum(deck.fade.node, e.drum, deck.next, p.vol);
            else this.playNote(deck.fade.node, p.inst, e.midi, deck.next, e.len * stepDur, p.vol);
          }
        }
        deck.step++; deck.next += stepDur;
      }
    }
  }
  /** Crossfades to a looping track. Remembered if audio is still locked. */
  music(id: string) {
    if (!Object.hasOwn(TRACKS, id)) return;
    this.wantTrack = id;
    const ctx = this.ctx;
    if (!this.running || !ctx || this.cur?.id === id) return;
    const t = ctx.currentTime;
    let next = this.decks.find(deck => deck.id === id);
    if (!next) {
      const fade = new GainFade(ctx.createGain(), 0); fade.node.connect(this.musicBus);
      next = { id, fade, step: 0, next: t + 0.03 }; this.decks.push(next);
    }
    // All envelopes share a duration, including interrupted ones. Their total gain stays <= 1.
    for (const deck of this.decks) deck.fade.to(deck === next ? 1 : 0, t, 0.7);
    this.cur = next;
  }
  private duck(sec: number) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.duckUntil = Math.max(this.duckUntil, t + sec);
    this.musicDuck.to(0.3, t, 0.04);
  }
  private seq(bus: AudioNode, inst: string, notes: string, stepDur: number, vol: number, t0: number) {
    const p = part(inst, vol, notes);
    for (const e of p.evs) this.playNote(bus, inst, e.midi, t0 + e.step * stepDur, e.len * stepDur, vol);
  }

  // ───────────────────────── sound effects ─────────────────────────
  /** `gain` lets callers attenuate by distance. Rapid repeats of the same id are dropped. */
  sfx(id: string, gain = 1, bones?: ReadonlySet<string>) {
    const ctx = this.ctx;
    if (!ctx || !this.running || this.vol.sfx === 0 || !Number.isFinite(gain) || gain <= 0.02) return;
    const t = ctx.currentTime + 0.005, b = this.sfxBus;
    if (this.lastSfx[id] && t - this.lastSfx[id] < 0.04) return;
    this.lastSfx[id] = t;
    const v = Math.min(1, gain);
    switch (id) {
      case 'foot_l': case 'foot_r': {
        // Short heel click followed by the smaller toe joint. Same bus and mute as landing.
        const left = id === 'foot_l';
        const f = (left ? 454 : 526) * (bones?.has('skull') ? .88 : 1);
        const delay = bones?.has('arms') ? .014 : .019;
        this.tone(b, 'triangle', f, t, .023, .088*v,
          { f2: f*.62, a:.002, d:.018, s:.14, r: bones?.has('kissmark') ? .042 : .026 });
        this.nz(b, t, .041, .047*v, 'bandpass', bones?.has('wing') ? 1440 : 950, .72);
        this.tone(b, 'sine', f*2.37, t+delay, .012, .034*v, {a:.001,d:.01,s:.1,r:.013});
        break;
      }
      case 'jump': this.tone(b, 'triangle', 300, t, 0.09, 0.3 * v, { f2: 620, a: 0.004, s: 0.5 }); this.rattle(b, t, 2, 0.14 * v); break;
      case 'flap': this.nz(b, t, 0.2, 0.4 * v, 'bandpass', 700, 0.8, 1800); this.tone(b, 'triangle', 420, t, 0.1, 0.22 * v, { f2: 760 }); break;
      case 'land': this.tone(b, 'sine', 120, t, 0.06, 0.4 * v, { f2: 60 }); this.rattle(b, t + 0.01, 3, 0.2 * v, 2000); break;
      case 'rev_start': this.rattle(b, t, 2, 0.2 * v, 1600); break;
      case 'rev_go': this.nz(b, t, 0.3, 0.5 * v, 'bandpass', 500, 0.7, 2600); this.tone(b, 'sawtooth', 160, t, 0.2, 0.25 * v, { f2: 480, lp: 1400 }); this.rattle(b, t, 4, 0.22 * v); break;
      case 'thrust': this.nz(b, t, 0.14, 0.4 * v, 'highpass', 2400, 0.7); this.tone(b, 'sawtooth', 900, t, 0.1, 0.16 * v, { f2: 2300, lp: 5000 }); break;
      case 'glide': this.nz(b, t, 0.25, 0.25 * v, 'bandpass', 500, 0.6, 1400); break;
      case 'glide_end': break;
      case 'assemble': this.rattle(b, t, 6, 0.3 * v, 2200, 0.03); this.tone(b, 'triangle', 330, t + 0.16, 0.08, 0.3 * v, { f2: 660 }); break;
      case 'collapse': this.rattle(b, t, 7, 0.3 * v, 1700, 0.028); this.tone(b, 'triangle', 500, t, 0.14, 0.25 * v, { f2: 180 }); break;
      case 'deny': this.tone(b, 'square', 150, t, 0.08, 0.2 * v, { lp: 900 }); this.tone(b, 'square', 120, t + 0.1, 0.1, 0.2 * v, { lp: 900 }); break;
      case 'frag': this.tone(b, 'sine', 1320, t, 0.03, 0.22 * v, { s: 0.3, d: 0.05 }); this.tone(b, 'sine', 1760, t + 0.045, 0.04, 0.22 * v, { s: 0.2, d: 0.08 }); break;
      case 'rib': this.seq(b, 'mallet', 'E5 A5 C#6', 0.06, 0.3 * v, t); break;
      case 'funny': this.duck(1.2); this.seq(b, 'mallet', 'D5 F#5 A5 D6 . A5 D6 - - -', 0.075, 0.42 * v, t); this.seq(b, 'brass', 'D4 - - - F#4 - A4 - - -', 0.075, 0.25 * v, t); break;
      case 'memo': this.seq(b, 'pluck', 'A4 C5 E5 A5', 0.08, 0.4 * v, t); break;
      case 'acquire': this.duck(2.2); this.seq(b, 'brass', 'D4 F4 A4 D5 - - F5 - A5 - - - - -', 0.085, 0.4 * v, t); this.seq(b, 'mallet', 'D5 F5 A5 D6 . A5 D6 F6 A6 - - -', 0.085, 0.35 * v, t); this.seq(b, 'bass', 'D2 - - - - - A2 - D3 - - - - -', 0.085, 0.4 * v, t); break;
      case 'complete': this.duck(4); this.seq(b, 'brass', 'D4 - F#4 - A4 - D5 - - - F#5 - A5 - - - D6 - - - - - - -', 0.11, 0.45 * v, t); this.seq(b, 'bass', 'D2 - - - A2 - - - D2 - - - A2 - - - D2 - - - - - - -', 0.11, 0.45 * v, t); this.seq(b, 'mallet', '. . A5 . D6 . F#6 . A6 . D6 . F#6 . A6 . D7 - - -', 0.11, 0.3 * v, t); break;
      case 'checkpoint': this.seq(b, 'mallet', 'A5 . E6 - -', 0.09, 0.4 * v, t); break;
      case 'hurt': this.tone(b, 'sawtooth', 320, t, 0.16, 0.34 * v, { f2: 110, lp: 1600 }); this.tone(b, 'square', 338, t, 0.12, 0.2 * v, { f2: 120, lp: 1400 }); this.rattle(b, t, 5, 0.3 * v, 1900); break;
      case 'death': this.duck(1.6); this.seq(b, 'mallet', 'D5 A4 F4 D4 A3 F3 D3', 0.07, 0.45 * v, t); this.rattle(b, t, 10, 0.3 * v, 1800, 0.05); break;
      case 'fall': this.tone(b, 'triangle', 700, t, 0.5, 0.3 * v, { f2: 90 }); break;
      case 'gate_open': case 'gate_close': this.nz(b, t, 0.5, 0.35 * v, 'lowpass', 300, 0.7, 120); this.tone(b, 'square', 70, t, 0.4, 0.16 * v, { lp: 400 }); this.tone(b, 'square', 620, t + 0.42, 0.02, 0.2 * v, { s: 0.1, d: 0.06 }); break;
      case 'gong': for (const [m, k, d] of [[1, 0.5, 2.2], [2.76, 0.25, 1.6], [5.4, 0.14, 1.0], [8.93, 0.08, 0.6]]) this.tone(b, 'sine', 196 * m, t, 0.02, k * v, { a: 0.003, s: 0.0001, d, r: 0.05 }); break;
      case 'smash': this.nz(b, t, 0.3, 0.6 * v, 'lowpass', 2200, 0.7, 300); this.tone(b, 'sine', 110, t, 0.08, 0.4 * v, { f2: 50 }); break;
      case 'slash': this.nz(b, t, 0.2, 0.45 * v, 'highpass', 1800, 0.7); this.nz(b, t + 0.03, 0.25, 0.3 * v, 'bandpass', 900, 1.5); break;
      case 'plate_down': this.tone(b, 'square', 200, t, 0.04, 0.25 * v, { lp: 900 }); this.tone(b, 'triangle', 660, t + 0.05, 0.05, 0.25 * v); break;
      case 'plate_up': this.tone(b, 'triangle', 500, t, 0.05, 0.2 * v, { f2: 300 }); break;
      case 'scrape': this.nz(b, t, 0.16, 0.3 * v, 'bandpass', 420, 2.5); break;
      case 'heel_drop': this.nz(b,t,.15,.22*v,'highpass',1100,.6); this.rattle(b,t,2,.15*v,1240,.03); break;
      case 'slam': this.tone(b,'sine',105,t,.28,.52*v,{ f2: 36 }); this.nz(b,t,.16,.32*v,'lowpass',950,.7); break;
      case 'heel_land': this.tone(b,'triangle',150,t,.16,.42*v,{ f2: 58 }); this.rattle(b,t+.025,3,.17*v,900,.027); break;
      case 'bone_bowl': this.rattle(b,t,5,.23*v,1450,.035); this.tone(b,'triangle',240,t,.16,.20*v,{ f2: 88 }); break;
      case 'ac_backhand': this.nz(b,t,.12,.3*v,'bandpass',1100,.7); this.rattle(b,t,2,.12*v,1500,.025); break;
      case 'ac_grab': this.rattle(b,t,3,.22*v,1900,.028); break;
      case 'ac_haul': this.nz(b,t,.16,.16*v,'bandpass',520,3,340); this.tone(b,'triangle',105,t,.12,.11*v,{f2:85,lp:650}); break;
      case 'lever': this.tone(b, 'square', 240, t, 0.03, 0.3 * v, { lp: 1200 }); this.tone(b, 'square', 150, t + 0.09, 0.05, 0.3 * v, { lp: 1000 }); break;
      case 'latch': this.tone(b, 'sine', 990, t, 0.04, 0.3 * v, { f2: 1480, s: 0.3, d: 0.1 }); break;
      case 'unlock': this.seq(b, 'mallet', 'E5 G#5 B5 E6 - -', 0.07, 0.4 * v, t); break;
      case 'fit_spare_rib': case 'fit_lumbar': case 'fit_sword': case 'fit_legs': case 'fit_arms':
      case 'fit_wing': case 'fit_kissmark': case 'fit_skull':
      case 'root_seat': {
        const source = ctx.createBufferSource();
        source.buffer = id === 'root_seat' ? (this.rootSeat ??= makeRootSeat(ctx)) : makeBoneFoley(ctx, id);
        const trim = ctx.createGain(); trim.gain.value = v;
        source.connect(trim); trim.connect(b);
        this.watchTransient(source, b, t + source.buffer.duration);
        source.start(t);
        break;
      }
      case 'heart': this.tone(b, 'sine', 300, t, 0.3, 0.4 * v, { f2: 620, a: 0.02, s: 0.6 }); this.tone(b, 'triangle', 600, t + 0.05, 0.26, 0.2 * v, { f2: 1240, a: 0.03 }); this.nz(b, t, 0.4, 0.2 * v, 'bandpass', 800, 0.6, 2400); break;
      case 'pop': this.tone(b, 'sine', 900, t, 0.04, 0.3 * v, { f2: 300 }); break;
      case 'boing': this.tone(b, 'sine', 200, t, 0.3, 0.4 * v, { f2: 700 }); break;
      case 'steam': this.nz(b, t, 1.1, 0.4 * v, 'highpass', 3000, 0.5, 5200, 0.06); break;
      case 'zap': this.tone(b, 'sawtooth', 1500, t, 0.3, 0.3 * v, { f2: 90, lp: 4000 }); this.nz(b, t, 0.3, 0.35 * v, 'highpass', 2800, 0.5); break;
      case 'spark': this.nz(b, t, 0.14, 0.45 * v, 'highpass', 2500, 0.7); this.tone(b, 'square', 880, t, 0.05, 0.16 * v, { f2: 220 }); break;
      case 'crash': this.nz(b, t, 0.4, 0.7 * v, 'lowpass', 1500, 0.7, 200); this.tone(b, 'sine', 90, t, 0.12, 0.5 * v, { f2: 40 }); break;
      case 'stomp': this.tone(b, 'sine', 100, t, 0.2, 0.7 * v, { f2: 35, a: 0.002 }); this.nz(b, t, 0.35, 0.4 * v, 'lowpass', 500, 0.7, 120); break;
      case 'pulse': this.tone(b, 'sawtooth', 220, t, 0.4, 0.3 * v, { f2: 880, lp: 2400 }); this.nz(b, t, 0.4, 0.3 * v, 'bandpass', 600, 0.7, 2600); break;
      case 'charge': this.tone(b, 'sawtooth', 90, t, 0.5, 0.3 * v, { f2: 190, lp: 900 }); this.nz(b, t, 0.5, 0.25 * v, 'lowpass', 400, 0.7); break;
      case 'tele_charge': for (let i = 0; i < 3; i++) this.tone(b, 'square', 220, t + i * 0.16, 0.09, 0.3 * v, { lp: 1400 }); break;
      case 'tele_stomp': this.tone(b, 'sawtooth', 110, t, 0.7, 0.3 * v, { f2: 330, lp: 1500, a: 0.1 }); break;
      case 'tele_sweep': this.tone(b, 'triangle', 500, t, 0.4, 0.3 * v, { f2: 1000, a: 0.05 }); this.tone(b, 'triangle', 630, t, 0.4, 0.2 * v, { f2: 1260, a: 0.05 }); break;
      case 'tele_kiss': this.seq(b, 'mallet', 'E6 . G#6 . B6', 0.06, 0.3 * v, t); break;
      case 'tele_spark': for (let i = 0; i < 4; i++) this.tone(b, 'square', 1200 + i * 150, t + i * 0.07, 0.03, 0.18 * v); break;
      case 'sonar': for (let i = 0; i < 3; i++) this.tone(b, 'sine', 1760, t + i * 0.22, 0.05, 0.3 * v, { s: 0.2, d: 0.14 }); break;
      case 'swoop': this.nz(b, t, 0.5, 0.5 * v, 'bandpass', 2200, 1, 400); this.tone(b, 'sawtooth', 700, t, 0.45, 0.2 * v, { f2: 160, lp: 2400 }); break;
      case 'sweep': this.nz(b, t, 0.3, 0.55 * v, 'bandpass', 600, 0.8, 3000); break;
      case 'kiss': this.tone(b, 'sine', 700, t, 0.05, 0.3 * v, { f2: 1500 }); this.tone(b, 'sine', 1400, t + 0.07, 0.04, 0.25 * v, { f2: 900 }); break;
      case 'blink': this.tone(b, 'sine', 1600, t, 0.2, 0.25 * v, { f2: 200 }); this.nz(b, t, 0.2, 0.2 * v, 'highpass', 4000); break;
      case 'vuln': this.seq(b, 'mallet', 'A6 F6 D6 A5', 0.05, 0.28 * v, t); break;
      case 'boss_hit': this.duck(0.5); this.nz(b, t, 0.2, 0.7 * v, 'lowpass', 2600, 0.7, 400); this.tone(b, 'square', 220, t, 0.18, 0.4 * v, { f2: 660, lp: 2400 }); this.tone(b, 'sine', 90, t, 0.12, 0.5 * v, { f2: 45 }); break;
      case 'clang': this.tone(b, 'square', 1250, t, 0.02, 0.25 * v, { s: 0.2, d: 0.12 }); this.tone(b, 'square', 1870, t, 0.02, 0.16 * v, { s: 0.2, d: 0.1 }); break;
      case 'boss_start': this.duck(1.2); this.seq(b, 'brass', 'D3 - D3 - G#3 - - -', 0.1, 0.4 * v, t); this.tone(b, 'sine', 70, t, 0.6, 0.5 * v, { f2: 40 }); break;
      case 'boss_down': this.duck(2.5); this.seq(b, 'brass', 'A4 - D5 - F#5 - A5 - - - - -', 0.1, 0.42 * v, t); this.seq(b, 'bass', 'D2 - - - D2 - - - D2 - - -', 0.1, 0.4 * v, t); break;
      case 'enemy_tele': this.rattle(b, t, 5, 0.3 * v, 3200, 0.05); break;
      case 'enemy_lunge': this.tone(b, 'square', 500, t, 0.1, 0.2 * v, { f2: 900, lp: 2600 }); break;
      case 'enemy_die': this.rattle(b, t, 6, 0.35 * v, 2600, 0.02); this.tone(b, 'triangle', 700, t, 0.12, 0.25 * v, { f2: 200 }); break;
      case 'whistle': this.tone(b, 'square', 587, t, 0.55, 0.2 * v, { a: 0.05, lp: 2200, vib: 12 }); this.tone(b, 'square', 740, t, 0.55, 0.18 * v, { a: 0.05, lp: 2200, vib: 12 }); this.nz(b, t, 0.55, 0.12 * v, 'highpass', 3500, 0.5, 3500, 0.05); break;
      case 'clack': this.tone(b, 'square', 180, t, 0.015, 0.2 * v, { lp: 1200, s: 0.2, d: 0.03 }); this.nz(b, t, 0.04, 0.2 * v, 'bandpass', 1400, 2); break;
      case 'switch': this.tone(b, 'square', 400, t, 0.03, 0.3 * v, { lp: 1600 }); this.tone(b, 'square', 620, t + 0.06, 0.04, 0.3 * v, { lp: 2000 }); break;
      case 'whoosh': this.nz(b, t, 0.25, 0.3 * v, 'bandpass', 800, 0.8, 2400); break;
      case 'arrive': this.seq(b, 'mallet', 'A5 F#5 D5 - -', 0.11, 0.35 * v, t); this.nz(b, t, 0.6, 0.25 * v, 'highpass', 3000, 0.5, 5000, 0.05); break;
      case 'ui_tick': this.tone(b, 'square', 660, t, 0.02, 0.14 * v, { lp: 2400, s: 0.2, d: 0.03 }); break;
      case 'ui_ok': this.tone(b, 'triangle', 660, t, 0.04, 0.2 * v); this.tone(b, 'triangle', 990, t + 0.05, 0.06, 0.2 * v); break;
      case 'ui_back': this.tone(b, 'triangle', 500, t, 0.04, 0.2 * v); this.tone(b, 'triangle', 330, t + 0.05, 0.06, 0.2 * v); break;
    }
  }

  /** Per-character speech blips (Rare-style gibberish, synthesised). */
  chirp(who: string) {
    const ctx = this.ctx; if (!ctx || !this.running || this.vol.voice === 0) return;
    const t = ctx.currentTime + 0.003;
    if (who === 'You') { this.rattle(this.voiceBus, t, 2, 0.3, 2400 + this.rnd() * 1200, 0.025); return; }
    const vdef = VOICES[who];
    if (!vdef) { this.tone(this.voiceBus, 'triangle', 500 + this.rnd() * 120, t, 0.02, 0.1, { s: 0.2, d: 0.03 }); return; }
    const f = vdef.f + (this.rnd() - 0.5) * vdef.spread;
    this.tone(this.voiceBus, vdef.type, f, t, vdef.dur, 0.2, { f2: Math.max(40, f + vdef.glide), lp: 2600, a: 0.004, r: 0.02 });
  }

  // Roll phase already includes collision resolution. On a pause, transition
  // or lost frame, begin from the next point of contact without catching up.
  private rollSound(t: number, phase: number | undefined, bones?: ReadonlySet<string>) {
    const last = this.rollBeat;
    const now = phase === undefined ? null : Math.floor(phase / Math.PI + .5);
    this.rollBeat = now;
    if (now === null || last === null || now !== last + 1) return;

    const ribs = now % 2 !== 0;
    const braced = bones?.has('lumbar');
    const f = ribs ? (braced ? 589 : 497) : (bones?.has('legs') ? 265 : 364);
    const release = braced ? .013 : .033;
    this.tone(this.sfxBus, 'triangle', f, t, .017, ribs ? .055 : .046,
      { f2: f * .72, a: .002, d: .012, s: .2, r: release });
    // The loose end of the spine lags behind the ribcage. Once seated it
    // closes up against the same beat. A bundled leg damps the lower knock.
    if (!ribs && bones?.has('sword')) {
      this.tone(this.sfxBus, 'sine', 1194, t + .009, .013, .018,
        { a: .002, d: .027, s: .08, r: .019 });
    } else {
      this.nz(this.sfxBus, t + (braced ? .006 : .024), .035, .056, 'bandpass', f * 3.8, 2);
    }
  }

  /** Continuous sounds driven by state each frame. */
  loops(dt: number, s: {
    charging: boolean; charge: number; gliding: boolean; rail: boolean; railSpeed: number;
    rolling?: number; bones?: ReadonlySet<string>;
  }) {
    const ctx = this.ctx; if (!ctx || !this.running) return;
    const t = ctx.currentTime;
    const effectsOn = this.vol.sfx > 0;
    this.rollSound(t, effectsOn ? s.rolling : undefined, s.bones);
    if (s.charging && effectsOn) { this.revPhase += dt * (9 + 30 * s.charge); if (this.revPhase > 1) { this.revPhase = 0; this.nz(this.sfxBus, t, 0.03, 0.22, 'bandpass', 1500 + 1500 * s.charge, 5); } }
    else this.revPhase = 0;
    const mkLoop = (kind: BiquadFilterType, f: number, bus: AudioNode): GainFade => {
      const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = kind; fl.frequency.value = f; fl.Q.value = 0.6;
      const fade = new GainFade(ctx.createGain(), 0); src.connect(fl); fl.connect(fade.node); fade.node.connect(bus); src.start();
      return fade;
    };
    if (!this.glideGain) this.glideGain = mkLoop('bandpass', 900, this.sfxBus);
    if (!this.railGain) this.railGain = mkLoop('lowpass', 260, this.railBus.node);
    this.glideGain.to(s.gliding && effectsOn ? 0.14 : 0, t, 0.08);
    this.railActive = s.rail && effectsOn;
    this.railBus.to(this.railActive ? 1 : 0, t, 0.08);
    this.railGain.to(this.railActive ? 0.22 * Math.max(0, Math.min(1, s.railSpeed / 8)) : 0, t, 0.1);
    if (this.railActive && s.railSpeed > 0.5) {
      this.clackPhase += dt * s.railSpeed / 2.2;
      if (this.clackPhase > 1) { this.clackPhase = 0; this.railClack(t, 0.7); this.nextClack = t + 0.09; }
    } else { this.clackPhase = 0; this.nextClack = null; }
  }
  private railClack(t: number, v: number) {
    this.tone(this.railBus.node, 'square', 180, t, 0.015, 0.2 * v, { lp: 1200, s: 0.2, d: 0.03 });
    this.nz(this.railBus.node, t, 0.04, 0.2 * v, 'bandpass', 1400, 2);
  }
}
