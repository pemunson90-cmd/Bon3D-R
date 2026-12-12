import type { Game } from './game';
import type { Builder, Level } from './level';
import { approach, v3, type V3 } from './math';

const WORKTOP = 14.7;
export const BELFRY_CABLE_SHOP = {
  foreperson: v3(21.35, WORKTOP, -62.18),
  counter: v3(21.38, WORKTOP, -61.15),
  machine: v3(24.53, WORKTOP, -61.48),
  tread: v3(24.52, WORKTOP, -59.90),
  rack: v3(25.54, WORKTOP, -58.41),
} as const;

type State = { tension: number; target: number };
const installations = new WeakMap<Level, State>();
export const hasBelfryCableShop = (level: Level) => installations.has(level);
type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;

export function appendBelfryCableShop(level: Level, b: Builder) {
  if (installations.has(level)) return;
  const id = (name: string) => 'belfry_cable_shop_' + name;
  const { foreperson, machine, rack } = BELFRY_CABLE_SHOP;
  const box = (name: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, id(name));

  // Both routes stay north of the canopy and approach around the track stop.
  b.floor(18.04, -63.19, 26.39, -57.57, WORKTOP, .70, 'plank').id = id('floor');
  b.ramp(19.43, 14, -55.73, 19.43, WORKTOP, -57.67, 2.34, 'stone', .39).id = id('counter_approach');
  b.ramp(14.73, 14, -60.53, 18.13, WORKTOP, -60.53, 2.57, 'plank', .39).id = id('rolling_return');
  for (const z of [-61.80, -59.26]) {
    const rail = b.ramp(14.80, 14.51, z, 18.04, WORKTOP + .51, z, .13, 'iron', .52);
    rail.id = id('return_rail_' + z);
  }
  b.floor(17.86, -63.25, 26.53, -57.47, 18.62, .27, 'iron').id = id('roof');
  // The original Works stack serves the roof. Its gear faces the public approach.
  b.prop('chimney', 22, 18.62, -61, 0, 1);
  b.cyl(22, 27.92, -61, .9, 9.30, 'brick', id('chimney')).hidden = true;
  b.prop('gear', 24, 16.72, -57.43, 0, 1.3);

  box('north_wall', 22.21, 16.61, -63.04, 4.07, 1.92, .13, 'brick');
  box('east_wall', 26.24, 16.61, -60.34, .14, 1.92, 2.70, 'brick');
  box('west_jamb_north', 18.21, 16.61, -62.45, .13, 1.92, .57, 'brick');
  box('west_jamb_south', 18.21, 16.61, -58.29, .13, 1.92, .71, 'brick');
  box('west_lintel', 18.21, 18.23, -60.46, .15, .31, 1.51, 'iron');
  box('south_jamb', 18.25, 16.61, -57.66, .18, 1.92, .14, 'brick');
  box('south_wall', 23.53, 16.50, -57.66, 2.69, 1.79, .14, 'brick');
  box('counter_lintel', 19.50, 18.24, -57.66, 1.24, .30, .15, 'iron');

  box('workbench', machine.x, machine.y + .47, machine.z, 1.32, .47, .61, 'iron').hidden = true;
  box('supply_rack', rack.x, rack.y + .83, rack.z, .65, .83, .54, 'wood').hidden = true;
  b.cyl(foreperson.x, foreperson.y + 1.55, foreperson.z, .40, 1.55, 'stone', id('attendant')).hidden = true;
  b.prop('shopsign', 19.57, 18.84, -57.80, 0, .75, { text: 'HAUL CABLES' });
  b.prop('shopsign', 18.01, 17.97, -60.53, -Math.PI / 2, .62, { text: 'CABLE SHOP' });
  b.prop('lamp', 22.02, WORKTOP, -62.77);
  installations.set(level, { tension: 0, target: 0 });
}

export function belfryCableShopInteract(game: Game, consider: Consider, clearLine: (a: V3, b: V3) => boolean) {
  const work = installations.get(game.level);
  if (!work || !game.player.grounded) return;
  const p = game.player, { counter, tread } = BELFRY_CABLE_SHOP;
  const near = (at: V3, range: number) => Math.abs(p.pos.y - p.r - at.y) < .42
    && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) < range
    && clearLine(v3(p.pos.x, p.pos.y + .16, p.pos.z), v3(at.x, at.y + .65, at.z));

  if (near(counter, 1.40)) {
    consider(counter, 1.40, 'Talk to the cable fitter', 'talk', () => game.say([
      { who: 'Cable fitter', text: game.flags.has('rail_unlocked')
        ? 'The Franken Line is running. We dress the spare haul cable here while the carts are out, then use this gauge before it goes on the drum.'
        : 'Until the line runs, all I can do is dress the spare cable. The little gauge takes the pull off the reel.' },
      { who: 'Cable fitter', text: work.target > 0
        ? 'That sample holds its index. Take the load off before you walk away, or the jaws take a set.'
        : 'Use the tread to take up the slack. Watch the strand beside the copper index.' },
    ]));
  }
  if (near(tread, 1.30) && work.tension === work.target) {
    const takeUp = work.target === 0;
    consider(tread, 1.30, takeUp ? 'Take up the sample cable' : 'Release the sample cable', 'lever', () => {
      work.target = takeUp ? 1 : 0;
      game.sfx('lever', tread.x, tread.y + .22, tread.z);
      game.toast(takeUp ? 'The sample holds at the copper index.' : 'The tension is off. The sample cable hangs slack again.');
    });
  }
}

export function stepBelfryCableShop(game: Game, dt: number) {
  const work = installations.get(game.level);
  if (work) work.tension = approach(work.tension, work.target, dt * 1.8);
}

export function resetBelfryCableShop(game: Game) {
  const work = installations.get(game.level);
  if (work) work.tension = work.target = 0;
}

export function belfryCableShopTension(game: Game) {
  return installations.get(game.level)?.tension ?? 0;
}
