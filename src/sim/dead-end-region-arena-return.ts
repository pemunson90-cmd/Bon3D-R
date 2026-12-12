import { makeBox, makeTerrain, type Collider } from './colliders';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { arenaAt } from './dead-end-region-origin';
import type { Game } from './game';
import { Builder, type Level } from './level';
import { lerp, v3, type V3 } from './math';
import { createTerrain, terrainFace } from './terrain';

export const SPECTATOR_SHUTTER_OPEN = 'dead_end_spectator_shutter_open';

interface WalkKnot {
  pos: V3;
  half: number;
  mat: string;
  blend?: number;
}
const knot = (pos: V3, half: number, mat = 'stone', blend?: number): WalkKnot => ({ pos, half, mat, blend });
const point = (x: number, y: number, z: number) => arenaAt(x, y, z);

const ARC_START = point(-20.9, 0, .95);
const ARCADE_WEST = point(-19, 4.7, 27);
const GALLERY = point(-5, 7.2, 30);
const LAUNCH = point(36, 11.6, 40);
const CATCH = point(62, 5.25, 47);
const RECOVERY = point(66, -2.8, 34);
const RETURN_FORK = point(92, 2.55, 41);
const WASH_EXIT = deadEndAt('westWash');
const BASIN = point(51, -2.83, 39.5);
const CARD = point(-4.1, GALLERY.y, 29.3);
const SCREEN_POS = point(-5, GALLERY.y + 2.35, 26.4);
const SCREEN_LIFT = 2.7;

const entry: readonly WalkKnot[] = [
  knot(ARC_START, 1.95),
  knot(point(-20.9, 1.29, 3.18), 1.95, 'deck'),
  knot(point(-20.9, 1.29, 4.1), 1.95, 'deck'),
  knot(point(-21.2, 1.68, 12), 2.5),
  knot(point(-22.4, 2.8, 20), 2.75),
  knot(ARCADE_WEST, 3.3),
  knot(point(-12, GALLERY.y, 30), 3.4),
  knot(GALLERY, 3.5, 'cobble'),
  knot(point(4.5, 7.2, 30), 3.5, 'cobble'),
  knot(point(15, 8.4, 31), 3.6),
  knot(point(27, 10.65, 37), 3.35),
  knot(point(30, LAUNCH.y, 39), 3.65, 'cobble'),
  knot(LAUNCH, 3.65, 'cobble'),
];

const steps: readonly WalkKnot[] = [
  knot(point(35, LAUNCH.y, 42.4), 2.4, 'cobble'),
  knot(point(35.7, 10.74, 49.3), 2.6),
  knot(point(42, 9.05, 56), 2.65),
  knot(point(52, 7.25, 57), 2.65),
  knot(point(60, 5.75, 53), 2.85),
  knot(CATCH, 3.85, 'cobble'),
];

const recoveryWalk: readonly WalkKnot[] = [
  knot(RECOVERY, 3.3),
  knot(point(75, -2.8, 33.8), 3.45),
  knot(point(84, -.5, 34), 3.05),
  knot(point(90, 1.6, 36), 2.8),
  knot(RETURN_FORK, 2.65),
];

const townWalk: readonly WalkKnot[] = [
  knot(CATCH, 4.2, 'cobble'),
  knot(point(73, 4.4, 47.4), 3.65),
  knot(point(84, 3.3, 44.7), 3.35),
  knot(RETURN_FORK, 3.5),
  knot(point(112, 1.14, 43.3), 4.45),
  knot(point(133, -.12, 43), 4.25, 'cobble'),
  knot(point(149, -1.0, 39), 3.5, 'cobble', .22),
  knot(point(159, -1.45, 34), 3.5, 'cobble', .75),
  knot(point(171, -1.45, 29), 3.35, 'cobble', 1),
  knot(point(181, -1.85, 23), 3.15, 'cobble', 1),
  knot(WASH_EXIT, 2.8, 'cobble', 1),
];

export const SPECTATOR_PLAN = {
  overlook: GALLERY,
  roads: [entry, steps, recoveryWalk, townWalk].map(walk => walk.map(knot => knot.pos)),
};

interface ReturnSites {
  shutter: Collider;
  guard: V3;
  launch: V3;
  catchDeck: V3;
  ticketCut: V3;
  crank: V3;
}

const siteByLevel = new WeakMap<Level, ReturnSites>();
export const deadEndArenaReturnSites = (level: Level) => siteByLevel.get(level);

export function deadEndArenaReturnContains(p: V3) {
  if (p.x < -214 || p.x > WASH_EXIT.x + 3 || p.z < 60.9 || p.z > 122 || p.y < -3.9 || p.y > 19) return false;
  if (Math.abs(p.x - BASIN.x) <= 17.3 && Math.abs(p.z - BASIN.z) <= 11.7) return true;
  if (Math.abs(p.x - LAUNCH.x) <= 6 && Math.abs(p.z - LAUNCH.z) <= 4.75) return true;
  if (Math.abs(p.x - CATCH.x) <= 7 && Math.abs(p.z - CATCH.z) <= 5.6) return true;
  for (const walk of [entry, steps, recoveryWalk, townWalk]) {
    for (let i = 1; i < walk.length; i++) {
      const a = walk[i - 1], b = walk[i];
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
      const t = Math.max(0, Math.min(1, ((p.x - a.pos.x) * dx + (p.z - a.pos.z) * dz) / (dx * dx + dz * dz)));
      const width = lerp(a.half, b.half, t) + .4;
      if (Math.hypot(p.x - lerp(a.pos.x, b.pos.x, t), p.z - lerp(a.pos.z, b.pos.z, t)) <= width) return true;
    }
  }
  return false;
}

function strip(level: Level, id: string, knots: readonly WalkKnot[]): V3[][] {
  const terrain = createTerrain(-10.8);
  const rows = knots.map((s, i) => {
    const a = knots[Math.max(0, i - 1)].pos, b = knots[Math.min(knots.length - 1, i + 1)].pos;
    const dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz);
    return [-1, -.56, 0, .56, 1].map(lateral => {
      const x = s.pos.x - dz / n * s.half * lateral;
      const z = s.pos.z + dx / n * s.half * lateral;
      const existing = s.blend ? deadEndTerrainHeight(x, z, level) : null;
      const y = existing === null ? s.pos.y : lerp(s.pos.y, existing - .04, s.blend ?? 0);
      return v3(x, y, z);
    });
  });
  const bottom = rows.map(row => row.map(p => v3(p.x, terrain.bottom, p.z)));
  for (let j = 1; j < rows.length; j++) {
    for (let i = 1; i < rows[j].length; i++) {
      const a = rows[j - 1][i - 1], b = rows[j][i - 1], c = rows[j][i], d = rows[j - 1][i];
      const loA = bottom[j - 1][i - 1], loB = bottom[j][i - 1], loC = bottom[j][i], loD = bottom[j - 1][i];
      const mat = i === 1 || i === rows[j].length - 1 ? 'ruin' : knots[j].mat;
      terrainFace(terrain, a, d, c, mat);
      terrainFace(terrain, a, c, b, mat);
      terrainFace(terrain, loA, loC, loD, 'rock');
      terrainFace(terrain, loA, loB, loC, 'rock');
    }
  }
  const end = rows.length - 1;
  const rim = [
    ...rows[0].slice().reverse(), ...rows.slice(1).map(row => row[0]),
    ...rows[end].slice(1), ...rows.slice(1, -1).reverse().map(row => row[4]),
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const loA = v3(a.x, terrain.bottom, a.z), loB = v3(b.x, terrain.bottom, b.z);
    terrainFace(terrain, a, b, loB, 'rock');
    terrainFace(terrain, a, loB, loA, 'rock');
  }
  level.colliders.push(makeTerrain('dead_end_spectator_' + id, terrain));
  return rows;
}

function handrail(b: Builder, a: V3, c: V3, mat = 'iron') {
  b.ramp(a.x, a.y + 1.13, a.z, c.x, c.y + 1.13, c.z, .34, mat, 1.13);
}

export function appendDeadEndArenaReturn(level: Level) {
  const arcade = strip(level, 'arcade', entry);
  const walk = strip(level, 'walk_around', steps);
  strip(level, 'catch_escape', recoveryWalk);
  strip(level, 'wash_return', townWalk);

  const b = new Builder();
  const sign = (id: string, p: V3, yaw: number, title: string, text: string[]) => {
    level.signs.push({ id: 'dead_end_spectator_' + id, pos: p, yaw, title, text });
    b.prop('sign', p.x, p.y, p.z, yaw, .92, { text: title.toUpperCase() });
  };
  const floor = (p: V3, xWidth: number, zDepth: number, depth: number, material: string) =>
    b.floor(p.x - xWidth / 2, p.z - zDepth / 2, p.x + xWidth / 2, p.z + zDepth / 2, p.y, depth, material);

  // The rear apron is the only near-arena seam. These plates clear its side
  // rail without occupying the old carriage stop or the gate mouth.
  for (let j = 1; j < arcade.length - 1; j++) {
    const a = arcade[j - 1], c = arcade[j];
    if (j !== 8) handrail(b, a[0], c[0], 'ruin');
    if (j !== 6 && j !== 7 && j !== 8) handrail(b, a[4], c[4], 'ruin');
  }
  for (let i = 1; i < walk.length - 1; i++) {
    handrail(b, walk[i - 1][4], walk[i][4]);
  }

  // An open-backed arcade keeps the stone bays distinct from the exterior
  // foot road. Four columns carry the roof without dividing the aisle.
  floor(v3(GALLERY.x, GALLERY.y + .045, GALLERY.z), 14.0, 8.2, 1.4, 'ruin');
  b.box(GALLERY.x, GALLERY.y + 4.8, GALLERY.z, 7.15, .38, 4.25, 'tower');
  for (const x of [GALLERY.x - 6.1, GALLERY.x + 6.1]) {
    for (const z of [GALLERY.z - 3.75, GALLERY.z + 3.75]) b.cyl(x, GALLERY.y + 4.8, z, .49, 4.9, 'column');
  }
  for (const x of [GALLERY.x - 5.5, GALLERY.x + 5.5]) {
    b.box(x, GALLERY.y + 2.75, SCREEN_POS.z, 1.55, 2.75, .32, 'belfry');
  }
  b.box(SCREEN_POS.x, GALLERY.y + 4.72, SCREEN_POS.z, 4.1, .26, .4, 'copper');
  const guard = v3(SCREEN_POS.x, GALLERY.y, SCREEN_POS.z - .4);
  b.box(guard.x, guard.y + .54, guard.z, 4.02, .54, .23, 'ruin');
  const shutter = makeBox('dead_end_spectator_view_shutter', SCREEN_POS.x, SCREEN_POS.y, SCREEN_POS.z,
    3.92, 1.19, .17, 'iron');
  shutter.hidden = true;
  b.cols.push(shutter);
  b.box(CARD.x, CARD.y + .42, CARD.z, .28, .42, .28, 'column');
  b.prop('shopsign', CARD.x, CARD.y + 1.6, CARD.z + .3, 0, .72, { text: 'VIEWING SHUTTER' });

  // Wing and walking lines finish on the same broad shelf. Missing the shelf
  // lands on a lower terrace with its own gradual, forward-only climb-out.
  floor(v3(LAUNCH.x, LAUNCH.y + .055, LAUNCH.z), 11.8, 9.3, 2.9, 'ruin');
  floor(CATCH, 13.8, 11.0, 2.25, 'ruin');
  floor(BASIN, 34, 22.8, 3.2, 'rock');
  for (const side of [-1, 1]) {
    b.box(BASIN.x, BASIN.y + .48, BASIN.z + side * 11.15, 17, .48, .23, 'ruin');
  }
  b.box(BASIN.x - 16.77, BASIN.y + .48, BASIN.z, .23, .48, 11.2, 'ruin');
  b.box(BASIN.x + 16.77, BASIN.y + .48, BASIN.z + 4.1, .23, .48, 7.1, 'ruin');
  floor(v3(RETURN_FORK.x, RETURN_FORK.y + .045, RETURN_FORK.z), 8.5, 8.8, 1.2, 'ruin');
  const recoverySign = point(59, -2.8, 35);
  sign('lower_walkout', recoverySign, -Math.PI / 2, 'Out of the basin', [
    'Keep east along the pale stone. The foot rise joins the town walk above the drain.',
  ]);
  for (const side of [-1, 1]) {
    const z = CATCH.z + side * 4.65;
    b.box(CATCH.x + 2.4, CATCH.y + .54, z, 3.6, .54, .23, 'ruin');
  }
  const ticketCut = point(133, -.12, 43);
  b.floor(ticketCut.x - 4.1, ticketCut.z - 4.15, ticketCut.x + 4.35, ticketCut.z + 4.15, ticketCut.y + .035, .26, 'cobble');
  for (const x of [ticketCut.x - 3.75, ticketCut.x + 3.8]) {
    for (const z of [ticketCut.z - 3.9, ticketCut.z + 3.85]) b.cyl(x, ticketCut.y + 3.7, z, .35, 3.72, 'column');
  }
  b.box(ticketCut.x, ticketCut.y + 3.85, ticketCut.z - 1.95, 4.3, .22, 2.13, 'iron');
  b.box(ticketCut.x + 2.95, ticketCut.y + .42, ticketCut.z + 2.35, .65, .42, .46, 'plank');

  sign('rear_entry', point(-22.24, 1.3, 5), Math.PI, 'Spectators walk', [
    'The covered seats were this way. Follow the lamps for the overlook and the lower road into Dead End.',
    'The rear carriage and the old arena gate are behind you.',
  ]);
  sign('fork', point(34, 11.6, 37.15), -Math.PI / 2, 'Over the drain', [
    'The landing shelf is across the cut. Jump and glide with Wing, or take the south walk.',
    'If you drop into the basin, follow the pale stone east. It climbs back to the same town road.',
  ]);
  sign('ticket_cut', v3(ticketCut.x + 1.6, ticketCut.y + .04, ticketCut.z + 2.45), -Math.PI / 2, 'Lower ticket walk', [
    'The paving on the east side joins West Wash. Follow the occupied lanes into Dead End.',
    'The wet ticket stubs go in the tray. Please stop putting them back in the machine.',
  ]);
  const seamSign = v3(WASH_EXIT.x - 4.3, WASH_EXIT.y, WASH_EXIT.z + 2.7);
  seamSign.y = deadEndTerrainHeight(seamSign.x, seamSign.z, level) ?? seamSign.y;
  sign('town_join', seamSign, Math.PI / 2, 'West Wash', [
    'Take the stone walk west for the old seats overlooking The Big Finish.',
    'Dead End and Francis’s Yard are east along the wash roads.',
  ]);
  for (const p of [point(-17, 5.41, 28), point(7, 7.25, 32), point(32, 11.3, 41), CATCH, RETURN_FORK]) {
    b.prop('lamp', p.x, p.y, p.z - 1.25);
  }
  for (const c of b.cols) if (!c.id.startsWith('dead_end_spectator_')) c.id = 'dead_end_spectator_' + c.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
  siteByLevel.set(level, { shutter, guard, launch: LAUNCH, catchDeck: CATCH, ticketCut, crank: CARD });
}

export function restoreDeadEndArenaReturn(game: Game) {
  const sites = siteByLevel.get(game.level);
  if (sites) sites.shutter.c.y = SCREEN_POS.y + (game.flags.has(SPECTATOR_SHUTTER_OPEN) ? SCREEN_LIFT : 0);
}

type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
export function deadEndArenaReturnInteract(game: Game, consider: Consider) {
  const sites = siteByLevel.get(game.level);
  const p = game.player;
  if (!sites || Math.abs(p.pos.y - p.r - CARD.y) > .7 || Math.abs(p.pos.z - CARD.z) > 2.4) return;
  const open = game.flags.has(SPECTATOR_SHUTTER_OPEN);
  consider(CARD, 1.8, open ? 'Lower the viewing shutter' : 'Raise the viewing shutter', 'lever', () => {
    if (open) game.flags.delete(SPECTATOR_SHUTTER_OPEN);
    else game.flags.add(SPECTATOR_SHUTTER_OPEN);
    restoreDeadEndArenaReturn(game);
    game.sfx('lever', CARD.x, CARD.y, CARD.z);
    game.save();
  });
}
