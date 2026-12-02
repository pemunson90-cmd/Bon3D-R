import type { PropDef } from '../sim/level';

interface ArchitectureBox {
  x: number; y: number; z: number;
  w: number; h: number; d: number;
  color: number; shade?: number;
  yaw?: number; pitch?: number;
}

// Both stations share the same roof, supports and raised two-sided sign.
export const STATION_SIGN_Y = 3.85;
export const STATION_POSTS = [[-2.4, -1.4], [2.4, -1.4], [-2.4, 1.4], [2.4, 1.4]] as const;

/** The large, opaque prop surfaces that affect both the rendered scene and camera. */
export function architectureBoxes(type: PropDef['type']): ArchitectureBox[] {
  switch (type) {
    case 'stationroof':
      return [
        { x: 0, y: 3.05, z: 0, w: 5.6, h: 0.16, d: 3.6, color: 0x4a3550 },
        { x: 0, y: 3.2, z: 1.8, w: 5.9, h: 0.2, d: 0.3, color: 0xb26c3c },
        { x: 0, y: 3.2, z: -1.8, w: 5.9, h: 0.2, d: 0.3, color: 0xb26c3c },
        { x: 0, y: STATION_SIGN_Y, z: 0, w: 3.2, h: 0.6, d: 0.06, yaw: Math.PI / 2, color: 0x3d2a18 },
      ];
    case 'belfryarch':
      return [30, 150, 210, 330].flatMap(deg => {
        const a = deg * Math.PI / 180, x = Math.cos(a) * 10.5, z = Math.sin(a) * 10.5;
        return [
          { x, y: 4.5, z, w: 0.7, h: 9, d: 0.7, yaw: -a, color: 0x4b4868, shade: 0x2c2a44 },
          { x: x * 0.5, y: 10.4, z: z * 0.5, w: 0.5, h: 0.5, d: 11.4, pitch: 0.32,
            yaw: Math.atan2(-x, -z), color: 0x4b4868, shade: 0x2c2a44 },
        ];
      });
    case 'arch':
      return [-1.5, 1.5].map(x => ({ x, y: 1.8, z: 0, w: 0.5, h: 3.6, d: 0.5, color: 0x55374a, shade: 0x2f1d29 }));
    default:
      return [];
  }
}
