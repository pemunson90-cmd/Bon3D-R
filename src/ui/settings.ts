import { Bindings, DEFAULT_BINDINGS, ACTIONS, DEFAULT_PAD, PAD_REMAPPABLE, type PadBindings } from '../input/input';
import { KV } from '../sim/save';
import { defaultLegacyJank, LEGACY_JANK, type LegacyJankSettings } from '../data/legacy-jank';

export interface Settings {
  music: number; sfx: number; voice: number;
  sens: number; invertY: boolean; invertX: boolean; autoCam: boolean; camDist: number;
  textSpeed: number; shake: number; renderScale: number; retro: boolean; rumble: boolean; touchScale: number;
  showFps: boolean; overheadCam: boolean; aimAssist: boolean;
  /** Touch camera drag multiplier, controller stick dead zone, tap-to-toggle boss lock for keys and controller. */
  touchSens: number; deadzone: number; lockTap: boolean; leftHanded: boolean;
  /** Subtitle and dialogue text size, and solid high-contrast backing behind text. */
  textSize: number; highContrast: boolean;
  legacyJank: LegacyJankSettings;
  bindings: Bindings;
  padBindings: PadBindings;
}
/** A system 'reduce motion' preference starts screen shake at zero (it stays adjustable in Options). */
const prefersReducedMotion = (): boolean => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const SETTINGS_KEY = 'bon3dr.settings.v1';
export const defaultSettings = (): Settings => ({
  music: 0.7, sfx: 0.8, voice: 0.8, sens: 1, invertY: false, invertX: false, autoCam: true, camDist: 5,
  textSpeed: 1, shake: prefersReducedMotion() ? 0 : 1, renderScale: 1, retro: false, rumble: true, touchScale: 1, showFps: false, overheadCam: false, aimAssist: true,
  touchSens: 1, deadzone: 0.2, lockTap: false, leftHanded: false, textSize: 1, highContrast: false,
  legacyJank: defaultLegacyJank(),
  bindings: JSON.parse(JSON.stringify(DEFAULT_BINDINGS)),
  padBindings: { ...DEFAULT_PAD },
});

export function loadSettings(kv: KV): Settings {
  const s = defaultSettings();
  try {
    const raw = kv.getItem(SETTINGS_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      for (const k of Object.keys(s) as (keyof Settings)[]) {
        if (k === 'bindings' || k === 'legacyJank' || k === 'padBindings') continue;
        if (typeof d[k] === typeof s[k]) (s as any)[k] = d[k];
      }
      if (d.bindings && typeof d.bindings === 'object') {
        for (const a of ACTIONS) if (Array.isArray(d.bindings[a]) && d.bindings[a].every((x: unknown) => typeof x === 'string') && d.bindings[a].length) s.bindings[a] = d.bindings[a];
      }
      if (d.padBindings && typeof d.padBindings === 'object') {
        const pb = { ...DEFAULT_PAD };
        for (const a of ACTIONS) if (PAD_REMAPPABLE.includes(d.padBindings[a])) pb[a] = d.padBindings[a];
        // one button per action: a damaged or duplicated mapping falls back to the defaults
        if (new Set(Object.values(pb)).size === ACTIONS.length) s.padBindings = pb;
      }
      if (d.legacyJank && typeof d.legacyJank === 'object') {
        s.legacyJank.enabled = d.legacyJank.enabled === true;
        for (const { id } of LEGACY_JANK) s.legacyJank.effects[id] = d.legacyJank.effects?.[id] === true;
      }
      // saved defaults from before Ctrl was dropped as a second shape key (Ctrl + W closes the tab)
      if (s.bindings.form.length === 2 && s.bindings.form[0] === 'KeyC' && s.bindings.form[1] === 'ControlLeft') s.bindings.form = ['KeyC'];
    }
  } catch { /* corrupt settings fall back to defaults */ }
  const cl = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  s.music = cl(s.music, 0, 1); s.sfx = cl(s.sfx, 0, 1); s.voice = cl(s.voice, 0, 1); s.sens = cl(s.sens, 0.3, 2.5);
  s.camDist = cl(s.camDist, 3, 7); s.textSpeed = cl(s.textSpeed, 0.5, 3); s.shake = cl(s.shake, 0, 1); s.renderScale = cl(s.renderScale, 0.5, 1); s.touchScale = cl(s.touchScale, 0.7, 1.5);
  s.touchSens = cl(s.touchSens, 0.5, 2); s.deadzone = cl(s.deadzone, 0.1, 0.4); s.textSize = cl(s.textSize, 1, 1.6);
  return s;
}
export function saveSettings(kv: KV, s: Settings) { try { kv.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* ignore */ } }
