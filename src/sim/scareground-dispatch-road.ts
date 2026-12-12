import { makeTerrain } from './colliders';
import type { Game } from './game';
import { Builder, type Level } from './level';
import { approach, v3 } from './math';
import type { SiConsider } from './scareground-industrial';
import { createTerrain, terrainFace, terrainHeight } from './terrain';

// X stations progress monotonically. Each cross section gives the road datum,
// outside camber, and minimum extra width at the sizing bay.
const road = [
  [2594, .015, 335.5, 0, 5.5], [2599, .015, 336, 0, 5.5],
  [2606, -.18, 338, .08, 5.8], [2615, -1.05, 343, .34, 6.3],
  [2625, -2.55, 352, .64, 6.55], [2636, -4.05, 363, .73, 6.6],
  [2646, -5.20, 371, .51, 6.45], [2656, -5.72, 376, .16, 6.4],
  [2665, -5.80, 377, 0, 10.5], [2681, -5.80, 377, 0, 10.5],
  [2688, -4.98, 376, .08, 6.4], [2692, -3.96, 372, .14, 6.2],
  [2696, -2.72, 368, .12, 6], [2700, -1.34, 366, .07, 5.8],
  [2703.7, .015, 365, 0, 5.6], [2707, .015, 365, 0, 5.5],
] as const;

const BAY_X = 2672, BAY_Z = 385.25;
type Layout = {
  gauge: ReturnType<typeof v3>;
  operator: ReturnType<typeof v3>;
  markers: ReturnType<typeof v3>[];
  amount: number;
  target: number;
};
const layouts = new WeakMap<Level, Layout>();
export const scaregroundDispatchRoadLayout = (level: Level) => layouts.get(level);

export function appendScaregroundDispatchRoad(level: Level) {
  if (layouts.has(level)) return;
  const b = new Builder();
  const terrain = createTerrain(-8.5);
  const rows = road.map(([x, y, z, bank, shoulder]) => [
    v3(x, y + .13 * bank, z - 6.35),
    v3(x, y + .06 * bank, z - 4.15),
    v3(x, y, z - 3.75),
    v3(x, y, z),
    v3(x, y + .76 * bank, z + 3.8),
    v3(x, y + bank, z + shoulder),
  ]);
  const bottoms = rows.map(row => row.map(p => v3(p.x, terrain.bottom, p.z)));
  const finishes = ['cobble', 'copper', 'yard', 'yard', 'stone'];
  for (let i = 1; i < rows.length; i++) {
    for (let j = 1; j < rows[i].length; j++) {
      const [a, d] = [rows[i - 1][j - 1], rows[i - 1][j]];
      const [p, q] = [rows[i][j - 1], rows[i][j]];
      terrainFace(terrain, a, d, q, finishes[j - 1]);
      terrainFace(terrain, a, q, p, finishes[j - 1]);
      const [loA, loD] = [bottoms[i - 1][j - 1], bottoms[i - 1][j]];
      const [loP, loQ] = [bottoms[i][j - 1], bottoms[i][j]];
      terrainFace(terrain, loA, loQ, loD, 'rock');
      terrainFace(terrain, loA, loP, loQ, 'rock');
    }
  }
  const perimeter = [
    ...rows[0].slice().reverse(), ...rows.slice(1).map(row => row[0]),
    ...rows[rows.length - 1].slice(1), ...rows.slice(1, -1).reverse().map(row => row[5]),
  ];
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i], z = perimeter[(i + 1) % perimeter.length];
    const loA = v3(a.x, terrain.bottom, a.z), loZ = v3(z.x, terrain.bottom, z.z);
    terrainFace(terrain, a, z, loZ, 'rock');
    terrainFace(terrain, a, loZ, loA, 'rock');
  }
  const roadSolid = makeTerrain('si_dispatch_works_road', terrain);
  level.colliders.push(roadSolid);

  // Containment follows the real outside vertices. The crown stripe separates
  // the wide roll line from a continuous shallow crossfall foot shoulder.
  for (const edge of [0, 5]) {
    for (let i = 2; i < rows.length - 1; i++) {
      const a = rows[i - 1][edge], z = rows[i][edge];
      const rail = b.ramp(a.x, a.y + .68, a.z, z.x, z.y + .68, z.z, .39, 'iron', .71);
      rail.id = 'si_works_road_rail_' + edge + '_' + i;
    }
  }
  const ground = (x: number, z: number) => {
    const y = terrainHeight(terrain, x, z);
    if (y === null) throw new Error('Dispatch road fixture outside its surface');
    return v3(x, y, z);
  };
  const gauge = ground(BAY_X, BAY_Z), operator = ground(BAY_X, BAY_Z - 1.55);
  const chassis = b.box(gauge.x, gauge.y + .57, gauge.z, 1.72, .57, .64, 'iron', 0, 'si_seat_width_gauge');
  chassis.hidden = true;
  const markers = [ground(2601, 340), ground(2655, 373), ground(2682, 373), ground(2706.5, 360.3)];
  level.props.push(
    { type: 'shopsign', x: 2597.5, y: 2.45, z: 340.5, yaw: Math.PI / 2, s: .8, text: 'SEAT WORKS ROAD' },
    { type: 'shopsign', x: gauge.x, y: gauge.y + 2.48, z: gauge.z + .25, yaw: Math.PI, s: .72, text: 'SEAT WIDTH CHECK' },
    { type: 'shopsign', x: 2708, y: 2.45, z: 370.3, yaw: -Math.PI / 2, s: .8, text: 'WORKS ROAD / UNLOADING' },
  );
  level.colliders.push(...b.cols);
  layouts.set(level, { gauge, operator, markers, amount: 0, target: 0 });
}

export function scaregroundDispatchRoadInteract(game: Game, consider: SiConsider) {
  const site = layouts.get(game.level);
  if (!site || !game.player.grounded || site.amount !== site.target) return;
  const { operator } = site;
  const { pos, r } = game.player;
  if (Math.abs(pos.y - r - operator.y) > .48 || Math.hypot(pos.x - operator.x, pos.z - operator.z) > 1.18) return;
  const close = site.target === 0;
  consider(operator, 1.18, close ? 'Check the seat width' : 'Release the sizing gauge', 'lever', () => {
    site.target = close ? 1 : 0;
    game.sfx('lever', operator.x, operator.y + .9, operator.z);
    game.toast(close ? 'Both jaws seat on the frame. The runners will fit the waiting rack.' : 'Jaws open. The sizing gauge is clear for the next frame.');
  });
}

export function stepScaregroundDispatchRoad(game: Game, dt: number) {
  const site = layouts.get(game.level);
  if (site) site.amount = approach(site.amount, site.target, dt * 2);
}

export function resetScaregroundDispatchRoad(game: Game) {
  const site = layouts.get(game.level);
  if (site) site.amount = site.target = 0;
}
