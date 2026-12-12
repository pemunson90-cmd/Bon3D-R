import * as THREE from 'three/webgpu';
import type { Collider } from '../sim/colliders';
import { clamp, lerp, smooth, type V3 } from '../sim/math';

type RGB = readonly [number, number, number];
type Painter = (u: number, v: number, grain: number) => RGB;
const TAU = 2 * Math.PI;
const fraction = (x: number) => x - Math.floor(x);
const wrap = (x: number, n: number) => ((x % n) + n) % n;

function hash(x: number, y: number, seed: number) {
  let h = Math.imul(x + 41, 0x1f123bb5) ^ Math.imul(y + 59, 0x5f356495) ^ Math.imul(seed, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function wash(u: number, v: number, columns: number, rows: number, seed: number) {
  const x = u * columns, y = v * rows, ix = Math.floor(x), iy = Math.floor(y);
  const dx = smooth(x - ix), dy = smooth(y - iy);
  const x0 = wrap(ix, columns), x1 = wrap(ix + 1, columns);
  const y0 = wrap(iy, rows), y1 = wrap(iy + 1, rows);
  return lerp(
    lerp(hash(x0, y0, seed), hash(x1, y0, seed), dx),
    lerp(hash(x0, y1, seed), hash(x1, y1, seed), dx),
    dy,
  );
}

function tone([r, g, b]: RGB, light: number): RGB {
  return [r + light, g + light, b + light];
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** Round tongues of sheltered powder soften the folds without whitening the whole ridge. */
const driftSnow: Painter = (u, v, grain) => {
  const drift = .75 * wash(u, v, 3, 3, 11) + .25 * wash(u, v, 6, 5, 12);
  const lee = smooth((drift - .27) / .55);
  const rim = Math.max(0, 1 - Math.abs(drift - .60) * 10);
  const paint = mix([204, 222, 223], [230, 239, 233], lee);
  return tone(paint, rim * 3.1 + (wash(u, v, 12, 12, 13) - .5) * 4.6 + (grain - .5) * 2.1);
};

/** Flattened wind ribs with softly interrupted shoulders. The established chute blue still leads. */
const packedSnow: Painter = (u, v, grain) => {
  const bank = wash(u, v, 4, 3, 21);
  const breath = wash(u, v, 3, 5, 22);
  const ripple = fraction(4 * u - 2 * v + .23 * Math.sin(TAU * (u + v)) + .37 * bank);
  const edge = smooth(ripple * 7) * (1 - smooth((ripple - .33) * 2.25));
  const paint = mix([105, 151, 169], [130, 174, 186], .30 + bank * .54);
  return tone(paint, (edge - .42) * (5 + 5 * breath) + (grain - .5) * 2.2);
};

/** Silt and broken snow show the already-worked foot surfaces at the cave and tow. */
const workedSnow: Painter = (u, v, grain) => {
  const weather = wash(u, v, 5, 4, 31);
  const chips = wash(u, v, 13, 10, 32);
  const dust = smooth((weather - .28) * 1.84);
  const paint = mix([161, 180, 177], [190, 199, 186], dust);
  const nicks = smooth((chips - .70) * 5) - smooth((.22 - chips) * 5.5);
  return tone(paint, nicks * 5 + (grain - .5) * 2.8);
};

const cutRock: Painter = (u, v, grain) => {
  const fault = wash(u, v, 4, 3, 41);
  const shelf = 4 * v + .29 * Math.sin(TAU * u) + .17 * Math.sin(TAU * (2 * u + v)) + .28 * fault;
  const depth = fraction(shelf);
  const spread = wash(u, v, 7, 6, 42);
  // Relatively flat slate faces, interrupted by short pockets of ochre weathering.
  const stain = smooth((spread - .44) * 2.5);
  let paint = mix([93, 102, 112], [128, 119, 109], stain);
  const ledge = smooth(depth * 8);
  const fracture = 1 - smooth(Math.abs(depth - .08) / .064);
  const highlight = 1 - smooth(Math.abs(depth - .21) / .10);
  paint = tone(paint, 9 * ledge - fracture * 17 + highlight * 7);
  const flake = wash(u, v, 17, 14, 43);
  return tone(paint, (flake - .5) * 8.5 + (grain - .5) * 3.5);
};

function sandstone(u: number, v: number, grain: number, threshold: boolean): RGB {
  const body = wash(u, v, 4, 4, 51);
  const courseV = 4 * v + .054 * Math.sin(TAU * (2 * u + v)) + .035 * body;
  const course = Math.floor(courseV);
  const jointU = 3 * u + (course % 2) * .5 + .042 * Math.sin(TAU * v);
  const length = fraction(jointU), height = fraction(courseV);
  const variation = hash(wrap(Math.floor(jointU), 3), wrap(course, 4), 52);
  const nearest = Math.min(length, 1 - length, height, 1 - height);
  const bond = smooth((nearest - .021) / .029);
  const edgeLight = 1 - smooth(Math.abs(height - .070) / .064);
  const face = threshold
    ? mix([187, 144, 100], [220, 178, 128], .27 + variation * .54)
    : mix([175, 134, 97], [210, 162, 113], .24 + variation * .53);
  const mortar = threshold ? [144, 109, 81] as const : [132, 102, 78] as const;
  const toolGrain = wash(u + v, v, 12, 4, 53);
  const faceTone = (body - .5) * 8 + edgeLight * 5.0 + (toolGrain - .5) * 4.4 + (grain - .5) * 2.2;
  return mix(mortar, tone(face, faceTone), bond);
}

const swatches = {
  hn_snow: { size: 64, seed: 14, paint: driftSnow },
  hn_packed: { size: 64, seed: 24, paint: packedSnow },
  hn_worked: { size: 64, seed: 34, paint: workedSnow },
  hn_cut_rock: { size: 128, seed: 44, paint: cutRock },
  hn_sandstone: { size: 128, seed: 54, paint: (u, v, grain) => sandstone(u, v, grain, false) },
  hn_threshold_stone: { size: 128, seed: 54, paint: (u, v, grain) => sandstone(u, v, grain, true) },
} satisfies Record<string, { size: number; seed: number; paint: Painter }>;

type Key = keyof typeof swatches;
const cache = new Map<Key, THREE.DataTexture>();
const channel = (value: number) => Math.round(clamp(value, 0, 255));

/** Only these six regional swatches are owned here. Repeated requests use one upload per key. */
export function heightsMaterialTexture(name: string): THREE.DataTexture | undefined {
  if (!Object.hasOwn(swatches, name)) return;
  const key = name as Key;
  const cached = cache.get(key);
  if (cached) return cached;
  const { size, seed, paint } = swatches[key];
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pixel = (y * size + x) * 4;
      const [r, g, b] = paint((x + .5) / size, (y + .5) / size, hash(x, y, seed));
      pixels[pixel] = channel(r);
      pixels[pixel + 1] = channel(g);
      pixels[pixel + 2] = channel(b);
      pixels[pixel + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.name = key;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  cache.set(key, texture);
  return texture;
}

const thresholdStone = new Set([
  'hn_public_stone_store_west_lintel',
  'hn_public_stone_store_south_lintel',
  'hn_public_stone_court_lintel',
  'hn_public_stone_court_west_bank',
  'hn_public_stone_court_east_bank',
  'hn_public_stone_court_outer_walk',
]);

/** Pass the owning collider when choosing a render batch key. The authored physics key stays intact. */
export function heightsRenderMaterialKey(key: string, owner: Pick<Collider, 'id' | 'kind' | 'c' | 'h'>): string {
  if (!owner.id.startsWith('hn_')) return key;
  if (key === 'rock') return 'hn_cut_rock';
  if (key !== 'hn_sandstone') return key;
  const inletApron = owner.kind === 'box' && owner.c.x === 1727 && owner.c.z === 320
    && owner.h.x === 8 && owner.h.z === 5;
  return inletApron || thresholdStone.has(owner.id) ? 'hn_threshold_stone' : key;
}

/** Use height for the V coordinate on the mountain's nearly vertical terrain faces. */
export function heightsRockWallUv(key: string, p: V3, normal: V3): [number, number] | undefined {
  if (key !== 'hn_cut_rock' || Math.abs(normal.y) >= .40) return;
  const across = Math.abs(normal.x) > Math.abs(normal.z) ? p.z : p.x;
  return [across * .28, p.y * .28];
}
