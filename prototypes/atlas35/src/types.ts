export type Vec3 = { x: number; y: number; z: number };
export type Form = 'upright' | 'torso';
export interface InputFrame { x: number; z: number; jump: boolean; skill: boolean; interact: boolean; form: boolean; brake: boolean }
export interface Player extends Vec3 { vx: number; vy: number; vz: number; yaw: number; grounded: boolean; form: Form }
export interface GameState {
  player: Player; elapsed: number; completed: boolean; mainTime: number | null; falls: number; skillTime: number;
  message: string; messageTime: number; cue: number;
  say(text: string, seconds?: number): void;
  finish(text: string): void;
  recover(text: string): void;
}
export interface Prop {
  id: string; shape: 'box' | 'sphere' | 'cone' | 'cylinder' | 'torus';
  x: number; y: number; z: number; sx: number; sy: number; sz: number;
  color: string; rotation?: number; rx?: number; rz?: number; opacity?: number;
  visible?: boolean; glow?: boolean;
}
export interface Blocker { x: number; z: number; sx: number; sz: number; y: number; height: number }
export interface Marker { id: string; x: number; y: number; z: number; text: string; color?: string; visible?: boolean }
export interface Motion { speed: number; acceleration: number; drag: number; gravity: number; jump: number; slope: number }
export interface Hud { objective: string; progress: string; hint: string }
export interface OptionalGoal { id: string; title: string; description: string; progress: string; complete: boolean }
export interface World {
  id: 3 | 4 | 5; title: string; subtitle: string; description: string; skill: string; skillHint: string;
  traversal: string; goal: string; palette: { sky: string; ground: string; accent: string; fog: string };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: { x: number; z: number; form?: Form }; props: Prop[]; markers: Marker[]; blockers: Blocker[];
  ground(x: number, z: number): number;
  groundColor?(x: number, z: number): string;
  motion?(game: GameState): Partial<Motion>;
  update(game: GameState, input: InputFrame, dt: number): void;
  hud(game: GameState): Hud;
  optionalGoals?(): OptionalGoal[];
}
export const distance = (p: {x: number; z: number}, x: number, z: number) => Math.hypot(p.x - x, p.z - z);
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const emptyInput = (): InputFrame => ({ x: 0, z: 0, jump: false, skill: false, interact: false, form: false, brake: false });
