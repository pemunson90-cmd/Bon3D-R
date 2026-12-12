// Linear multipliers in Baker's hemisphere vocabulary. Ground carries the
// bounced color into soffits; up-facing paving receives the sky profile.
export interface RegionalLightSample {
  sky: number[];
  ground: number[];
  moon: number;
}

type RGB = readonly [number, number, number];
type Palette = readonly [sky: RGB, ground: RGB, moon: number];
type Box = readonly [west: number, bottom: number, south: number, east: number, top: number, north: number];
type Probe = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number, palette: Palette];
type Region = { core: Box; fade: number; base: Palette; probes: readonly Probe[] };

const wash: Palette = [[.61, .72, .73], [.33, .39, .37], .48];
const snow: Palette = [[.65, .77, .92], [.37, .46, .59], .67];
const linen: Palette = [[.57, .55, .48], [.36, .29, .23], .035];
const city: Palette = [[.46, .46, .60], [.27, .25, .33], .46];
const understory: Palette = [[.43, .57, .45], [.24, .34, .25], .28];

const regions: readonly Region[] = [
  {
    core: [1091, -10, 207, 1310, 33, 324], fade: 12, base: wash,
    probes: [
      // Receiving boardwalk, hotel shade cloth and veranda door.
      [1118, 1.0, 248, 30, 9, 15, [[.53, .70, .74], [.31, .41, .41], .40]],
      [1148, 1.2, 279, 25, 7, 15, [[.56, .59, .54], [.39, .32, .25], .19]],
      // The public cliff grade opens over the shore before reaching the dry service court.
      [1172, 2.2, 291, 22, 10, 13, [[.68, .72, .68], [.39, .37, .32], .43]],
      [1211, 6.8, 297, 23, 8, 14, [[.69, .68, .57], [.42, .37, .28], .36]],
      // The kitchen roof and open posts are brighter than the boards and cooker below.
      [1244, 22.4, 277, 25, 6.5, 19, [[.69, .76, .73], [.39, .41, .34], .54]],
      [1252, 8.2, 284, 22, 10, 20, [[.61, .64, .56], [.41, .33, .26], .13]],
      [1284, 8.4, 299, 28, 11, 23, [[.65, .58, .47], [.44, .32, .22], .055]],
      [1295, 13, 312, 16, 13, 12, [[.53, .53, .47], [.35, .31, .24], .035]],
    ],
  },
  {
    core: [1601, -5, 213, 1751, 36, 336], fade: 11, base: snow,
    probes: [
      [1628, 1.3, 261, 20, 9, 21, [[.68, .72, .73], [.45, .39, .32], .32]],
      // Crown and downhill tray bend sit in open snow. Return cave has rock overhead.
      [1676, 24, 240, 29, 12, 24, [[.73, .83, .96], [.43, .54, .66], .76]],
      [1662, 18.8, 244, 12, 6, 14, [[.53, .60, .69], [.32, .34, .38], .17]],
      [1720, 8, 269, 22, 12, 24, [[.61, .73, .91], [.36, .46, .60], .65]],
      [1714, 3, 287, 14, 8, 15, [[.61, .67, .72], [.36, .40, .45], .35]],
      [1729, 1, 321, 16, 8, 17, [[.57, .68, .76], [.36, .41, .42], .26]],
    ],
  },
  {
    core: [1751, -8, 354, 1897, 18, 417], fade: 12, base: linen,
    probes: [
      // Retain a strip of cold runoff light at the other end of the inlet.
      [1786, 1, 399, 15, 7, 16, [[.56, .66, .71], [.34, .37, .36], .11]],
      [1768, 1.15, 391, 18, 8, 16, [[.67, .57, .43], [.44, .33, .23], .035]],
      [1787, 5, 374, 12, 7, 13, [[.57, .60, .61], [.34, .33, .29], .13]],
      [1810, 1, 398, 23, 9, 17, [[.62, .54, .40], [.38, .28, .20], .025]],
      [1829, 5, 377, 20, 8, 15, [[.53, .59, .58], [.29, .36, .31], .048]],
      [1852, 2, 399, 17, 10, 16, [[.60, .56, .46], [.38, .32, .24], .035]],
      [1881, 5.5, 378, 24, 12, 20, [[.68, .60, .46], [.42, .33, .24], .052]],
    ],
  },
  {
    core: [65, -9, -143, 195, 22, -52], fade: 12, base: city,
    probes: [
      [103, .8, -105, 24, 9, 18, [[.54, .48, .60], [.35, .27, .32], .35]],
      [165, 2.1, -107, 16, 8, 15, [[.61, .52, .42], [.39, .30, .25], .070]],
      [143, 1.4, -63, 22, 10, 13, [[.53, .53, .68], [.32, .30, .38], .41]],
      // Copper culvert and the grown quay return trade violet for bounced reed green.
      [163, -1.7, -74, 15, 5, 13, [[.42, .52, .53], [.28, .35, .33], .17]],
      [176, 2.2, -83, 19, 9, 13, [[.50, .60, .52], [.30, .37, .30], .31]],
    ],
  },
  {
    core: [273, -9, -310, 451, 37, -144], fade: 13, base: understory,
    probes: [
      [337, 4, -168, 25, 10, 20, [[.56, .66, .48], [.35, .38, .24], .44]],
      [343, 5.5, -233, 23, 13, 27, [[.49, .60, .45], [.33, .38, .24], .28]],
      [324, 5.2, -225, 12, 7, 10, [[.58, .55, .38], [.37, .32, .23], .10]],
      [359, .5, -253, 21, 9, 22, [[.38, .49, .42], [.24, .31, .24], .15]],
      [342, 14, -271, 18, 9, 18, [[.57, .69, .53], [.34, .42, .28], .44]],
    ],
  },
];

const CELL = [24, 12, 24] as const;
type LocalRegion = { region: Region; probes: Probe[] };
const grid = new Map<number, LocalRegion[]>();
const key = (x: number, y: number, z: number) => ((x + 2048) * 4096 + z + 2048) * 256 + y + 128;

function cells(box: Box, add: (key: number) => void) {
  for (let x = Math.floor(box[0] / CELL[0]); x <= Math.floor(box[3] / CELL[0]); x++) {
    for (let y = Math.floor(box[1] / CELL[1]); y <= Math.floor(box[4] / CELL[1]); y++) {
      for (let z = Math.floor(box[2] / CELL[2]); z <= Math.floor(box[5] / CELL[2]); z++) add(key(x, y, z));
    }
  }
}

for (const region of regions) {
  const [x0, y0, z0, x1, y1, z1] = region.core, d = region.fade;
  cells([x0 - d, y0 - d, z0 - d, x1 + d, y1 + d, z1 + d], k => {
    let bucket = grid.get(k);
    if (!bucket) grid.set(k, bucket = []);
    bucket.push({ region, probes: [] });
  });
  for (const probe of region.probes) {
    const [x, y, z, rx, ry, rz] = probe;
    cells([x - rx, y - ry, z - rz, x + rx, y + ry, z + rz], k => {
      grid.get(k)?.find(entry => entry.region === region)?.probes.push(probe);
    });
  }
}

/** Writes regional sky/ground/moon into out and returns the blend toward it.
 * Zero leaves out untouched. Blend against the existing Baker ambient result.
 */
export function sampleRegionalLight(x: number, y: number, z: number, out: RegionalLightSample): number {
  const ix = Math.floor(x / CELL[0]), iy = Math.floor(y / CELL[1]), iz = Math.floor(z / CELL[2]);
  if (Math.abs(ix) >= 2048 || Math.abs(iz) >= 2048 || Math.abs(iy) >= 128) return 0;
  const bucket = grid.get(key(ix, iy, iz));
  if (!bucket) return 0;

  let local: LocalRegion | undefined;
  let coverage = 0;
  for (const entry of bucket) {
    const { core: [x0, y0, z0, x1, y1, z1], fade } = entry.region;
    const distance = Math.max(0, x0 - x, y0 - y, z0 - z, x - x1, y - y1, z - z1);
    const t = Math.max(0, 1 - distance / fade);
    if (t > coverage) { coverage = t; local = entry; }
  }
  if (!local) return 0;

  const [sky, ground, moon] = local.region.base;
  const baseWeight = .24;
  let sum = baseWeight;
  for (let i = 0; i < 3; i++) { out.sky[i] = sky[i] * baseWeight; out.ground[i] = ground[i] * baseWeight; }
  out.moon = moon * baseWeight;
  for (const [px, py, pz, rx, ry, rz, [ps, pg, pm]] of local.probes) {
    const dx = (x - px) / rx, dy = (y - py) / ry, dz = (z - pz) / rz;
    const margin = 1 - dx * dx - dy * dy - dz * dz;
    if (margin <= 0) continue;
    const w = margin * margin;
    sum += w;
    for (let i = 0; i < 3; i++) { out.sky[i] += ps[i] * w; out.ground[i] += pg[i] * w; }
    out.moon += pm * w;
  }
  for (let i = 0; i < 3; i++) { out.sky[i] /= sum; out.ground[i] /= sum; }
  out.moon /= sum;
  return coverage * coverage * (3 - 2 * coverage);
}
