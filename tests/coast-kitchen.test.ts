import { expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { CK, CK_WRECK_GRIP } from '../src/sim/coast-kitchen';
import { MemoryKV } from '../src/sim/save';
import { Bot } from './bot';

function ready(checkpoint = 'cp_central', arms = false) {
  const kv = new MemoryKV(), g = new Game(kv);
  g.newGame(); g.checkpointId = checkpoint;
  g.bones.add('lumbar').add('sword').add('legs').add('wing').add('kissmark');
  if (arms) { g.bones.add('arms'); g.skills.add('ac_grip'); }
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

it('salvages the ferry through its low hull, Wing vent and Heart net before arms, then keeps the shore return', () => {
  const { g, b, kv } = ready('ck_cp_shore');
  go(b, 1140, 251); use(b, 1172, 251, 'luggage ferry'); expect(g.checkpointId).toBe('ck_cp_wreck');
  go(b, 1339, 321); b.press('form'); b.go(1339, 319.72, { tol: .1, guard: false }); b.brake(); b.press('interact');
  expect(g.grips.hold).toBeNull(); expect(g.flags.has(CK.tow)).toBe(false);
  go(b, 1341, 321); go(b, 1341, 316); go(b, 1331.5, 316); expect(b.tryGo(1331.5, 309, { guard: false, timeout: 1 })).toBe(false);
  b.brake(); b.press('form'); go(b, 1331.5, 290); go(b, 1331, 280); go(b, 1338, 273); go(b, 1347, 267);
  b.press('form'); b.fly(1372, 267, { timeout: 16 }); go(b, 1380, 271); go(b, 1380, 245); go(b, 1371, 240);
  b.press('ability'); b.idle(.25); expect(g.flags.has(CK.wreck)).toBe(true); expect(g.flags.has(CK.tow)).toBe(false);
  go(b, 1379, 238); expect(g.collected.has('ck_wreck_funny')).toBe(true);
  go(b, 1371, 240); go(b, 1366, 246); go(b, 1366, 293); use(b, 1373, 296, 'salvage shore hatch');
  expect(g.checkpointId).toBe('ck_cp_shore'); expect(b.deaths).toBe(0);
  const loaded = new Game(kv); expect(loaded.continueGame()).toBe(true);
  expect(loaded.flags.has(CK.wreck)).toBe(true); expect(loaded.collected.has('ck_wreck_funny')).toBe(true);
  expect(loaded.flags.has(CK.tow)).toBe(false); expect(loaded.bones.has('arms')).toBe(false);
  const again = new Bot(loaded); again.idle(.3); go(again, 1140, 251); use(again, 1172, 251, 'luggage ferry');
  go(again, 1330.2, 326); again.press('interact');
  expect(loaded.dialogue?.lines.map(line => line.text).join(' ')).toContain('The net is clear');
});

it('releases a partial wreck draw, resets it on Continue, then pins and walks the optional arms towpath', () => {
  const { g, b, kv } = ready('ck_cp_wreck', true);
  const target = g.level.gripTargets.find(t => t.id === CK_WRECK_GRIP.id)!;
  const crossing = g.level.rootWalks.find(w => w.flag === CK.tow)!.col;
  expect(crossing.on).toBe(false);
  go(b, 1339, 321); b.press('form'); b.go(1339, 319.72, { tol: .1, guard: false }); b.brake(); b.press('interact');
  expect(g.grips.hold?.id).toBe(CK_WRECK_GRIP.id);
  b.idle(.35, { mz: 1 }); const partial = g.grips.amount(target);
  expect(partial).toBeGreaterThan(.1); expect(partial).toBeLessThan(4);
  expect(target.solid!.c.z).toBeCloseTo(319 + partial, 4);
  b.press('form'); expect(g.grips.hold).toBeNull(); expect(g.player.form).toBe('torso');
  b.brake(); g.save(); const loaded = new Game(kv); expect(loaded.continueGame()).toBe(true);
  const nextTarget = loaded.level.gripTargets.find(t => t.id === target.id)!;
  expect(nextTarget.solid).not.toBe(target.solid); expect(loaded.grips.amount(nextTarget)).toBe(0);
  expect(loaded.flags.has(CK.tow)).toBe(false);
  const again = new Bot(loaded); again.idle(.3); go(again, 1339, 321); again.press('form');
  again.go(1339, 319.72, { tol: .1, guard: false }); again.brake(); again.press('interact');
  expect(loaded.grips.hold?.id).toBe(target.id); again.idle(2.8, { mz: 1 });
  expect(loaded.flags.has(CK.tow)).toBe(true); expect(loaded.grips.hold).toBeNull();
  go(again, 1343, 318); go(again, 1354.5, 306); go(again, 1366, 294);
  expect(loaded.collected.has('ck_wreck_draw_fragment')).toBe(true); expect(again.deaths).toBe(0);
  loaded.save(); const final = new Game(kv); expect(final.continueGame()).toBe(true);
  expect(final.grips.amount(CK_WRECK_GRIP)).toBe(4);
  expect(final.level.rootWalks.find(w => w.flag === CK.tow)!.col.on).toBe(true);
});

it('offers usable early coast work after rail-only entry and saves ability returns for later', () => {
  const kv = new MemoryKV(), g = new Game(kv); g.newGame(); g.checkpointId = 'cp_central';
  g.bones.add('lumbar').add('sword').add('legs'); g.defeated.add('francis'); g.repairDerived(); g.save(); g.continueGame();
  const b = new Bot(g); b.idle(.3); go(b, 135.8, -60.5); use(b, 135.5, -61, 'guest launch');
  expect(g.player.caps.has('glide')).toBe(false); expect(g.player.caps.has('heart')).toBe(false);
  expect(g.objective()).toContain('before you have the Wing');
  use(b, 1128, 266, 'Breakfast'); go(b, 1146, 255); go(b, 1166, 275); go(b, 1166, 285); go(b, 1159, 293); go(b, 1160, 293);
  go(b, 1190, 306); b.press('form'); go(b, 1220, 308); go(b, 1240, 303); go(b, 1257, 299); go(b, 1257, 284);
  b.press('form'); go(b, 1268, 283.5); go(b, 1274, 283.5);
  go(b, 1274, 294); go(b, 1273, 314); go(b, 1297, 314); go(b, 1301, 312); go(b, 1301, 293); go(b, 1296, 293); go(b, 1296, 288);
  b.press('form'); go(b, 1291, 284); expect(g.flags.has(CK.meal)).toBe(true);
  expect(g.objective()).toContain('occupied hotel'); expect(b.deaths).toBe(0);
});

it('rejects hot burner inspection during a disclosed damage-grace fixture and accepts cooling', () => {
  const { g, b } = ready('ck_cp_kitchen'); use(b, 1274, 310, 'Three cold burners');
  go(b, 1273, 304); go(b, 1280, 300.5);
  while (g.hazardHot.ck_steam_0) b.idle(.05);
  while (!g.hazardHot.ck_steam_0) b.idle(.05);
  // Controlled grace isolates inspection from knockback. It grants no stage or reward.
  g.player.invuln = 3;
  go(b, 1280, 304); expect(g.hazardHot.ck_steam_0).toBe(true); expect(g.activity?.stage).toBe(1);
  while (g.hazardHot.ck_steam_0) b.idle(.05);
  b.idle(.05); expect(g.activity?.stage).toBe(2); expect(g.flags.has(CK.pantry)).toBe(false);
});
