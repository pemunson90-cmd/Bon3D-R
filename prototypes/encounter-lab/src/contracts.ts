import type { V3 } from './motor/math';
import type { Player, SimInput } from './motor/player';
import type { Collider } from './motor/colliders';

export interface EncounterDef {
  id: string; title: string; subtitle: string; color: number;
  center: V3; spawn: V3; instructions: string;
}
export interface Target {
  id: string; encounter: number; pos: V3; radius: number;
  label: string; available: boolean; complete: boolean;
  routeId?: string;
}
export interface Hazard {
  id: string; encounter: number; kind: 'box' | 'ring'; pos: V3;
  halfX: number; halfZ: number; radius: number; thickness: number;
  height: number; state: 'warning' | 'active'; progress: number;
}
export interface Objective { pos: V3; title: string; detail: string }
export interface GauntletRoute {
  id: string; title: string; detail: string; reward: string;
  color: number; points: V3[]; targetId: string; complete: boolean;
}
export interface RetryPoint { id: string; label: string; pos: V3; activated: boolean }
export interface EnvironmentalTell {
  id: string; pos: V3; kind: 'route' | 'retry' | 'warning' | 'reward';
  title: string; detail: string; color: number;
}
export interface EncounterState {
  phase: string; phaseTime: number; duration: number; hits: number;
  needed: number; complete: boolean;
}
export interface LabModel {
  player: Player; colliders: Collider[]; encounters: EncounterDef[];
  states: EncounterState[]; targets: Target[]; hazards: Hazard[];
  active: number; elapsed: number; recoveries: number; finished: boolean;
  message: string; messageTime: number; events: string[];
  routes: GauntletRoute[]; retryPoint: RetryPoint; tells: EnvironmentalTell[];
  objective(): Objective;
  step(dt: number, input: SimInput): void;
  retry(): void;
  start(index?: number): void;
  resetRun(): void;
  leave(): void;
  exportProgress(): unknown;
  restoreProgress(data: unknown): boolean;
}
