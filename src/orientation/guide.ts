import type { Game } from '../sim/game';
import type { V3 } from '../sim/math';
import { sphereBlocked } from '../sim/colliders';
import { landmarksFor, type Landmark } from './landmarks';

const ON = 'orientation:recording';
const SEEN = 'orientation:seen:';
export const compass = (x: number, z: number): string => {
  const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return names[(Math.round(Math.atan2(x, -z) / (Math.PI / 4)) + 8) % 8];
};

export function relativeNote(pos: V3, feet: number, landmark: Landmark): string {
  const dx = landmark.pos.x - pos.x, dz = landmark.pos.z - pos.z;
  const distance = Math.hypot(dx, dz), dy = landmark.pos.y - feet;
  const height = Math.abs(dy) < 2 ? 'at about your height' : `${Math.round(Math.abs(dy))} m ${dy > 0 ? 'above' : 'below'} you`;
  return `${distance < 3 ? 'Nearby' : `About ${Math.round(distance)} m ${compass(dx, dz)} of you`}, ${height}.`;
}

export class FieldGuide {
  readonly landmarks: Landmark[];
  private lastScan = -Infinity;
  constructor(private game: Game, extra: Landmark[] = []) {
    this.landmarks = [...landmarksFor(game.level), ...extra];
  }
  get enabled() { return this.game.flags.has(ON); }
  get discovered() { return this.landmarks.filter(l => this.game.flags.has(SEEN + l.id)); }
  setEnabled(on: boolean) {
    if (on) this.game.flags.add(ON); else this.game.flags.delete(ON);
    this.lastScan = -Infinity;
    this.game.save();
    if (on) this.observe(true);
  }
  /** Called only in active play by the candidate shell. No objective, camera or movement writes. */
  observe(force = false): string[] {
    const g = this.game, p = g.player;
    if (!this.enabled || g.mode !== 'play' || !p.grounded || p.health <= 0 || g.deadT > 0 || g.activeBoss()) return [];
    if (!force && g.playTime >= this.lastScan && g.playTime - this.lastScan < 0.2) return [];
    this.lastScan = g.playTime;
    const found: string[] = [];
    for (const l of this.landmarks) {
      const arrival = l.arrival ?? l.pos;
      if (g.flags.has(SEEN + l.id) || Math.abs(p.pos.y - p.r - arrival.y) > l.height) continue;
      const dx = arrival.x - p.pos.x, dz = arrival.z - p.pos.z;
      const distance = Math.hypot(dx, dz);
      if (distance > l.radius) continue;
      // A short sight segment at body height prevents recording across walls or closed gates.
      const steps = Math.max(1, Math.ceil(distance / 0.35));
      let blocked = false;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        if (sphereBlocked(g.cols, p.pos.x + dx * t, (p.pos.y - p.r) * (1 - t) + arrival.y * t + 0.8,
          p.pos.z + dz * t, 0.08)) { blocked = true; break; }
      }
      if (blocked) continue;
      g.flags.add(SEEN + l.id); found.push(l.name);
    }
    if (found.length) g.save();
    return found;
  }
}
