// Original score-lab audition voices. No dependency on the game audio runtime.
export const VOICES = Object.freeze(['reed', 'bell', 'pluck', 'pad', 'bass', 'kick', 'tick']);
const TAU = Math.PI * 2;
const VOICE_SETTINGS = {
  reed: { attack: 0.014, release: 0.11, level: 0.15 },
  bell: { attack: 0.003, release: 0.2, level: 0.17 },
  pluck: { attack: 0.003, release: 0.13, level: 0.16 },
  pad: { attack: 0.1, release: 0.28, level: 0.075 },
  bass: { attack: 0.009, release: 0.1, level: 0.17 },
  kick: { attack: 0.002, release: 0.08, level: 0.15 },
  tick: { attack: 0.002, release: 0.035, level: 0.07 },
};
const bounded = (n, lo, hi, fallback) => Number.isFinite(Number(n)) ? Math.min(hi, Math.max(lo, Number(n))) : fallback;
const layerLevel = layer => layer === 'harmony' ? 0.7 : layer === 'answer' ? 0.8 : 1;

function cleanEvent(event) {
  return {
    ...event,
    beat: bounded(event.beat, 0, 100000, 0),
    duration: bounded(event.duration, 0.025, 32, 0.5),
    midi: bounded(event.midi, 12, 108, 60),
    velocity: bounded(event.velocity, 0, 1, 0.7),
    voice: VOICES.includes(event.voice) ? event.voice : 'bell',
  };
}

// The exact generator is shared by live playback and exported PCM.
export function voiceSamples(voice, midi, duration, sampleRate = 22050) {
  const id = VOICES.includes(voice) ? voice : 'bell';
  const settings = VOICE_SETTINGS[id];
  const hold = bounded(duration, 0.01, 20, 0.3);
  const rate = bounded(sampleRate, 8000, 96000, 22050);
  const frequency = 440 * 2 ** ((bounded(midi, 12, 108, 60) - 69) / 12);
  const total = hold + settings.release;
  const out = new Float32Array(Math.ceil(total * rate));
  let noise = (Math.round(midi * 4099) ^ 0x51ca37) >>> 0;
  let lastNoise = 0;
  const harmonic = (multiple, t, offset = 0) => frequency * multiple < rate * 0.45 ? Math.sin(TAU * frequency * multiple * t + offset) : 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const phase = TAU * frequency * t;
    const attack = Math.min(1, t / settings.attack);
    const release = t <= hold ? 1 : Math.max(0, 1 - (t - hold) / settings.release) ** 2;
    let wave;
    switch (id) {
      case 'reed':
        wave = (Math.sin(phase + 0.012 * Math.sin(TAU * 4.3 * t)) + harmonic(3, t) * 0.22 + harmonic(5, t) * 0.07) / 1.29;
        break;
      case 'bell':
        wave = (harmonic(1, t) + harmonic(2, t) * 0.32 * Math.exp(-6 * t) + harmonic(4, t) * 0.12 * Math.exp(-12 * t)) * Math.exp(-2.5 * t) / 1.44;
        break;
      case 'pluck':
        wave = (harmonic(1, t) + harmonic(2, t) * 0.24 + harmonic(3, t) * 0.12) * Math.exp(-4.8 * t) / 1.36;
        break;
      case 'pad':
        wave = (harmonic(1, t) + harmonic(2, t) * 0.18 + harmonic(3, t) * 0.05) / 1.23;
        break;
      case 'bass':
        wave = (harmonic(1, t) - harmonic(3, t) * 0.11 + harmonic(5, t) * 0.04) / 1.15;
        break;
      case 'kick': {
        const kickPhase = TAU * (42 * t + 98 * (1 - Math.exp(-26 * t)) / 26);
        wave = Math.sin(kickPhase) * Math.exp(-15 * t);
        break;
      }
      case 'tick': {
        noise ^= noise << 13; noise ^= noise >>> 17; noise ^= noise << 5;
        const nextNoise = (noise >>> 0) / 2147483648 - 1;
        wave = (nextNoise - lastNoise) * 0.35 * Math.exp(-55 * t) + Math.sin(TAU * 1600 * t) * 0.2 * Math.exp(-70 * t);
        lastNoise = nextNoise;
        break;
      }
    }
    out[i] = wave * attack * release * settings.level;
  }
  return out;
}

export class Synth {
  constructor({ onStatus = () => {} } = {}) {
    this.context = null;
    this.master = null;
    this.volume = 0.65;
    this.active = new Set();
    this.onStatus = onStatus;
    this.error = '';
  }

  get state() { return this.context?.state ?? (globalThis.AudioContext || globalThis.webkitAudioContext ? 'locked' : 'unavailable'); }
  get now() { return this.context?.currentTime ?? 0; }

  async unlock() {
    try {
      if (!this.context || this.context.state === 'closed') {
        const AudioContextType = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContextType) { this.error = 'Web Audio is unavailable in this browser.'; this.onStatus(this.state); return false; }
        this.context = new AudioContextType({ latencyHint: 'interactive' });
        this.master = this.context.createGain();
        this.master.gain.value = this.volume;
        this.master.connect(this.context.destination);
        this.context.onstatechange = () => this.onStatus(this.state);
      }
      if (this.context.state !== 'running') await this.context.resume();
      this.error = this.context.state === 'running' ? '' : 'Audio remains suspended. Press Play to try again.';
      this.onStatus(this.state);
      return this.context.state === 'running';
    } catch (error) {
      this.error = `Audio could not start: ${error.message}`;
      this.onStatus(this.state);
      return false;
    }
  }

  setVolume(value) {
    this.volume = bounded(value, 0, 1, 0.65);
    if (this.master && this.context.state !== 'closed') {
      const at = this.now;
      this.master.gain.cancelScheduledValues(at);
      this.master.gain.setTargetAtTime(this.volume, at, 0.012);
    }
  }

  schedule(events, startSeconds, secondsPerBeat, { layers } = {}) {
    if (this.state !== 'running') return 0;
    const allowed = layers ? new Set(layers) : null;
    const spb = bounded(secondsPerBeat, 0.2, 2, 60 / 104);
    let count = 0;
    for (const source of events) {
      if (allowed && !allowed.has(source.layer)) continue;
      const event = cleanEvent(source);
      if (!event.velocity || this.active.size >= 256) continue;
      const at = Math.max(this.now, Number(startSeconds) + event.beat * spb);
      if (!Number.isFinite(at)) continue;
      const samples = voiceSamples(event.voice, event.midi, event.duration * spb, this.context.sampleRate);
      const buffer = this.context.createBuffer(1, samples.length, this.context.sampleRate);
      buffer.copyToChannel(samples, 0);
      const player = this.context.createBufferSource();
      const gain = this.context.createGain();
      player.buffer = buffer;
      gain.gain.value = event.velocity * layerLevel(event.layer);
      player.connect(gain); gain.connect(this.master);
      const record = { player, gain, stopped: false };
      this.active.add(record);
      player.onended = () => { player.disconnect(); gain.disconnect(); this.active.delete(record); };
      player.start(at);
      count++;
    }
    return count;
  }

  audition(midi, voice = 'bell', durationSeconds = 0.35) {
    return this.schedule([{ beat: 0, duration: durationSeconds, midi, voice, velocity: 0.8, layer: 'lead' }], this.now + 0.005, 1);
  }

  stop() {
    if (!this.context || this.context.state === 'closed') { this.active.clear(); return; }
    const at = this.now;
    for (const record of this.active) {
      if (record.stopped) continue;
      record.stopped = true;
      record.gain.gain.cancelScheduledValues(at);
      record.gain.gain.setValueAtTime(record.gain.gain.value, at);
      record.gain.gain.linearRampToValueAtTime(0, at + 0.012);
      try { record.player.stop(at + 0.015); } catch { /* A naturally ended note has already disconnected. */ }
    }
    this.active.clear();
  }

  async dispose() {
    this.stop();
    if (this.context && this.context.state !== 'closed') await this.context.close();
    this.master?.disconnect();
    this.onStatus(this.state);
  }
}

export function renderWav(events, { bpm = 104, sampleRate = 22050, tailSeconds = 0.6, maxSeconds = 180, volume = 0.65, layers } = {}) {
  if (!Array.isArray(events) || events.length > 100000) throw new Error('Expected a finite score containing at most 100000 events.');
  const rate = Math.round(bounded(sampleRate, 8000, 48000, 22050));
  const spb = 60 / bounded(bpm, 40, 240, 104);
  const tail = bounded(tailSeconds, 0.3, 3, 0.6);
  const limit = bounded(maxSeconds, 1, 600, 180);
  const allowed = layers ? new Set(layers) : null;
  const notes = events.filter(event => !allowed || allowed.has(event.layer)).map(cleanEvent);
  let duration = tail;
  for (const event of notes) duration = Math.max(duration, (event.beat + event.duration) * spb + tail);
  if (duration > limit) throw new Error(`The ${duration.toFixed(1)} second score exceeds the ${limit} second render limit.`);
  const pcm = new Float32Array(Math.ceil(duration * rate));
  for (const event of notes) {
    const samples = voiceSamples(event.voice, event.midi, event.duration * spb, rate);
    const start = Math.round(event.beat * spb * rate);
    const amplitude = event.velocity * layerLevel(event.layer) * bounded(volume, 0, 1, 0.65);
    for (let i = 0; i < samples.length && start + i < pcm.length; i++) pcm[start + i] += samples[i] * amplitude;
  }
  const bytes = new Uint8Array(44 + pcm.length * 2);
  const view = new DataView(bytes.buffer);
  const tag = (at, value) => { for (let i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i); };
  tag(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); tag(8, 'WAVE'); tag(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  tag(36, 'data'); view.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const value = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(44 + i * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true);
  }
  return bytes;
}
