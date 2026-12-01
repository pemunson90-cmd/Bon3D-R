// Batched adaptations of the furnishings in interiors candidate 301ee02.
import { at, box, cyl } from './geo';

function windowParts(frame: number, panes: number[]) {
  const parts = [
    at(box(1.40, 1.50, 0.10, frame), 0, 0, 0.03),
    at(box(1.58, 0.13, 0.24, frame), 0, -0.73, 0.10),
  ];
  for (const [i, color] of panes.entries()) {
    const x = i % 2 === 0 ? -0.30 : 0.30;
    const y = i < 2 ? 0.33 : -0.33;
    parts.push(at(box(0.53, 0.58, 0.035, color, color), x, y, 0.095));
  }
  return parts;
}

export function interiorFurnishing(type: string) {
  switch (type) {
    case 'pub_window':
      return windowParts(0x6b4028, [0xe39a54, 0xf1b65d, 0xcf723d, 0xe6904c]);
    case 'attic_window':
      return windowParts(0x575273, [0xacc4ee, 0xb3b5da, 0x86a4d4, 0x909dc4]);
    case 'pub_trim':
      return [at(box(2.72, 0.16, 0.11, 0x72432b), 0, 0, 0.045)];
    case 'attic_trim':
      return [at(box(2.72, 0.16, 0.11, 0x625e80), 0, 0, 0.045)];
    case 'pub_bottle_shelf': {
      const wood = 0x764b2e;
      const glass = [0x448b75, 0x946e40, 0x477988, 0x80545d];
      const parts = [
        at(box(3.35, 1.20, 0.10, 0x463527), 0, 0.64, 0.02),
        at(box(3.45, 0.11, 0.43, wood), 0, 0.16, 0.20),
        at(box(3.45, 0.11, 0.43, wood), 0, 0.77, 0.20),
      ];
      for (const [row, floor] of [0.215, 0.825].entries()) {
        for (let i = 0; i < 6; i++) {
          const x = -1.28 + i * 0.50 + (row ? 0.10 : 0);
          const h = 0.24 + ((i + row) % 3) * 0.04;
          const color = glass[(i + row * 2) % glass.length];
          parts.push(
            at(cyl(0.097, 0.11, h, 5, color), x, floor + h / 2, 0.24),
            at(cyl(0.054, 0.073, 0.09, 5, color), x, floor + h + 0.044, 0.24),
          );
        }
      }
      return parts;
    }
    case 'attic_bedding':
      return [
        at(box(2.86, 0.12, 0.97, 0xbeb1a2), 0, 0.04, 0),
        at(box(2.14, 0.055, 0.94, 0x795982), 0.34, 0.125, 0),
        at(box(0.15, 0.018, 0.94, 0xd4ab8d), -0.61, 0.155, 0),
        at(box(0.49, 0.095, 0.67, 0xe9dfbb), -1.06, 0.14, 0),
      ];
  }
}
