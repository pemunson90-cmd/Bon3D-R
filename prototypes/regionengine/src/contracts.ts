// Candidate-only contracts. No current runtime imports or mutations.
export const BUILD_ID = 'regionengine 0.2.0 expanded / 2026-12-01';
export const CHUNK_SIZE = 24;
export const FIXED_DT = 1 / 60;
export interface Point { x: number; z: number }
export interface Portal extends Point { id: string; label: string; target: string; arrival: Point; kind: 'walk' | 'interior' | 'rail'; requires?: string }
export interface Pickup extends Point { id: string; label: string }
export interface Prop extends Point { kind: 'tree' | 'tower' | 'rock' | 'mushroom' | 'arch' | 'crate'; scale: number; color?: number }
export interface RegionTask { id: string; title: string; instruction: string; stages: (Point & { form?: 'torso' | 'upright' })[]; rewardFlag: string }
export interface RegionDef {
  id: string; name: string; subtitle: string; theme: 'town' | 'city' | 'forest' | 'interior' | 'coast' | 'sky';
  seed: number; radius: number; spawn: Point; sky: number; ground: number; accent: number;
  portals: Portal[]; pickups: Pickup[]; landmark: Point & { label: string }; description: string;
  task?: RegionTask;
}
export interface ChunkData {
  key: string; region: string; cx: number; cz: number;
  positions: Float32Array; colors: Float32Array; indices: Uint16Array;
  props: Prop[]; pickups: Pickup[]; portals: Portal[]; bytes: number;
}
export interface DisposableChunk { dispose(): void; setActive(active: boolean): void }
export interface ChunkAdapter { create(data: ChunkData, region: RegionDef): DisposableChunk }
export interface PlayerState extends Point { y: number; vy: number; yaw: number; form: 'torso' | 'upright'; grounded: boolean }
export interface Controls { x: number; z: number; jump: boolean; interact: boolean; form: boolean; sprint: boolean }
