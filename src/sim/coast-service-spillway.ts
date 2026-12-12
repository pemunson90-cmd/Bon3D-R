import { makeTerrain } from './colliders';
import type { DiveVolume } from './dive';
import type { Builder, Level } from './level';
import { v3 } from './math';
import { createTerrain, terrainFace } from './terrain';

export const COAST_SPILLWAY = {
  west: 1153.55, east: 1174.85, sea: 216, bank: 226.55, shelf: 232.08, shelfY: -2,
  volume: { id: 'ck_service_spillway', surfaceY: -2.35, bottomY: -3.8 },
  westMouth: v3(1155.05, -2, 224.45),
  eastMouth: v3(1173.75, -2, 224.45),
  westJoin: v3(1155.05, -2, 232),
  eastJoin: v3(1173.75, -2, 232),
  dryCenterZ: 229.25,
  saddle: { x: 1164.8, width: 2.65, fromZ: 221.9, toZ: 226.68, lowY: -3.7, topY: -2 },
  sightWest: v3(1155.05, -2, 230.65),
  sightEast: v3(1173.75, -2, 230.65),
} as const;

const L = COAST_SPILLWAY;
// Cross sections from the Receiving end to the cold-store end.
// The dry high center and wet bottom meet the fixed shelf at their respective end mouths.
export const SPILLWAY_STATIONS = [
  { x: L.west, wetY: -2, dryY: -2 },
  { x: 1156.05, wetY: -2, dryY: -2 },
  { x: 1160.45, wetY: -3.8, dryY: -1.82 },
  { x: 1164.8, wetY: -3.7, dryY: -1.92 },
  { x: 1168.25, wetY: -3.65, dryY: -1.82 },
  { x: 1172.7, wetY: -2, dryY: -2 },
  { x: L.east, wetY: -2, dryY: -2 },
] as const;

export const SPILLWAY_SEA_OPENING = { west: L.west - .28, east: L.east + .28, south: L.sea - .28, north: L.shelf };
const installed = new WeakSet<Level>();

export function hasCoastSpillway(level: Level) { return installed.has(level); }

export function coastSpillwayVolumeAt(x: number, z: number): DiveVolume | null {
  return x >= L.west && x <= L.east && z >= L.sea && z <= L.bank ? L.volume : null;
}

export function coastSpillwayDiveLookup(level: Level, baseline: (x: number, z: number) => DiveVolume | null | undefined) {
  return installed.has(level) ? (x: number, z: number) => baseline(x, z) ?? coastSpillwayVolumeAt(x, z) : baseline;
}

function spillwayTerrain() {
  const t = createTerrain(-5.2);
  const line = SPILLWAY_STATIONS.map(s => [
    v3(s.x, s.wetY, L.sea), v3(s.x, s.wetY, L.bank),
    v3(s.x, L.shelfY, L.bank + .11), v3(s.x, s.dryY, L.dryCenterZ), v3(s.x, L.shelfY, L.shelf),
  ]);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    for (let j = 1; j < a.length; j++) {
      const mat = j === 1 ? 'ck_sand' : j === 2 ? 'stone' : 'cobble';
      terrainFace(t, a[j - 1], a[j], b[j], mat);
      terrainFace(t, a[j - 1], b[j], b[j - 1], mat);
    }
  }
  return t;
}

export function appendCoastSpillway(level: Level, b: Builder) {
  if (installed.has(level)) return;
  level.colliders.push(makeTerrain('ck_service_spillway_grade', spillwayTerrain()));
  const box = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string) =>
    b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2,
      (z1 - z0) / 2, mat, 0, 'ck_service_spillway_' + id);
  const H = SPILLWAY_SEA_OPENING;
  box('seawall', H.west, -4.25, H.south, H.east, -.68, L.sea, 'stone');
  box('west_retainer', H.west, -4.25, L.sea, L.west, -.68, L.shelf, 'stone');
  box('east_retainer', L.east, -4.25, L.sea, H.east, -.68, L.shelf, 'stone');

  const { x, width, fromZ, toZ, lowY, topY } = L.saddle;
  const [left, right] = [x - width / 2, x + width / 2];
  for (const [id, a, z] of [['west', 1156.05, left], ['east', right, 1172.7]] as const) {
    box('edge_' + id, a, -3.95, L.bank - .09, z, -1.12, L.bank + .16, 'stone');
  }
  b.ramp(x, lowY, fromZ, x, topY, toZ, width, 'cobble', .3).id = 'ck_service_spillway_saddle';
  for (const side of [-1, 1]) {
    const sideX = x + side * (width / 2 - .07);
    b.ramp(sideX, lowY + .55, fromZ, sideX, topY + .55, toZ, .14, 'iron', .56).id = 'ck_service_spillway_saddle_rail_' + side;
  }

  const sign = (id: string, pos: ReturnType<typeof v3>, yaw: number, title: string, text: string[]) => {
    level.signs.push({ id: 'ck_service_spillway_' + id, pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, .82, { text: title });
  };
  sign('receiving', L.sightWest, 0, 'SPILLWAY / RECEIVING SIDE', [
    'For the wreck and the Receiving tide walk, follow the old shelf west. This cut runs east to the cold-store side.',
    'The striped slopes walk out at either end. The pale middle ramp climbs straight to the dry bank.',
  ]);
  sign('cold_store', L.sightEast, 0, 'SPILLWAY / COLD-STORE SIDE', [
    'The cold-store hatch is inland above the shelf. The dry bank beside the cut leads back toward Receiving.',
    'Turn up the pale middle ramp if you rose before the end. The raised bank and the old tide walk stay dry.',
  ]);
  installed.add(level);
}
