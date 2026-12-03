import { expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { CK } from '../src/sim/coast-kitchen';
import { MemoryKV } from '../src/sim/save';
import { Bot } from './bot';

function ready(checkpoint = 'cp_central') {
  const kv = new MemoryKV(), g = new Game(kv);
  g.newGame(); g.checkpointId = checkpoint;
  g.bones.add('lumbar').add('sword').add('legs').add('wing').add('kissmark');
  g.defeated.add('francis').add('bat').add('lilith'); g.repairDerived(); g.save(); g.continueGame();
  const b = new Bot(g); b.idle(.3); return { g, b, kv };
}
function go(b: Bot, x: number, z: number) { b.go(x, z, { guard: false, tol: .35, timeout: 24 }); b.brake(); }
function use(b: Bot, x: number, z: number, label: string) { go(b, x, z); expect(b.g.prompt?.label).toContain(label); b.press('interact'); b.idle(.3); }

it('travels from the public city seam, completes the physical breakfast route, saves its guest lift and exits', () => {
  const { g, b, kv } = ready();
  go(b, 135.8, -60.5); use(b, 135.5, -61, 'guest launch');
  expect(g.zone).toBe(CK.zone); expect(g.checkpointId).toBe('ck_cp_shore');
  use(b, 1128, 266, 'Breakfast'); expect(g.activity?.stage).toBe(1);
  go(b, 1146, 255); go(b, 1166, 275); go(b, 1166, 285); go(b, 1159, 293); go(b, 1160, 293);
  go(b, 1190, 306); b.press('form'); go(b, 1220, 308);
  go(b, 1240, 303); go(b, 1257, 299); go(b, 1257, 284);
  b.press('form'); go(b, 1268, 283.5); go(b, 1274, 283.5); b.press('form');
  b.fly(1285, 284); go(b, 1291, 284);
  expect(g.flags.has(CK.meal)).toBe(true); expect(b.deaths).toBe(0);
  expect(g.localFavors()).toBe(0);
  const loaded = new Game(kv); expect(loaded.continueGame()).toBe(true); expect(loaded.flags.has(CK.meal)).toBe(true);
  go(b, 1291, 292); go(b, 1260, 295); go(b, 1238, 310); use(b, 1228, 310, 'guest lift');
  expect(g.checkpointId).toBe('ck_cp_shore');
  use(b, 1116, 264, 'Necropolis'); expect(g.zone).toBe('civic');
  b.idle(.5); expect(b.p.grounded).toBe(true); expect(b.p.pos.x).toBeCloseTo(135.7, 1); expect(b.deaths).toBe(0);
});

it('flies from the public kitchen roof, folds through the gutter, pulls the high catch and retains the physical road after reload', () => {
  const { g, b, kv } = ready('ck_cp_kitchen');
  b.press('form'); go(b, 1242, 312); go(b, 1249, 312); go(b, 1249, 278); go(b, 1230, 278);
  b.fly(1215, 291, { timeout: 15 }); expect(b.p.pos.y - b.p.r).toBeCloseTo(21, 0);
  go(b, 1216, 296); b.press('form'); go(b, 1201, 296); b.press('ability'); b.idle(.2);
  expect(g.flags.has(CK.return)).toBe(true);
  use(b, 1201, 302, 'service lift'); go(b, 1188, 258); go(b, 1206, 258); go(b, 1235, 258);
  expect(b.p.pos.y - b.p.r).toBeCloseTo(6, 0); expect(b.deaths).toBe(0);
  g.save(); const loaded = new Game(kv); expect(loaded.continueGame()).toBe(true);
  expect(loaded.flags.has(CK.return)).toBe(true);
  expect(loaded.level.gates.find(x => x.id === 'ck_service_cage')!.cols[0].on).toBe(false);
});



it('checks the cold stove plates, opens the pantry and collects its finite reward', () => {
  const { g, b } = ready('ck_cp_kitchen');
  use(b, 1274, 310, 'Three cold burners');
  go(b, 1273, 304);
  for (const [i, x] of [1280, 1285, 1290].entries()) {
    go(b, x, 300.5);
    while (!g.hazardHot['ck_steam_' + i]) b.idle(.1);
    while (g.hazardHot['ck_steam_' + i]) b.idle(.1);
    go(b, x, 304); go(b, x, 300.5);
  }
  go(b, 1297, 312); go(b, 1301, 312); go(b, 1301, 293);
  expect(g.flags.has(CK.pantry)).toBe(true);
  go(b, 1300, 282); expect(g.collected.has('ck_pantry_funny')).toBe(true);
  expect(b.deaths).toBe(0);
});

it('uses the hotel shade platforms and Wing landing to earn the veranda return', () => {
  const { g, b } = ready('ck_cp_shore');
  go(b, 1136, 276); use(b, 1134, 278, 'No sun'); b.press('form');
  b.fly(1142, 283); expect(g.activity?.stage).toBe(2);
  b.fly(1149, 283); expect(g.activity?.stage).toBe(3);
  b.fly(1161, 283); go(b, 1161, 280); expect(g.flags.has(CK.shade), b.where() + ' stage ' + g.activity?.stage).toBe(true);
  use(b, 1162, 280, 'veranda'); expect(g.checkpointId).toBe('ck_cp_shore');
  expect(b.deaths).toBe(0);
});



it('pushes the cold-store trolley onto its scale and uses the earned kitchen return after reload', () => {
  const { g, b, kv } = ready('ck_cp_shore');
  go(b, 1144, 249); go(b, 1144, 239); go(b, 1163, 239); use(b, 1171, 238, 'cold store');
  expect(g.checkpointId).toBe('ck_cp_cold');
  go(b, 1338, 387); b.push('ck_cold_trolley', 'x', 1, x => x > 1354.2, 14);
  expect(g.flags.has(CK.cold)).toBe(true);
  go(b, 1358, 390); go(b, 1364, 386); go(b, 1378, 387); go(b, 1378, 378);
  expect(g.collected.has('ck_cold_funny')).toBe(true);
  go(b, 1378, 395); use(b, 1380, 396, 'receiving hatch');
  expect(g.checkpointId).toBe('ck_cp_kitchen');
  const loaded = new Game(kv); expect(loaded.continueGame()).toBe(true); expect(loaded.flags.has(CK.cold)).toBe(true);
  expect(loaded.level.gates.find(x => x.id === 'ck_cold_gate')!.cols[0].on).toBe(false);
  expect(b.deaths).toBe(0);
});
