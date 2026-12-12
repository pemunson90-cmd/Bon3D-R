import type { Line } from '../data/defs';
import type { Collider } from './colliders';
import type { Game } from './game';
import type { HnConsider } from './heights-nile';
import type { Builder, Level } from './level';
import { lerp, smooth, v3, type V3 } from './math';

const ID = 'hn_public_stone_';
const SAND = 'hn_sandstone';
const darkStone = 'stone';
export const DE_NILE_PUBLIC_SILL_SEATED = ID + 'sill_seated';
export const DE_NILE_PUBLIC_CHAMBER = {
  floor: .035,
  eastMouth: { from: 395.62, to: 400.22, top: 3.38 },
  courtMouth: { from: 1753.88, to: 1759.46, top: 3.62 },
  returnMouth: { from: 1789.93, to: 1794.38, top: 3.26 },
  folded: { x0: 1763.43, x1: 1765.66, z0: 391.69, z1: 394.63, underside: 1.18 },
  dresser: v3(1771.22, .035, 389.35),
  dresserTalk: v3(1771.22, .035, 390.35),
  bearer: v3(1754.60, .035, 389.20),
  bearerTalk: v3(1754.60, .035, 390.18),
  carvingBed: v3(1773.64, .035, 388.73),
  makerSlate: v3(1775.36, .035, 395.48),
  hinge: v3(1760.59, -.045, 405.88),
  length: 4.66, width: 3.22, thickness: .28,
  lever: v3(1759.46, .035, 408.64),
  leverReach: v3(1759.21, .035, 408.48),
} as const;
const P = DE_NILE_PUBLIC_CHAMBER;
export const DE_NILE_STONE_HEAD = v3(0, 1.68, .02);
const stoneWorkerFocus = (pos: V3) => ({
  face: v3(pos.x + DE_NILE_STONE_HEAD.x, pos.y + DE_NILE_STONE_HEAD.y, pos.z + DE_NILE_STONE_HEAD.z),
  yaw: 0,
});
const STONE_FOCUS = {
  'Stone dresser': stoneWorkerFocus(P.dresser),
  'Slab bearer': stoneWorkerFocus(P.bearer),
};
type StoneBeat = 'stone-bed' | 'stone-hinge' | 'stone-crossing' | 'stone-aisles' | 'stone-court';
function stoneWorkerLine(who: keyof typeof STONE_FOCUS, workBeat: StoneBeat, text: string):
  Line & { focus: ReturnType<typeof stoneWorkerFocus>; workBeat: StoneBeat } {
  return { who, text, focus: STONE_FOCUS[who], workBeat };
}
const LOWER_TIME = 1.36;
const runs = new WeakMap<Level, { sill: Collider; t: number; moving: boolean; blocked: boolean }>();

export function deNilePublicChamberZone(p: V3): 'hn_nile' | null {
  return p.x >= 1751.52 && p.x <= 1794.55 && p.z >= 383.61 && p.z <= 414.55 && p.y > -1.8 && p.y < 10
    ? 'hn_nile' : null;
}

export function appendDeNilePublicChamber(level: Level, b: Builder) {
  if (runs.has(level)) return;
  // Keep the old entities and IDs as wall segments. Cut the two openings only on an exact survey match.
  const west = level.colliders.find(c => c.kind === 'box' && c.mat === SAND && c.c.x === 1779 && c.c.z === 385 && c.h.x === .6 && c.h.z === 23);
  const south = level.colliders.find(c => c.kind === 'box' && c.mat === SAND && c.c.x === 1809.5 && c.c.z === 408 && c.h.x === 30.5 && c.h.z === .6);
  if (!west || !south) return;

  const solid = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string = SAND) =>
    b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2,
      (z1 - z0) / 2, mat, 0, ID + id);
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number = P.floor, mat: string = SAND) => {
    b.floor(x0, z0, x1, z1, y, .72, mat).id = ID + id;
  };
  const { eastMouth: e, courtMouth: c, returnMouth: r, folded: f } = P;
  west.c.z = (362 + e.from) / 2;
  west.h.z = (e.from - 362) / 2;
  west.br = Math.hypot(west.h.x, west.h.y, west.h.z);
  south.c.x = (r.to + 1840) / 2;
  south.h.x = (1840 - r.to) / 2;
  south.br = Math.hypot(south.h.x, south.h.y, south.h.z);
  solid('store_west_lintel', 1778.4, e.top, e.from, 1779.6, 10, e.to);
  solid('store_west_south', 1778.4, 0, e.to, 1779.6, 10, 408);
  solid('store_south_west', 1779, 0, 407.4, r.from, 10, 408.6);
  solid('store_south_lintel', r.from, r.top, 407.4, r.to, 10, 408.6);

  floor('hall_floor', 1751.8, 383.82, 1779.23, 401.76);
  floor('hall_roof', 1751.72, 383.69, 1778.48, 401.68, 5.05, darkStone);
  solid('hall_north', 1751.75, 0, 383.75, 1778.44, 4.66, 384.12);
  solid('hall_west', 1751.75, 0, 383.75, 1752.16, 4.66, 401.67);
  solid('hall_inside_east', 1778.14, 0, 383.75, 1778.51, 4.68, e.from);
  solid('hall_inside_east_south', 1778.14, 0, e.to, 1778.51, 4.68, 401.67);
  solid('court_west_jamb', 1751.75, 0, 401.34, c.from, 4.66, 401.68);
  solid('court_lintel', c.from, c.top, 401.34, c.to, 4.66, 401.68);
  solid('court_east_wall', c.to, 0, 401.34, 1778.44, 4.66, 401.68);

  // Public walk at z 384.12 to 388.34. The shorter tool way is the lower bore.
  solid('partition_mid', f.x0, 0, 388.34, f.x1, 4.66, f.z0);
  solid('partition_lintel', f.x0, f.underside, f.z0, f.x1, 4.66, f.z1);
  solid('partition_south', f.x0, 0, f.z1, f.x1, 4.66, 401.48);
  solid('carving_bed', 1772.28, .035, 388.06, 1775, .96, 389.41, darkStone);
  solid('lower_bank_bed', 1752.40, .035, 395.32, 1755.25, .80, 397.30, darkStone);
  solid('back_stock', 1775.37, .035, 384.38, 1777.88, 1.08, 386.72, darkStone);
  for (const [id, npc] of [['dresser', P.dresser], ['bearer', P.bearer]] as const) {
    b.cyl(npc.x, npc.y + 1.77, npc.z, .41, 1.77, SAND, ID + id).hidden = true;
  }

  floor('court_west_bank', 1751.82, 401.53, 1760.82, 414.43);
  floor('court_east_bank', 1764.70, 402.01, 1779.07, 414.43);
  floor('court_outer_walk', 1778.77, 407.68, 1794.52, 414.43);
  floor('court_walking_turn', 1760.70, 411.42, 1764.87, 414.43, P.floor, darkStone);
  floor('rill_bottom', 1760.71, 401.76, 1764.84, 410.25, -.77, darkStone);
  b.ramp(1762.78, -.77, 410.14, 1762.78, .035, 411.55, 4.02, SAND, .31).id = ID + 'rill_escape';
  solid('court_outer_curb', 1751.87, -.06, 414.23, 1794.48, .88, 414.49, darkStone);
  solid('court_west_curb', 1751.82, -.06, 401.51, 1752.03, .88, 414.32, darkStone);
  solid('court_east_curb', 1794.30, -.06, 408.58, 1794.55, .88, 414.35, darkStone);
  solid('court_inner_curb', 1764.75, -.06, 401.97, 1778.73, .88, 402.17, darkStone);
  solid('rill_head', 1760.78, -.78, 401.52, 1764.74, .87, 401.80, darkStone);
  solid('lever_block', 1759.52, .035, 408.16, 1760.08, .82, 409.05, darkStone);

  const sill = b.box(P.hinge.x, P.hinge.y, P.hinge.z, P.width / 2, P.thickness / 2, P.length / 2,
    darkStone, Math.PI / 2, ID + 'crossing_sill');
  sill.hidden = true;
  sill.tag = 'gate';
  runs.set(level, { sill, t: 0, moving: false, blocked: false });
  seatPose(sill, 0);

  const post = (pos: V3, yaw: number, text: string) =>
    b.prop('shopsign', pos.x, pos.y, pos.z, yaw, .72, { text });
  post(v3(1779.84, 2.60, 399.37), Math.PI / 2, 'PUBLIC STONE WORK');
  post(v3(1766.16, 2.31, 393.21), Math.PI / 2, 'TOOLS / FOLD THROUGH');
  post(v3(1766.00, 2.22, 386.68), Math.PI / 2, 'PUBLIC / WALK AROUND');
  post(v3(1756.72, 2.73, 401.01), Math.PI, 'DAYLIGHT / COURT');
  post(v3(1792.28, 2.66, 409.02), 0, 'PUBLIC INLET');
}

function seatPose(sill: Collider, time: number) {
  const pitch = lerp(-1.48, 0, smooth(time / LOWER_TIME));
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  sill.pitch = pitch;
  sill.cp = cp;
  sill.sp = sp;
  sill.c.x = P.hinge.x + cp * P.length / 2;
  sill.c.y = P.hinge.y - sp * P.length / 2;
}

export function deNilePublicChamberPose(level: Level) {
  return runs.get(level);
}

export function resetDeNilePublicChamber(game: Game) {
  const run = runs.get(game.level);
  if (!run) return;
  run.t = game.flags.has(DE_NILE_PUBLIC_SILL_SEATED) ? LOWER_TIME : 0;
  run.moving = false;
  run.blocked = false;
  seatPose(run.sill, run.t);
}

function insideSweep(game: Game) {
  const p = game.player, pad = p.r + .23;
  return p.pos.x >= P.hinge.x - pad && p.pos.x <= P.hinge.x + P.length + pad &&
    Math.abs(p.pos.z - P.hinge.z) <= P.width / 2 + pad &&
    p.pos.y - p.r <= P.hinge.y + P.length + pad && p.pos.y + p.r >= -.96;
}

export function stepDeNilePublicChamber(game: Game, dt: number) {
  const run = runs.get(game.level);
  if (!run?.moving) return;
  run.blocked = insideSweep(game);
  if (run.blocked) return;
  run.t = Math.min(run.t + dt, LOWER_TIME);
  seatPose(run.sill, run.t);
  if (run.t < LOWER_TIME) return;
  run.moving = false;
  game.flags.add(DE_NILE_PUBLIC_SILL_SEATED);
  game.sfx('lever', P.hinge.x, .3, P.hinge.z);
  game.toast('Sill seated. The court has a level crossing to the public inlet.');
  game.save();
}

export function deNilePublicChamberInteract(game: Game, consider: HnConsider, clearLine: (a: V3, b: V3) => boolean) {
  const run = runs.get(game.level);
  if (!run || !game.player.grounded) return;
  const player = game.player;
  const seated = game.flags.has(DE_NILE_PUBLIC_SILL_SEATED);
  const offer = (p: V3, range: number, label: string, kind: string, act: () => void) => {
    if (Math.abs(player.pos.y - player.r - p.y) > .55 ||
      Math.hypot(player.pos.x - p.x, player.pos.z - p.z) > range ||
      !clearLine(player.pos, v3(p.x, p.y + .80, p.z))) return;
    consider(p, range, label, kind, act);
  };
  offer(P.dresserTalk, 1.92, 'Talk to the stone dresser', 'talk', () => game.say([
    stoneWorkerLine('Stone dresser', 'stone-bed', 'I dress the beds the coffin lids sit on. If the stones rock, the customers think somebody is knocking from below.'),
    stoneWorkerLine('Stone dresser', seated ? 'stone-crossing' : 'stone-hinge', seated
      ? 'The spare sill sits level over the court drain now. Walk straight across to the inlet.'
      : 'A spare sill is on the court hinge. Pull down its side handle if you want a level walk back. Leave the stone clear while it moves.'),
  ]));
  offer(P.bearerTalk, 1.8, 'Talk to the slab bearer', 'talk', () => game.say([
    stoneWorkerLine('Slab bearer', 'stone-aisles', 'Tools come through that low hole. People with knees that still work can use the broad aisle along the back wall.'),
    stoneWorkerLine('Slab bearer', 'stone-court', 'Take the bright door to the outer court. The long walk goes round the end of the drain.'),
  ]));
  offer(P.makerSlate, 1.6, 'Read the stone-yard slate', 'read', () => game.say([
    { who: 'Stone-yard slate', text: 'Public aisle along the north wall. Folded tool way beside the beds. South door to the open court.' },
    { who: 'Stone-yard slate', text: 'Mind the seated stones. Please knock on the bench, not the lids.' },
  ]));
  offer(P.leverReach, 1.46, seated || run.moving ? 'Check the visitor sill' : 'Lower the spare sill across the drain',
    seated || run.moving ? 'read' : 'lever', () => {
      if (seated) game.toast('Sill seated. Both court approaches are level.');
      else if (run.moving) game.toast(run.blocked ? 'The stone is holding for a clear crossing.' : 'The stone is coming down.');
      else if (insideSweep(game)) game.toast('Use the side handle and stand clear of the crossing.');
      else {
        run.moving = true;
        game.sfx('lever', P.lever.x, .8, P.lever.z);
      }
    });
}
