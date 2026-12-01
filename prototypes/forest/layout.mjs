// Shared geometry for this isolated, provisional atlas #1 prototype.
export const EXTENT = 54;
export const SPAWN = { x: 0, z: 28 };
export const TREE = { x: 0, z: 0, radius: 4.1 };
export const ROOT_TUNNEL = { x: -20, z: 3, length: 14, width: 3.4, ceiling: 1.15, roofThickness: 0.45 };
export const CANOPY = { radius: 9, width: 3.6, y: 11 };
export const PATH_WIDTH = 3.4;
export const STREAM_DRAFT = { x: 23, z: 8, radius: 3.2, ceiling: 7 };
const gaussian = (x, z, cx, cz, sx, sz) => Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2);
export function terrainHeight(x, z) {
  const groveBlend = Math.max(0, Math.min(1, (x - 29) / 10)) * Math.max(0, Math.min(1, (-z - 16) / 10));
  return 0.55 * Math.sin(x * 0.12) * Math.cos(z * 0.11)
    + 3.8 * gaussian(x, z, 22, -18, 14, 16)
    + 2.4 * gaussian(x, z, -28, 23, 12, 14)
    + 1.6 * gaussian(x, z, 0, 0, 13, 15)
    - 2.9 * gaussian(x, z, -20, 0, 6, 21)
    - 1.6 * gaussian(x, z, 23, 8, 4, 26)
    + 1.1 * gaussian(x, z, 0, 29, 18, 7)
    + groveBlend * (2.8 * gaussian(x, z, 43, -38, 10, 12) - 0.7 * gaussian(x, z, 35, -28, 5, 6));
}
const groveFloor = terrainHeight(36, -27);
export const GROVE = {
  npc: { x: 33, z: -28 }, radius: 15,
  pad: { x: 36, z: -27, radius: 1.65, launch: 18 },
  rings: [
    { x: 38, y: groveFloor + 7, z: -30, radius: 1.55 },
    { x: 42, y: groveFloor + 6, z: -32, radius: 1.55 },
    { x: 46, y: groveFloor + 4.2, z: -29, radius: 1.55 },
  ],
  landing: { x: 48, y: groveFloor + 2.7, z: -26, radius: 2.6 },
  tree: { x: 49, z: -37, radius: 1.5, height: 8.5 },
  draft: { x: 36, z: -27, radius: 3.2, ceiling: 27 },
};
export const GROVE_RETURN_PATH = [
  { x: 33, y: terrainHeight(33, -28) + 0.04, z: -28 },
  { x: 29, y: 6, z: -22 },
  { x: 21, y: 9, z: -16 },
  { x: 12, y: 11, z: -9 },
  { x: 6.4, y: 11, z: -6.4 },
];
export const OBJECTS = {
  weight: { x: -18, z: -8 },
  plate: { x: -14, z: -12 },
  vane: { x: -8, z: -13 },
  seed: { x: -15, z: -6 },
  reward: { x: 0, y: 11, z: -9 },
  home: { x: 0, z: 28 },
};
export const GROWTH_PATH = [
  { x: -15, y: terrainHeight(-15, -6) + 0.04, z: -6 },
  { x: -13, y: 4, z: -1 },
  { x: -11, y: 7, z: 5 },
  { x: -6, y: 11, z: 7 },
];
export const RETURN_PATH = [
  { x: 9, y: 11, z: 0 },
  { x: 16, y: 7, z: 8 },
  { x: 16, y: 3, z: 18 },
  { x: 6, y: terrainHeight(6, 28) + 0.04, z: 28 },
];
export const SPORES = [
  { id: 'root-mouth', x: -20, z: 9 },
  { id: 'root-heart', x: -20, z: 0 },
  { id: 'nursery', x: -24, z: -13 },
  { id: 'canopy-west', x: -9, y: 11, z: 0 },
  { id: 'canopy-east', x: 8.3, y: 11, z: -3.5 },
  { id: 'stream', x: 25, z: 18 },
];
export const ROUTE_HINTS = {
  root: [{x:0,z:28},{x:-12,z:20},{x:-20,z:13},{x:-20,z:-6},{x:-18,z:-8}],
  growth: GROWTH_PATH,
  return: RETURN_PATH,
};

export function segmentProjection(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const raw = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz);
  const t = Math.max(0, Math.min(1, raw));
  return { t, raw, distance: Math.hypot(x - a.x - dx * t, z - a.z - dz * t), y: a.y + (b.y - a.y) * t };
}

export function pathSurfaces(x, z, path, width = PATH_WIDTH) {
  const heights = [];
  for (let i = 0; i < path.length - 1; i++) {
    const p = segmentProjection(x, z, path[i], path[i + 1]);
    if (p.distance <= width / 2) heights.push(p.y);
  }
  return heights;
}

export function surfacesAt(x, z, state) {
  const ground = terrainHeight(x, z);
  const surfaces = [{ y: ground, id: 'ground' }];
  if (inRootTunnel(x, z)) surfaces.push({ y: ground + ROOT_TUNNEL.ceiling + ROOT_TUNNEL.roofThickness, id: 'root-roof' });
  if (Math.abs(Math.hypot(x, z) - CANOPY.radius) <= CANOPY.width / 2) surfaces.push({ y: CANOPY.y, id: 'canopy' });
  if (state.growth > 0) {
    for (const y of pathSurfaces(x, z, GROWTH_PATH)) surfaces.push({ y: ground + (y - ground) * state.growth, id: 'growth' });
  }
  if (state.flags.canopyReward) {
    for (const y of pathSurfaces(x, z, RETURN_PATH)) surfaces.push({ y, id: 'return' });
  }
  if (Math.hypot(x - GROVE.landing.x, z - GROVE.landing.z) <= GROVE.landing.radius) surfaces.push({ y: GROVE.landing.y, id: 'grove-landing' });
  if (state.grove?.choice === 'bridge') {
    for (const y of pathSurfaces(x, z, GROVE_RETURN_PATH)) surfaces.push({ y, id: 'grove-bridge' });
  }
  return surfaces;
}

export function inRootTunnel(x, z, margin = 0) {
  return Math.abs(x - ROOT_TUNNEL.x) < ROOT_TUNNEL.width / 2 + margin
    && Math.abs(z - ROOT_TUNNEL.z) < ROOT_TUNNEL.length / 2 + margin;
}
