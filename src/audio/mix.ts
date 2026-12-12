/** Linear gain automation with an explicit audio-clock value when a fade is interrupted. */
export class GainFade {
  private from: number;
  private start = 0;
  end = 0;
  target: number;

  constructor(readonly node: GainNode, initial: number) {
    this.from = this.target = initial;
    node.gain.value = initial;
  }

  valueAt(time: number): number {
    if (time >= this.end) return this.target;
    if (time <= this.start) return this.from;
    return this.from + (this.target - this.from) * (time - this.start) / (this.end - this.start);
  }

  to(value: number, time: number, seconds: number) {
    if (value === this.target && seconds > 0) return;
    const held = this.valueAt(time), param = this.node.gain;
    param.cancelScheduledValues(time);
    param.setValueAtTime(held, time);
    if (seconds > 0) param.linearRampToValueAtTime(value, time + seconds);
    else param.setValueAtTime(value, time);
    this.from = held; this.start = time; this.end = time + seconds; this.target = value;
  }
}

export interface AudioScene {
  title: boolean;
  menu: boolean;
  mode: string;
  zone: string;
  boss: string | null;
  reunited: boolean;
  coastGalley?: boolean;
}

/** Keep preview 1's cue priority and compositions; only trim the mix for the current activity. */
export function audioCue(s: AudioScene): { track: string; level: number } {
  let track: string;
  if (s.title) track = 'title';
  else if (s.mode === 'cutscene') track = 'hollow';
  else if (s.boss) track = 'boss_' + s.boss;
  else if (s.mode === 'rail') track = 'rail';
  else if (s.mode === 'complete') track = 'reunion';
  else switch (s.zone) {
    case 'ck_pair': track = s.coastGalley ? 'bone_appetit_galley' : 'resort_shore'; break;
    case 'hn_heights': track = 'heights_ridge'; break;
    case 'hn_nile': case 'hn_linen': track = 'de_nile_interior'; break;
    case 'town': case 'yard': case 'pub': case 'civic': case 'financial': case 'counting': case 'office': track = 'town'; break;
    case 'si_scareground': case 'commons': track = 'arena'; break;
    case 'wood_split_rock_mill': case 'wood_timber_country': case 'ac_grove': case 'tributary':
    case 'attic': track = 'hollow'; break;
    case 'si_factory': case 'industrial': case 'works': case 'belfry': case 'terraces': track = 'works'; break;
    case 'hollow': case 'threshold': track = s.reunited ? 'reunion' : 'hollow'; break;
    case 'rail': track = 'rail'; break;
    default: track = 'arena';
  }
  const level = s.title ? 1 : s.menu ? 0.65 : s.mode === 'cutscene' ? 1 : s.boss ? 0.9
    : s.mode === 'rail' ? 0.92 : s.zone === 'pub' || s.zone === 'attic' ? 0.9 : 1;
  return { track, level };
}
