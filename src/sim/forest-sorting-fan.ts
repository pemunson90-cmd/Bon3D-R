import type { Builder, Level } from './level';
import { v3, type V3 } from './math';
import { terrainHeight } from './terrain';
import { appendSortingFanTimberJob } from './forest-sorting-fan-timber';
import { appendSortingFanTerrain, type SortingFanSurvey } from './forest-sorting-fan-terrain';

const PREFIX = 'mw_fan_';

/** Local points for a future resident or work order. No NPC, durable outcome or global registration is implied. */
export function sortingFanWorkSites(survey: SortingFanSurvey) {
  const { headShed, gaugeBench, toeApron, waterComb, lookout } = survey.anchors;
  return {
    headShed, gaugeBench, toeApron, waterComb, lookout,
    returnToInspection: survey.millEntries[0],
    returnToFootRoad: survey.millEntries[1],
  };
}

export function appendMourningWoodSortingFan(level: Level, b: Builder) {
  const survey = appendSortingFanTerrain(level, b);
  const at = (x: number, z: number) => {
    const y = terrainHeight(survey.ground, x, z);
    if (y === null) throw new Error('Sorting fan fixture outside terrain at ' + x + ', ' + z);
    return v3(x, y, z);
  };
  const span = (id: string, a: V3, z: V3, width: number, mat: string, thick = .32) => {
    const col = b.ramp(a.x, a.y, a.z, z.x, z.y, z.z, width, mat, thick);
    col.id = PREFIX + id;
  };
  const box = (id: string, p: V3, hx: number, hy: number, hz: number, mat: string, yaw = 0) =>
    b.box(p.x, p.y, p.z, hx, hy, hz, mat, yaw, PREFIX + id);
  const sign = (id: string, p: V3, yaw: number, title: string, text: string[]) => {
    level.signs.push({ id: PREFIX + id, pos: p, yaw, title, text });
    b.prop('sign', p.x, p.y, p.z, yaw, 1.03, { text: title });
  };

  for (const [i, p] of survey.millEntries.entries()) sign('mill_join_' + i,
    v3(p.x + .9, p.y, p.z + 1.92), -Math.PI / 2,
    i === 0 ? 'SORTING FAN' : 'RECEIVING ROAD', i === 0
      ? ['Plank walk east to the sorting shed. The stone tread runs above the timber road.']
      : ['Walk east over the plank span. The timber road climbs to the painted butt-board, then runs down to the east yard.']);

  // A high sorting shed has real floors, full-height access and an open downhill face.
  const shedTop = Math.max(at(588, -260).y, at(603, -260).y, at(588, -252).y, at(603, -252).y) + .14;
  box('shed_floor', v3(595.5, shedTop - .28, -256), 7.5, .28, 4, 'plank');
  const eastToe = at(598, -247.5), westToe = at(591.5, -246.5);
  span('shed_east_sill', eastToe, v3(598, shedTop, -252.2), 3.4, 'plank');
  span('shed_west_sill', westToe, v3(591.5, shedTop, -252.2), 3.4, 'plank');
  for (const x of [588.6, 602.4]) for (const z of [-259.35, -252.45]) {
    const base = at(x, z).y;
    box('shed_post_' + x + '_' + z, v3(x, (base + shedTop + 3.8) / 2, z),
      .23, (shedTop + 3.8 - base) / 2, .23, 'wood');
  }
  span('shed_north_roof', v3(595.5, shedTop + 3.5, -261), v3(595.5, shedTop + 4.8, -256), 16.4, 'roof', .35);
  span('shed_south_roof', v3(595.5, shedTop + 4.8, -256), v3(595.5, shedTop + 3.7, -251.5), 16.4, 'roof', .35);
  box('shed_back', v3(595.5, shedTop + 1.28, -259.45), 7, 1.28, .15, 'plank');
  box('sizing_bench', v3(594.6, shedTop + .55, -257.75), 2.4, .55, .57, 'wood');
  for (const [i, x] of [592.9, 594.4, 596.1].entries())
    box('bench_square_' + i, v3(x, shedTop + 1.15, -257.65), .48 - i * .06, .05, .22, 'iron');
  sign('shed_work', v3(600.2, shedTop, -254.1), 0, 'HEAD SHED', [
    'The receiving order calls for a square butt. Try either cradle against the iron gauge.',
    'Take the stone crossing south to the release lever. The loaded skid stays on the broad road.',
    'Leave the bark on anything bound for the wet rack.',
  ]);

  // A large silhouette marks the downhill choice without narrowing the usable bed.
  for (const [i, x] of [589.9, 596, 602.1].entries()) {
    const base = at(x, -224.2);
    const y = base.y + 5.4;
    span('butt_post_' + i, v3(base.x - 1.2, base.y + .2, base.z), v3(x, y, base.z), .67, 'wood', .75);
    box('butt_plate_' + i, v3(x, y - .72, -224.1), .57, .68, .13, i === 1 ? 'copper' : 'iron');
  }
  const left = at(589.9, -224.2), right = at(602.1, -224.2);
  span('butt_board', v3(left.x, left.y + 4.9, left.z), v3(right.x, right.y + 4.9, right.z), .43, 'wood', .55);
  sign('split_lanes', at(609, -215.1), -Math.PI / 2, 'LOADED / EMPTY', [
    'Stay in the deep road with a load. The narrow line is for empty skids and joins the same yard.',
    'The upper inspection tread returns to the mill from the stone crossings.',
  ]);

  const gauge = at(627.5, -241.65);
  b.prop('bench', gauge.x, gauge.y, gauge.z, Math.PI * .78, 1.1);
  box('gauge_base', v3(gauge.x - 1.6, gauge.y + .22, gauge.z + .2), .65, .25, .48, 'stone');
  for (const [i, dx] of [-.32, .32].entries()) {
    box('gauge_tooth_' + i, v3(gauge.x - 1.6 + dx, gauge.y + .64, gauge.z + .2), .075, .34, .055, 'iron');
  }
  sign('bench', at(628.1, -245.8), Math.PI, 'GAUGE BENCH', [
    'The stone crossing goes straight down to the wide road. The next crossing starts in the receiving yard.',
  ]);

  // The comb protects the receiving shelf from washout without adding a water hazard.
  const comb = at(654, -229);
  for (const [i, dx] of [-2.4, -1.2, 0, 1.2, 2.4].entries()) {
    const p = at(comb.x + dx, comb.z);
    box('comb_tooth_' + i, v3(p.x, p.y + .58, p.z), .15, .63, .23, 'iron');
  }
  const drainA = at(650.9, -229.85), drainB = at(657.1, -229.85);
  span('comb_sill', drainA, drainB, .72, 'stone', .4);
  sign('comb', at(655.4, -232.4), Math.PI, 'DRAIN COMB', [
    'The top hooks catch bark. Water leaves below the sleepers and stays off the receiving road.',
  ]);

  // Stack racks sit beyond the runout. They face the road so their marks are read before a turn.
  for (const [i, x] of [679.6, 685].entries()) {
    const base = at(x, -224);
    for (const dz of [-1.48, 1.48])
      box('stack_sleeper_' + i + '_' + dz, v3(x, base.y + .23, base.z + dz), 1.42, .25, .18, 'wood');
    for (const [j, offset] of [-.84, 0, .84].entries()) {
      const center = v3(x + offset, base.y + .78, base.z);
      span('stock_' + i + '_' + j, v3(center.x, center.y, center.z - 1.88),
        v3(center.x, center.y, center.z + 1.88), .76, 'wood', .71);
    }
    box('stack_mark_' + i, v3(x - 1.59, base.y + .81, base.z + 1.9), .21, .59, .12, i === 0 ? 'iron' : 'copper');
  }
  sign('receiving', at(677.5, -217.3), 0, 'RECEIVING STAKES', [
    'Check the docket at the small rack beside the road. Both downhill lines reach this yard. Take the stone crossing north for the upper tread, or follow the broad road west.',
  ]);
  const lookout = at(684, -250);
  b.prop('bench', lookout.x, lookout.y, lookout.z, .12, 1.15);
  sign('lookout', at(686.5, -248), .25, 'LOOKOUT', [
    'Below are the receiving stakes. Follow the upper tread west to the mill. The stone crossing just west of here reaches the stacks.',
  ]);
  // Leave the ends of both mills paths and the open sightlines between the head shed and the stakes free of trunks.
  const trees = [
    [568, -255, 1.22], [579, -258, 1.42], [612, -258, 1.55], [635, -258, 1.45],
    [648, -255, 1.2], [662, -255, 1.3], [676, -257, 1.24],
    [571, -200, 1.2], [585, -202, 1.28], [598, -204, 1.5], [608, -201, 1.14],
    [668, -202, 1.3], [683, -206, 1.14], [687, -235, 1.18],
  ] as const;
  for (const [i, [x, z, scale]] of trees.entries()) {
    const p = at(x, z);
    b.prop('tributary_tree', x, p.y, z, i * 2.1, scale);
    b.cyl(x, p.y + scale * 4.4, z, .57 * scale, 4.4 * scale, 'wood', PREFIX + 'tree_' + i).hidden = true;
  }
  appendSortingFanTimberJob(level, b, survey.ground, shedTop);
  return sortingFanWorkSites({
    ...survey, anchors: { ...survey.anchors, headShed: v3(600.2, shedTop, -254.1) },
  });
}
