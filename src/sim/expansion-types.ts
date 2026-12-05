import type { V3 } from './math';
import type { Form } from './player';

export interface DoorDef {
  id: string; label: string; at: V3; to: V3; yaw: number; checkpoint: string;
  needCapability?: string; needFlag?: string; hint?: string; marker?: 'lift' | 'draft';
}
export interface ActivityStage { pos: V3; radius: number; form?: Form; capability?: string; gliding?: boolean; grounded?: boolean }
export interface ActivityDef {
  id: string; name: string; description: string; zone: string;
  stages: ActivityStage[]; reward: string; flag: string;
  needCapability?: string; seconds?: number; reportTime?: boolean;
  localFavor?: boolean; failOnLanding?: boolean;
}
