import type { Collider } from './colliders';
import { AC_FLUME, AC_INTAKE, AC_UPPER_WATER } from './forest-society';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

const PREFIX = 'ac_intake_perch_';
const DECK = 8.035;
const SWING = 1.22;

export const FOREST_INTAKE_PERCH = {
  deck: DECK,
  bench: v3(411.51, 8.86, -252.53),
  hinge: v3(AC_INTAKE.x - .80, AC_INTAKE.y + 1.84, AC_INTAKE.z - .20),
  flapHalf: v3(.76, .66, .062),
  handle: v3(404.12, 8, -253.51),
  bridge: { x0: 405.82, x1: 409.20, z0: -247.10, z1: -244.91 },
  returnFrom: v3(414.64, DECK, -246.36),
  returnTo: v3(421.76, 5.045, -244.48),
  gauge: v3(AC_FLUME[1].x - 1.04, AC_FLUME[1].y, -247.57),
} as const;

const flaps = new WeakMap<Level, Collider>();
export const forestIntakePerchFlap = (level: Level) => flaps.get(level);

export function appendForestIntakePerch(level: Level, b: Builder) {
  if (flaps.has(level)) return;
  const { bench, hinge, flapHalf, handle, bridge, returnFrom, returnTo } = FOREST_INTAKE_PERCH;
  const solid = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, PREFIX + id);
  const floor = (name: string, x0: number, z0: number, x1: number, z1: number) => {
    b.floor(x0, z0, x1, z1, DECK, .30, 'plank').id = PREFIX + name;
  };
  // The old bank carries Alf and both approaches. The crosswalk bridges the
  // open flume south of the bank, outside the peg and the beak's work area.
  floor('west_view', 401.75, -249.25, 405.82, -244.90);
  floor('east_view', 409.20, -249.22, 414.76, -244.84);
  floor('crosswalk', bridge.x0, bridge.z0, bridge.x1, bridge.z1);
  b.ramp(returnFrom.x, returnFrom.y, returnFrom.z, returnTo.x, returnTo.y, returnTo.z, 2.60, 'wood', .39).id = PREFIX + 'east_return';

  for (const [i, z] of [bridge.z0 + .08, bridge.z1 - .08].entries()) {
    const halfSpan = (bridge.x1 - bridge.x0) / 2;
    const center = bridge.x0 + halfSpan;
    solid('cross_rail_' + i, center, DECK + .82, z, halfSpan, .07, .085, 'wood');
    solid('cross_kick_' + i, center, DECK + .105, z, halfSpan, .105, .087, 'wood');
    for (const x of [bridge.x0 + .09, center, bridge.x1 - .09]) {
      solid('cross_post_' + i + '_' + x, x, DECK + .43, z, .066, .43, .084, 'wood');
    }
  }
  solid('west_apron_rail', 401.86, DECK + .43, -247.08, .11, .43, 2.12, 'wood');
  solid('west_end_rail', 403.78, DECK + .43, -244.99, 1.93, .43, .09, 'wood');
  solid('east_end_rail', 411.94, DECK + .43, -244.93, 2.61, .43, .09, 'wood');
  solid('west_view_rim', 405.72, DECK + .38, -248.14, .10, .38, .92, 'wood');
  solid('east_view_rim', 409.30, DECK + .38, -248.13, .10, .38, .93, 'wood');

  const dx = returnTo.x - returnFrom.x, dz = returnTo.z - returnFrom.z, length = Math.hypot(dx, dz);
  for (const side of [-1, 1]) {
    const ox = -dz / length * side * 1.22, oz = dx / length * side * 1.22;
    b.ramp(returnFrom.x + ox, DECK + .82, returnFrom.z + oz,
      returnTo.x + ox, returnTo.y + .82, returnTo.z + oz, .16, 'wood', .52).id = PREFIX + 'return_rail_' + side;
  }
  for (const [x, z] of [[402.26, -246.15], [413.84, -247.55], [413.84, -245.55]]) {
    solid('support_' + x + '_' + z, x, 2.05, z, .30, 5.84, .30, 'wood');
  }

  // The half roof and tools stay east of Alf. Its whole west face is open.
  for (const [x, z] of [[410.58, -253.20], [413.67, -253.20], [413.67, -250.32]]) {
    solid('perch_post_' + x + '_' + z, x, 9.55, z, .14, 1.55, .15, 'wood');
  }
  b.ramp(410.30, 11.08, -251.75, 413.88, 11.65, -251.75, 3.42, 'wood', .32).id = PREFIX + 'perch_roof';
  solid('plug_bench', bench.x, bench.y - .43, bench.z, .87, .43, .43, 'wood').noCam = true;
  for (const side of [-1, 1]) {
    solid('hinge_upright_' + side, hinge.x, 8.93, hinge.z + side * .81, .13, .93, .095, 'wood');
  }
  const flap = b.box(hinge.x, hinge.y - flapHalf.y, hinge.z, flapHalf.x, flapHalf.y, flapHalf.z,
    'wood', Math.PI / 2, PREFIX + 'flap');
  flap.hidden = true;
  flaps.set(level, flap);

  const signs = [
    { pos: v3(handle.x - .73, 8, handle.z + .69), yaw: -Math.PI / 2, title: 'ALF / INTAKE INSPECTION',
      text: ['Lift the side flap to see the iron peg. The flap only exposes the peg. Walk around the intake onto the crosswalk to see the race below.'] },
    { pos: v3(403.04, DECK, -246.17), yaw: -Math.PI / 2, title: 'DOWNSTREAM SIGHT',
      text: ['The float beside the open race rises when the high-bank peg pulls free. Cross the boards to reach the east foot grade, or step straight back onto the high bank.'] },
  ];
  for (const [i, sign] of signs.entries()) {
    level.signs.push({ id: PREFIX + 'sign_' + i, ...sign });
    b.prop('sign', sign.pos.x, sign.pos.y, sign.pos.z, sign.yaw, .68, { text: sign.title });
  }
}

type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

export function forestIntakePerchInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const flap = forestIntakePerchFlap(game.level), p = game.player;
  const { handle, hinge, flapHalf } = FOREST_INTAKE_PERCH;
  // Stay outside the flap sweep even when reaching the lever from the side.
  if (!flap || !p.grounded || p.pos.x > 404.32 || Math.abs(p.pos.y - p.r - handle.y) > .52
    || Math.hypot(p.pos.x - handle.x, p.pos.z - handle.z) > 1.28
    || !clearLine(p.pos, v3(handle.x, handle.y + .82, handle.z))) return;
  const open = flap.pitch !== 0;
  consider(handle, 1.34, open ? 'Lower the intake inspection flap' : 'Lift the intake inspection flap', 'lever', () => {
    const pitch = open ? 0 : SWING;
    flap.pitch = pitch;
    flap.cp = Math.cos(pitch);
    flap.sp = Math.sin(pitch);
    flap.c.x = hinge.x - flapHalf.y * flap.sp;
    flap.c.y = hinge.y - flapHalf.y * flap.cp;
    game.sfx('lever', hinge.x, hinge.y, hinge.z);
    game.toast(open ? 'Flap down. The crosswalk stays open.'
      : game.flags.has(AC_UPPER_WATER) ? 'Peg clear. Watch the water and the raised float from the crosswalk.'
        : 'There is the iron peg. The inspection flap leaves it where it is.');
  });
}
