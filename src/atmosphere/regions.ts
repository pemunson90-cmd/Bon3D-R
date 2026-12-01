// Portable region data. No Game, renderer, input or save dependency.
export type RegionId = 'starter' | 'bowl' | 'deeper';
export interface Position { x: number; y: number; z: number }
export interface Bounds { x: [number, number]; y: [number, number]; z: [number, number]; radius?: number }
export interface Region {
  id: RegionId; label: string; cue: string; color: number;
  bounds: Bounds[]; wind: number; windGain: number; interval: number;
  notes: number[]; decay: number; drift: number;
}

export const REGIONS: readonly Region[] = [
  { id: 'starter', label: 'Dead End', cue: 'Lamplight motes, soft reed calls', color: 0xffce79,
    bounds: [{ x: [30, 61], y: [-0.5, 7], z: [-15, 15] }],
    wind: 440, windGain: 0.045, interval: 6.8, notes: [392, 293.66], decay: 0.32, drift: 0.16 },
  { id: 'bowl', label: 'The Big Finish', cue: 'Drifting dust, hollow stone echoes', color: 0xd6d7c8,
    bounds: [{ x: [-19, 19], y: [-0.5, 10], z: [-19, 19], radius: 19 }],
    wind: 850, windGain: 0.075, interval: 5.4, notes: [220, 329.63, 220], decay: 0.65, drift: 0.5 },
  { id: 'deeper', label: 'Wingding Terraces', cue: 'Crosswind flecks, distant wire chimes', color: 0xa8cff2,
    bounds: [{ x: [-58, -35], y: [14, 30], z: [-44, -18] }],
    wind: 1600, windGain: 0.09, interval: 8.2, notes: [659.25, 987.77], decay: 1.6, drift: 1.1 },
];

export function contains(region: Region, p: Position, margin = 0): boolean {
  return region.bounds.some(b => p.x >= b.x[0] - margin && p.x <= b.x[1] + margin
    && p.y >= b.y[0] && p.y <= b.y[1] && p.z >= b.z[0] - margin && p.z <= b.z[1] + margin
    && (b.radius === undefined || Math.hypot(p.x, p.z) <= b.radius + margin));
}

/** Stable entry, a small exit margin, and no dependence on the sim's sticky zone name. */
export class RegionTracker {
  current: Region | null = null;
  private pending: Region | null = null;
  private dwell = 0;
  constructor(private regions: readonly Region[] = REGIONS) {}

  update(p: Position, dt: number): Region | null {
    if (this.current && contains(this.current, p, 1)) return this.current;
    this.current = null;
    const next = this.regions.find(r => contains(r, p)) ?? null;
    if (next !== this.pending) { this.pending = next; this.dwell = 0; }
    this.dwell += Math.max(0, Math.min(0.1, dt));
    if (next && this.dwell >= 0.35) this.current = next;
    return this.current;
  }
  reset() { this.current = this.pending = null; this.dwell = 0; }
}
