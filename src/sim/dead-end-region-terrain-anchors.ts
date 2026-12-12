import { BIG_FINISH } from './dead-end-region-origin';
import { v3 } from './math';

type Anchor = readonly [x: number, y: number, z: number, yaw: number, flatRadius: number];

/** Stable fixture and district datums. Local +z points along yaw in the game's XZ convention. */
export const DEAD_END_ANCHORS = {
  arenaEast: [BIG_FINISH.x + 18.6, 0, BIG_FINISH.z, Math.PI / 2, 0],
  arenaSouthEdge: [BIG_FINISH.x, -.65, BIG_FINISH.z + 24, 0, 0],
  causewayTown: [30, 0, 0, Math.PI / 2, 0],
  townSquare: [45, 0, 0, Math.PI / 2, 0],
  pubFront: [40.5, 0, -8.6, Math.PI, 0],
  well: [42, 0, -1, 0, 0],
  wellDraft: [41, 0, -4.6, 0, 0],
  townLodging: [32.6, 0, 9.1, 0, 0],
  stationGate: [54.15, .5, 0, Math.PI / 2, 0],
  stationPlatform: [58.2, .5, 0, Math.PI / 2, 0],
  stationRail: [61, .6, 0, Math.PI / 2, 0],
  commonsStreet: [35.5, 0, 15.8, 0, 0],
  francisGate: [38, 0, 21.9, 0, 0],
  francisYard: [38, 0, 32, 0, 0],
  yardEastApron: [50, 0, 38, 0, 6],
  cartwrightYard: [52, .5, 63, 0, 8],
  pumpYard: [78, -2, 88, Math.PI / 2, 8],
  drainCourt: [119, -5, 116, Math.PI / 2, 10],
  lowerWeir: [156, -5, 131, Math.PI / 2, 8],
  sortingSiding: [88, .5, -3, Math.PI / 2, 7],
  northBackstreet: [74, 3, -26, Math.PI / 2, 7],
  eastRailTerrace: [127, 6, -11, Math.PI / 2, 8],
  eastMarket: [166, 4, 11, 0, 10],
  residentialFoot: [167, 6, 59, 0, 8],
  residentialRidge: [147, 14, 91, Math.PI / 2, 11],
  residentialCourt: [181, 19, 86, 0, 10],
  ridgeCrown: [211, 23, 79, Math.PI / 2, 8],
  eastKilnCourt: [221, 2, 22, 0, 9],
  terraceTurning: [246, 9, 50, 0, 8],
  eastOverlook: [251, 16, 100, 0, 9],
  kilnRunout: [224, -2, 136, -Math.PI / 2, 9],
  riverSteps: [188, 7, 112, 0, 8],
  westWash: [2, -2, 77, Math.PI / 2, 8],
  westSlope: [-22, 4, 51, 0, 8],
} as const satisfies Record<string, Anchor>;

export type DeadEndAnchor = keyof typeof DEAD_END_ANCHORS;

export function deadEndAt(anchor: DeadEndAnchor, localX = 0, localY = 0, localZ = 0) {
  const [x, y, z, yaw] = DEAD_END_ANCHORS[anchor];
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return v3(x + localX * c + localZ * s, y + localY, z - localX * s + localZ * c);
}
