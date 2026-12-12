import { clamp, smooth, v3, type V3 } from './math';

export type StrikeKind = 'poke' | 'backhand' | 'heel_drop';
export type StrikeSide = -1 | 1;

export interface StrikeContact {
  kind: StrikeKind;
  origin: V3;
  center: V3;
  radius: number;
  yaw: number;
}

/** Poke parameters preserve the sword's existing object and finale receiver envelope. */
export const POKE_CONTACT = { forward: 1.15, radius: 1, correction: Math.PI / 15 };
export const BACKHAND_GESTURE = { sideMin: .65, forwardMax: .64, stickMin: .59, grace: .135 };
export const HEEL_DROP = {
  releaseGrace: .21, neutralMax: .19, minFall: .45, nearFloor: 4.0,
  descendTime: .48, initialFall: 7.8, maxFall: 14, impactTime: .13, cooldown: .56,
  forward: .38, height: .29, radius: .9,
};

export interface PokeAimContext {
  origin: V3;
  manualYaw: number;
}

/** Used only for an alternate that is about to start. The receiver check ignores the aim-assist setting. */
export interface PokeReceiverProbe extends PokeAimContext {
  candidate: Exclude<StrikeKind, 'poke'>;
}

export type PokeAim = (manualYaw: number, context: PokeAimContext) => number | undefined;
export type PokeReceiver = (probe: PokeReceiverProbe) => boolean;

export function strikeLocalToWorld(pos: V3, yaw: number, local: V3) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return v3(pos.x + c * local.x + s * local.z, pos.y + local.y, pos.z - s * local.x + c * local.z);
}

export function pokeOrigin(pos: V3, upright: boolean) {
  return v3(pos.x, pos.y + (upright ? .5 : .1), pos.z);
}

export function pokeContact(pos: V3, upright: boolean, yaw: number): StrikeContact {
  const origin = pokeOrigin(pos, upright);
  return {
    kind: 'poke', origin, yaw, radius: POKE_CONTACT.radius,
    center: strikeLocalToWorld(origin, yaw, v3(0, 0, POKE_CONTACT.forward)),
  };
}

export function heelDropContact(landing: V3, yaw: number): StrikeContact {
  const origin = v3(landing.x, landing.y + HEEL_DROP.height, landing.z);
  return {
    kind: 'heel_drop', origin, yaw, radius: HEEL_DROP.radius,
    center: strikeLocalToWorld(origin, yaw, v3(0, 0, HEEL_DROP.forward)),
  };
}

/** Model articulation only. Keep feet and landing dust readable with camera shake disabled. */
export function heelDropPose(descentRemaining: number, impactRemaining: number) {
  const falling = descentRemaining > 0;
  const phase = falling
    ? clamp(1 - descentRemaining / HEEL_DROP.descendTime, 0, 1)
    : clamp(1 - impactRemaining / HEEL_DROP.impactTime, 0, 1);
  const press = falling ? smooth(phase / .26) : 1 - smooth(phase);
  return {
    falling, phase, press,
    pelvisPitch: falling ? .26 * (1 - press) : -.28 * press,
    hipPitch: falling ? -.78 + .69 * press : -.46 * press,
    kneePitch: falling ? 1.21 - 1.02 * press : .78 * press,
    torsoLower: falling ? 0 : .21 * press,
  };
}
