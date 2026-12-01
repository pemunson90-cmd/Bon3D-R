import { Region } from './regions';

interface Layer {
  region: Region; bus: GainNode; wind: GainNode; sources: Set<AudioScheduledSourceNode>;
  nodes: Set<AudioNode>; next: number; phrase: number; retireAt: number;
}

/** Own bus and sources only. Uses the host's unlocked context, never suspends or closes it. */
export class AtmosphereSound {
  private ctx: AudioContext | null = null;
  private output: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private current: Layer | null = null;
  private retiring: Layer | null = null;
  private phrases = new Map<string, number>();
  private scheduled = 0;

  get status() {
    return { region: this.current?.region.id ?? null, layers: Number(!!this.current) + Number(!!this.retiring),
      sources: (this.current?.sources.size ?? 0) + (this.retiring?.sources.size ?? 0),
      phrases: this.scheduled, gain: this.output?.gain.value ?? 0 };
  }

  update(ctx: AudioContext | null, region: Region | null, level: number) {
    if (ctx !== this.ctx) { this.silence(); this.noise = null; this.ctx = ctx; }
    if (!ctx || ctx.state !== 'running' || !region || !Number.isFinite(level) || level <= 0) { this.silence(); return; }
    const t = ctx.currentTime;
    if (!this.output) {
      this.output = ctx.createGain(); this.output.gain.value = 0;
      this.output.connect(ctx.destination);
    }
    this.output.gain.setTargetAtTime(Math.min(1, level) * 0.48, t, 0.04);
    if (this.retiring && t >= this.retiring.retireAt) { this.drop(this.retiring); this.retiring = null; }
    if (this.current?.region !== region) {
      if (this.retiring) this.drop(this.retiring);
      this.retiring = this.current;
      if (this.retiring) {
        this.retiring.bus.gain.cancelScheduledValues(t);
        this.retiring.bus.gain.setValueAtTime(this.retiring.bus.gain.value, t);
        this.retiring.bus.gain.linearRampToValueAtTime(0, t + 0.55);
        this.retiring.retireAt = t + 0.6;
      }
      this.current = this.start(region, t);
    }
    const layer = this.current;
    layer.wind.gain.setTargetAtTime(region.windGain * (0.82 + 0.18 * Math.sin(t * 0.6)), t, 0.12);
    // No timer, lookahead queue or catch-up loop. Re-entry always waits for a fresh phrase.
    if (t >= layer.next) {
      this.phrase(layer, t + 0.02);
      layer.next = t + region.interval;
    }
  }

  private start(region: Region, t: number): Layer {
    const ctx = this.ctx!;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const d = this.noise.getChannelData(0); let seed = 0x4b34;
      for (let i = 0; i < d.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; d[i] = seed / 2147483648 - 1; }
    }
    const bus = ctx.createGain(); bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(1, t + 0.8); bus.connect(this.output!);
    const wind = ctx.createGain(); wind.gain.value = 0;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = region.wind; filter.Q.value = 0.5;
    src.connect(filter); filter.connect(wind); wind.connect(bus); src.start(t);
    return { region, bus, wind, sources: new Set([src]), nodes: new Set([src, filter, wind, bus]),
      next: t + 1.5, phrase: this.phrases.get(region.id) ?? 0, retireAt: 0 };
  }

  private phrase(layer: Layer, t: number) {
    const ctx = this.ctx!, r = layer.region;
    // Original sparse environmental calls, unrelated to success, attack or warning sounds.
    const offset = layer.phrase++ % r.notes.length;
    this.phrases.set(r.id, layer.phrase); this.scheduled++;
    for (let i = 0; i < r.notes.length; i++) {
      const f = r.notes[(i + offset) % r.notes.length], at = t + i * (r.id === 'starter' ? 0.27 : 0.43);
      const partials = r.id === 'deeper' ? [1, 2.73] : [1];
      for (const [n, harmonic] of partials.entries()) {
        const osc = ctx.createOscillator(), envelope = ctx.createGain(), pan = ctx.createStereoPanner();
        osc.type = r.id === 'starter' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f * harmonic, at);
        if (r.id === 'starter') osc.frequency.linearRampToValueAtTime(f * 0.96, at + r.decay);
        const amp = (r.id === 'starter' ? 0.037 : r.id === 'bowl' ? 0.065 : 0.033) / (n + 1);
        envelope.gain.setValueAtTime(0, at);
        envelope.gain.linearRampToValueAtTime(amp, at + 0.025);
        envelope.gain.exponentialRampToValueAtTime(0.00001, at + r.decay);
        envelope.gain.linearRampToValueAtTime(0, at + r.decay + 0.04);
        pan.pan.value = (i % 2 ? 1 : -1) * 0.35;
        osc.connect(envelope); envelope.connect(pan); pan.connect(layer.bus);
        layer.sources.add(osc); [osc, envelope, pan].forEach(node => layer.nodes.add(node));
        osc.onended = () => {
          layer.sources.delete(osc);
          for (const node of [osc, envelope, pan]) { node.disconnect(); layer.nodes.delete(node); }
        };
        osc.start(at); osc.stop(at + r.decay + 0.05);
      }
    }
  }

  private drop(layer: Layer) {
    for (const src of layer.sources) { src.onended = null; try { src.stop(); } catch { /* already stopped */ } }
    for (const node of layer.nodes) node.disconnect();
    layer.sources.clear(); layer.nodes.clear();
  }

  /** Immediate mute, including scheduled notes and tails. Safe before unlock and on repeated hides. */
  silence() {
    if (this.output && this.ctx) {
      this.output.gain.cancelScheduledValues(this.ctx.currentTime);
      this.output.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    if (this.current) this.drop(this.current);
    if (this.retiring) this.drop(this.retiring);
    this.current = this.retiring = null;
    this.output?.disconnect(); this.output = null;
  }
  dispose() { this.silence(); this.ctx = null; this.noise = null; this.phrases.clear(); }
}
