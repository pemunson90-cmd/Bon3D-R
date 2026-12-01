import { CHUNK_SIZE, type ChunkData, type Point, type Portal, type Prop, type RegionDef } from './contracts.ts';

// Reversible proving-ground geography, not canonical game content.
const spawn = (): Point => ({ x: 0, z: 0 });
const portal = (id: string, label: string, x: number, z: number, target: string,
  kind: Portal['kind'] = 'walk'): Portal => ({ id, label, x, z, target, kind, arrival: spawn() });
const pickups = (id: string, stamp: string, seal: string) => [
  { id: `${id}:stamp`, label: stamp, x: 3, z: 0 },
  { id: `${id}:seal`, label: seal, x: 18, z: 12 },
];

export const REGIONS: RegionDef[] = [
  {
    id: 'dead-end', name: 'Dead End', subtitle: 'Departure green', theme: 'town', seed: 1201, radius: 2,
    spawn: spawn(), sky: 0x27263f, ground: 0x63775c, accent: 0xf4b969,
    portals: [portal('dead-end:city', 'Franken Line to Necropolis', 20, 0, 'necropolis', 'rail')],
    pickups: pickups('dead-end', 'Departure stamp', 'Green seal'),
    landmark: { x: 8, z: -8, label: 'Last departure bell' },
    description: 'The departure green loops around a low ridge. Collect both keepsakes, then board the golden arch for the city.',
  },
  {
    id: 'necropolis', name: 'Necropolis', subtitle: 'The municipal junction', theme: 'city', seed: 1202, radius: 2,
    spawn: spawn(), sky: 0x20283c, ground: 0x62627b, accent: 0xbca0ff,
    portals: [
      portal('necropolis:town', 'Franken Line to Dead End', -20, 0, 'dead-end', 'rail'),
      portal('necropolis:wood', 'East gate to Mourning Wood', 20, 0, 'mourning-wood'),
      portal('necropolis:archive', 'Enter the Municipal Archive', 0, -20, 'archive', 'interior'),
      portal('necropolis:coast', 'Franken Line to Dead Sea', 0, 20, 'coast', 'rail'),
    ],
    pickups: pickups('necropolis', 'Transit stamp', 'Municipal seal'),
    landmark: { x: 8, z: -8, label: 'Clock of perpetual office hours' },
    description: 'Four routes meet below the clock. The archive has an improbable second exit; the rail reaches the coast.',
  },
  {
    id: 'mourning-wood', name: 'Mourning Wood', subtitle: 'Roots and returning paths', theme: 'forest', seed: 1203, radius: 2,
    spawn: spawn(), sky: 0x24453f, ground: 0x49774a, accent: 0xc7e978,
    portals: [
      portal('mourning-wood:city', 'West gate to Necropolis', -20, 0, 'necropolis'),
      portal('mourning-wood:canopy', 'Climb to the canopy', 0, -20, 'canopy', 'interior'),
      portal('mourning-wood:coast', 'Follow the root path to Dead Sea', 22, 0, 'coast'),
    ],
    pickups: pickups('mourning-wood', 'Root stamp', 'Woodland seal'),
    landmark: { x: 8, z: -8, label: 'The elderly sapling' },
    description: 'Long rolling hills cross the streaming boundaries. The living landmark points toward a separate canopy region.',
  },
  {
    id: 'archive', name: 'Municipal Archive', subtitle: 'More inside than outside', theme: 'interior', seed: 1204, radius: 1,
    spawn: spawn(), sky: 0x252033, ground: 0x856951, accent: 0xffc68b,
    portals: [
      portal('archive:city', 'Return to Necropolis', -20, 0, 'necropolis', 'interior'),
      portal('archive:canopy', 'Take the misfiled canopy exit', 20, 0, 'canopy', 'interior'),
    ],
    pickups: pickups('archive', 'Filed stamp', 'Archive seal'),
    landmark: { x: 8, z: -8, label: 'The pending pile' },
    description: 'An independent interior with its own footprint. Every collected record survives unloading, including the misfiled exit.',
  },
  {
    id: 'coast', name: 'Dead Sea Resort', subtitle: 'The beach beyond the timetable', theme: 'coast', seed: 1205, radius: 2,
    spawn: spawn(), sky: 0x75a8b6, ground: 0xc2b383, accent: 0x70ecda,
    portals: [
      portal('coast:city', 'Franken Line to Necropolis', -20, 0, 'necropolis', 'rail'),
      portal('coast:wood', 'Follow the roots to Mourning Wood', 0, -20, 'mourning-wood'),
    ],
    pickups: pickups('coast', 'Resort stamp', 'Tidal seal'),
    landmark: { x: 8, z: -8, label: 'Low tide lighthouse' },
    description: 'Bright dunes and a broad basin contrast with the city. The roots offer a second route back through the forest.',
  },
  {
    id: 'canopy', name: 'Mourning Wood Canopy', subtitle: 'A region above the roots', theme: 'sky', seed: 1206, radius: 2,
    spawn: spawn(), sky: 0x8aa7ad, ground: 0x5e9271, accent: 0xf6dda0,
    portals: [
      portal('canopy:wood', 'Descend to Mourning Wood', -20, 0, 'mourning-wood', 'interior'),
      portal('canopy:archive', 'Enter the misfiled archive door', 20, 0, 'archive', 'interior'),
    ],
    pickups: pickups('canopy', 'Canopy stamp', 'High branch seal'),
    landmark: { x: 8, z: -8, label: 'Branch office' },
    description: 'A separate upper landscape. The archive shortcut completes a loop across three independently owned region lifetimes.',
  },
];

export function regionById(id: string): RegionDef {
  const region = REGIONS.find(item => item.id === id);
  if (!region) throw new Error(`Unknown region: ${id}`);
  return region;
}

export function chunkKey(regionId: string, cx: number, cz: number): string { return `${regionId}/${cx}/${cz}`; }
export function chunkCoords(x: number, z: number): { cx: number; cz: number } {
  return { cx: Math.floor((x + CHUNK_SIZE / 2) / CHUNK_SIZE), cz: Math.floor((z + CHUNK_SIZE / 2) / CHUNK_SIZE) };
}

function rawHeight(region: RegionDef, x: number, z: number): number {
  switch (region.theme) {
    case 'town': return 0.6 * Math.sin(x / 15) * Math.sin(z / 13) + 0.9 * (1 - Math.cos(z / 23));
    case 'city': return 0.35 * (1 - Math.cos(x / 11)) * (1 - Math.cos(z / 11));
    case 'forest': return 2.4 * Math.sin(x / 17) * Math.cos(z / 21) + 1.4 * Math.sin(z / 13);
    case 'interior': return 0;
    case 'coast': return 0.8 * Math.sin(x / 16) + 0.6 * Math.sin(z / 11) + 1.6 * (1 - Math.cos((z + 4) / 25));
    case 'sky': return 1.8 * Math.sin(x / 20) + 1.3 * Math.cos(z / 16) - 1.3;
  }
}

// Match the two triangles rendered in every 2 m grid square, including seams.
export function heightAt(region: RegionDef, x: number, z: number): number {
  const step = CHUNK_SIZE / 12;
  const x0 = Math.floor(x / step) * step, z0 = Math.floor(z / step) * step;
  const tx = (x - x0) / step, tz = (z - z0) / step;
  const h00 = rawHeight(region, x0, z0), h10 = rawHeight(region, x0 + step, z0);
  const h01 = rawHeight(region, x0, z0 + step), h11 = rawHeight(region, x0 + step, z0 + step);
  return tx + tz <= 1
    ? h00 + tx * (h10 - h00) + tz * (h01 - h00)
    : h11 + (1 - tx) * (h01 - h11) + (1 - tz) * (h10 - h11);
}

// Mulberry32 follows the existing simulation's small deterministic PRNG pattern.
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

function belongs(point: Point, cx: number, cz: number): boolean {
  const chunk = chunkCoords(point.x, point.z);
  return chunk.cx === cx && chunk.cz === cz;
}

const kinds: Record<RegionDef['theme'], Prop['kind'][]> = {
  town: ['rock', 'tree', 'arch'], city: ['tower', 'tower', 'arch'], forest: ['tree', 'mushroom', 'tree'],
  interior: ['crate', 'tower', 'crate'], coast: ['rock', 'arch', 'tree'], sky: ['tree', 'mushroom', 'rock'],
};
const landmarks: Record<RegionDef['theme'], Prop['kind']> = {
  town: 'arch', city: 'tower', forest: 'tree', interior: 'crate', coast: 'tower', sky: 'tree',
};

export function buildChunk(region: RegionDef, cx: number, cz: number): ChunkData {
  if (!Number.isInteger(cx) || !Number.isInteger(cz) || Math.abs(cx) > region.radius || Math.abs(cz) > region.radius) {
    throw new Error(`Chunk outside ${region.id}: ${cx},${cz}`);
  }
  const divisions = 12, row = divisions + 1, step = CHUNK_SIZE / divisions;
  const positions = new Float32Array(row * row * 3), colors = new Float32Array(row * row * 3);
  const indices = new Uint16Array(divisions * divisions * 6);
  const base = [(region.ground >> 16 & 255) / 255, (region.ground >> 8 & 255) / 255, (region.ground & 255) / 255];
  const ox = cx * CHUNK_SIZE - CHUNK_SIZE / 2, oz = cz * CHUNK_SIZE - CHUNK_SIZE / 2;
  for (let iz = 0; iz < row; iz++) for (let ix = 0; ix < row; ix++) {
    const x = ox + ix * step, z = oz + iz * step, y = rawHeight(region, x, z), offset = (iz * row + ix) * 3;
    positions.set([x, y, z], offset);
    const slopeX = rawHeight(region, x + 0.5, z) - rawHeight(region, x - 0.5, z);
    const slopeZ = rawHeight(region, x, z + 0.5) - rawHeight(region, x, z - 0.5);
    const shade = Math.max(0.63, Math.min(1.15, 0.88 - slopeX * 0.2 + slopeZ * 0.1));
    const path = Math.min(Math.abs(x), Math.abs(z)) < 2.1;
    const checker = region.theme === 'interior' && (Math.floor(x / 4) + Math.floor(z / 4)) % 2 === 0 ? 0.9 : 1;
    for (let c = 0; c < 3; c++) colors[offset + c] = Math.min(1, base[c] * shade * checker + (path ? 0.11 : 0));
  }
  let cursor = 0;
  for (let iz = 0; iz < divisions; iz++) for (let ix = 0; ix < divisions; ix++) {
    const a = iz * row + ix, b = a + 1, c = a + row, d = c + 1;
    indices.set([a, c, b, b, c, d], cursor); cursor += 6;
  }
  const rand = random(region.seed ^ Math.imul(cx + 31, 73856093) ^ Math.imul(cz + 37, 19349663));
  const props: Prop[] = [];
  const protectedPoints: Point[] = [region.spawn, region.landmark, ...region.portals, ...region.pickups];
  for (let n = 0; n < 12; n++) {
    const x = ox + 2 + rand() * (CHUNK_SIZE - 4), z = oz + 2 + rand() * (CHUNK_SIZE - 4);
    const scale = 0.75 + rand() * 0.8, kind = kinds[region.theme][n % kinds[region.theme].length];
    // Cross paths and interactables stay clear; props are visual scenery in this candidate.
    if (Math.min(Math.abs(x), Math.abs(z)) < 3.8 || protectedPoints.some(p => Math.hypot(p.x - x, p.z - z) < 4.5)) continue;
    props.push({ x, z, scale, kind });
  }
  if (belongs(region.landmark, cx, cz)) {
    props.push({ x: region.landmark.x, z: region.landmark.z, kind: landmarks[region.theme], scale: 2.6, color: region.accent });
  }
  return {
    key: chunkKey(region.id, cx, cz), region: region.id, cx, cz, positions, colors, indices, props,
    pickups: region.pickups.filter(item => belongs(item, cx, cz)),
    portals: region.portals.filter(item => belongs(item, cx, cz)),
    bytes: positions.byteLength + colors.byteLength + indices.byteLength,
  };
}
