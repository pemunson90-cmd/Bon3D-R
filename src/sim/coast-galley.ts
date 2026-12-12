import type { Builder, Level } from './level';
import type { Game } from './game';
import { v3, type V3 } from './math';

export const CK_GALLEY = { active: 'ck_galley_bins_open', done: 'ck_galley_proofing_clear', counter: v3(1260, 0, 420) };
export const CK_GALLEY_RATS = ['ck_galley_rat_west', 'ck_galley_rat_flour', 'ck_galley_rat_dough'];
const GALLEY_RAT_HOMES = [
  { name: 'west mixing bowl', pos: v3(1266, 0, 391) },
  { name: 'low flour rack', pos: v3(1289, 0, 404) },
  { name: 'high dough bench', pos: v3(1308, 3, 373) },
] as const;

export const GALLEY_PROOFING = {
  mother: v3(1262, 0, 420),
  head: { y: 2.55, z: .15 },
  bench: { x: 1262.73, y: 0, z: 417.94, width: 3.2, depth: 1.11, top: 1.31 },
  read: v3(1260.08, 0, 417.83),
  check: v3(1262.11, 1.50, 418.22),
  settled: v3(1262.83, 1.54, 418.18),
  hatch: v3(1256, 0, 430),
} as const;

type GalleyStage = 'resting' | 'disturbed' | 'awaiting-report' | 'cleared';

export function coastGalleyWork(game: Game) {
  const done = game.flags.has(CK_GALLEY.done);
  const active = game.flags.has(CK_GALLEY.active);
  const remaining = active && !done
    ? GALLEY_RAT_HOMES.filter((_, i) => game.enemies.some(enemy => enemy.def.id === CK_GALLEY_RATS[i] && enemy.alive))
    : [];
  const stage: GalleyStage = done ? 'cleared' : !active ? 'resting' : remaining.length ? 'disturbed' : 'awaiting-report';
  return { stage, active, done, remaining };
}

function sayStarter(game: Game, texts: string[]) {
  const { mother, head } = GALLEY_PROOFING;
  const yaw = Math.atan2(game.player.pos.x - mother.x, game.player.pos.z - mother.z);
  const focus = { face: v3(mother.x + Math.sin(yaw) * head.z, mother.y + head.y, mother.z + Math.cos(yaw) * head.z), yaw };
  game.say(texts.map(text => ({ who: 'Mother Starter', text, focus })));
}

function remainingWork(remaining: readonly (typeof GALLEY_RAT_HOMES[number])[]) {
  const names = remaining.map(home => home.name);
  if (names.length === 1) return 'One left, by the ' + names[0] + '.';
  return 'Rats remain by the ' + names.slice(0, -1).join(', the ') + ' and the ' + names[names.length - 1] + '.';
}

function inspectProofing(game: Game) {
  const { stage, remaining } = coastGalleyWork(game);
  const line = stage === 'resting' ? 'These rounds are resting under flour. I check the soft edge and leave the rest covered.'
    : stage === 'disturbed' ? 'Leave the split rounds where they are. ' + remainingWork(remaining)
      : stage === 'awaiting-report' ? 'The bins are quiet. Tell me at the counter before I set the flour rack across the room.'
        : 'The fresh rounds are back in their tins. The settled rack leads to the upper kitchen hatch.';
  sayStarter(game, [line, 'To return on foot, take the wide side of the mixer and use the same hatch you came in.']);
}

export function coastGalleyInteract(game: Game, consider: (pos: V3, range: number, label: string, kind: string, action: () => void) => void) {
  const p = game.player, flags = game.flags;
  if (p.pos.x < 1250 || p.pos.x > 1321 || p.pos.z < 349 || p.pos.z > 435) return;
  const { stage, active, done, remaining } = coastGalleyWork(game);
  const read = GALLEY_PROOFING.read;
  if (p.grounded && Math.abs(p.pos.y - p.r - read.y) <= .6) {
    consider(read, 1.26, 'Ask about the proofing rounds', 'talk', () => inspectProofing(game));
  }

  consider(CK_GALLEY.counter, 2.6, stage === 'awaiting-report' ? 'Report the cleared crumb bins' : 'Talk to Mother Starter', 'talk', () => {
    if (done) {
      sayStarter(game, ['No more footprints in the dough. I can rise without taking a rat upstairs with me.',
        'The flour rack is fixed across the room. Its upper hatch goes straight to the kitchen; the bone in the little bread cupboard is yours. The low sack passage still hides a dry shelf.']);
      return;
    }
    if (active) {
      if (remaining.length) {
        sayStarter(game, [remainingWork(remaining),
          'Fold under the flour rack or take the broad ramp to the high bench. The door behind me is always open.']);
        return;
      }
      flags.add(CK_GALLEY.done); flags.delete(CK_GALLEY.active);
      for (const walk of game.level.rootWalks) if (walk.flag === CK_GALLEY.done) walk.col.on = true;
      game.sfx('unlock', 1260, 1, 420); game.emit({ t: 'rumble', a: .25 }); game.save();
      game.toast('Proofing cellar clear. Mother Starter closes the crumb bins and sets the flour rack across the room. Its kitchen return and the bread cupboard stay open.'); return;
    }
    if (!p.caps.has('thrust')) { sayStarter(game, ['Three rats have declared themselves ingredients. Come back with that pointy pelvic utensil and we will discuss pest control. The kitchen door behind me stays open.']); return; }
    game.choice = { title: 'Mother Starter: proofing cellar', i: 0, cool: .25,
      options: ['Open the crumb bins', 'Leave the cellar quiet'],
      onPick: i => {
        if (i !== 0) return;
        flags.add(CK_GALLEY.active); game.sfx('lever'); game.save();
        game.toast('The three crumb bins open. Clear their rats with Poke or a rolling charge, then report to Mother Starter. The west bowl, low flour rack and high dough bench mark their homes.');
      } };
    game.mode = 'choice';
  });
}

export function appendCoastGalley(level: Level, b: Builder) {
  const start = b.cols.length;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, top: number, depth: number, mat = 'ck_tile') => {
    const c = b.floor(x0, z0, x1, z1, top, depth, mat); c.id = 'ck_galley_' + id; return c;
  };
  const ramp = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, width: number) => {
    const c = b.ramp(x0, y0, z0, x1, y1, z1, width, 'plank'); c.id = 'ck_galley_' + id; return c;
  };
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat = 'plaster') => b.box(x, y, z, hx, hy, hz, mat, 0, 'ck_galley_' + id);
  const sign = (id: string, x: number, y: number, z: number, title: string, text: string[]) => {
    level.signs.push({ id: 'ck_galley_' + id, pos: v3(x, y, z), yaw: 0, title, text }); b.prop('sign', x, y, z, 0, .8, { text: title });
  };
  floor('floor', 1251, 351, 1320, 433, 0, 5);
  for (const x of [1250.5, 1320.5]) box('wall_' + x, x, 7, 392, .5, 7, 42, 'plaster2');
  for (const z of [350.5, 433.5]) box('end_' + z, 1285.5, 7, z, 35.5, 7, .5, 'plaster2');
  floor('ceiling', 1251, 351, 1320, 433, 14.5, .8, 'plaster');
  // A proofing bench and low flour rack demand different approaches to the three bins.
  box('rack_roof', 1276, 1.7, 404.5, 6, .35, 3.5, 'plank');
  for (const z of [400.8, 408.2]) box('rack_side_' + z, 1276, .65, z, 6, .65, .2, 'plank');
  box('flour_divider', 1283, 4, 383, .6, 4, 14, 'plaster2');
  floor('dough_bench', 1296, 352, 1318, 384, 3, 3, 'plank');
  ramp('dough_rise', 1308, .04, 395, 1308, 3.08, 384, 6);
  const bowl = b.cyl(1257, 2.1, 385, 3, 2.1, 'copper', 'ck_galley_west_bowl'); bowl.hidden = true;
  for (const [i, x, z] of [[0, 1258, 366], [1, 1290, 420], [2, 1315, 391]]) {
    box('sack_stack_' + i, x, 2.4, z, 2.2, 2.4, 2.7, 'plaster');
  }
  for (const [i, x, y, z] of [[0, 1266, 0, 387], [1, 1289, 0, 400], [2, 1308, 3, 368]]) {
    const bin = b.cyl(x, y + 2.2, z, 1.6, 2.2, 'plank', 'ck_galley_bin_' + i); bin.hidden = true;
  }
  for (const [i, x, z] of [[0, 1300, 358], [1, 1313, 360], [2, 1313, 378]]) {
    const loaf = b.cyl(x, 4.2, z, 1.5, 1.2, 'plank', 'ck_galley_loaf_' + i); loaf.hidden = true;
  }
  // The reward rack shortens the route after the resident has verified real clearance.
  const rack = ramp('return_rack', 1300, 3.04, 382, 1287, 6.08, 369, 4.5); rack.on = false; rack.hidden = true;
  level.rootWalks.push({ flag: CK_GALLEY.done, col: rack });
  floor('return_balcony', 1281, 353, 1293, 369, 6, 1, 'plank');
  for (const x of [1281.4, 1292.6]) for (const z of [355, 368]) box('return_post_' + x + '_' + z, x, 3, z, .2, 3, .2, 'copper');
  box('tip_back', 1285, 8, 354, 2.6, 2, .2, 'plank');
  for (const x of [1282.5, 1287.5]) box('tip_side_' + x, x, 8, 356, .2, 2, 2, 'plank');
  box('tip_roof', 1285, 10.2, 356, 2.6, .2, 2.2, 'plank');
  const cupboard = box('tip_gate', 1285, 8, 358, 2.5, 2, .2, 'gate'); cupboard.hidden = true; cupboard.tag = 'gate';
  level.gates.push({ id: 'ck_galley_tip_gate', cols: [cupboard], pos: v3(1285, 6, 358), yaw: Math.PI / 2, w: 5, h: 4, style: 'bars', rule: { flag: CK_GALLEY.done } });
  const { mother: p, bench } = GALLEY_PROOFING;
  const mother = b.cyl(p.x, p.y + 3.2, p.z, 1.1, 3.2, 'stone', 'ck_galley_mother');
  mother.hidden = true; mother.noCam = true;
  b.box(bench.x, bench.y + bench.top / 2, bench.z, bench.width / 2, bench.top / 2, bench.depth / 2,
    'plank', 0, 'ck_galley_checking_bench').hidden = true;
  for (const [i, { pos: home }] of GALLEY_RAT_HOMES.entries()) {
    level.enemies.push({ id: CK_GALLEY_RATS[i], kind: 'rat', home, roam: 2.3, needFlag: CK_GALLEY.active });
  }
  for (const [id, pos, type] of [['funny', v3(1285, 7.1, 356), 'funny'], ['sack_fragment', v3(1276, .8, 404.5), 'fragment'], ['dough_fragment', v3(1314, 4.1, 357), 'fragment']] as const) level.collectibles.push({ id: 'ck_galley_' + id, pos, type, zone: 'ck_pair', optional: true });
  level.checkpoints.push({ id: 'ck_cp_galley', pos: v3(1256, 0, 426), yaw: Math.PI, name: 'Bone Appetit / Proofing Cellar' });
  level.doors.push(
    { id: 'ck_galley_in', at: v3(1264, 6, 314), to: v3(1256, 0, 426), yaw: Math.PI, checkpoint: 'ck_cp_galley', label: 'Enter the proofing cellar' },
    { id: 'ck_galley_out', at: GALLEY_PROOFING.hatch, to: v3(1264, 6, 314), yaw: Math.PI, checkpoint: 'ck_cp_kitchen', label: 'Return to the kitchen floor' },
    { id: 'ck_galley_return', at: v3(1290, 6, 362), to: v3(1288, 6, 314), yaw: Math.PI, checkpoint: 'ck_cp_kitchen', label: 'Use the flour-rack kitchen return', needFlag: CK_GALLEY.done, hint: 'Clear the bins and report to Mother Starter first.' },
    { id: 'ck_galley_return_in', at: v3(1288, 6, 314), to: v3(1290, 6, 362), yaw: Math.PI, checkpoint: 'ck_cp_galley', label: 'Return to the proofing balcony', needFlag: CK_GALLEY.done, hint: 'Mother Starter opens this receiving line after the cellar is clear.' },
  );
  b.prop('shopsign', 1264, 8.5, 316.8, Math.PI, .8, { text: 'PROOFING CELLAR / LIVE STARTER' });
  b.prop('shopsign', 1288, 8.5, 316.8, Math.PI, .8, { text: 'CELLAR RECEIVING / OPENS INSIDE' });
  b.prop('shopsign', 1260, 3.4, 423, Math.PI, .8, { text: 'MOTHER STARTER / DO NOT FEED' });
  sign('kitchen_junction', 1274, 6, 310, 'CELLAR / RECEIVING', [
    'The proofing cellar is through the west hatch. Mother Starter opens the crumb bins only when you ask. The same hatch always returns to this kitchen.',
    'The east receiving hatch is the high return. Clear her actual bins and report back to fix the flour rack across the cellar; that hatch then works both ways.',
  ]);
  sign('flour_route', 1267, 0, 404.5, 'FLOUR RACK / FOLD', ['The flour sacks leave a low working gap. Fold to reach the next crumb bin. The far dough bench has a broad ramp.', 'Mother Starter opens the bins only when you ask. Report back after all three rats are clear. The entrance always stays open.']);
  sign('dough_route', 1304, 0, 393, 'DOUGH BENCH', ['The last crumb bin is on this proofing bench. Poke after its lunge, or roll hard through a clear line.', 'After reporting to Mother Starter, the flour rack rises toward the high kitchen return.']);
  for (const c of b.cols.slice(start)) if (!c.id.startsWith('ck_')) c.id = 'ck_galley_' + c.id;
}
