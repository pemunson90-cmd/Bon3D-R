import { at, box, cyl } from './geo';

export function quayStairProp(type: string) {
  if (type === 'quay_parcels') return [
    at(box(1.24, 0.55, 0.9, 0x9e7853), 0, 0.275, 0),
    at(box(0.13, 0.57, 0.92, 0xded3aa), -0.25, 0.275, 0),
    at(box(1.26, 0.57, 0.1, 0xded3aa), 0, 0.275, 0.12),
    at(box(0.78, 0.45, 0.64, 0x85694e), 0.12, 0.775, 0.05),
    at(box(0.1, 0.47, 0.66, 0xded3aa), 0.12, 0.775, 0.05),
    at(box(0.3, 0.21, 0.02, 0xe6dcb8), -0.26, 0.3, 0.46),
  ];
  if (type === 'quay_sheave') return [
    at(cyl(0.65, 0.65, 0.18, 12, 0xb26c3c), 0, 0, 0, Math.PI / 2),
    at(cyl(0.48, 0.48, 0.2, 12, 0x35343d), 0, 0, 0, Math.PI / 2),
    at(box(0.12, 1.1, 0.24, 0xc99e55), 0, 0, 0),
    at(box(1.1, 0.12, 0.24, 0xc99e55), 0, 0, 0),
  ];
  if (type === 'quay_books') {
    const parts = [];
    for (let i = 0; i < 3; i++) {
      parts.push(at(box(1.1, 0.1, 0.64, i % 2 ? 0x426b5e : 0x7b3434), 0, i * 0.32, 0));
      parts.push(at(box(1, 0.2, 0.58, 0xe6dcb8), 0, i * 0.32 + 0.15, 0));
    }
    parts.push(at(box(0.14, 1.02, 0.68, 0x34333a), 0, 0.4, 0));
    return parts;
  }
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
