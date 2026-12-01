import type { Scene } from 'three/webgpu';
import { Position, Region, RegionTracker, REGIONS } from './regions';
import { AtmosphereSound } from './sound';
import { AtmosphereView } from './view';

export interface AtmosphereFrame {
  position: Position; dt: number; enabled: boolean; active: boolean;
  effectsVolume: number; context: AudioContext | null;
}

export class Atmosphere {
  private tracker: RegionTracker;
  readonly sound = new AtmosphereSound();
  private view: AtmosphereView;
  private label = '';
  constructor(scene: Scene, regions: readonly Region[] = REGIONS) {
    this.tracker = new RegionTracker(regions); this.view = new AtmosphereView(scene);
  }
  get status() { return { region: this.tracker.current?.id ?? null, label: this.label, audio: this.sound.status }; }

  update(frame: AtmosphereFrame) {
    const { enabled, active, position, dt, effectsVolume, context } = frame;
    if (!enabled) { this.silence(); this.view.dispose(); this.label = 'Baseline'; return; }
    if (!active) { this.silence(); this.label = 'Atmosphere paused'; return; }
    const region = this.tracker.update(position, dt);
    this.view.update(region, position, dt);
    this.sound.update(context, region, effectsVolume);
    this.label = region ? `${region.label}: ${region.cue}${effectsVolume <= 0 ? ' (sound muted)' : context?.state !== 'running' ? ' (sound waiting)' : ''}` : 'Between atmosphere areas';
  }
  silence() { this.sound.silence(); this.tracker.reset(); this.view.update(null, { x: 0, y: 0, z: 0 }, 0); }
  dispose() { this.silence(); this.sound.dispose(); this.view.dispose(); }
}
