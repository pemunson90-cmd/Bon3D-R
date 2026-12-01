import { CHUNK_SIZE, type ChunkData, type Point, type Portal, type Prop, type RegionDef, type RegionTask } from './contracts.ts';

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
    id: 'necropolis', name: 'Necropolis', subtitle: 'The municipal junction', theme: 'city', seed: 1202, radius: 3,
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
    id: 'mourning-wood', name: 'Mourning Wood', subtitle: 'Roots and returning paths', theme: 'forest', seed: 1203, radius: 3,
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
    id: 'coast', name: 'Dead Sea Resort', subtitle: 'The beach beyond the timetable', theme: 'coast', seed: 1205, radius: 3,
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
  {
    id: 'scareground', name: 'Scareground', subtitle: 'The maintenance midway', theme: 'town', seed: 1207, radius: 3,
    spawn: spawn(), sky: 0x382348, ground: 0x965f83, accent: 0xffcc67,
    portals: [portal('scareground:city', 'Midway rail to Necropolis', -26, 0, 'necropolis', 'rail'),
      portal('scareground:heights', 'Ride the mountain service line', 26, 0, 'heights', 'rail')],
    pickups: [{ id: 'scareground:stamp', label: 'Midway stamp', x: 4, z: 0 },
      { id: 'scareground:seal', label: 'Outer circuit seal', x: 48, z: 24 },
      { id: 'scareground:permit', label: 'Maintenance permit', x: -42, z: -32 }],
    landmark: { x: 12, z: -12, label: 'The stationary thrill ride' },
    description: 'The midway curves over concentric berms. Inspect the high ticket desk, roll the service lane, then stand at the release lever to open a direct coastal shuttle.',
  },
  {
    id: 'heights', name: 'Bone Chilling Heights', subtitle: 'Three shelters and a very long lift', theme: 'sky', seed: 1208, radius: 3,
    spawn: spawn(), sky: 0xa3bed4, ground: 0xb4c9d4, accent: 0x8cecff,
    portals: [portal('heights:midway', 'Mountain service line to Scareground', -26, 0, 'scareground', 'rail'),
      portal('heights:nile', 'Cross the thawing pass to De Nile', 26, 0, 'de-nile')],
    pickups: [{ id: 'heights:stamp', label: 'Shelter stamp', x: 3, z: 0 },
      { id: 'heights:seal', label: 'Ridge seal', x: 48, z: 38 },
      { id: 'heights:permit', label: 'Lift permit', x: -56, z: -32 }],
    landmark: { x: 10, z: -12, label: 'Unseasonably tall cairn' },
    description: 'Broad ridges stretch across forty-nine chunks. Service the shelter circuit to open the local ridge lift: its far landing stays in this region but needs a fresh neighborhood.',
  },
  {
    id: 'de-nile', name: 'De Nile', subtitle: 'The sand-shift survey', theme: 'coast', seed: 1209, radius: 3,
    spawn: spawn(), sky: 0xc7a581, ground: 0xc6975c, accent: 0xffe09b,
    portals: [portal('de-nile:heights', 'Return through the thawing pass', -26, 0, 'heights'),
      portal('de-nile:industry', 'Freight tunnel to Industrial Reanimation', 26, 0, 'industry', 'interior')],
    pickups: [{ id: 'de-nile:stamp', label: 'Excavation stamp', x: 3, z: 0 },
      { id: 'de-nile:seal', label: 'Dune seal', x: 46, z: 40 },
      { id: 'de-nile:permit', label: 'Surveyor permit', x: -48, z: -32 }],
    landmark: { x: 10, z: -12, label: 'The modest obelisk' },
    description: 'Long dunes hide the far survey markers. File three field readings to open an archive door, connecting an enormous landscape to a compact interior.',
  },
  {
    id: 'industry', name: 'Industrial Reanimation', subtitle: 'The freight pressure yard', theme: 'city', seed: 1210, radius: 3,
    spawn: spawn(), sky: 0x354048, ground: 0x657a78, accent: 0xffae63,
    portals: [portal('industry:nile', 'Freight tunnel to De Nile', -26, 0, 'de-nile', 'interior'),
      portal('industry:kitchen', 'Loading hatch to Bone Appetit', 26, 0, 'kitchen', 'interior')],
    pickups: [{ id: 'industry:stamp', label: 'Freight stamp', x: 3, z: 0 },
      { id: 'industry:seal', label: 'Pressure-yard seal', x: 50, z: 36 },
      { id: 'industry:permit', label: 'Service permit', x: -52, z: -28 }],
    landmark: { x: 10, z: -12, label: 'The unpaid overtime stack' },
    description: 'Service lanes run between factory silhouettes. Prime the control post, roll through the low duct marker and return upright to release the forest freight shortcut.',
  },
  {
    id: 'kitchen', name: 'Bone Appetit', subtitle: 'An improbably large pantry', theme: 'interior', seed: 1211, radius: 2,
    spawn: spawn(), sky: 0x4c3433, ground: 0xb38968, accent: 0xffcb95,
    portals: [portal('kitchen:industry', 'Loading hatch to the freight yard', -26, 0, 'industry', 'interior'),
      portal('kitchen:beyond', 'Take the upper service hatch', 26, 0, 'beyond', 'interior')],
    pickups: [{ id: 'kitchen:stamp', label: 'Pantry stamp', x: 3, z: 0 },
      { id: 'kitchen:seal', label: 'Countertop seal', x: 40, z: 30 },
      { id: 'kitchen:permit', label: 'Stockroom permit', x: -36, z: -28 }],
    landmark: { x: 10, z: -12, label: 'The stock pot tower' },
    description: 'The pantry is larger than its loading hatch suggests. Count the shelves, roll the flour chute and stamp the dispatch note to open a town return hatch.',
  },
  {
    id: 'beyond', name: 'The Great Beyond', subtitle: 'The observation causeways', theme: 'sky', seed: 1212, radius: 4,
    spawn: spawn(), sky: 0x293454, ground: 0x6f7aab, accent: 0xded0ff,
    portals: [portal('beyond:kitchen', 'Descend the upper service hatch', -26, 0, 'kitchen', 'interior'),
      portal('beyond:coast', 'Observation rail to Dead Sea', 26, 0, 'coast', 'rail')],
    pickups: [{ id: 'beyond:stamp', label: 'Observation stamp', x: 3, z: 0 },
      { id: 'beyond:seal', label: 'Distant causeway seal', x: 78, z: 56 },
      { id: 'beyond:permit', label: 'Telescope permit', x: -76, z: -50 }],
    landmark: { x: 10, z: -12, label: 'The skyward filing cabinet' },
    description: 'Eighty-one chunks of rolling causeways test distant return paths. Align three observation posts to open a canopy return with a far landing.',
  },
];

// Task routes are ordinary walkable places with visible stage markers, not separate minigame scenes.
const task = (id: string, title: string, instruction: string, span: number, rewardFlag: string): RegionTask => ({
  id, title, instruction, rewardFlag,
  stages: [{ x: 0, z: span, form: 'upright' }, { x: -span, z: span, form: 'torso' }, { x: -span, z: 0, form: 'upright' }],
});
const taskEntries: [string, string, string, number, string][] = [
  ['dead-end', 'Departure audit', 'Stand at the roster, roll the delivery lane, then stand at the bell. Opens the pantry return hatch.', 28, 'route:town-pantry'],
  ['necropolis', 'Municipal relay', 'Stand at the clerk post, roll the dispatch lane, then stand at the seal desk. Opens the forest express.', 40, 'route:city-forest'],
  ['mourning-wood', 'Root inspection', 'Stand at the sap gauge, roll the root lane, then stand at the canopy notice. Opens the city express.', 42, 'route:forest-city'],
  ['archive', 'Misfiled dispatch', 'Stand at reception, roll the low stack lane, then stand at dispatch. Opens the dune archive link.', 24, 'route:archive-nile'],
  ['coast', 'Tidal delivery', 'Stand at the tide post, roll the beach delivery lane, then stand at the shuttle board. Opens the midway shuttle.', 42, 'route:coast-midway'],
  ['canopy', 'Branch office relay', 'Stand at the lookout, roll the branch lane, then stand at the return post. Opens the observation shortcut.', 32, 'route:canopy-beyond'],
  ['scareground', 'Safety round', 'Stand at the ticket desk, roll the service lane, then stand at release. Opens the coastal shuttle.', 44, 'route:midway-coast'],
  ['heights', 'Shelter supply', 'Stand at the first shelter, roll the snow lane, then stand at the lift release. Opens the local ridge lift.', 52, 'route:ridge-lift'],
  ['de-nile', 'Field filing', 'Stand at the survey post, roll the dune lane, then stand at the filing desk. Opens the archive door.', 46, 'route:nile-archive'],
  ['industry', 'Pressure release', 'Stand at the control post, roll the duct lane, then stand at release. Opens the forest freight line.', 48, 'route:industry-forest'],
  ['kitchen', 'Stock and dispatch', 'Stand at the shelves, roll the flour chute, then stand at dispatch. Opens the town pantry hatch.', 32, 'route:pantry-town'],
  ['beyond', 'Observation alignment', 'Stand at the first post, roll the causeway lane, then stand at alignment. Opens the canopy shortcut.', 72, 'route:beyond-canopy'],
];
for (const [id, title, instruction, span, flag] of taskEntries) {
  const region = REGIONS.find(region => region.id === id)!;
  region.task = task(`${id}:service`, title, instruction, span, flag);
}
function addLink(from: string, id: string, label: string, x: number, z: number, target: string,
  kind: Portal['kind'], requires?: string, arrival: Point = spawn()) {
  REGIONS.find(region => region.id === from)!.portals.push({ ...portal(id, label, x, z, target, kind), requires, arrival });
}
addLink('necropolis', 'necropolis:midway', 'Midway rail to Scareground', 0, 52, 'scareground', 'rail');
addLink('coast', 'coast:beyond', 'Observation rail to The Great Beyond', 0, 52, 'beyond', 'rail', undefined, { x: 6, z: -46 });
addLink('dead-end', 'dead-end:pantry', 'Pantry hatch: finish Departure audit', 0, -30, 'kitchen', 'interior', 'route:town-pantry');
addLink('kitchen', 'kitchen:town', 'Town hatch: finish Stock and dispatch', 0, -30, 'dead-end', 'interior', 'route:pantry-town');
addLink('necropolis', 'necropolis:forest-express', 'Forest express: finish Municipal relay', 50, 0, 'mourning-wood', 'rail', 'route:city-forest', { x: 48, z: 24 });
addLink('mourning-wood', 'mourning-wood:city-express', 'City express: finish Root inspection', 50, 0, 'necropolis', 'rail', 'route:forest-city', { x: -48, z: -24 });
addLink('archive', 'archive:nile', 'Dune link: finish Misfiled dispatch', 0, -28, 'de-nile', 'interior', 'route:archive-nile', { x: 48, z: -24 });
addLink('de-nile', 'de-nile:archive', 'Archive door: finish Field filing', 0, -30, 'archive', 'interior', 'route:nile-archive');
addLink('coast', 'coast:midway', 'Midway shuttle: finish Tidal delivery', 34, 0, 'scareground', 'rail', 'route:coast-midway');
addLink('scareground', 'scareground:coast', 'Coastal shuttle: finish Safety round', 0, -30, 'coast', 'rail', 'route:midway-coast');
addLink('heights', 'heights:ridge-lift', 'Ridge lift: finish Shelter supply', 56, 0, 'heights', 'rail', 'route:ridge-lift', { x: -56, z: -32 });
addLink('industry', 'industry:wood', 'Forest freight: finish Pressure release', 0, -30, 'mourning-wood', 'rail', 'route:industry-forest');
addLink('mourning-wood', 'mourning-wood:industry', 'Freight path to Industrial Reanimation', 0, 56, 'industry', 'rail');
addLink('canopy', 'canopy:beyond', 'Observation shortcut: finish Branch office relay', 0, -32, 'beyond', 'interior', 'route:canopy-beyond', { x: 60, z: -40 });
addLink('beyond', 'beyond:canopy', 'Canopy shortcut: finish Observation alignment', 0, -40, 'canopy', 'interior', 'route:beyond-canopy', { x: 42, z: 24 });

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
  const radius = Math.hypot(x, z);
  switch (region.id) {
    case 'scareground': return 1.2 * Math.sin(radius / 10) + .45 * Math.sin(x / 8);
    case 'heights': return 5.5 * Math.sin(x / 28) * Math.cos(z / 32) + 2.2 * Math.sin(z / 21);
    case 'de-nile': return 2.8 * Math.sin(x / 19) * Math.cos(z / 31) + 1.1 * Math.sin(z / 12);
    case 'industry': return .65 * (1 - Math.cos(x / 8)) + .5 * (1 - Math.cos(z / 12));
    case 'kitchen': return 2.8 * Math.exp(-((x - 28) ** 2 + (z - 18) ** 2) / 450);
    case 'beyond': return 4.5 * Math.sin(x / 35) * Math.cos(z / 38) + 1.8 * Math.sin(z / 24);
  }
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

export function protectedRoutes(region: RegionDef): [Point, Point][] {
  const arrivals = REGIONS.flatMap(source => source.portals.filter(portal => portal.target === region.id).map(portal => portal.arrival));
  const stages = region.task?.stages ?? [];
  return [...region.portals, ...region.pickups, ...arrivals].map(point => [region.spawn, point] as [Point, Point])
    .concat(stages.map((point, index) => [index ? stages[index - 1] : region.spawn, point] as [Point, Point]));
}
function segmentDistance(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dz = b.z - a.z, lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / lengthSquared)) : 0;
  return Math.hypot(point.x - a.x - dx * t, point.z - a.z - dz * t);
}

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
  const protectedPoints: Point[] = [region.spawn, region.landmark, ...region.portals, ...region.pickups, ...(region.task?.stages ?? [])];
  const routes = protectedRoutes(region);
  for (let n = 0; n < 12; n++) {
    const x = ox + 2 + rand() * (CHUNK_SIZE - 4), z = oz + 2 + rand() * (CHUNK_SIZE - 4);
    const scale = 0.75 + rand() * 0.8, kind = kinds[region.theme][n % kinds[region.theme].length];
    // Cross paths and interactables stay clear; props are visual scenery in this candidate.
    if (Math.min(Math.abs(x), Math.abs(z)) < 3.8 || protectedPoints.some(p => Math.hypot(p.x - x, p.z - z) < 4.5)
      || routes.some(([a, b]) => segmentDistance({ x, z }, a, b) < 4)) continue;
    const themedColor = region.id === 'heights' ? 0xd0e3ed : region.id === 'de-nile' ? 0xb98850
      : region.id === 'industry' ? 0x657c7c : region.id === 'kitchen' ? 0xc59a74
      : region.id === 'beyond' ? 0xaba3ce : region.id === 'scareground' && n % 2 ? 0xbb718d : undefined;
    props.push({ x, z, scale, kind, color: themedColor });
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
