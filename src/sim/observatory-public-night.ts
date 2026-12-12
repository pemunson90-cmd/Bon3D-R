import type { Game } from './game';
import { GB_ALIGNED, GB_LENS, GB_UPPER, GB_UPPER_PAD, type GbConsider } from './great-beyond';
import { Builder, type Level } from './level';
import { v3, type V3 } from './math';

const PREFIX = 'gb_public_night_';
const Y = 12.2;
const STAIR = { west: 2087.10, east: 2091.10, high: 266.15, low: 276.35, steps: 8 };
const GRADE = { x: 2095.0, width: 3.8, high: 266.13, low: 276.35 };
const edge = { west: 2084.5, east: 2108.8, north: 259.0, south: 266.2 };

export const PUBLIC_NIGHT = {
  terrace: { ...edge, y: Y },
  room: { west: 2108.65, east: 2118.2, north: 258.6, south: 268.1, y: Y },
  desk: { at: v3(2113.12, Y, 261.6), width: 3.04, depth: 1.1, top: 1.04 },
  lamp: v3(2113.83, Y + 1.04, 261.63),
  lampHand: v3(2113.86, Y, 262.85),
  register: v3(2112.06, Y, 262.85),
  clerk: v3(2110.1, Y, 261.86),
  visitor: v3(2115.83, Y, 265.82),
  railView: v3(2113.95, Y, 266.63),
  bench: { at: v3(2103.7, Y, 260.3), width: 3, depth: .66 },
  board: v3(2108.0, Y, 259.38),
} as const;

function parapet(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number) {
  b.floor(x0, z0, x1, z1, y + .88, .93, 'iron');
}

export function appendObservatoryPublicNight(level: Level) {
  const b = new Builder();
  const { terrace: t, room, desk, bench, clerk, visitor } = PUBLIC_NIGHT;

  b.floor(t.west, t.north, t.east, t.south, Y, .82, 'stone');
  b.floor(room.west, room.north, room.east, room.south, Y, .83, 'stone');
  parapet(b, t.west - .23, t.north, t.west, t.south, Y);
  parapet(b, t.west, t.north - .23, t.east, t.north, Y);
  parapet(b, room.west, room.north - .23, room.east, room.north, Y);
  parapet(b, room.east, room.north, room.east + .23, room.south, Y);
  parapet(b, room.west, room.south, room.east, room.south + .23, Y);
  // Leave both return mouths open through the terrace's south edge.
  const gradeWest = GRADE.x - GRADE.width / 2;
  const gradeEast = GRADE.x + GRADE.width / 2;
  parapet(b, t.west, t.south, STAIR.west, t.south + .23, Y);
  parapet(b, STAIR.east, t.south, gradeWest, t.south + .23, Y);
  parapet(b, gradeEast, t.south, t.east, t.south + .23, Y);
  parapet(b, room.west - .23, t.south + .23, room.west, room.south, Y);

  const tread = (STAIR.low - STAIR.high) / STAIR.steps;
  for (let i = 0; i < STAIR.steps; i++) {
    const high = STAIR.high + i * tread;
    const low = high + tread;
    const y = Y - (i + 1) * .15;
    b.floor(STAIR.west, high - .025, STAIR.east, low + .025, y, .61, 'stone');
    parapet(b, STAIR.west - .23, high, STAIR.west, low, y);
    parapet(b, STAIR.east, high, STAIR.east + .23, low, y);
    // The head of each step has a pale lead strip underneath the toes.
    b.floor(STAIR.west + .12, low - .17, STAIR.east - .12, low - .055, y + .014, .03, 'copper');
  }

  b.ramp(GRADE.x, 11, GRADE.low, GRADE.x, Y, GRADE.high, GRADE.width, 'stone', .62);
  for (const x of [gradeWest - .115, gradeEast + .115]) {
    b.ramp(x, 11.86, GRADE.low, x, Y + .86, GRADE.high, .23, 'iron', .87);
  }

  // Cantilever ribs key into the underside of the old instrument floor at Z 276.
  // The braces are above the bowl and below the launch-side foot route.
  for (const x of [2089.1, 2095.0]) {
    b.box(x, 10.11, 270.45, .32, .25, 6.15, 'iron');
    b.box(x, 10.76, 264.35, .31, .65, .31, 'iron');
  }
  for (const [x, z] of [[2086, 263.8], [2099, 263.8], [2110.4, 262.2], [2116, 265]]) {
    b.cyl(x, Y - .63, z, .78, 1.12, 'iron');
    b.cyl(x, Y - 1.68, z, .51, 2.75, 'rock');
  }
  for (const x of [2090.3, 2102.4, 2113.6]) b.box(x, Y - .92, 262.5, 3.5, .24, .23, 'iron');

  const { x, z } = desk.at;
  b.floor(x - desk.width / 2, z - desk.depth / 2, x + desk.width / 2, z + desk.depth / 2, Y + desk.top, .15, 'plank');
  for (const side of [-1, 1]) b.box(x + side * 1.13, Y + .49, z, .12, .49, .40, 'iron');
  b.floor(bench.at.x - bench.width / 2, bench.at.z - bench.depth / 2,
    bench.at.x + bench.width / 2, bench.at.z + bench.depth / 2, Y + .48, .48, 'plank');
  for (const p of [clerk, visitor]) {
    const body = b.cyl(p.x, p.y + 1.84, p.z, .44, 1.84, 'stone');
    body.hidden = true;
    body.noCam = true;
  }
  // The windscreen is behind the desk. The observer's south sightline stays open.
  b.floor(2110.3, room.north, 2116.9, room.north + .18, Y + 2.12, 1.35, 'metal');
  for (const x of [2110.42, 2116.76]) b.box(x, Y + 1.14, room.north + .09, .11, 1.14, .15, 'copper');

  b.prop('shopsign', 2086.56, 12.47, 276.72, 0, .77, { text: 'PUBLIC NIGHT / STAIR' });
  b.prop('shopsign', 2092.71, 12.46, 276.72, 0, .75, { text: 'PUBLIC NIGHT / GRADE' });
  b.prop('shopsign', 2086.15, Y + 1.22, 266.08, Math.PI, .72, { text: 'INSTRUMENT / STAIR' });
  b.prop('shopsign', 2092.06, Y + 1.22, 266.08, Math.PI, .72, { text: 'INSTRUMENT / GRADE' });

  for (const col of b.cols) col.id = PREFIX + col.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
}

const viewing = new WeakMap<Game, boolean>();
export function resetObservatoryPublicNight(game: Game) { viewing.set(game, false); }

export function observatoryPublicNightState(game: Game) {
  const aligned = game.flags.has(GB_ALIGNED);
  return { hooded: viewing.get(game) === true, aligned, upperReached: game.flags.has(GB_UPPER),
    target: aligned ? GB_UPPER_PAD : GB_LENS };
}

export function observatoryPublicNightInteract(game: Game, consider: GbConsider) {
  const p = game.player;
  if (game.zone !== 'gb_observatory' || !p.grounded || Math.abs(p.pos.y - p.r - Y) > .5) return;
  const { lampHand, register, clerk, visitor, railView } = PUBLIC_NIGHT;
  const state = observatoryPublicNightState(game);
  // Physical reach from the front of the desk. The desk top and back screen are solid.
  if (p.pos.z > lampHand.z - .34) {
    consider(lampHand, 1.20, state.hooded ? 'Unhood the register lamp' : 'Hood the register lamp', 'lever', () => {
      viewing.set(game, !state.hooded);
      game.sfx('lever', lampHand.x, lampHand.y, lampHand.z);
      game.toast(state.hooded ? 'The register is lit.' : 'The hood cuts the glare at the rail.');
    });
    consider(register, .94, 'Read the night register', 'read', () => game.say([
      { who: 'Night register', text: state.hooded ? 'The hood shades the page. Lift it to read the clerk’s entry.'
        : state.aligned ? 'Glass re-seated. Upper receiving pad in sight. Leave the east grade clear for the last visitors.'
          : 'Instrument parked on its own deck. East grade and west stair both swept.' },
    ]));
  }
  consider(clerk, 1.64, 'Talk to the night clerk', 'talk', () => game.say([
    { who: 'Night clerk', text: state.hooded
      ? 'That hood keeps the lamp out of people’s eyes. Open it again when you want to read the book.'
      : 'Visitors used to write their names by the light of the stove. Half the register is soup orders. Use the little hood if you are here to look out.' },
    { who: 'Night clerk', text: state.aligned ? 'The junior astronomer has the glass off the runners. We can put the upper landing in the register now.'
      : 'The instrument is still parked. I leave that line blank when there is nothing to report.' },
  ]));
  consider(visitor, 1.65, 'Talk to the late visitor', 'talk', () => game.say([
    { who: 'Late visitor', text: state.hooded ? 'Thanks. I can see past the desk lamp now.' : 'My eyes keep going back to that lamp. There is a brass hood on the desk.' },
    { who: 'Late visitor', text: state.aligned ? 'That pale edge above the bellows is a landing. At first I thought it was the thin bit of the Moon.'
      : 'The big tube is still looking back at its own deck. You can see which end has the glass from here.' },
  ]));
  if (p.pos.z >= railView.z - 1.1) {
    consider(railView, 1.12, 'Look out from the public rail', 'read', () => game.say([
      { who: 'Public rail', text: state.aligned
        ? 'Look south along the rail. The striped upper landing hangs above the bellows. The telescope is pointed its way.'
        : 'Look southwest for the brass band on the telescope. Its barrel is still turned toward the loading deck.' },
      { who: 'Public rail', text: state.upperReached ? 'The upper chair is already in service. Both walks behind you still lead to the instrument floor.'
        : 'The stair and stone grade behind you both return to the instrument floor.' },
    ]));
  }
}
