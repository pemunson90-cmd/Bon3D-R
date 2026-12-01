// Bell Gardens silhouettes, batched with the existing world materials.
import { at, box, cyl, sph, cone, torus } from './geo';

export function gardenProp(type: string) {
  const copper = 0xb67c42, bone = 0xe9e2c8, stem = 0x587c64;
  switch (type) {
    case 'bell_flowers': return [-0.65, 0, 0.65].flatMap((x, i) => [
      at(cyl(0.045, 0.06, 0.95 + i * 0.2, 5, stem), x, 0.48 + i * 0.1, i % 2 * 0.28),
      at(cone(0.28, 0.48, 6, i === 1 ? 0xe0b455 : 0xac8bb7), x, 1.02 + i * 0.2, i % 2 * 0.28, Math.PI),
      at(sph(0.075, bone, 0xbcb79d, 5, 4), x, 0.86 + i * 0.2, i % 2 * 0.28),
    ]);
    case 'bell_tender': return [
      at(cyl(0.48, 0.58, 1.15, 8, 0x596b57), 0, 0.78, 0),
      at(cyl(0.18, 0.40, 0.72, 9, copper), 0, 1.7, 0),
      at(cone(0.65, 0.48, 8, 0x74563b), 0, 2.22, 0),
      ...[-1, 1].flatMap(side => [at(cyl(0.09, 0.12, 0.9, 6, copper), side * 0.57, 1.1, 0.1, 0, 0, side * 0.6),
        at(sph(0.095, bone, 0xbcb79d, 6, 4), side * 0.15, 1.75, 0.32),
        at(box(0.3, 0.18, 0.55, copper), side * 0.3, 0.1, 0.1)]),
      at(box(0.6, 0.46, 0.08, 0xe6dcb8), 0.65, 0.95, 0.42, -0.15, -0.3),
    ];
    case 'wind_harp': return [
      at(cyl(0.32, 0.48, 7.6, 8, 0x6b4a2a), 0, 3.8, 0),
      at(torus(1.9, 0.14, copper, Math.PI * 2, 5, 18), 0, 6.2, 0),
      ...[-1.3, -0.65, 0, 0.65, 1.3].map(x => at(cyl(0.025, 0.025, Math.sqrt(1.8 ** 2 - x * x) * 2, 4, bone), x, 6.2, 0)),
      at(cone(0.55, 0.8, 6, copper), 0, 8.3, 0),
      at(box(2.5, 0.25, 0.1, 0x7a2d42), 1.15, 7.9, 0),
    ];
    default: return null;
  }
}
