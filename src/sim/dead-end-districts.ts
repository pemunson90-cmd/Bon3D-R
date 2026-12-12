import type { Builder, Level } from './level';
import { DEAD_END_ANCHORS, deadEndAt } from './dead-end-region-terrain-anchors';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { appendDeadEndRegionBuildings, deadEndLotPoint } from './dead-end-region-buildings';
import { deadEndBuildingSites } from './dead-end-region-buildings-sites';
import { appendDeadEndWorkRounds } from './dead-end-work-rounds';
import { appendDeadEndResidents } from './dead-end-region-residents';

const interior = { exchangeHall: 'town', rinseKitchen: 'pubWell', bookingHall: 'rail', rainCourt: 'residential' } as const;

export function appendDeadEndDistricts(level: Level, b: Builder) {
  const ground = (x: number, z: number) => deadEndTerrainHeight(x, z, level);
  const sites = deadEndBuildingSites(ground);
  const { lots } = sites;
  appendDeadEndRegionBuildings(level, b, sites);
  appendDeadEndWorkRounds(level, b, sites);
  const missing = appendDeadEndResidents(level, b, (anchor, x, z) => {
    if (anchor === 'exchangeHall' || anchor === 'rinseKitchen' || anchor === 'bookingHall' || anchor === 'rainCourt') {
      const lot = lots[interior[anchor]];
      return { pos: deadEndLotPoint(lot, [x, 0, z]), yaw: lot.yaw ?? 0 };
    }
    const pos = deadEndAt(anchor, x, 0, z);
    const height = ground(pos.x, pos.z);
    if (height === null) return undefined;
    pos.y = height;
    return { pos, yaw: DEAD_END_ANCHORS[anchor][3] };
  });
  if (missing.length) throw new Error('Missing Dead End resident ground: ' + missing.join(', '));
}
