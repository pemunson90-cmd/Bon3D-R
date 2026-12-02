import { at, box, cyl } from './geo';

export function quayStairProp(type: string) {
  if (type !== 'quay_ledger') return undefined;
  const parts = [at(cyl(0.12, 0.12, 1.7, 8, 0x7b3434), 0, 0.12, 0, Math.PI / 2)];
  for (const side of [-1, 1]) {
    const roll = side * 0.22;
    parts.push(at(box(1.02, 0.12, 1.75, 0x7b3434), side * 0.49, 0.12, 0, 0, 0, roll));
    parts.push(at(box(0.91, 0.12, 1.6, 0xe6dcb8), side * 0.48, 0.24, 0, 0, 0, roll));
    for (let line = 0; line < 5; line++) parts.push(at(box(0.67, 0.018, 0.035, 0x675948), side * 0.48, 0.315, -0.53 + line * 0.25, 0, 0, roll));
  }
  return parts;
}
