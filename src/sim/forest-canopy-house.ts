import type { Line } from '../data/defs';
import type { Collider } from './colliders';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { clamp, lerp, smooth, v3, type V3 } from './math';

const ID = 'ac_cover_loft_';
export const CANOPY_COVER_PINNED = ID + 'edge_pinned';
export const CANOPY_LOWER_OPEN = ID + 'lower_open';

// The addition's coordinates are local to this second tree, in the catch hollow.
export const CANOPY_TREE = v3(366.48, -.90, -278.32);
export function canopyHousePoint(x: number, y: number, z: number): V3 {
  return v3(CANOPY_TREE.x + x, CANOPY_TREE.y + y, CANOPY_TREE.z + z);
}

const at = canopyHousePoint;
const ROOF = 11.85;
const MID = 8.10;
const LOWER_TURN = 4.20;
const SOUTH = 6.10;
const NORTH = -5.55;
const SHUTTER_WIDTH = 2.64;
const SHUTTER_HEIGHT = 2.45;
const STROKE = 2.46;
const OPEN_TIME = 1.36;
export const CANOPY_HOUSE = {
  roofY: CANOPY_TREE.y + ROOF,
  loftWorker: at(-4.4, ROOF, 2.07),
  loftTalk: at(-3.86, ROOF, 3.59),
  pin: at(-1.31, ROOF, 4.03),
  lowerWorker: at(-2.77, 0, 3.80),
  lowerTalk: at(-2.10, 0, 3.23),
  crank: at(-3.55, 0, 5.16),
  shutter: at(.58, SHUTTER_HEIGHT / 2, SOUTH),
  shutterSize: v3(SHUTTER_WIDTH, SHUTTER_HEIGHT, .21),
} as const;

export const FOREST_SPEAKER_HEADS = {
  fitter: { y: 1.29, z: .034 },
  winder: { y: 1.29, z: .034 },
  keeper: { y: 1.25, z: .030 },
} as const;

type ForestSpeaker = 'Cover fitter' | 'Cover winder' | 'Field keeper';
export interface ForestSpeakerFocus { face: V3; yaw: number }

export function forestSpeakerLines(game: Game, who: ForestSpeaker, actor: V3, head: { y: number; z: number },
  fallbackYaw: number, texts: readonly string[]): (Line & { focus: ForestSpeakerFocus })[] {
  const dx = game.player.pos.x - actor.x, dz = game.player.pos.z - actor.z;
  const yaw = Math.hypot(dx, dz) > .01 ? Math.atan2(dx, dz) : fallbackYaw;
  const focus = {
    face: v3(actor.x + Math.sin(yaw) * head.z, actor.y + head.y, actor.z + Math.cos(yaw) * head.z),
    yaw,
  };
  return texts.map(text => ({ who, text, focus }));
}

type Part = { id: string; center: V3; size: V3; color: number };
type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;

export const CANOPY_HOUSE_FIXTURES: readonly Part[] = [
  { id: 'pin_table', center: at(-2.1, ROOF + .425, 3.10), size: v3(3.10, .85, .88), color: 0x826044 },
  { id: 'tension_stand', center: at(-3.61, .485, 5.64), size: v3(1.20, .97, .62), color: 0x71624c },
  { id: 'roll_cupboard', center: at(-3.99, .72, .25), size: v3(.80, 1.44, 3.85), color: 0x7a634a },
  { id: 'rain_bench', center: at(2.41, .35, 8.47), size: v3(.72, .70, 1.72), color: 0x716850 },
];

export const CANOPY_LOFT_STAIRS = [
  { id: 'upper', from: at(4.37, ROOF, 4.30), to: at(4.37, MID, -4.26), width: 2.25 },
  { id: 'middle', from: at(6.72, MID, -4.26), to: at(6.72, LOWER_TURN, 4.30), width: 2.18 },
  { id: 'lower', from: at(4.37, LOWER_TURN, 4.30), to: at(4.37, 0, -4.26), width: 2.25 },
] as const;

type House = { gate: Collider; running: number | null; paused: boolean };
const installed = new WeakMap<Level, House>();

export function appendForestCanopyHouse(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const solid = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat = 'wood') => {
    const p = at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return b.box(p.x, p.y, p.z, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, mat, 0, ID + id);
  };
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, mat = 'plank') =>
    solid(id, x0, y - .43, z0, x1, y, z1, mat);

  b.cyl(CANOPY_TREE.x, CANOPY_TREE.y + 16.05, CANOPY_TREE.z, 1.22, 16.29, 'wood', ID + 'trunk').hidden = true;
  // Two live forks carry the landing and the winding floor.
  for (const [i, [a, c]] of [[at(-.28, 3.8, .14), at(-6.65, ROOF - .18, 3.55)],
    [at(.65, 4.25, -.36), at(5.43, MID - .18, -4.87)]].entries()) {
    b.ramp(a.x, a.y, a.z, c.x, c.y, c.z, .91, 'wood', .8).id = ID + 'fork_' + i;
  }
  floor('arrival_deck', -8.13, .72, 3.13, 8.18, ROOF);
  floor('roof_stair_join', 3.04, 4.17, 5.60, 8.18, ROOF);
  floor('middle_landing', 3.21, NORTH, 7.94, -4.18, MID);
  floor('south_landing', 3.20, 4.22, 7.94, 6.13, LOWER_TURN);
  floor('work_floor', -5.14, NORTH, 7.98, 6.24, 0);
  floor('lower_apron', -.97, 6.05, 2.28, 10.74, .014, 'wood');
  for (const run of CANOPY_LOFT_STAIRS) {
    const { from, to, width, id } = run;
    b.ramp(from.x, from.y, from.z, to.x, to.y, to.z, width, 'plank', .48).id = ID + 'stair_' + id;
    for (const side of [-1, 1]) {
      const x = from.x + side * (width / 2 - .085);
      b.ramp(x, from.y + .84, from.z, x, to.y + .84, to.z, .15, 'wood', .78).id = ID + 'stair_rail_' + id + side;
    }
  }

  solid('roof_back_rail', -8.13, ROOF, .72, 3.13, ROOF + .81, .89);
  solid('roof_south_rail', -8.13, ROOF, 8.01, 5.60, ROOF + .83, 8.18);
  solid('roof_stair_east', 5.43, ROOF, 4.18, 5.60, ROOF + .83, 8.01);
  solid('roof_north_east_rail', 2.96, ROOF, .89, 3.13, ROOF + .83, 4.19);
  solid('north_turn_rail', 3.21, MID, NORTH, 7.94, MID + .82, NORTH + .16);
  solid('east_turn_rail', 7.78, MID, NORTH + .16, 7.94, MID + .82, -4.18);
  solid('west_turn_rail', 3.21, MID, NORTH + .16, 3.38, MID + .82, -4.18);
  solid('south_turn_rail', 3.20, LOWER_TURN, 5.99, 7.94, LOWER_TURN + .79, 6.13);
  solid('south_turn_east', 7.78, LOWER_TURN, 4.22, 7.94, LOWER_TURN + .79, 5.99);
  solid('south_turn_west', 3.20, LOWER_TURN, 4.22, 3.37, LOWER_TURN + .79, 5.99);

  floor('lower_ceiling', -5.14, NORTH, 3.09, 6.24, 4.96);
  const left = .58 - SHUTTER_WIDTH / 2, right = .58 + SHUTTER_WIDTH / 2;
  solid('back_wall', -5.14, 0, NORTH, 7.77, 4.96, NORTH + .22);
  solid('west_wall', -5.14, 0, NORTH + .22, -4.92, 4.96, 6.24);
  solid('east_wall', 7.77, 0, NORTH, 7.98, 4.96, 6.24);
  solid('south_wall_west', -4.92, 0, SOUTH - .13, left, 5.03, SOUTH + .14);
  solid('south_wall_east', right, 0, SOUTH - .13, 7.77, 5.03, SOUTH + .14);
  solid('shutter_header', left, SHUTTER_HEIGHT, SOUTH - .17, right, 5.03, SOUTH + .15);
  solid('rain_rail', 2.77, 0, 6.15, 2.93, .66, 9.79, 'wood');
  solid('rain_left_pier', -1.59, 0, 9.01, -1.42, 3.22, 9.19, 'wood');
  solid('rain_right_pier', 2.76, 0, 9.01, 2.93, 3.22, 9.19, 'wood');
  solid('rain_cleat', -1.59, 3.09, 9.01, 2.93, 3.25, 9.19, 'wood');
  for (const x of [-1.49, 2.84]) {
    const start = at(x, 3.85, 6.32), end = at(x, 3.24, 9.13);
    b.ramp(start.x, start.y, start.z, end.x, end.y, end.z, .13, 'wood', .15).id = ID + 'awning_rafter_' + x;
  }
  for (const { id, center, size } of CANOPY_HOUSE_FIXTURES) {
    b.box(center.x, center.y, center.z, size.x / 2, size.y / 2, size.z / 2, 'wood', 0, ID + id).hidden = true;
  }
  for (const [i, p] of [CANOPY_HOUSE.loftWorker, CANOPY_HOUSE.lowerWorker].entries()) {
    // The existing NPC camera classification keeps a head focus from hitting its own body.
    const body = b.cyl(p.x, p.y + 1.68, p.z, .45, 1.68, 'wood', 'npc_' + ID + 'worker_' + i);
    body.hidden = true;
    body.noCam = true;
  }
  const { shutter: g, shutterSize: s } = CANOPY_HOUSE;
  const gate = b.box(g.x, g.y, g.z, s.x / 2, s.y / 2, s.z / 2, 'wood', 0, ID + 'shutter');
  gate.hidden = true;
  installed.set(level, { gate, running: null, paused: false });

  const signs = [
    { pos: v3(349.62, 12.5, -273.96), text: 'COVER LOFT / WING', yaw: -Math.PI / 2 },
    { pos: at(-6.40, ROOF, 7.68), text: 'COVER LOFT / STAIRS', yaw: Math.PI },
    { pos: at(.55, 0, 9.79), text: 'COVER WORKROOM / HOLLOW', yaw: 0 },
  ];
  for (const { pos, text, yaw } of signs) b.prop('shopsign', pos.x, pos.y + 1.83, pos.z, yaw, .72, { text });
}

export function restoreForestCanopyHouse(game: Game) {
  const house = installed.get(game.level);
  if (!house) return;
  house.running = null;
  house.paused = false;
  house.gate.c.y = CANOPY_HOUSE.shutter.y + (game.flags.has(CANOPY_LOWER_OPEN) ? STROKE : 0);
}

export function stepForestCanopyHouse(game: Game, dt: number) {
  const house = installed.get(game.level);
  if (!house || house.running === null) return;
  const p = game.player;
  const margin = p.r + .17;
  const box = CANOPY_HOUSE.shutterSize;
  const gate = CANOPY_HOUSE.shutter;
  const top = (p.form === 'upright' ? p.headY() : p.pos.y) + p.r;
  house.paused = Math.abs(p.pos.x - gate.x) <= box.x / 2 + margin
    && Math.abs(p.pos.z - gate.z) <= box.z / 2 + margin
    && p.pos.y - p.r < gate.y + box.y / 2 + STROKE + .2 && top >= CANOPY_TREE.y - .15;
  if (house.paused) return;
  house.running = Math.min(OPEN_TIME, house.running + dt);
  house.gate.c.y = gate.y + STROKE * smooth(house.running / OPEN_TIME);
  if (house.running < OPEN_TIME) return;
  house.running = null;
  game.flags.add(CANOPY_LOWER_OPEN);
  game.sfx('unlock', gate.x, gate.y, gate.z);
  game.toast('The covering is taut and the lower shutter stays raised. The hollow now leads straight back to the workroom.');
  game.save();
}

export function forestCanopyHousePose(game: Game) {
  const house = installed.get(game.level);
  if (!house) return null;
  const open = game.flags.has(CANOPY_LOWER_OPEN);
  return {
    y: house.gate.c.y, open, pinned: open || game.flags.has(CANOPY_COVER_PINNED),
    amount: clamp((house.gate.c.y - CANOPY_HOUSE.shutter.y) / STROKE, 0, 1), paused: house.paused,
  };
}

export function forestCanopyHouseInteract(game: Game, consider: Consider) {
  const house = installed.get(game.level);
  if (!house || !game.player.grounded) return;
  const p = game.player;
  const feet = p.pos.y - p.r;
  const H = CANOPY_HOUSE;
  const open = game.flags.has(CANOPY_LOWER_OPEN);
  const pinned = open || game.flags.has(CANOPY_COVER_PINNED);
  if (Math.abs(feet - H.roofY) <= .57) {
    consider(H.loftTalk, 1.5, 'Talk to the cover fitter', 'talk', () => game.say(forestSpeakerLines(game, 'Cover fitter', H.loftWorker, FOREST_SPEAKER_HEADS.fitter, .49, [
      pinned ? 'The lacing holds. The winder is downstairs. The stairs bend round the east fork.'
        : 'The torn edge slipped off its batten. Pin that edge here on the roof. Then the handwheel below can pull the covering taut.',
    ])));
    consider(H.pin, 1.43, pinned ? 'Inspect the pinned seam' : 'Pin the torn edge to the batten', pinned ? 'read' : 'lever', () => {
      if (pinned) game.toast('The cloth is caught under all three lacing pins.');
      else {
        game.flags.add(CANOPY_COVER_PINNED);
        game.sfx('lever', H.pin.x, H.pin.y + .75, H.pin.z);
        game.toast('The torn edge is pinned. Follow the east stairs and tension the covering on the lower floor.');
        game.save();
      }
    });
  }
  if (Math.abs(feet - CANOPY_TREE.y) > .55 || p.pos.z >= H.shutter.z - .32) return;
  consider(H.lowerTalk, 1.42, 'Talk to the cover winder', 'talk', () => game.say(forestSpeakerLines(game, 'Cover winder', H.lowerWorker, FOREST_SPEAKER_HEADS.winder, -.56, [
    open ? 'Come in through the hollow whenever it rains. That bench was always meant to stay dry.'
      : pinned ? 'Good. The upper pins will take the pull now. Take the handwheel and keep clear of the shutter.'
      : 'The handwheel draws against the upper seam. Leave it alone until someone upstairs pins the torn edge.',
  ])));
  consider(H.crank, 1.48, open ? 'Inspect the tension catch' : 'Turn the covering handwheel', open ? 'read' : 'lever', () => {
    if (open) game.toast('The cover stays stretched and the shutter is caught above the way out.');
    else if (!pinned) game.toast('The upper edge is still loose. Follow the stairs to pin it.');
    else if (house.running !== null) game.toast(house.paused ? 'The winder is holding for a clear doorway.' : 'The canvas is taking up its slack.');
    else {
      house.running = 0;
      game.sfx('lever', H.crank.x, H.crank.y + .8, H.crank.z);
    }
  });
}
