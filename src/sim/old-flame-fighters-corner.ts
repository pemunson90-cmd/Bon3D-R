import type { Collider } from './colliders';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { clamp, lerp, smooth, v3, type V3 } from './math';

const prefix = 'old_flame_corner_';
const floorY = 7.28;
export const FLAME_CORNER = {
  porch: v3(-54.24, 8, -13.15),
  landing: v3(-54.24, floorY, -17.04),
  rampWidth: 3.20,
  yard: { west: -62.65, north: -22.85, east: -52.48, south: -16.90, y: floorY },
  mark: v3(-56.60, floorY, -19.78),
  markRadius: 1.0,
  keeperTalk: v3(-57.98, floorY, -21.40),
  keeper: v3(-59.05, floorY, -21.90),
  benchTop: floorY + .87,
  railZ: -19.83,
  homeX: -60.77,
  brakeX: -59.01,
  targetSize: v3(.67, 1.06, .76),
} as const;

const AREA = FLAME_CORNER;
const pullEnd = .46, letGo = .75, stop = 1.77;
type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type LineClear = (from: V3, to: V3) => boolean;
type Fixture = { name: string; center: V3; size: V3; color: number };
type Corner = { target: Collider; time: number | null; paused: boolean };

export const FLAME_CORNER_FIXTURES: readonly Fixture[] = [
  { name: 'resistance_table', center: v3(-59.78, floorY + .435, AREA.railZ), size: v3(3.95, .87, 1.50), color: 0x664b4b },
  { name: 'keeper_bench', center: v3(-60.74, floorY + .29, -21.90), size: v3(2.34, .58, .72), color: 0x796253 },
  { name: 'wrap_peg', center: v3(-61.91, floorY + .89, -21.72), size: v3(.28, 1.78, .31), color: 0x735951 },
  { name: 'stone_foot', center: v3(-56.92, floorY - 1.0, -19.19), size: v3(2.02, 1.72, 2.13), color: 0x5f4c50 },
];
const corners = new WeakMap<Level, Corner>();

function inYard(p: V3) {
  const { west, north, east, south } = AREA.yard;
  return p.x > west && p.x < east && p.z > north && p.z < south;
}

export function oldFlameCornerZone(p: V3): 'hollow' | null {
  if (p.y < floorY - .5 || p.y > 11.7) return null;
  return inYard(p) || (Math.abs(p.x - AREA.porch.x) < 1.74 && p.z >= AREA.landing.z && p.z <= AREA.porch.z)
    ? 'hollow' : null;
}

export function appendOldFlameFightersCorner(level: Level, b: Builder) {
  if (corners.has(level)) return;
  const { yard, porch, landing, rampWidth } = AREA;
  b.floor(yard.west, yard.north, yard.east, yard.south, floorY, .68, 'hollow').id = prefix + 'floor';
  b.ramp(porch.x, porch.y, porch.z, landing.x, landing.y, landing.z, rampWidth, 'hollow', .54).id = prefix + 'porch_walk';

  for (const side of [-1, 1]) {
    const x = porch.x + side * (rampWidth / 2 - .10);
    const kerb = b.ramp(x, porch.y + .8, porch.z, x, landing.y + .8, landing.z, .17, 'gothic', .78);
    kerb.id = prefix + 'walk_rail_' + side;
  }

  const rail = (name: string, west: number, north: number, east: number, south: number, high = .80) =>
    b.box((west + east) / 2, floorY + high / 2, (north + south) / 2, (east - west) / 2, high / 2,
      (south - north) / 2, 'gothic', 0, prefix + name);
  rail('west_edge', yard.west, yard.north, yard.west + .18, yard.south);
  rail('east_edge', yard.east - .18, yard.north, yard.east, yard.south);
  rail('north_windbreak', yard.west, yard.north, yard.east, yard.north + .18, 1.20);
  rail('south_west_edge', yard.west, yard.south - .18, porch.x - rampWidth / 2, yard.south);
  rail('south_east_edge', porch.x + rampWidth / 2, yard.south - .18, yard.east, yard.south);

  // The spur ties back under the old porch at its existing stone post.
  b.box(-54.01, 6.19, -11.82, 1.42, .22, .27, 'gothic', 0, prefix + 'porch_crossbeam');
  for (const x of [-55.16, -53.36]) {
    b.ramp(x, 6.36, -11.87, x, 6.82, -17.31, .27, 'gothic', .36).id = prefix + 'porch_brace_' + x;
  }
  b.box(-56.71, 6.33, -19.19, 3.72, .29, .32, 'gothic', 0, prefix + 'yard_crossbeam');

  for (const { name, center, size } of FLAME_CORNER_FIXTURES) {
    b.box(center.x, center.y, center.z, size.x / 2, size.y / 2, size.z / 2, 'wood', 0, prefix + name).hidden = true;
  }
  b.cyl(AREA.keeper.x, AREA.keeper.y + 1.86, AREA.keeper.z, .46, 1.86, 'stone', prefix + 'keeper_body').hidden = true;
  const size = AREA.targetSize;
  const target = b.box(AREA.homeX, AREA.benchTop + size.y / 2, AREA.railZ, size.x / 2, size.y / 2, size.z / 2,
    'wood', 0, prefix + 'heart_pad');
  target.hidden = true;
  corners.set(level, { target, time: null, paused: false });

  b.prop('shopsign', -55.58, 9.08, -12.85, 0, .68, { text: 'WRAPS / PRACTICE' });
  b.prop('lamp', -62.09, floorY, -22.02);
  b.prop('lamp', -53.05, floorY, -22.11);
}

function ready(game: Game) {
  return game.bosses.lilith.state === 'friend' && game.defeated.has('lilith') && game.player.caps.has('heart');
}

export function restoreOldFlameCorner(game: Game) {
  const corner = corners.get(game.level);
  if (!corner) return;
  corner.time = null;
  corner.paused = false;
  corner.target.c.x = AREA.homeX;
}

export function oldFlameCornerHeart(game: Game, clearLine: LineClear) {
  const corner = corners.get(game.level);
  const player = game.player;
  const mark = AREA.mark;
  if (!corner || !ready(game) || !player.grounded || !inYard(player.pos)
      || Math.abs(player.pos.y - player.r - floorY) > .48
      || Math.hypot(player.pos.x - mark.x, player.pos.z - mark.z) > AREA.markRadius) return false;
  const grip = v3(corner.target.c.x + AREA.targetSize.x / 2 + .15, corner.target.c.y + .13, AREA.railZ);
  const origin = v3(player.pos.x, player.pos.y + (player.form === 'upright' ? .67 : .31), player.pos.z);
  if (!clearLine(origin, grip)) {
    game.toast('Get the ring in view from the painted mat.');
    return true;
  }
  if (corner.time === null) {
    corner.time = 0;
    game.sfx('latch', grip.x, grip.y, grip.z);
    game.fx('heartpop', grip.x, grip.y, grip.z);
  }
  return true;
}

export function stepOldFlameCorner(game: Game, dt: number) {
  const corner = corners.get(game.level);
  if (!corner || corner.time === null) return;
  const p = game.player;
  const margin = p.r + .18;
  const size = AREA.targetSize;
  const top = (p.form === 'upright' ? p.headY() : p.pos.y) + p.r;
  // The protected envelope also catches a jump onto the table while the pad returns.
  corner.paused = p.pos.x >= AREA.homeX - size.x / 2 - margin
    && p.pos.x <= AREA.brakeX + size.x / 2 + margin
    && Math.abs(p.pos.z - AREA.railZ) <= size.z / 2 + margin
    && p.pos.y - p.r <= AREA.benchTop + size.y + .18 && top >= AREA.benchTop - .18;
  if (corner.paused) return;

  const previous = corner.time;
  corner.time = Math.min(stop, corner.time + dt);
  if (previous < pullEnd && corner.time >= pullEnd) game.sfx('lever', AREA.brakeX, AREA.benchTop, AREA.railZ);
  const travel = corner.time < letGo
    ? smooth(clamp(corner.time / pullEnd, 0, 1))
    : 1 - smooth(clamp((corner.time - letGo) / (stop - letGo), 0, 1));
  corner.target.c.x = lerp(AREA.homeX, AREA.brakeX, travel);
  if (corner.time >= stop) {
    corner.time = null;
    game.sfx('ac_haul', AREA.homeX, AREA.benchTop, AREA.railZ);
  }
}

export function oldFlameCornerInteract(game: Game, consider: Consider) {
  const corner = corners.get(game.level);
  const p = game.player;
  if (!corner || !p.grounded || !inYard(p.pos) || Math.abs(p.pos.y - p.r - floorY) > .55) return;
  consider(AREA.keeperTalk, 1.44, 'Talk to the pad keeper', 'talk', () => game.say([{ who: 'Pad keeper',
    text: ready(game)
      ? 'Stand on the red mat where you can see the ring and try {ability}. The brake takes the pull. Let the pad come back before you try it again.'
      : 'There is a bench for your wraps. Leave the brass ring for after the reunion. I just put the padding back on.',
  }]));
  consider(AREA.mark, 1.15, 'Inspect the practice mat', 'read', () => game.say([{ who: 'Practice mat',
    text: ready(game)
      ? 'Line up with the ring across the rail. Use {ability} and watch the pad. The keeper reset the brake for whoever comes after you.'
      : 'A red mat faces the practice ring. The way back up is behind you.',
  }]));
}

export function oldFlameCornerPose(game: Game) {
  const corner = corners.get(game.level);
  return corner ? { center: corner.target.c, active: corner.time !== null, paused: corner.paused } : null;
}
