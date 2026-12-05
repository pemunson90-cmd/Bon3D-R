import type { Builder, Level } from './level';
import { v3 } from './math';

export const PARCEL_LATCH = 'quay_parcel_latch';
export const PARCEL_REWARD = 'quay_parcel_fragment';

/** A visible Heart On return tucked behind the existing Dead Letter Office. */
export function appendQuayParcels(level: Level, b: Builder) {
  // Use the existing sorting-yard ground. The small roof prevents a top-down bypass.
  for (const z of [-78.9, -75.3]) b.box(151.4, 1.35, z, 1.7, 1.35, 0.12, 'brick');
  b.box(153, 1.35, -77.1, 0.12, 1.35, 1.8, 'brick');
  b.floor(149.65, -79.05, 153.15, -75.15, 2.85, 0.15, 'plank');
  const gate = b.box(149.8, 1.35, -77.1, 0.12, 1.35, 1.8, 'gate');
  gate.hidden = true; gate.tag = 'gate';
  level.gates.push({ id: 'quay_parcel_grille', cols: [gate], rule: { flag: PARCEL_LATCH },
    pos: v3(149.8, 0, -77.1), yaw: 0, w: 3.6, h: 2.7, style: 'bars' });
  level.latches.push({ id: PARCEL_LATCH, flag: PARCEL_LATCH, group: PARCEL_LATCH, pos: v3(149.59, 1.5, -76.1) });
  b.prop('quay_parcels', 151.95, 0, -75.95);
  b.box(151.95, 0.5, -75.95, 0.62, 0.5, 0.45, 'crate').hidden = true;
  b.prop('lamp', 149.35, 0, -79.15);
  level.collectibles.push({ id: PARCEL_REWARD, type: 'fragment', pos: v3(151.8, 1.9, -78.1), zone: 'civic', optional: true });
}
