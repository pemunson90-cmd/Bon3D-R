import type { Builder } from './level';

/** Expose the existing interior lift's vertical machinery above its public door. */
export function appendQuayWayfinding(b: Builder) {
  for (const x of [183.3, 185.9]) {
    b.box(x, 4.9, -74.55, 0.12, 4.9, 0.12, 'copper');
    b.box(x, 9.7, -76.1, 0.12, 0.12, 1.65, 'copper');
  }
  b.box(184.6, 9.7, -74.55, 1.42, 0.14, 0.16, 'copper');
  b.prop('quay_sheave', 184.6, 9.95, -74.55);
  // Two taut lines and a stack of accounts read as lifting gear, not another stair.
  for (const x of [184.2, 185]) b.box(x, 6.6, -74.55, 0.035, 3.1, 0.035, 'iron');
  b.prop('quay_books', 184.6, 3.35, -74.55);
  b.box(184.6, 3.85, -74.55, 0.55, 0.5, 0.32, 'plank').hidden = true;
  b.floor(183.45, -76.8, 185.75, -73.6, 0.025, 0.025, 'copper');
  b.prop('lamp', 183.1, 0, -75.5);
  // Repeat the ledger silhouette and warm landing light at the other route.
  b.prop('lamp', 175.65, 4.4, -65.35);
  b.prop('quay_ledger', 175.45, 1.25, -79.2, Math.PI / 2, 0.6);
  b.box(175.45, 0.6, -79.2, 0.23, 0.6, 0.3, 'plank');
  b.floor(173.8, -78.5, 175.65, -77.4, 0.025, 0.025, 'copper');
}
