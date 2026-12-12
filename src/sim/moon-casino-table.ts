import type { ChoiceState, Game } from './game';
import { Builder, type Level } from './level';
import { v3, type V3 } from './math';

const TABLE_NAME = 'Balance the Tray';
export const MOON_BALANCE_TABLE = { x: 3239, z: 128, floorY: 3, topY: 4.26 };
const TABLE = MOON_BALANCE_TABLE;
const DEALER = {
  id: 'moon_balance_dealer',
  kind: 'lunar_witch',
  name: 'Tray dealer',
  pos: v3(TABLE.x, TABLE.floorY, TABLE.z + 3.85),
  yaw: Math.PI,
};
const PLAYER_SIDE = v3(TABLE.x, TABLE.floorY, TABLE.z - 3.75);
const DISC_CHOICES = [
  { name: 'Chalk', weight: 1, material: 'plaster2', radius: .26 },
  { name: 'Slate', weight: 3, material: 'belfry', radius: .30 },
  { name: 'Iron', weight: 4, material: 'iron', radius: .34 },
  { name: 'Copper', weight: 5, material: 'copper', radius: .38 },
] as const;
const HOUSE_TRAYS = [
  { name: 'Small tray', weight: 5 },
  { name: 'Long tray', weight: 8 },
  { name: 'Deep tray', weight: 9 },
] as const;

type Disc = typeof DISC_CHOICES[number];
type HouseTray = typeof HOUSE_TRAYS[number];
type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;

export function appendMoonCasinoTable(level: Level) {
  const b = new Builder();

  // The fixtures sit on the received west-front table instead of adding another
  // floor obstacle. The display discs and menu share one definition.
  b.floor(TABLE.x - 2, TABLE.z - 1.3, TABLE.x + 2, TABLE.z - .42, TABLE.topY + .08, .08, 'plank');
  DISC_CHOICES.forEach((disc, i) => {
    const x = TABLE.x + (i - 1.5) * .98;
    b.cyl(x, TABLE.topY + .24, TABLE.z - .85, disc.radius, .16, disc.material, 'moon_balance_disc_' + disc.weight);
  });
  b.cyl(TABLE.x, TABLE.topY + .54, TABLE.z + .68, .14, .54, 'iron', 'moon_balance_post');
  b.box(TABLE.x, TABLE.topY + .52, TABLE.z + .68, 1.38, .08, .08, 'copper', 0, 'moon_balance_beam');
  for (const side of [-1, 1]) {
    const x = TABLE.x + side * 1.22;
    b.cyl(x, TABLE.topY + .49, TABLE.z + .68, .05, .26, 'iron');
    b.cyl(x, TABLE.topY + .25, TABLE.z + .68, .56, .09, 'copper');
  }
  b.prop('shopsign', TABLE.x, TABLE.topY + 1.04, TABLE.z + 1.28, Math.PI, .83, { text: TABLE_NAME.toUpperCase() });

  level.npcs.push({ ...DEALER, pos: { ...DEALER.pos } });
  const body = b.cyl(DEALER.pos.x, TABLE.floorY + 1.8, DEALER.pos.z, .4, 1.8, 'stone', DEALER.id);
  body.hidden = true;
  body.noCam = true;
  for (const col of b.cols) if (!col.id.startsWith('moon_balance_')) col.id = 'moon_balance_' + col.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
}

export interface BalanceDisplay {
  house: number;
  discs: readonly Disc[];
}
// The displayed load belongs to the currently open choice, so leaving the table clears it.
const displays = new WeakMap<ChoiceState, BalanceDisplay>();
export const moonBalanceDisplay = (game: Game) => game.choice ? displays.get(game.choice) : undefined;

// The shared choice UI sends Back to the last option. Every table menu ends
// with the same exit. Game.pickChoice restores ordinary play before onPick.
function offer(game: Game, title: string, options: string[], onPick: (index: number) => void, display?: BalanceDisplay) {
  game.choice = {
    title, i: 0, cool: .25,
    options: [...options, 'Leave the table'],
    onPick: index => { if (index >= 0 && index < options.length) onPick(index); },
  };
  if (display) displays.set(game.choice, display);
  game.mode = 'choice';
}

function chooseTray(game: Game) {
  const options = HOUSE_TRAYS.map(tray => tray.name + ' · weight ' + tray.weight);
  offer(game, TABLE_NAME, [...options, 'Ask the dealer'], index => {
    const tray = HOUSE_TRAYS[index];
    if (tray) chooseDisc(game, tray);
    else game.say([
      { who: DEALER.name, text: 'I check that the new tables sit level. This one is good enough to let guests try the balance.' },
      { who: DEALER.name, text: 'Choose any house tray and match its weight with two different discs. You can leave whenever you like. The house desk is farther down the center aisle.' },
    ], () => chooseTray(game));
  });
}

function chooseDisc(game: Game, tray: HouseTray, first?: Disc) {
  const available = DISC_CHOICES.filter(disc => disc !== first);
  const target = tray.name + ' · match weight ' + tray.weight;
  const step = first ? 'Add a second disc to ' + first.name + ' (' + first.weight + ')' : 'Choose the first of two discs';
  offer(game, target + ' · ' + step, available.map(disc => disc.name + ' · ' + disc.weight), index => {
    const disc = available[index];
    if (first) showResult(game, tray, first, disc);
    else chooseDisc(game, tray, disc);
  }, { house: tray.weight, discs: first ? [first] : [] });
}

function showResult(game: Game, tray: HouseTray, first: Disc, second: Disc) {
  const load = first.weight + second.weight;
  const arithmetic = first.weight + ' + ' + second.weight + ' = ' + load;
  const difference = load - tray.weight;
  const result = difference === 0 ? 'Balanced · ' + arithmetic
    : (difference < 0 ? 'Too light' : 'Too heavy') + ' · ' + arithmetic + ' · target ' + tray.weight;
  offer(game, result, ['Choose another tray', 'Retry this tray'], index => {
    if (index === 0) chooseTray(game);
    else chooseDisc(game, tray);
  }, { house: tray.weight, discs: [first, second] });
}

// Register before the generic NPC offer. At the dealer position the same
// distance and reach let this authored interaction win the ordinary tie.
export function moonCasinoTableInteract(game: Game, consider: Consider) {
  const start = () => chooseTray(game);
  consider(DEALER.pos, 2.6, 'Play ' + TABLE_NAME, 'talk', start);
  consider(PLAYER_SIDE, 2.05, 'Play ' + TABLE_NAME, 'talk', start);
}
