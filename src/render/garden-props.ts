// Plot Twist municipal allotment props. Legacy type keys retained for compatibility.
import { at, box, cyl, sph, cone } from './geo';

export function gardenProp(type: string) {
  const copper = 0xb67c42, bone = 0xe9e2c8, soil = 0x594436;
  switch (type) {
    case 'bell_flowers': return [-0.65, 0, 0.65].flatMap((x, i) => [
      at(box(0.55, 0.12, 0.65, soil), x, 0.06, i % 2 * 0.28),
      at(box(0.09, 0.75, 0.09, 0x806d50), x, 0.43, i % 2 * 0.28),
      at(box(0.40, 0.28, 0.08, bone), x, 0.79, i % 2 * 0.28),
      at(box(0.24, 0.045, 0.015, 0x514739), x, 0.8, i % 2 * 0.28 + 0.05),
    ]);
    case 'bell_tender': return [
      at(cyl(0.48, 0.58, 1.15, 8, 0x596b57), 0, 0.78, 0),
      at(cyl(0.18, 0.40, 0.72, 9, copper), 0, 1.7, 0),
      at(box(0.88, 0.15, 0.64, 0x74563b), 0, 2.16, 0),
      at(box(0.63, 0.28, 0.55, 0x74563b), 0, 2.28, 0),
      ...[-1, 1].flatMap(side => [at(cyl(0.09, 0.12, 0.9, 6, copper), side * 0.57, 1.1, 0.1, 0, 0, side * 0.6),
        at(sph(0.095, bone, 0xbcb79d, 6, 4), side * 0.15, 1.75, 0.32),
        at(box(0.3, 0.18, 0.55, copper), side * 0.3, 0.1, 0.1)]),
      at(box(0.6, 0.46, 0.08, bone), 0.65, 0.95, 0.42, -0.15, -0.3),
      at(box(0.24, 0.1, 0.1, copper), 0.65, 1.15, 0.48),
    ];
    case 'wind_harp': return [
      at(cyl(0.32, 0.48, 7.6, 8, 0x6b4a2a), 0, 3.8, 0),
      at(box(3.6, 0.18, 0.28, copper), 0, 6.2, 0),
      ...[-1.5, -0.75, 0, 0.75, 1.5].map(x => at(box(0.08, 0.55, 0.16, bone), x, 6.5, 0)),
      at(box(2.5, 0.65, 0.12, 0x7a2d42), 1.15, 7.9, 0),
      at(cone(0.45, 0.7, 6, copper), 0, 8.3, 0),
    ];
    default: return null;
  }
}
