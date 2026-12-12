import type { Game } from './game';
import type { Builder, Level } from './level';
import { lerp, v3, type V3 } from './math';
import { terrainHeight, type Terrain } from './terrain';

const ID = 'mw_drain_comb_';
const SEAT = ID + 'rake_seat';
const WEIGHT = ID + 'rake_weight';
export const DRAIN_COMB_GRATE = ID + 'drop_grate';
export const DRAIN_COMB_CLEARED = 'latch:' + SEAT;

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type RoutePoint = readonly [x: number, z: number];
interface DrainCombSite {
  pull: V3;
  gauge: V3;
  gaugeFloat: V3;
  seat: V3;
  backwater: V3;
  runnel: V3[];
}

const sites = new WeakMap<Level, DrainCombSite>();

function sampled(ground: Terrain, x: number, z: number) {
  const y = terrainHeight(ground, x, z);
  if (y === null) throw new Error('Drain Comb fixture outside installed Sorting Fan: ' + x + ', ' + z);
  return v3(x, y, z);
}

export function drainCombSite(level: Level): DrainCombSite | undefined {
  return sites.get(level);
}

/** Restore the counterweight once the same shared plate that opens the gate has latched. */
export function syncDrainComb(game: Game) {
  const site = sites.get(game.level);
  if (!site || !game.flags.has(DRAIN_COMB_CLEARED)) return;
  const weight = game.blocks.find(block => block.def.id === WEIGHT);
  if (!weight) return;
  Object.assign(weight.col.c, site.seat);
  weight.pullT = 0;
}

export function drainCombInteract(game: Game, consider: Consider) {
  const site = sites.get(game.level);
  if (!site || !game.player.grounded) return;
  const feet = game.player.pos.y - game.player.r;
  const clear = game.flags.has(DRAIN_COMB_CLEARED);
  if (Math.abs(feet - site.pull.y) < .8) {
    consider(site.pull, 1.68, 'Inspect the rake weight', 'read', () => {
      game.say([{ who: 'Rake weight', text: clear
        ? 'The weight is on its shoe. The iron crossing grate is down and the runnel is clear.'
        : game.player.caps.has('heart')
          ? 'Stand on the copper mark and hold still through the {ability} pulse. Pull the iron weight into its round shoe.'
          : 'The iron weight is jammed at the far stop. Heart On can pull it into the round shoe from the copper mark.' }]);
    });
  }
  if (Math.abs(feet - site.gauge.y) < .8) {
    consider(site.gauge, 1.7, 'Read the catch gauge', 'read', () => {
      game.say([
        { who: 'Catch shed', text: clear
          ? 'Below the flood notch. The comb can hold the bark here while the water drains below the receiving road.'
          : 'The backwater is still at the flood notch. The rake weight is on the far side of the crossing. Walk around by the stone tread to pull it.' },
        { who: 'Catch shed', text: 'The handrail leads south to the receiving road. The way down stays open in either position.' },
      ]);
    });
  }
}

export function appendDrainCombServiceWalk(level: Level, b: Builder) {
  if (sites.has(level)) return;
  const ground = level.colliders.find(c => c.id === 'mw_fan_ground')?.terrain;
  if (!ground) throw new Error('Drain Comb service walk requires the installed Sorting Fan ground');

  const at = (x: number, z: number) => sampled(ground, x, z);
  const deck = Math.max(...[656.8, 660, 662.3, 665, 671.65].map(x => at(x, -237.4).y)) + .18;
  const onDeck = (x: number, z: number) => v3(x, deck, z);

  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, ID + id);
  const span = (id: string, from: V3, to: V3, width: number, mat: string, thick: number) => {
    const col = b.ramp(from.x, from.y, from.z, to.x, to.y, to.z, width, mat, thick);
    col.id = ID + id;
    return col;
  };
  const platform = (id: string, x0: number, z0: number, x1: number, z1: number, mat: string) =>
    box(id, (x0 + x1) / 2, deck - .27, (z0 + z1) / 2, (x1 - x0) / 2, .27, (z1 - z0) / 2, mat);
  const footing = (id: string, x: number, z: number) => {
    const base = at(x, z).y;
    const h = Math.max(.34, deck - base + .18);
    box(id, x, deck - h / 2, z, .48, h / 2, .48, 'stone');
  };
  const rail = (id: string, from: V3, to: V3) => {
    for (const h of [.27, .92]) {
      span(id + '_' + h, v3(from.x, from.y + h, from.z), v3(to.x, to.y + h, to.z), .2, 'wood', .18);
    }
    for (const [i, p] of [from, to].entries())
      box(id + '_post_' + i, p.x, p.y + .45, p.z, .14, .51, .14, 'wood');
  };
  const sign = (id: string, p: V3, yaw: number, title: string, ...text: string[]) => {
    level.signs.push({ id: ID + id, pos: p, yaw, title, text });
    b.prop('sign', p.x, p.y, p.z, yaw, .94, { text: title });
  };
  const mouth = (x: number, z: number, half: number) => v3(x,
    Math.max(...[-half, 0, half].map(dx => at(x + dx, z).y)) + .04, z);
  const approach = mouth(660, -243.4, 1.75);
  const lowerMouth = mouth(669.75, -213.7, 1.9);

  // Separate crossings branch off the existing routes. The timber road itself is outside the work.
  span('upper_approach', approach, onDeck(660, -237.4), 3.5, 'stone', .42);
  span('foot_return', onDeck(669.75, -228.3), lowerMouth, 3.8, 'plank', .38);
  for (const side of [-1, 1]) {
    const x = 669.75 + side * 1.85;
    const endZ = -216.0;
    const t = (endZ - (-228.3)) / (lowerMouth.z - (-228.3));
    rail('return_rail_' + side, onDeck(x, -228.3), v3(x, lerp(deck, lowerMouth.y, t), endZ));
  }

  platform('pull_landing', 656.75, -237.4, 662.45, -229.35, 'stone');
  platform('comb_crossing', 662.4, -234.65, 665.2, -230.85, 'plank');
  platform('catch_shed_floor', 665.15, -234.9, 672.0, -228.3, 'plank');
  for (const [i, [x, z]] of ([[657.15, -230], [661.95, -230], [665.4, -234.35],
    [665.4, -229], [671.55, -234.35], [671.55, -229]] as const).entries()) footing('deck_pier_' + i, x, z);
  rail('landing_west', onDeck(656.87, -237.12), onDeck(656.87, -229.45));
  rail('landing_south', onDeck(656.87, -229.45), onDeck(662.34, -229.45));
  rail('landing_east_north', onDeck(662.34, -237.27), onDeck(662.34, -234.55));
  rail('landing_east_south', onDeck(662.34, -230.95), onDeck(662.34, -229.45));
  rail('crossing_north', onDeck(662.34, -234.55), onDeck(665.25, -234.55));
  rail('crossing_south', onDeck(662.34, -230.95), onDeck(665.25, -230.95));

  const gate = onDeck(663.55, -232.75);
  const gateWidth = 3.43, gateHeight = 2.12;
  const grate = box('drop_grate_solid', gate.x, gate.y + gateHeight / 2, gate.z, .17, gateHeight / 2, gateWidth / 2, 'iron');
  grate.hidden = true;
  grate.tag = 'gate';
  level.gates.push({ id: DRAIN_COMB_GRATE, cols: [grate], rule: { flag: DRAIN_COMB_CLEARED },
    pos: gate, yaw: 0, w: gateWidth, h: gateHeight, style: 'portcullis' });
  for (const side of [-1, 1]) box('grate_channel_' + side, gate.x, deck + 1.35, gate.z + side * 1.82, .2, 1.35, .14, 'iron');
  box('grate_header', gate.x, deck + 2.73, gate.z, .26, .15, 1.96, 'iron');

  // The real Heart motor pulls its caged block along this one axis.
  const home = v3(657.82, deck + .6, -235.6);
  const seat = v3(home.x, home.y, -230.8);
  const weight = box('weight_solid', home.x, home.y, home.z, .6, .6, .6, 'block');
  weight.hidden = true;
  weight.tag = 'block';
  level.blocks.push({ id: WEIGHT, col: weight, home, min: home, max: seat, caged: true });
  level.plates.push({ id: SEAT, pos: onDeck(seat.x, seat.z), r: .64 });
  for (const [i, x] of [home.x - .69, home.x + .69].entries()) {
    box('weight_guide_' + i, x, deck + .11, -233.2, .09, .11, 3.05, 'iron');
    rail('weight_cage_' + i, onDeck(x, -236.35), onDeck(x, -230.05));
  }
  rail('weight_cage_north', onDeck(home.x - .69, -236.35), onDeck(home.x + .69, -236.35));
  rail('weight_cage_south', onDeck(home.x - .69, -230.05), onDeck(home.x + .69, -230.05));
  // The plate stays below the cap; the caged weight can pass underneath it.
  box('weight_cage_cap', home.x, deck + 1.44, -233.2, .71, .12, 3.16, 'iron');
  // A capped chain channel runs from the cage along the handrail to the grate post.
  span('grate_chain_cover', v3(658.58, deck + .45, -230.11), v3(662.34, deck + .45, -229.45), .18, 'iron', .16);
  span('grate_chain_riser', v3(662.34, deck + .45, -229.45), v3(gate.x, deck + 1.53, -230.93), .18, 'iron', .17);
  const pull = onDeck(659.42, -230.58);
  box('stand_mark', pull.x, deck + .021, pull.z, .39, .023, .43, 'copper');

  // The catch shed protects the gauge, pry bars and bark basket, with an open downslope exit.
  for (const x of [665.43, 671.7]) {
    for (const z of [-234.52, -228.6])
      box('shed_post_' + x + '_' + z, x, deck + 1.75, z, .2, 1.75, .2, 'wood');
  }
  box('shed_north', 668.57, deck + 1.49, -234.62, 3.25, 1.49, .15, 'plank');
  box('shed_east', 671.78, deck + 1.24, -231.6, .14, 1.24, 2.92, 'plank');
  rail('shed_west', onDeck(665.26, -230.86), onDeck(665.26, -228.42));
  rail('shed_south', onDeck(665.26, -228.42), onDeck(667.84, -228.42));
  span('shed_roof', v3(668.55, deck + 3.52, -235.25), v3(668.55, deck + 3.1, -227.94), 7.9, 'roof', .29);
  box('gauge_table', 666.48, deck + .49, -229.4, .72, .49, .45, 'wood');
  box('gauge_plate', 666.48, deck + 1.37, -229.62, .27, .35, .08, 'iron');
  box('gauge_notch', 666.48, deck + 1.52, -229.71, .18, .029, .025, 'copper');
  box('bark_bin', 670.75, deck + .46, -233.43, .69, .46, .73, 'wood');
  const gauge = onDeck(667.42, -230.3);
  const gaugeFloat = v3(666.48, deck + 1.19, -229.727);

  const waterPlan: readonly RoutePoint[] = [
    [657.0, -228.82], [660.0, -227.45], [662.9, -225.32], [664.8, -222.7], [665.15, -219.55],
  ];
  const runnel = waterPlan.map(([x, z]) => at(x, z));
  for (const [i, a] of runnel.slice(0, -1).entries()) {
    const next = runnel[i + 1];
    span('stone_runnel_' + i, v3(a.x, a.y + .09, a.z), v3(next.x, next.y + .09, next.z), 1.65, 'stone', .44);
    const len = Math.hypot(next.x - a.x, next.z - a.z);
    const ox = (next.z - a.z) * .72 / len, oz = -(next.x - a.x) * .72 / len;
    for (const s of [-1, 1]) {
      span('runnel_rim_' + i + '_' + s, v3(a.x + s * ox, a.y + .28, a.z + s * oz),
        v3(next.x + s * ox, next.y + .28, next.z + s * oz), .24, 'stone', .33);
    }
  }
  const out = runnel[runnel.length - 1];
  b.cyl(out.x, out.y + .13, out.z, 1.19, .28, 'stone', ID + 'stone_soakaway');
  const backwater = at(656.85, -228.82);
  for (const dx of [-.7, .7])
    box('rake_hanger_' + dx, backwater.x + dx, backwater.y + .93, backwater.z, .11, .98, .13, 'iron');

  sign('tread', at(657.85, -243.2), Math.PI / 2, 'COMB SERVICE', 'Stone spur to the iron rake weight and crosswalk.');
  sign('pull', onDeck(660.55, -229.65), Math.PI, 'COPPER MARK', 'Stand on the copper mark. Use {ability} to pull the weight to the round shoe.');
  sign('return', onDeck(667.55, -228.93), Math.PI, 'RECEIVING ROAD', 'Follow the handrails down. The lower ramp stays open.');
  sign('lower', at(672.25, -215.4), 0, 'CATCH SHED', 'Follow the foot ramp to the flood gauge. The timber road carries on past it.');

  sites.set(level, { pull, gauge, gaugeFloat, seat, backwater, runnel });
}
