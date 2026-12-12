import { expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { CK_GALLEY, CK_GALLEY_RATS } from '../src/sim/coast-galley';
import { MemoryKV } from '../src/sim/save';
import { emptyInput } from '../src/sim/player';
import { Bot, DT } from './bot';
import { regionalJournal } from '../src/data/regional-journal';

function go(b: Bot, x: number, z: number) { b.go(x, z, { tol: .3, guard: false, timeout: 22 }); b.brake(); }
function use(b: Bot, x: number, z: number, label: string) { go(b, x, z); expect(b.g.prompt?.label).toContain(label); b.press('interact'); }
function choose(g: Game, index: number) {
  expect(g.mode).toBe('choice');
  while (g.choice!.i !== index) { g.step(DT, emptyInput()); g.step(DT, { ...emptyInput(), menuY: -1 }); }
  g.step(DT, { ...emptyInput(), interact: true });
}
function clearRat(b: Bot, id: string) {
  const enemy = b.g.enemies.find(e => e.def.id === id)!;
  for (let i = 0; i < 600 && enemy.alive; i++) {
    const dx = enemy.pos.x - b.p.pos.x, dz = enemy.pos.z - b.p.pos.z, d = Math.hypot(dx, dz) || 1;
    b.step({ ...emptyInput(), mx: dx / d, mz: dz / d, attack: d < 2.2 && b.p.thrustCd <= 0 });
  }
  expect(enemy.alive, b.where()).toBe(false); b.brake();
}

it('clears the requested proofing bins through the food-storage route, reports the actual result and retains its finite reward and return', () => {
  const kv = new MemoryKV(), g = new Game(kv); g.newGame(); g.checkpointId = 'ck_cp_kitchen';
  g.bones.add('lumbar').add('sword').add('legs'); g.defeated.add('francis'); g.repairDerived(); g.save(); g.continueGame();
  const b = new Bot(g); b.idle(.3); go(b, 1264, 310); use(b, 1264, 314, 'proofing cellar'); b.idle(.3);
  use(b, 1256, 430, 'kitchen floor'); b.idle(.3); use(b, 1264, 314, 'proofing cellar'); b.idle(.3);
  use(b, 1260, 420, 'Mother Starter'); choose(g, 1); b.idle(.2);
  expect(g.flags.has(CK_GALLEY.active)).toBe(false); expect(g.enemies.filter(e => CK_GALLEY_RATS.includes(e.def.id)).every(e => !g.enemyActive(e))).toBe(true);
  use(b, 1260, 420, 'Mother Starter'); choose(g, 0); b.idle(.3);
  use(b, 1260, 420, 'Mother Starter'); expect(g.flags.has(CK_GALLEY.done)).toBe(false); expect(g.dialogue!.lines[0].text).toContain('Still 3'); b.settle();
  b.press('form'); go(b, 1267, 412); go(b, 1267, 397); clearRat(b, CK_GALLEY_RATS[0]);
  go(b, 1267, 404.5); expect(b.tryGo(1276, 404.5, { guard: false, timeout: 1 })).toBe(false); b.brake(); b.press('form');
  go(b, 1285, 404.5); expect(g.collected.has('ck_galley_sack_fragment')).toBe(true); clearRat(b, CK_GALLEY_RATS[1]);
  go(b, 1308, 395); go(b, 1308, 380); clearRat(b, CK_GALLEY_RATS[2]);
  expect(g.flags.has(CK_GALLEY.done)).toBe(false); go(b, 1308, 394); go(b, 1290, 412); go(b, 1267, 412); use(b, 1260, 420, 'Report'); b.idle(.3);
  expect(g.flags.has(CK_GALLEY.done)).toBe(true); expect(g.flags.has(CK_GALLEY.active)).toBe(false);
  go(b, 1267, 412); go(b, 1290, 412); go(b, 1308, 395); go(b, 1308, 382); go(b, 1300, 382); go(b, 1287, 369);
  go(b, 1285, 360); go(b, 1285, 356); expect(g.collected.has('ck_galley_funny')).toBe(true);
  go(b, 1290, 360); use(b, 1290, 362, 'flour-rack'); b.idle(.3); expect(g.checkpointId).toBe('ck_cp_kitchen');
  use(b, 1288, 314, 'proofing balcony'); b.idle(.3); expect(g.checkpointId).toBe('ck_cp_galley');
  const loaded = new Game(kv); expect(loaded.continueGame()).toBe(true); const again = new Bot(loaded); again.idle(.3);
  expect(loaded.flags.has(CK_GALLEY.done)).toBe(true); expect(loaded.collected.has('ck_galley_funny')).toBe(true);
  expect(loaded.enemies.filter(e => CK_GALLEY_RATS.includes(e.def.id)).every(e => !loaded.enemyActive(e))).toBe(true);
  expect(loaded.level.rootWalks.find(w => w.flag === CK_GALLEY.done)!.col.on).toBe(true);
  use(again, 1260, 420, 'Mother Starter'); expect(loaded.dialogue!.lines[0].text).toContain('No more footprints'); again.settle();
  const records = () => regionalJournal(loaded.level, loaded).flatMap(r => r.entries);
  expect(records().filter(e => e.id === CK_GALLEY.done)).toHaveLength(1);
  expect(records().filter(e => e.id === 'ck_galley_funny')).toHaveLength(1);
  expect(records().some(e => e.id === CK_GALLEY.active || CK_GALLEY_RATS.includes(e.id))).toBe(false);
  // Revisit the real cupboard and both earned hatches after Continue, without granting a second reward.
  go(again, 1267, 412); go(again, 1290, 412); go(again, 1308, 395); go(again, 1308, 382);
  go(again, 1300, 382); go(again, 1287, 369); go(again, 1285, 360); go(again, 1285, 356);
  expect([...loaded.collected].filter(id => id === 'ck_galley_funny')).toHaveLength(1);
  go(again, 1290, 360); use(again, 1290, 362, 'flour-rack'); again.idle(.3);
  use(again, 1288, 314, 'proofing balcony'); again.idle(.3);
  expect(records().filter(e => e.id === CK_GALLEY.done || e.id === 'ck_galley_funny')).toHaveLength(2);
  expect(b.deaths + again.deaths).toBe(0); expect(g.player.caps.has('glide')).toBe(false); expect(g.localFavors()).toBe(0);
});
