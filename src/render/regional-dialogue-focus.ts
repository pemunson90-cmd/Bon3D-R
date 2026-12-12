import type { Line } from '../data/defs';
import type { V3 } from '../sim/math';

export interface RegionalDialogueFocus {
  readonly face: V3;
  readonly yaw: number;
}

type FocusableLine = Pick<Line, 'who'> & { readonly focus?: RegionalDialogueFocus };

const MAX_TALK_DISTANCE_SQUARED = 7 * 7;
const MAX_FACE_HEIGHT_DIFFERENCE = 2.25;

/** Regional focus belongs to the active line and describes an actor's world pose. */
export function resolveRegionalDialogueFocus(line: FocusableLine | undefined, hero: V3) {
  if (!line?.focus || typeof line.who !== 'string') return null;
  const { face, yaw } = line.focus;
  if (!face || !Number.isFinite(yaw)
    || !Number.isFinite(face.x) || !Number.isFinite(face.y) || !Number.isFinite(face.z)) return null;

  const who = line.who.trim().toLowerCase();
  if (!who || who === 'you' || who === 'bon' || who === 'narrator') return null;
  const dx = face.x - hero.x, dz = face.z - hero.z;
  if (dx * dx + dz * dz > MAX_TALK_DISTANCE_SQUARED || Math.abs(face.y - hero.y) > MAX_FACE_HEIGHT_DIFFERENCE) return null;

  // Repeated lines can carry separate focus objects with the same authored pose.
  const identity = JSON.stringify([who, face.x, face.y, face.z, yaw]);
  return { identity, face, yaw };
}
