import { v3 } from './math';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import type { DeadEndFoundation } from './dead-end-region-terrain';
import { DEAD_END_BUILDING_LOTS, type DeadEndBuildingAnchor, type DeadEndBuildingAnchors, type DeadEndBuildingLot } from './dead-end-region-buildings';

// The booking hall stands west of the postal curve. Its roofs and foundations stay clear of rolling stock.
export const DEAD_END_LOTS = {
  town: { origin: deadEndAt('eastMarket', 43, 0, -8), yaw: 0 },
  pubWell: { origin: deadEndAt('townSquare', 26.5, 0, -10.8), yaw: 0 },
  rail: { origin: deadEndAt('northBackstreet', 23, 0, 17.5), yaw: Math.PI / 2 },
  residential: { origin: deadEndAt('residentialCourt', 26, .5, -16), yaw: 0 },
} satisfies Record<DeadEndBuildingLot, DeadEndBuildingAnchor>;

export function deadEndLotFoundations(): DeadEndFoundation[] {
  return (Object.keys(DEAD_END_LOTS) as DeadEndBuildingLot[]).map(key => ({
    ...DEAD_END_LOTS[key], bounds: DEAD_END_BUILDING_LOTS[key], recess: .09,
  }));
}

export function deadEndBuildingSites(ground: (x: number, z: number) => number | null): DeadEndBuildingAnchors {
  const foot = (x: number, z: number) => {
    const y = ground(x, z);
    if (y === null) throw new Error('Dead End street join outside the installed land at ' + x + ', ' + z);
    return v3(x, y + .025, z);
  };
  return {
    lots: { town: { ...DEAD_END_LOTS.town, ground }, pubWell: { ...DEAD_END_LOTS.pubWell, ground },
      rail: { ...DEAD_END_LOTS.rail, ground }, residential: { ...DEAD_END_LOTS.residential, ground } },
    joins: [
      { id: 'exchange', lot: 'town', port: 'street', points: [foot(203, 13.2), foot(195, 15.3)], width: 5.6 },
      { id: 'rinse', lot: 'pubWell', port: 'square', points: [foot(43.55, -19.5), foot(43.55, -16.1)], width: 2.7 },
      { id: 'cask', lot: 'pubWell', port: 'backstreet', points: [foot(49.2, -21.3), foot(52, -20.1)], width: 3.4 },
      { id: 'booking', lot: 'rail', port: 'forecourt', points: [foot(101.4, -44)], width: 4.4 },
      { id: 'ridge', lot: 'residential', port: 'court', points: [foot(204, 80.8), foot(198, 83)], width: 4.2 },
      { id: 'laundry', lot: 'residential', port: 'rearLane', points: [foot(221, 45), foot(225, 47), foot(230, 51)], width: 3 },
    ],
  };
}
