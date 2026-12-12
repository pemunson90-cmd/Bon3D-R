import { makeTerrain } from './colliders';
import type { Builder, Level } from './level';
import { v3 } from './math';
import { createTerrain, terrainFace } from './terrain';

const returnProfile = [
  // z, deck height, east edge, east kerb height
  [-89, 5.7, 134, 0],
  [-85, 5.7, 134, 0],
  [-82, 5.36, 132.9, .82],
  [-78, 3.92, 132.9, .82],
  [-74, 2.18, 132.9, .82],
  [-70, .83, 132.9, .82],
  [-66, .25, 132.9, .52],
  [-63, .51, 132.9, .32],
  [-60, 0, 133, 0],
  [-57, 0, 133, 0],
] as const;

const WEST_KERB = .88;
const DECK_WIDTH = 4.8;
const KERB_WIDTH = .48;
const BOTTOM = -1.4;

export function appendNecropolisReturn(level: Level, b: Builder) {
  // One closed surface supplies the visible paving, kerbs and collision.
  const ground = createTerrain(BOTTOM);
  const rows = returnProfile.map(([z, y, east, eastKerb]) => {
    const west = east - DECK_WIDTH;
    return [
      v3(west - KERB_WIDTH, y + WEST_KERB, z),
      v3(west, y, z),
      v3(east - KERB_WIDTH, y, z),
      v3(east, y + eastKerb, z),
    ];
  });
  const bottomRows = rows.map(row => row.map(p => v3(p.x, BOTTOM, p.z)));
  for (let j = 1; j < rows.length; j++) {
    for (let i = 1; i < rows[j].length; i++) {
      const [a, d] = [rows[j - 1][i - 1], rows[j - 1][i]];
      const [nextWest, nextEast] = [rows[j][i - 1], rows[j][i]];
      const mat = i === 2 ? 'cobble' : 'brick';
      terrainFace(ground, a, nextWest, nextEast, mat);
      terrainFace(ground, a, nextEast, d, mat);
      const [lowA, lowD] = [bottomRows[j - 1][i - 1], bottomRows[j - 1][i]];
      const [lowWest, lowEast] = [bottomRows[j][i - 1], bottomRows[j][i]];
      terrainFace(ground, lowA, lowEast, lowWest, 'brick');
      terrainFace(ground, lowA, lowD, lowEast, 'brick');
    }
  }

  const last = rows.length - 1;
  const rim = [
    ...rows[0], ...rows.slice(1).map(row => row[row.length - 1]),
    ...rows[last].slice(0, -1).reverse(), ...rows.slice(1, -1).reverse().map(row => row[0]),
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const lowA = v3(a.x, BOTTOM, a.z), lowB = v3(b.x, BOTTOM, b.z);
    terrainFace(ground, a, b, lowB, 'brick');
    terrainFace(ground, a, lowB, lowA, 'brick');
  }
  level.colliders.push(makeTerrain('necropolis_dispatch_grade', ground));

  // End stops leave the east side open onto the roof and the station yard.
  b.box(131.25, 6.16, -88.76, 2.57, .46, .24, 'brick', 0, 'necropolis_dispatch_top_stop');
  b.box(130.36, .46, -57.24, 2.60, .46, .24, 'brick', 0, 'necropolis_dispatch_yard_stop');
  b.prop('sign', 135.45, 5.7, -87.9, 0, 1, { text: 'FREIGHT / CENTRAL' });
  b.prop('sign', 134.2, 0, -57.75, Math.PI, 1, { text: 'UP TO DISPATCH' });
}
