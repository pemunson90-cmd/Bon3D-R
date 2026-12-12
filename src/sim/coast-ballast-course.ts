import { v3, type V3 } from './math';
import { coastSalvageVolumeAt } from './coast-salvage';

const volume = {
  minX: 1136, maxX: 1152,
  minZ: 213, maxZ: 232,
  floorY: -4.45, surfaceY: -2.35,
};
const centerX = (volume.minX + volume.maxX) / 2;

export const COAST_BALLAST_COURSE = {
  id: 'ck_ballast_cut',
  volume,
  entry: { pos: v3(centerX, -2, volume.maxZ + 2), radius: 1.5 },
  walkOut: { startZ: volume.maxZ - 7, endZ: volume.maxZ, endY: -2 },
  wall: { thickness: .75, topY: -1.4 },
} as const;

const diveVolume = {
  id: COAST_BALLAST_COURSE.id,
  surfaceY: volume.surfaceY,
  bottomY: volume.floorY,
};

export function coastDiveVolumeAt(x: number, z: number) {
  return x >= volume.minX && x <= volume.maxX && z >= volume.minZ && z <= volume.maxZ
    ? diveVolume : coastSalvageVolumeAt(x, z);
}

// Supply the displayed player center and yaw only while ballast is attached.
export interface CoastBallastPose {
  position: V3;
  yaw: number;
  form: 'torso' | 'upright';
}
