import { arenaAt, BIG_FINISH } from './dead-end-region-origin';
import type { Game } from './game';
import { GB_RECONCILED } from './great-beyond-finale';
import type { GripTarget } from './grip';
import { Builder, type Level } from './level';
import { v3, type V3 } from './math';

export const AFTERHOUSE_RACK_DOCKED = 'big_finish_afterhouse_rack_docked';
export const AFTERHOUSE = {
  y: 7.27,
  apron: { x0: -8.5, x1: -.1, z0: 33.65, z1: 36.45 },
  room: { x0: -11.2, x1: 2.3, z0: 36.45, z1: 48.45 },
  mouth: { x0: -7.7, x1: -2.35 },
  rack: { x: -.5, z: 39.4, half: v3(.83, .63, .74), travel: 4.4 },
  fascia: { x: -5.025, z: 36.19 },
  canvas: { x: -1.22, z: 36.18 },
} as const;

const targetByLevel = new WeakMap<Level, GripTarget>();
export const bigFinishAfterhouseTarget = (level: Level) => targetByLevel.get(level);
export const bigFinishAfterhousePoint = (x: number, h: number, z: number) => arenaAt(x, AFTERHOUSE.y + h, z);

export function bigFinishAfterhouseContains(p: V3): boolean {
  const { apron, room, y } = AFTERHOUSE;
  const x = p.x - BIG_FINISH.x, z = p.z - BIG_FINISH.z, h = p.y - BIG_FINISH.y;
  if (h < y - .65 || h >= y + 8) return false;
  return (x >= apron.x0 && x <= apron.x1 && z >= apron.z0 && z < apron.z1)
    || (x >= room.x0 && x <= room.x1 && z >= room.z0 && z <= room.z1);
}

export function appendBigFinishAfterhouse(level: Level) {
  if (targetByLevel.has(level)) return;
  const { apron, room, mouth, rack, fascia } = AFTERHOUSE;
  const b = new Builder();
  const point = bigFinishAfterhousePoint;
  const solid = (id: string, x: number, h: number, z: number, hx: number, hy: number, hz: number, mat: string) => {
    const p = point(x, h, z);
    return b.box(p.x, p.y, p.z, hx, hy, hz, mat, 0, 'big_finish_afterhouse_' + id);
  };
  const slab = (id: string, x0: number, x1: number, z0: number, z1: number, depth: number, mat: string) =>
    solid(id, (x0 + x1) / 2, -depth / 2, (z0 + z1) / 2, (x1 - x0) / 2, depth / 2, (z1 - z0) / 2, mat);
  const rail = (id: string, x: number, z: number, halfX: number, halfZ: number) =>
    solid(id, x, .50, z, halfX, .50, halfZ, 'ruin');

  // The toe overlaps the gallery slab with a .025 rise to avoid coplanar tops. Both
  // balustrades start beyond its existing edge, leaving the through lane open.
  slab('apron', apron.x0, apron.x1, apron.z0, apron.z1, .52, 'ruin');
  for (const [i, x] of [apron.x0 + .13, apron.x1 - .13].entries()) {
    rail('apron_rail_' + i, x, 35.3, .13, 1.17);
    solid('corbel_' + i, x, -.78, 35.48, .37, .77, 1.87, 'column');
  }
  slab('room', room.x0, room.x1, room.z0, room.z1, .75, 'plank');
  const wall = (id: string, x0: number, x1: number, z: number) =>
    solid(id, (x0 + x1) / 2, 2.2, z, (x1 - x0) / 2, 2.2, .24, 'plank');
  wall('front_left', room.x0, mouth.x0, room.z0 + .24);
  wall('front_right', mouth.x1, room.x1, room.z0 + .24);
  wall('back', room.x0, room.x1, room.z1 - .24);
  for (const [i, x] of [room.x0 + .24, room.x1 - .24].entries()) {
    const middle = (room.z0 + room.z1) / 2;
    solid('side_sill_' + i, x, .59, middle, .24, .59, 5.55, 'ruin');
    solid('side_bar_' + i, x, 1.81, middle, .15, .085, 5.55, 'iron');
    solid('side_head_' + i, x, 3.86, middle, .24, .54, 5.55, 'plank');
    for (const [j, z] of [38.5, 46.4].entries()) {
      solid('pier_' + i + '_' + j, x, -9.0, z, .67, 8.6, .87, 'rock');
      solid('pier_cap_' + i + '_' + j, x, -.85, z, .89, .34, 1.08, 'column');
    }
    for (const [j, z] of [37, 40.1, 44.65, 47.9].entries()) {
      solid('post_' + i + '_' + j, x, 2.22, z, .25, 2.22, .22, 'wood');
    }
  }
  solid('lintel', (mouth.x0 + mouth.x1) / 2, 3.8, room.z0 + .24, (mouth.x1 - mouth.x0) / 2, .6, .24, 'wood');
  solid('roof', (room.x0 + room.x1) / 2, 4.56, 42.86, 7.10, .16, 6.06, 'tower');
  solid('sort_bench', -9.74, .54, 43.15, .77, .54, 2.42, 'plank');
  solid('back_bin', -6.94, .65, 47.42, 2.50, .65, .53, 'wood');

  const start = point(rack.x, 0, rack.z);
  const moving = solid('rack', rack.x, rack.half.y, rack.z, rack.half.x, rack.half.y, rack.half.z, 'wood');
  moving.hidden = true;
  const target: GripTarget = {
    id: 'big_finish_afterhouse_rack',
    start,
    axis: v3(0, 0, 1),
    length: rack.travel,
    solid: moving,
    flag: AFTERHOUSE_RACK_DOCKED,
    label: 'Grip the scenery rack from the arrow side',
    reward: 'The scenery rack is on the drying stop. The doorway and the west bench are clear.',
  };

  const board = point(fascia.x, 0, fascia.z - .55);
  level.signs.push({
    id: 'big_finish_afterhouse_board', pos: board, yaw: Math.PI, title: 'Clear-up room',
    text: ['Wet flats on the wheeled rack. Take both handles from the arrow and pull to the copper stop.',
      'Leave room beside the long bench for anyone carrying a backdrop.'],
  });
  const sign = point(fascia.x, 3.55, fascia.z);
  b.prop('shopsign', sign.x, sign.y, sign.z, Math.PI, 1.04, { text: 'CLEAR-UP ROOM' });
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
  level.gripTargets.push(target);
  targetByLevel.set(level, target);
}

export function bigFinishAfterhouseGripAvailable(game: Game, target: GripTarget): boolean {
  return target !== bigFinishAfterhouseTarget(game.level) || game.flags.has(GB_RECONCILED);
}
