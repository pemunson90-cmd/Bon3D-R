import type { Builder, Level } from './level';
import { v3 } from './math';
import { appendQuayWayfinding } from './quay-wayfinding';
import { appendQuayParcels } from './quay-parcels';

export const QUAY_STAIR = 'quay_stair_open';

/** A supported bank-side switchback. No change to the canal's ground crossing. */
export function appendQuayStair(level: Level, b: Builder) {
  appendQuayWayfinding(b);
  b.floor(173.7, -78.6, 175.8, -76.8, 0, 0.4, 'plank');
  b.ramp(174.7, 0, -77, 174.7, 4.4, -66.5, 2, 'plank');
  b.floor(170.7, -66.5, 175.8, -64.8, 4.4, 0.45, 'plank');
  b.ramp(171.8, 4.4, -66.5, 171.8, 9, -77.5, 2, 'plank');
  b.floor(170.7, -80.5, 172.9, -77.5, 9, 0.45, 'plank');
  b.floor(171.8, -80.5, 180, -78.5, 9, 0.45, 'plank');
  // Low continuous rails follow the same slope as the walking surface.
  for (const x of [173.62, 175.78]) b.ramp(x, 0.8, -76.9, x, 5.2, -66.5, 0.12, 'copper', 0.14);
  for (const x of [170.72, 172.88]) b.ramp(x, 5.2, -66.5, x, 9.8, -77.5, 0.12, 'copper', 0.14);
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    for (const x of [173.62, 175.78]) b.box(x, 0.4 + 4.4 * t, -77 + 10.5 * t, 0.07, 0.4, 0.07, 'copper');
    for (const x of [170.72, 172.88]) b.box(x, 4.8 + 4.6 * t, -66.5 - 11 * t, 0.07, 0.4, 0.07, 'copper');
  }
  b.floor(170.65, -64.95, 175.85, -64.8, 5.2, 0.16, 'copper');
  b.floor(170.65, -78.5, 170.8, -76.8, 9.8, 0.16, 'copper');
  for (const z of [-80.5, -78.5]) b.floor(172.9, z - 0.07, 179, z + 0.07, 9.8, 0.16, 'copper');
  for (const x of [171.2, 175.2]) b.box(x, 0.35, -65.4, 0.2, 3.6, 0.2, 'plank');
  b.box(171.2, 2.7, -77.5, 0.22, 6.1, 0.22, 'plank');
  b.box(177.7, 4.35, -79.5, 0.18, 4.35, 0.18, 'plank');

  // The first roof access still comes from the Counting Room book lift.
  const gate = b.box(177.7, 10.8, -79.5, 0.13, 1.8, 1.05, 'gate');
  gate.hidden = true; gate.tag = 'gate';
  level.gates.push({ id: 'quay_stair_gate', cols: [gate], rule: { flag: QUAY_STAIR },
    pos: v3(177.7, 9, -79.5), yaw: 0, w: 2.1, h: 3.6, style: 'bars' });
  level.levers.push({ id: 'lever_quay_stair', flag: QUAY_STAIR, pos: v3(181.2, 9, -79.5), yaw: -Math.PI / 2 });
  b.prop('shopsign', 180.1, 10.7, -78.65, 0, 0.75, { text: 'QUAY STAIR' });
  level.signs.push({ id: 'quay_stair_notice', pos: v3(175.9, 0, -78.3), yaw: Math.PI,
    title: 'Bank porter stair', text: ['Roof latch opens from the bank side. The Counting Room book lift goes up first.', 'The open ledger marks the turn. A loose fragment rests on the canal bookrest. Come back with Bone Wing.'] });
  // A large open ledger on its own stand, outside the turning line.
  b.box(173.25, 4.95, -64.8, 0.48, 0.55, 0.35, 'plank');
  b.prop('quay_ledger', 173.25, 5.5, -64.8, Math.PI, 1);
  // Optional later-ability excursion. A real gap, not an invisible ability lock.
  b.floor(160.2, -80.7, 163, -78.3, 7.8, 0.5, 'plank');
  for (const z of [-80.4, -78.6]) b.box(161.6, 2.25, z, 0.18, 5.3, 0.18, 'plank');
  b.prop('quay_ledger', 161.6, 7.8, -80.3, 0, 0.5);
  level.collectibles.push({ id: 'quay_bookrest_fragment', type: 'fragment', pos: v3(161.6, 8.45, -79.3), zone: 'financial', optional: true });
  appendQuayParcels(level, b);
}
