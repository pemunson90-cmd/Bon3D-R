import { makeTerrain } from './colliders';
import type { Builder, Level } from './level';
import { v3 } from './math';
import { createTerrain, terrainFace } from './terrain';

const bedY = -7.6;
const shelfY = -2;
const columns = [1112, 1120, 1122.5, 1125, 1133] as const;

// Each section runs from the west down-grade across the breakwater to the east up-grade.
const sections = [
  { z: 203, westY: bedY, spineY: bedY, eastY: bedY },
  { z: 210, westY: bedY, spineY: bedY, eastY: bedY },
  { z: 216, westY: -7.1, spineY: -4.8, eastY: -6.65 },
  { z: 221, westY: -5.6, spineY: -1.65, eastY: -5.45 },
  { z: 227, westY: -3.55, spineY: -1.45, eastY: -3.45 },
  { z: 232, westY: shelfY, spineY: -1.45, eastY: shelfY },
] as const;
const first = sections[0], last = sections[sections.length - 1];
const westX = (columns[0] + columns[1]) / 2;
const eastX = (columns[3] + columns[4]) / 2;

export const COAST_SALVAGE = {
  activity: 'ck_salvage_cradle',
  done: 'ck_salvage_crate_received',
  board: 'ck_salvage_loading_board',
  volume: { id: 'ck_salvage_basin', surfaceY: -2.35, bottomY: bedY },
  bounds: { minX: columns[0], maxX: columns[4], minZ: first.z, maxZ: last.z },
  wall: { thickness: .85, topY: -1.45 },
  entry: v3(westX, shelfY, 235.3),
  loader: v3(columns[2], bedY, 205.2),
  receiver: v3(eastX + 2.25, shelfY, 237.15),
  highCatch: v3(eastX + 1.6, -2.98, 215.3),
  stages: [
    { pos: v3(westX, sections[3].westY, sections[3].z), radius: 2.8 },
    { pos: v3(columns[2], bedY, 208), radius: 2.7, grounded: true },
    { pos: v3(eastX, sections[4].eastY, sections[4].z), radius: 2.8 },
    { pos: v3(eastX, shelfY, 235.3), radius: 1.7, grounded: true },
  ],
} as const;

export function coastSalvageVolumeAt(x: number, z: number) {
  const { minX, minZ, maxX, maxZ } = COAST_SALVAGE.bounds;
  return x >= minX && x <= maxX && z >= minZ && z <= maxZ ? COAST_SALVAGE.volume : null;
}

/** The grade markings are interpolated over the same lane profiles as the mesh. */
export function coastSalvageGradeMarks() {
  const marks: { pos: ReturnType<typeof v3>; pitch: number; returning: boolean }[] = [];
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i];
    for (const [x, key, returning] of [[westX, 'westY', false], [eastX, 'eastY', true]] as const) {
      const pitch = -Math.atan2(b[key] - a[key], b.z - a.z);
      for (const t of [.28, .72]) {
        marks.push({ pos: v3(x, a[key] + (b[key] - a[key]) * t + .055, a.z + (b.z - a.z) * t), pitch, returning });
      }
    }
  }
  return marks;
}

function bedTerrain() {
  const bottom = bedY - 1.2;
  const mesh = createTerrain(bottom);
  const rows = sections.map(({ z, westY, spineY, eastY }) =>
    [westY, westY, spineY, eastY, eastY].map((y, i) => v3(columns[i], y, z)));
  for (let j = 1; j < rows.length; j++) {
    const near = rows[j - 1], far = rows[j];
    for (let i = 1; i < columns.length; i++) {
      const mat = j === 1 ? 'ck_cave' : i === 1 || i === 4 ? 'cobble' : 'stone';
      terrainFace(mesh, near[i - 1], far[i - 1], far[i], mat);
      terrainFace(mesh, near[i - 1], far[i], near[i], mat);
    }
  }
  const perimeter = [...rows[0], ...rows.slice(1).map(row => row[columns.length - 1]),
    ...rows[rows.length - 1].slice(0, -1).reverse(),
    ...rows.slice(1, -1).reverse().map(row => row[0])];
  for (const [i, a] of perimeter.entries()) {
    const b = perimeter[(i + 1) % perimeter.length];
    const lowA = v3(a.x, bottom, a.z), lowB = v3(b.x, bottom, b.z);
    terrainFace(mesh, a, b, lowB, 'ck_cave');
    terrainFace(mesh, a, lowB, lowA, 'ck_cave');
  }
  return mesh;
}

export function appendCoastSalvage(level: Level, builder: Builder, zone: string) {
  const { bounds, wall, volume, entry, loader, receiver, highCatch, stages } = COAST_SALVAGE;
  const { minX, minZ, maxX, maxZ } = bounds;
  const thickness = wall.thickness / 2;
  const bottom = volume.bottomY - .35;
  const halfHeight = (wall.topY - bottom) / 2;
  const wallY = bottom + halfHeight;
  level.colliders.push(makeTerrain('ck_salvage_terrain', bedTerrain()));
  for (const [name, x] of [['west', minX - thickness], ['east', maxX + thickness]] as const) {
    builder.box(x, wallY, (minZ + maxZ) / 2, thickness, halfHeight, (maxZ - minZ) / 2,
      'ck_cave', 0, 'ck_salvage_wall_' + name);
  }
  builder.box((minX + maxX) / 2, wallY, minZ - thickness, (maxX - minX) / 2 + wall.thickness,
    halfHeight, thickness, 'ck_cave', 0, 'ck_salvage_wall_sea');
  builder.box(loader.x, loader.y + .15, loader.z, 2.6, .15, .92, 'iron', 0, 'ck_salvage_loader_plinth');
  builder.box(receiver.x, receiver.y + .34, receiver.z, .82, .34, .63, 'plank', 0, 'ck_salvage_receiving_rack');
  level.activities.push({
    id: COAST_SALVAGE.activity, name: 'Send the tide crate ashore', zone, flag: COAST_SALVAGE.done, localFavor: false,
    description: 'Follow the brass marks down to the loading cradle. Reach its loading ring, then follow the pale marks up to receiving.',
    reward: 'The tide crate is in the receiving rack. Both grades stay open.',
    stages: [{ pos: entry, radius: 1.6 }, ...stages],
  });
  const sign = (id: string, pos: ReturnType<typeof v3>, title: string, text: string[], yaw = 0) => {
    level.signs.push({ id, pos, title, text, yaw });
    builder.prop('sign', pos.x, pos.y, pos.z, yaw, .85, { text: title });
  };
  sign('ck_salvage_from_shore', v3(1147.6, 0, 250), 'TIDE SHELF / SALVAGE', [
    'Take the existing slope down to the tide shelf. Turn west for the brass loading board or go straight for ballast practice.',
  ], Math.PI);
  sign(COAST_SALVAGE.board, v3(entry.x - 2.7, entry.y, entry.z + .3), 'TIDE CRATE / LOADING BOARD', [
    'The brass grade runs down the west side of this breakwater. Reach the ring at the deep cradle to signal the hoist.',
    'Follow the pale grade on the east side back to receiving. Either slope is a walk-out. A high catch hangs above the east grade if you want to try your ascent control.',
    'With Tap to Float, wait until the crate is on the chain before tapping {jump}.',
  ], Math.PI);
  sign('ck_salvage_receiving_sign', v3(receiver.x + 1.9, receiver.y, receiver.z + .15), 'TIDE CRATE / RECEIVING', [
    'The pale grade below this rack leads back to the loading cradle. Both ways stay open.',
  ], Math.PI);
  level.collectibles.push({ id: 'ck_salvage_high_catch', type: 'fragment', zone, pos: highCatch, optional: true });
}
