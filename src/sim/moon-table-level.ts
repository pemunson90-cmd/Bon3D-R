import { makeBox, type Collider } from './colliders';
import type { Game } from './game';
import type { GripTarget } from './grip';
import { Builder, type Level } from './level';
import { clamp, lerp, smooth, v3 } from './math';
import { MOON_FREIGHT_DRESSED } from './moon-service-freight';

export const MOON_TABLE_LEVELED = 'moon_service_table_leveled';

const TABLE = { x: 3271.8, z: 255.35, halfWidth: 1.48, halfDepth: 1.08, halfThickness: .12 };
const PAD_HEIGHT = .07;
const DRAWBAR = v3(3274.7, PAD_HEIGHT, 253.6);
const RUN_LENGTH = 2.75;
const GRIP_ID = 'moon_leveling_drawbar';

interface TableLevelSite {
  table: Collider;
  feet: readonly Collider[];
  drawbar: Collider;
  target: GripTarget;
  lastAmount: number;
}

const sites = new WeakMap<Level, TableLevelSite>();
export const moonTableLevelSite = (level: Level) => sites.get(level);

function setTablePose(site: TableLevelSite, amount: number) {
  if (amount === site.lastAmount) return;
  site.lastAmount = amount;

  // The cam takes up slack, then lowers the high end onto four shoes.
  const settled = smooth(clamp((amount / RUN_LENGTH - .08) / .92, 0, 1));
  const { table, feet } = site;
  table.c.y = lerp(1.5, 1.36, settled);
  table.pitch = lerp(.14, 0, settled);
  table.cp = Math.cos(table.pitch);
  table.sp = Math.sin(table.pitch);
  for (const foot of feet) {
    const contact = table.c.y + (-table.h.y - table.sp * (foot.c.z - table.c.z)) / table.cp;
    foot.h.y = (contact - PAD_HEIGHT) / 2;
    foot.c.y = PAD_HEIGHT + foot.h.y;
    foot.br = Math.hypot(foot.h.x, foot.h.y, foot.h.z);
  }
}

export function appendMoonTableLevel(level: Level) {
  if (sites.has(level)) return;
  const b = new Builder();
  const pad = b.floor(3269.7, 252.4, 3277.05, 259.2, PAD_HEIGHT, .13, 'stone');
  pad.id = 'moon_leveling_pad';
  for (const x of [DRAWBAR.x - .51, DRAWBAR.x + .51]) {
    const rail = b.box(x, PAD_HEIGHT + .022, DRAWBAR.z + RUN_LENGTH / 2, .077, .022,
      RUN_LENGTH / 2 + .33, 'iron');
    rail.id = 'moon_leveling_runner_' + b.cols.length;
  }
  const arrowZ = DRAWBAR.z + .91;
  for (const side of [-1, 1]) {
    const arrow = b.box(DRAWBAR.x + side * .20, PAD_HEIGHT + .006, arrowZ - .09, .034, .006,
      .238, 'copper', -side * .85);
    arrow.id = 'moon_leveling_arrow_' + side;
  }
  const stem = b.box(DRAWBAR.x, PAD_HEIGHT + .006, arrowZ - .39, .037, .006, .36, 'copper');
  stem.id = 'moon_leveling_arrow_stem';

  const table = makeBox('moon_leveling_top', TABLE.x, 1.50, TABLE.z, TABLE.halfWidth,
    TABLE.halfThickness, TABLE.halfDepth, 'stone');
  const drawbar = makeBox(GRIP_ID, DRAWBAR.x, DRAWBAR.y + .58, DRAWBAR.z,
    .42, .58, .29, 'iron');
  const feet = [-1, 1].flatMap(side => [-1, 1].map(end => makeBox(
    'moon_leveling_foot_' + side + '_' + end,
    TABLE.x + side * 1.16, .68, TABLE.z + end * .76, .14, .61, .15, 'iron',
  )));
  for (const solid of [table, drawbar, ...feet]) {
    solid.hidden = true;
    solid.noCam = true;
  }
  const target: GripTarget = {
    id: GRIP_ID, label: 'Grip the table drawbar', start: DRAWBAR, axis: v3(0, 0, 1), length: RUN_LENGTH,
    flag: MOON_TABLE_LEVELED, reward: 'All four feet are flush. The fitting table is level.', solid: drawbar,
  };
  const site = { table, feet, drawbar, target, lastAmount: -1 };
  sites.set(level, site);
  setTablePose(site, 0);

  const board = v3(3270.67, PAD_HEIGHT, 252.83);
  level.signs.push({
    id: 'moon_leveling_instructions', pos: board, title: 'Table fitting pad', yaw: Math.PI,
    text: [
      'Finish a blank at the dressing bench to free this gauge table. The finished stone stays on the bench.',
      'Stand on the arrow side of the drawbar and take both handholds. Back along the rails until all four feet sit flush.',
    ],
  });
  b.prop('shopsign', board.x, board.y + 1.65, board.z, Math.PI, .76, { text: 'TABLE FITTING PAD' });

  level.colliders.push(...b.cols, table, drawbar, ...feet);
  level.props.push(...b.props);
  level.gripTargets.push(target);
}

export function moonTableLevelGripAvailable(game: Game, target: GripTarget): boolean {
  return target.id !== GRIP_ID || game.flags.has(MOON_FREIGHT_DRESSED);
}

/** Use after Grip advances the drawbar and after Grip restores saved amounts. */
export function syncMoonTableLevel(game: Game) {
  const site = moonTableLevelSite(game.level);
  if (site) setTablePose(site, game.grips.amount(site.target));
}
