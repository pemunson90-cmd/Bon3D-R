import { expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { CK_HOTEL } from '../src/sim/coast-hotel';
import { MemoryKV } from '../src/sim/save';
import { emptyInput } from '../src/sim/player';
import { Bot, DT } from './bot';

function visitor(wing = false) {
  const kv = new MemoryKV(), g = new Game(kv); g.newGame(); g.checkpointId = 'ck_cp_shore';
  g.bones.add('lumbar').add('sword').add('legs'); g.defeated.add('francis');
  if (wing) { g.bones.add('wing'); g.defeated.add('bat'); }
  g.repairDerived(); g.save(); g.continueGame(); const b = new Bot(g); b.idle(.3); return { g, b, kv };
}
function go(b: Bot, x: number, z: number) { b.go(x, z, { guard: false, tol: .3, timeout: 25 }); b.brake(); }
function use(b: Bot, x: number, z: number, label: string) { go(b, x, z); expect(b.g.prompt?.label).toContain(label); b.press('interact'); }
function select(b: Bot, index: number) {
  use(b, 1130, 411, 'bed and laundry'); expect(b.g.mode).toBe('choice');
  for (let n = 0; b.g.choice!.i !== index && n < 3; n++) {
    b.g.step(DT, emptyInput()); b.g.step(DT, { ...emptyInput(), menuY: -1 });
  }
  b.g.step(DT, { ...emptyInput(), interact: true }); b.idle(.3); expect(b.g.mode).toBe('play');
}
function enter(b: Bot) { go(b, 1136, 276); use(b, 1136, 285.5, 'occupied hotel'); b.idle(.3); }

it('repairs the occupied hotel through its quiet bed without Wing, keeps both residents served and saves its finite tip and kitchen return', () => {
  const { g, b, kv } = visitor(); enter(b); expect(g.checkpointId).toBe('ck_cp_hotel');
  use(b, 1118, 422, 'veranda'); b.idle(.3); use(b, 1136, 285.5, 'occupied hotel'); b.idle(.3);
  b.press('form'); select(b, 0); expect(g.flags.has(CK_HOTEL.quiet)).toBe(true); expect(g.flags.has(CK_HOTEL.draft)).toBe(false);
  g.save(); const interim = new Game(kv); expect(interim.continueGame()).toBe(true);
  expect(interim.level.rootWalks.find(w => w.flag === CK_HOTEL.quiet)!.col.on).toBe(true);
  go(b, 1120, 404); go(b, 1120, 384); go(b, 1142, 382); go(b, 1154, 382); go(b, 1165, 380);
  expect(b.tryGo(1173, 380, { guard: false, timeout: 1 })).toBe(false); b.brake(); b.press('form');
  go(b, 1195, 380); expect(g.collected.has('ck_hotel_pipe_fragment')).toBe(true); b.press('form');
  go(b, 1223, 380); use(b, 1225, 374, 'Separate'); b.idle(.4);
  expect(g.flags.has(CK_HOTEL.repaired)).toBe(true); expect(g.flags.has(CK_HOTEL.quiet)).toBe(true); expect(g.flags.has(CK_HOTEL.draft)).toBe(true);
  go(b, 1233, 374); go(b, 1233, 370); expect(g.collected.has('ck_hotel_tip')).toBe(true);
  go(b, 1233, 377); use(b, 1235, 381, 'kitchen service'); b.idle(.3); expect(g.checkpointId).toBe('ck_cp_kitchen');
  use(b, 1240, 292, 'occupied hotel'); b.idle(.3); use(b, 1225, 374, 'Inspect fitted'); b.idle(.2);
  expect(g.collected.has('ck_hotel_tip')).toBe(true); expect(g.localFavors()).toBe(0); expect(g.player.caps.has('glide')).toBe(false);
  const loaded = new Game(kv); expect(loaded.continueGame()).toBe(true); const again = new Bot(loaded); again.idle(.3);
  expect(loaded.flags.has(CK_HOTEL.repaired)).toBe(true); expect(loaded.collected.has('ck_hotel_tip')).toBe(true);
  use(again, 1136, 416, 'Talk to Hem'); expect(loaded.dialogue!.lines[0].text).toContain('separated the dryer'); again.settle();
  go(again, 1120, 404); go(again, 1120, 384); go(again, 1142, 382); use(again, 1149, 381, 'Talk to Mr. Blott');
  expect(loaded.dialogue!.lines[0].text).toContain('Quiet at last'); expect(b.deaths + again.deaths).toBe(0);
});

it('lets the hotel selector change safely and reaches the repair through the Wing drying loft', () => {
  const { g, b } = visitor(true); enter(b); b.press('form'); select(b, 0); select(b, 1);
  expect(g.flags.has(CK_HOTEL.quiet)).toBe(false); expect(g.flags.has(CK_HOTEL.draft)).toBe(true);
  expect(g.level.rootWalks.find(w => w.flag === CK_HOTEL.quiet)!.col.on).toBe(false);
  expect(g.level.colliders.find(c => c.id === 'ck_hotel_bed_folded')!.on).toBe(true);
  go(b, 1197, 405); b.fly(1212, 407, { timeout: 18, second: false }); expect(b.p.pos.y - b.p.r).toBeCloseTo(6.5, 0);
  expect(g.collected.has('ck_hotel_linen_fragment')).toBe(true); go(b, 1213, 398); go(b, 1213, 387);
  b.fly(1227, 387); go(b, 1227, 377); use(b, 1225, 374, 'Separate'); b.idle(.3);
  expect(g.flags.has(CK_HOTEL.repaired)).toBe(true); expect(g.level.rootWalks.find(w => w.flag === CK_HOTEL.quiet)!.col.on).toBe(true);
  expect(g.level.colliders.find(c => c.id === 'ck_hotel_bed_folded')!.on).toBe(false); expect(b.deaths).toBe(0);
});
