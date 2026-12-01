import { MODES, adaptiveRefreshTarget } from './scheduler.mjs';

export const QUALITY_LEVELS = Object.freeze([
  Object.freeze({ name: 'Clear', scale: 1, density: 1 }),
  Object.freeze({ name: 'Balanced', scale: 0.85, density: 0.75 }),
  Object.freeze({ name: 'Lean', scale: 0.7, density: 0.5 }),
  Object.freeze({ name: 'Reserve', scale: 0.55, density: 0.3 }),
]);

// Explicit lab envelopes, not detected hardware claims or measured Fold7 presets.
export const DEVICE_PROFILES = Object.freeze({
  balanced: Object.freeze({ name: 'Balanced handheld', initialLevel: 1, maxDpr: 1.5, pixelBudget: 1800000 }),
  budget: Object.freeze({ name: 'Small power envelope', initialLevel: 2, maxDpr: 1.25, pixelBudget: 1100000 }),
  desktop: Object.freeze({ name: 'Roomy envelope', initialLevel: 0, maxDpr: 2, pixelBudget: 3000000 }),
});

export class QualityPolicy {
  constructor({ mode = 'adaptive', profile = 'balanced', refreshHz = 60 } = {}) {
    this.mode = MODES.includes(mode) ? mode : 'adaptive';
    this.profile = DEVICE_PROFILES[profile] ? profile : 'balanced';
    this.refreshHz = Math.min(240, Math.max(30, Number(refreshHz) || 60));
    this.reset();
  }

  reset() {
    this.level = DEVICE_PROFILES[this.profile].initialLevel;
    this.reason = 'Profile starting envelope';
    this.changes = 0;
    this.lastChangeMs = -Infinity;
    this.lastSampleMs = null;
    this.pressureMs = 0;
    this.headroomMs = 0;
    this.cpuEwmaMs = null;
    this.gpuEwmaMs = null;
    this.callbackEwmaMs = null;
    this.signal = 'No samples';
    return this.snapshot();
  }

  setMode(mode) {
    if (!MODES.includes(mode)) throw new RangeError(`Unknown timing mode: ${mode}`);
    if (this.mode !== mode) { this.mode = mode; this.reset(); }
    return this.snapshot();
  }

  setProfile(profile) {
    if (!DEVICE_PROFILES[profile]) throw new RangeError(`Unknown device envelope: ${profile}`);
    this.profile = profile;
    return this.reset();
  }

  suspend() {
    this.lastSampleMs = null;
    this.pressureMs = 0; this.headroomMs = 0;
    this.cpuEwmaMs = null; this.gpuEwmaMs = null; this.callbackEwmaMs = null;
    this.signal = 'Waiting for fresh samples after suspension';
    return this.snapshot();
  }

  get targetHz() {
    if (this.mode === 'uncapped') return this.refreshHz;
    if (this.mode === 'fixed60') return 60;
    if (this.mode === 'fixed30') return 30;
    const normal = adaptiveRefreshTarget(this.refreshHz);
    return this.level === QUALITY_LEVELS.length - 1 ? this.refreshHz / Math.ceil(this.refreshHz / 30) : normal;
  }

  snapshot() {
    return {
      ...QUALITY_LEVELS[this.level], ...DEVICE_PROFILES[this.profile],
      name: QUALITY_LEVELS[this.level].name, profile: this.profile,
      mode: this.mode, level: this.level, targetHz: this.targetHz,
      reason: this.reason, changes: this.changes, cpuEwmaMs: this.cpuEwmaMs,
      gpuEwmaMs: this.gpuEwmaMs, callbackEwmaMs: this.callbackEwmaMs,
      signal: this.signal, pressureMs: this.pressureMs, headroomMs: this.headroomMs,
    };
  }

  observe({ nowMs, cpuMs, gpuMs = null, callbackMs = null } = {}) {
    if (!Number.isFinite(nowMs) || !Number.isFinite(cpuMs) || cpuMs < 0) return this.snapshot();
    const elapsed = this.lastSampleMs === null ? 0 : nowMs - this.lastSampleMs;
    this.lastSampleMs = nowMs;
    // A resume, paused run or clock reset must not satisfy a recovery timer.
    const discontinuity = elapsed < 0 || elapsed > 500;
    if (discontinuity) {
      this.pressureMs = 0; this.headroomMs = 0;
      this.cpuEwmaMs = null; this.gpuEwmaMs = null; this.callbackEwmaMs = null;
    }
    const dt = discontinuity ? 0 : Math.max(0, Math.min(100, elapsed));
    const blend = 1 - Math.exp(-Math.max(1, dt) / 450);
    const smooth = (previous, sample) => previous === null ? sample : previous + (sample - previous) * blend;
    this.cpuEwmaMs = smooth(this.cpuEwmaMs, Math.min(500, cpuMs));
    const hasGpu = Number.isFinite(gpuMs) && gpuMs >= 0;
    if (hasGpu) this.gpuEwmaMs = smooth(this.gpuEwmaMs, Math.min(500, gpuMs));
    else this.gpuEwmaMs = null;
    if (Number.isFinite(callbackMs) && callbackMs > 0 && callbackMs <= 250) {
      this.callbackEwmaMs = smooth(this.callbackEwmaMs, callbackMs);
    }
    this.signal = hasGpu ? 'CPU and supplied GPU timing' : 'CPU and callback proxy; GPU unknown';
    if (this.mode !== 'adaptive') { this.reason = 'Fixed comparison envelope; adaptation disabled'; return this.snapshot(); }
    const budgetMs = 1000 / this.targetHz;
    const serviceMs = Math.max(this.cpuEwmaMs, this.gpuEwmaMs ?? 0);
    const callbacksLate = this.callbackEwmaMs !== null && this.callbackEwmaMs > (1000 / this.refreshHz) * 1.45;
    const pressure = serviceMs > budgetMs * 0.84 || callbacksLate;
    // Recovery is evaluated at the next tier's faster target, so a cheap 30 Hz
    // frame does not instantly send the device back into an overloaded 60 Hz tier.
    const nextBudget = 1000 / adaptiveRefreshTarget(this.refreshHz);
    const headroom = serviceMs < Math.min(budgetMs, nextBudget) * 0.55 && !callbacksLate;
    this.pressureMs = pressure ? this.pressureMs + dt : Math.max(0, this.pressureMs - dt * 2);
    this.headroomMs = headroom ? this.headroomMs + dt : 0;
    const dwell = nowMs - this.lastChangeMs;
    if (this.pressureMs >= 750 && dwell >= 2000 && this.level < QUALITY_LEVELS.length - 1) {
      this.level++;
      this.reason = callbacksLate ? 'Sustained late callbacks (GPU cause unconfirmed)' : hasGpu && this.gpuEwmaMs > this.cpuEwmaMs ? 'Sustained supplied GPU pressure' : 'Sustained CPU pressure';
      this.changed(nowMs);
    } else if (this.headroomMs >= 8000 && dwell >= 8000 && this.level > 0) {
      this.level--;
      this.reason = 'Eight seconds of stable headroom';
      this.changed(nowMs);
    }
    return this.snapshot();
  }

  changed(nowMs) {
    this.lastChangeMs = nowMs; this.changes++;
    this.pressureMs = 0; this.headroomMs = 0;
  }
}

/** Backing size only: leaves CSS, projection and logical input coordinates intact. */
export function backingSize(width, height, dpr, quality) {
  const w = Math.max(1, Number(width) || 1), h = Math.max(1, Number(height) || 1);
  const ratio = Math.min(Math.max(0.25, Number(dpr) || 1), quality.maxDpr) * quality.scale;
  const capped = Math.min(ratio, Math.sqrt(quality.pixelBudget / (w * h)));
  return { width: Math.max(1, Math.floor(w * capped)), height: Math.max(1, Math.floor(h * capped)), pixelRatio: capped };
}
