// Original oscillator/noise score for this local prototype. No recordings or network assets.
const ROOT_NOTES = [50, null, 57, 60, 62, null, 57, null, 53, null, 60, 65, 62, null, 60, null];
const CROWN_NOTES = [62, 69, null, 72, 74, 69, null, 65, 67, null, 72, 77, 74, 72, 69, null];
const GROVE_NOTES = [62, null, 65, 69, null, 74, 72, null, 60, null, 65, 67, null, 69, 62, null];
const hz = midi => 440 * 2 ** ((midi - 69) / 12);

export class ForestAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.music = null;
    this.windGain = null;
    this.windFilter = null;
    this.wantAudio = false;
    this.supported = typeof globalThis.AudioContext === 'function' || typeof globalThis.webkitAudioContext === 'function';
    this.nextBeat = 0;
    this.beat = 0;
    this.crown = false;
    this.grove = false;
    this.lastEvent = new Map();
  }

  get enabled() { return this.wantAudio && this.context?.state === 'running'; }

  // Call from the actual start/audio button gesture. Browsers may decline resume.
  async start() {
    this.wantAudio = true;
    if (!this.supported) { this.wantAudio = false; return false; }
    try {
      if (!this.context) this.setup();
      await this.context.resume();
      if (!this.wantAudio) return false;
      this.master.gain.setTargetAtTime(0.42, this.context.currentTime, 0.08);
      this.nextBeat = Math.max(this.nextBeat, this.context.currentTime + 0.08);
      return this.enabled;
    } catch {
      this.wantAudio = false;
      return false;
    }
  }

  toggle() {
    if (this.wantAudio) {
      this.wantAudio = false;
      if (this.master) this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.035);
      return false;
    }
    // start performs setup synchronously before awaiting resume, preserving the gesture.
    void this.start();
    return this.wantAudio;
  }

  setup() {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    this.context = new AudioContext();
    const c = this.context;
    this.master = c.createGain();
    this.master.gain.value = 0;
    this.master.connect(c.destination);
    this.music = c.createGain();
    this.music.gain.value = 0.42;
    this.music.connect(this.master);
    this.windGain = c.createGain();
    this.windGain.gain.value = 0.018;
    this.windFilter = c.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 430;
    this.windFilter.Q.value = 0.45;
    const noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const samples = noise.getChannelData(0);
    let seed = 0x6d6f7373;
    let brown = 0;
    for (let i = 0; i < samples.length; i++) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const white = ((seed >>> 0) / 4294967296) * 2 - 1;
      brown = (brown + 0.025 * white) / 1.025;
      samples[i] = brown * 4;
    }
    this.windSource = c.createBufferSource();
    this.windSource.buffer = noise;
    this.windSource.loop = true;
    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.windSource.start();
    this.nextBeat = c.currentTime + 0.15;
  }

  tone(midi, when, duration = 0.8, volume = 0.09, type = 'sine', bend = 0) {
    if (!this.context || !this.master) return;
    const c = this.context;
    const oscillator = c.createOscillator();
    const gain = c.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz(midi), when);
    if (bend) oscillator.frequency.exponentialRampToValueAtTime(hz(midi + bend), when + duration);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), when + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(gain);
    gain.connect(this.music);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.025);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  update(state, dt) {
    if (!this.enabled) return;
    const c = this.context;
    const time = c.currentTime;
    this.crown = Number(state?.player?.y ?? 0) > 8;
    this.grove = !!(state?.grove?.dialogue || state?.grove?.active);
    const gust = 0.5 + Math.sin((state?.time ?? time) * 0.37) * 0.5;
    this.windGain.gain.setTargetAtTime((this.crown ? 0.032 : 0.014) + gust * 0.012, time, 0.4);
    this.windFilter.frequency.setTargetAtTime(this.crown ? 780 : 330, time, 0.7);
    // Do not replay a backlog after a suspended tab or device interruption.
    if (this.nextBeat < time - 0.5) this.nextBeat = time + 0.05;
    while (this.nextBeat < time + 0.12) {
      const notes = this.grove ? GROVE_NOTES : this.crown ? CROWN_NOTES : ROOT_NOTES;
      const note = notes[this.beat % notes.length];
      if (note !== null) {
        this.tone(note, this.nextBeat, 1.1, this.crown ? 0.09 : 0.08, 'sine');
        this.tone(note + 12, this.nextBeat + 0.012, 0.3, 0.013, 'triangle');
      }
      if (this.beat % 8 === 0) this.tone(this.beat % 16 === 0 ? 38 : 41, this.nextBeat, 2.9, 0.07, 'sine');
      this.beat++;
      this.nextBeat += this.grove ? 0.52 : this.crown ? 0.48 : 0.56;
    }
  }

  event(rawName) {
    if (!this.enabled) return;
    const name = String(typeof rawName === 'object' ? rawName?.type ?? rawName?.name ?? '' : rawName).toLowerCase();
    const time = this.context.currentTime;
    if (time - (this.lastEvent.get(name) ?? -100) < 0.16) return;
    this.lastEvent.set(name, time);
    if (/grove-bounce|^bounce$/.test(name)) {
      this.tone(45, time, 0.23, 0.13, 'triangle', 19);
      this.tone(69, time + 0.035, 0.38, 0.09, 'sine', 12);
    } else if (/grove-ring|^ring$/.test(name)) {
      this.tone(81, time, 0.6, 0.12);
      this.tone(93, time + 0.02, 0.34, 0.025);
    } else if (/grove-fail|challenge-fail/.test(name)) {
      [69, 65, 62].forEach((n, i) => this.tone(n, time + i * 0.09, 0.4, 0.075));
    } else if (/grove-accept|grove-start|challenge-start/.test(name)) {
      [62, 69, 74].forEach((n, i) => this.tone(n, time + i * 0.08, 0.5, 0.08, 'triangle'));
    } else if (/grove-complete|echo|reunion/.test(name)) {
      [50, 62, 65, 69, 74].forEach((n, i) => this.tone(n, time + i * 0.14, 1.5, 0.1));
    } else if (/grove-choice|choice-bridge|choice-memorial/.test(name)) {
      [50, 57, 62, 69].forEach((n, i) => this.tone(n, time + i * 0.12, 1.6, 0.09));
    } else if (/complete|return|home|reward|collect|seed/.test(name)) {
      [62, 65, 69, 74, 77].forEach((n, i) => this.tone(n, time + i * 0.11, 1.1, 0.14));
    } else if (/grow|growth|bloom/.test(name)) {
      [50, 57, 62, 65, 69, 74].forEach((n, i) => this.tone(n, time + i * 0.14, 1.2, 0.1, 'triangle'));
    } else if (/wind|vane|draft/.test(name)) {
      this.tone(62, time, 0.65, 0.08, 'sine', 7);
      this.tone(69, time + 0.1, 0.8, 0.05, 'sine', 5);
    } else if (/plate|weight|drop/.test(name)) {
      this.tone(38, time, 0.23, 0.2, 'triangle', -8);
      this.tone(57, time + 0.035, 0.35, 0.07);
    } else if (/pickup|carry/.test(name)) {
      this.tone(57, time, 0.16, 0.11, 'triangle');
      this.tone(62, time + 0.06, 0.3, 0.08);
    } else if (/recover|respawn|reset/.test(name)) {
      [69, 65, 62].forEach((n, i) => this.tone(n, time + i * 0.12, 0.7, 0.08));
    } else if (/form|collapse/.test(name)) {
      this.tone(50, time, 0.13, 0.09, 'triangle', 5);
    } else if (/jump/.test(name)) {
      this.tone(60, time, 0.12, 0.06, 'sine', 7);
    } else if (/land/.test(name)) {
      this.tone(36, time, 0.1, 0.07, 'triangle');
    } else if (/spore/.test(name)) {
      this.tone(81, time, 0.28, 0.065);
      this.tone(86, time + 0.045, 0.35, 0.045);
    }
  }

  async dispose() {
    this.wantAudio = false;
    try { this.windSource?.stop(); } catch { /* Already stopped. */ }
    try { await this.context?.close(); } catch { /* Device may already be closed. */ }
    this.context = null;
  }
}
