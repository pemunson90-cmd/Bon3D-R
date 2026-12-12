import type { ChoiceState, Game } from './game';
import { GB_CANTEEN, type GbConsider } from './great-beyond';
import { Builder, type Level } from './level';
import { v3 } from './math';

const FLOOR = -3;
const STAIR_WEST = 2003.35;
const STAIR_EAST = 2007.55;
const PREFIX = 'gb_night_canteen_';

export const NIGHT_CANTEEN = {
  dining: { west: 2018, east: 2035.2, north: 274.35, south: 286, y: FLOOR },
  bench: { x: 2028.7, z: 281.65, top: FLOOR + .55 },
  seatApproach: v3(2027.47, FLOOR, 280.6),
  table: { x: 2028.7, z: 279.45, top: FLOOR + 1.08 },
  ballastHand: v3(2023.5, FLOOR, 283.95),
  apron: v3(2012.1, 0, 242.65),
  bowl: v3(2025.5, FLOOR, 273.15),
};

const flights = [
  { from: 280, to: 271.5, fromY: FLOOR, steps: 7 },
  { from: 268, to: 260.5, fromY: -1.95, steps: 6 },
  { from: 257.5, to: 246, fromY: -1.05, steps: 7 },
];

function appendPantryStair(b: Builder) {
  const parapet = (x0: number, z0: number, x1: number, z1: number, y: number) =>
    b.floor(x0, z0, x1, z1, y + .88, .95, 'iron');
  const stairRails = (z0: number, z1: number, y: number) => {
    parapet(STAIR_WEST - .23, z0, STAIR_WEST, z1, y);
    parapet(STAIR_EAST, z0, STAIR_EAST + .23, z1, y);
  };

  // The bottom turn is wide enough for a porter to bring a tray around the corner.
  b.floor(STAIR_WEST, 279.85, 2018.22, 284.05, FLOOR, .64, 'stone');
  parapet(STAIR_WEST - .23, 280, STAIR_WEST, 284.05, FLOOR);
  parapet(STAIR_WEST, 284.05, 2018, 284.28, FLOOR);
  parapet(STAIR_EAST, 279.62, 2018, 279.85, FLOOR);
  for (const { from, to, fromY, steps } of flights) {
    const run = (from - to) / steps;
    for (let i = 0; i < steps; i++) {
      const south = from - i * run;
      const north = south - run;
      const y = fromY + (i + 1) * .15;
      b.floor(STAIR_WEST, north - .015, STAIR_EAST, south + .015, y, .58, 'stone');
      stairRails(north - .015, south + .015, y);
      b.floor(STAIR_WEST + .17, south - .15, STAIR_EAST - .17, south - .035, y + .012, .03, 'copper');
    }
  }
  b.floor(STAIR_WEST, 267.98, STAIR_EAST, 271.53, -1.95, .63, 'stone');
  stairRails(268, 271.5, -1.95);
  b.floor(STAIR_WEST, 257.48, STAIR_EAST, 260.53, -1.05, .63, 'stone');
  stairRails(257.5, 260.5, -1.05);
  b.floor(STAIR_WEST, 241.75, 2013.25, 246.06, 0, .68, 'stone');
  parapet(STAIR_WEST - .23, 241.75, STAIR_WEST, 246, 0);
  parapet(STAIR_WEST, 241.52, 2010, 241.75, 0);
  parapet(STAIR_EAST, 246.06, 2013.25, 246.29, 0);
  parapet(2013.25, 243.55, 2013.48, 246.06, 0);

  b.prop('shopsign', 2006.65, 1.55, 242.7, Math.PI / 2, .76, { text: 'CANTEEN / PANTRY STAIR' });
  b.prop('shopsign', 2018.11, -.05, 281.94, Math.PI / 2, .76, { text: 'PANTRY STAIR / RECEIVING' });
  b.prop('shopsign', 2017.89, -.05, 281.94, -Math.PI / 2, .76, { text: 'NIGHT CANTEEN' });
}

export function appendNightCanteen(level: Level) {
  const b = new Builder();
  const { dining, table, bench, ballastHand, bowl, apron } = NIGHT_CANTEEN;
  const wall = (x0: number, z0: number, x1: number, z1: number, h: number) =>
    b.floor(x0, z0, x1, z1, FLOOR + h, h, 'stone');

  b.floor(dining.west, dining.north, dining.east, dining.south, FLOOR + .035, .7, 'stone');
  // The open north screen frames the existing cook and chimney. The low south
  // wall leaves the bowl in view from the table and from the aisle to the stair.
  wall(2018, 274.35, 2024.3, 274.7, 3.55);
  wall(2033.4, 274.35, 2035.2, 274.7, 3.55);
  wall(2018, 274.35, 2018.35, 279.85, 3.55);
  wall(2018, 284.03, 2018.35, 286, 3.55);
  wall(2018, 285.65, 2035.2, 286, 1.12);
  wall(2034.85, 281.4, 2035.2, 286, 3.55);
  for (const x of [2018.2, 2025.1, 2034.98]) {
    b.box(x, FLOOR + 1.86, 285.82, .19, 1.86, .19, 'iron');
  }
  b.floor(2017.86, 274.25, 2025.48, 286.15, .95, .32, 'belfry');
  b.floor(2025.48, 285.64, 2035.28, 286.02, .95, .32, 'belfry');
  b.prop('shopsign', 2028.2, -.13, 274.25, Math.PI, .9, { text: 'NIGHT CANTEEN / SERVING ROOM' });

  b.floor(2021.2, 276.95, 2025.24, 278.1, FLOOR + 1.16, 1.16, 'plank');
  b.floor(2021.1, 276.86, 2025.34, 278.19, FLOOR + 1.23, .13, 'copper');
  b.floor(2018.45, 275.15, 2019.2, 278.95, FLOOR + 1.36, 1.36, 'plank');
  b.floor(table.x - 1.53, table.z - .57, table.x + 1.53, table.z + .57, table.top, .15, 'plank');
  b.box(table.x, FLOOR + .49, table.z, .41, .49, .38, 'iron');
  b.floor(bench.x - 1.48, bench.z - .4, bench.x + 1.48, bench.z + .4, bench.top, .17, 'plank');
  b.box(bench.x, FLOOR + .57, bench.z + .34, 1.48, .57, .09, 'plank');
  b.box(ballastHand.x, FLOOR + .66, ballastHand.z, .47, .66, .38, 'stone').hidden = true;
  // Tie the room ledge and stair landings into visible masonry below the walk.
  b.box(2021.1, -6.03, 282.8, 2.55, 2.35, 2.15, 'rock');
  b.box(2032.9, -6.03, 283.25, 1.40, 2.35, 2.15, 'rock');
  for (const [z, y] of [[282.45, FLOOR], [269.8, -1.95], [259, -1.05], [243.85, 0]]) {
    b.box(2005.45, y - 2.4, z, 1.4, 2.18, .83, 'rock');
  }
  appendPantryStair(b);

  level.signs.push(
    { id: PREFIX + 'apron', pos: apron, yaw: Math.PI / 2, title: 'PANTRY STAIR',
      text: ['The west stair goes to the canteen without a jump. Follow the copper tread edges all the way down.'] },
    { id: PREFIX + 'bowl', pos: bowl, yaw: Math.PI, title: 'NIGHT CANTEEN',
      text: ['Serving room beyond the cook. The pantry stair is through its west opening. The low chimney run is still east of the oven.'] },
  );
  for (const col of b.cols) col.id = PREFIX + col.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
}

type Meal = 'served' | 'finished';
const mealChoices = new WeakMap<ChoiceState, Meal>();

export function nightCanteenMeal(game: Game) {
  return game.mode === 'choice' && game.choice ? mealChoices.get(game.choice) : undefined;
}

function offerMeal(game: Game, meal: Meal) {
  const choice: ChoiceState = {
    title: meal === 'served' ? 'Night Canteen / Hot soup' : 'Night Canteen / Soup finished',
    options: meal === 'served' ? ['Eat the soup', 'Stand up'] : ['Stand up'],
    i: 0, cool: .25,
    onPick: index => {
      if (meal !== 'served' || index !== 0 || !game.flags.has(GB_CANTEEN)) return;
      game.player.health = game.player.maxHealth;
      game.sfx('heal');
      offerMeal(game, 'finished');
    },
  };
  mealChoices.set(choice, meal);
  game.choice = choice;
  game.mode = 'choice';
}

export function nightCanteenInteract(game: Game, consider: GbConsider) {
  const p = game.player;
  if (game.zone !== 'gb_observatory' || !p.grounded || Math.abs(p.pos.y - p.r - FLOOR) > .38) return;

  const { ballastHand, seatApproach } = NIGHT_CANTEEN;
  // The outer parapet is open above the rail, but dialogue stays room-side.
  if (p.pos.z < 285.48) consider(ballastHand, 1.85, 'Talk to ballast hand', 'talk', () => game.say([
    { who: 'Ballast hand', text: game.flags.has(GB_CANTEEN)
      ? 'Now the bowls are hot, the cook keeps making me take my gloves off to carry them.'
      : 'No soup until that oven breathes. I brought a cold spoon so I could tell the difference.' },
    { who: 'Ballast hand', text: 'I take the pantry stair when I have a full bowl. It comes out west of the porter.' },
  ]));

  if (!game.flags.has(GB_CANTEEN) || p.form !== 'upright' || p.knockT > 0) return;
  if (p.pos.z >= 280.1 && p.pos.z < 281.12) {
    consider(seatApproach, .96, 'Take a seat for hot soup', 'talk', () => offerMeal(game, 'served'));
  }
}
