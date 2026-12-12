import * as THREE from 'three/webgpu';
import { SORTING_FAN_MATERIALS } from '../sim/forest-sorting-fan-terrain';

type Color = readonly [number, number, number];
type Grain = (u: number, v: number, x: number, z: number) => number;

const SIZE = 64;
const TAU = Math.PI * 2;
const period = (x: number) => x - Math.floor(x);
function speck(x: number, z: number) {
  const a = Math.imul(x, 1376312589) ^ Math.imul(z + 41, 198491317);
  return ((a ^ (a >>> 13)) >>> 0) / 4294967296;
}

const tiles = {
  fan_stock_bark: {
    color: [107, 72, 44] as Color,
    grain: (u, v, x, z) => {
      const fissure = period(9 * u + .11 * Math.sin(TAU * (v + u)));
      return (fissure < .17 ? -26 : fissure < .37 ? 7 : 0) + 9 * speck(x, z);
    },
  },
  fan_stock_sawn: {
    color: [173, 123, 72] as Color,
    grain: (u, v, x, z) => 11 * Math.cos(TAU * (11 * u + .12 * Math.sin(TAU * v)))
      + 6 * Math.sin(TAU * (7 * v + 3 * u)) + 7 * speck(x, z),
  },
  fan_stock_end: {
    color: [210, 166, 105] as Color,
    grain: (u, v, x, z) => {
      const a = u - .46, b = v - .51;
      const ring = period(15 * Math.hypot(a, b) + .14 * Math.sin(12 * a + 7 * b));
      return (ring < .18 ? -33 : 5) + 7 * speck(x, z);
    },
  },
  [SORTING_FAN_MATERIALS.skid]: {
    color: [139, 111, 70] as Color,
    // Pale saw scratches run with the road across copper-brown packed sawdust.
    grain: (u, v, x, z) => 9 * Math.cos(TAU * (7 * v + .3 * Math.sin(TAU * u)))
      + 7 * Math.sin(TAU * (u + 2 * v)) + (speck(x, z) > .88 ? 12 : 0)
      + (period(v * 5 + .09 * Math.sin(TAU * u)) < .11 ? -17 : 0),
  },
  [SORTING_FAN_MATERIALS.tread]: {
    color: [121, 132, 126] as Color,
    // Dull slate with staggered collar joints reads apart from the ochre skid bed.
    grain: (u, v, x, z) => {
      const course = Math.floor(v * 5);
      const joint = period(u * 5 + course * .5);
      return (period(v * 5) < .14 || joint < .1 ? -20 : 4)
        + 6 * Math.sin(TAU * (2 * u + 2 * v)) + 9 * speck(x, z);
    },
  },
  [SORTING_FAN_MATERIALS.duff]: {
    color: [88, 98, 61] as Color,
    grain: (u, v, x, z) => 10 * Math.sin(TAU * (u + v)) * Math.cos(TAU * (2 * u - v))
      + (speck(x, z) > .81 ? 13 * Math.sin(TAU * (17 * u - 12 * v)) : -2),
  },
  [SORTING_FAN_MATERIALS.cut]: {
    color: [105, 98, 83] as Color,
    grain: (u, v, x, z) => 10 * Math.sin(TAU * (5 * v + .14 * Math.sin(TAU * 2 * u))) + 11 * speck(x, z),
  },
} satisfies Record<string, { color: Color; grain: Grain }>;

type Key = keyof typeof tiles;
const cache = new Map<Key, THREE.DataTexture>();

/** Resolve these names before the normal world texture fallback. Created only on demand. */
export function sortingFanTexture(name: string): THREE.DataTexture | undefined {
  if (!Object.hasOwn(tiles, name)) return undefined;
  const key = name as Key;
  const old = cache.get(key);
  if (old) return old;
  const { color, grain } = tiles[key];
  const rgba = new Uint8Array(SIZE * SIZE * 4);
  for (let z = 0; z < SIZE; z++) {
    for (let x = 0; x < SIZE; x++) {
      const light = grain(x / SIZE, z / SIZE, x, z);
      const index = (z * SIZE + x) * 4;
      for (let channel = 0; channel < 3; channel++)
        rgba[index + channel] = Math.round(Math.min(255, Math.max(0, color[channel] + light)));
      rgba[index + 3] = 255;
    }
  }
  const tile = new THREE.DataTexture(rgba, SIZE, SIZE);
  tile.colorSpace = THREE.SRGBColorSpace;
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.magFilter = THREE.LinearFilter;
  tile.minFilter = THREE.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  cache.set(key, tile);
  return tile;
}
