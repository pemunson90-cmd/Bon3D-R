// Completionist run: a scripted player collects everything in the slice (every fragment, Funny Bone,
// memento and the health upgrade) and exercises every optional puzzle and revisit on the way.
import { describe, it, expect, afterAll } from 'vitest';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { emptyInput } from '../src/sim/player';
import { Bot } from './bot';
import { Tape } from './recorder';

const g = new Game(new MemoryKV());
const bot = new Bot(g);
const tape = new Tape('hundred'); tape.attach(g, 'new');   // only records when BON_TAPE is set
afterAll(() => tape.save(g));
const has = (id: string) => g.collected.has(id);
const steam = (id: string, toX: number) => { let n = 0; bot.brake(); while ((g.hazardHot[id] || g.steamWarn(id) < 1.2) && n++ < 600) bot.step(); bot.go(toX, -50, { timeout: 5, tol: 0.35 }); bot.brake(); };
const crusher = (id: string, toX: number) => { let n = 0; while (!((g.crusherOff[id] ?? 0) < -0.9) && n++ < 600) bot.step(); bot.go(toX, -59.9, { timeout: 5 }); };
const spire = (a: number, r = 3.15) => [-7 + Math.cos(a) * r, -7 + Math.sin(a) * r] as [number, number];

/** Station B to the works deck: pipe as a torso, steam, step up on legs. */
function worksToDeck() {
  bot.go(11.4, -50);
  if (g.player.form === 'upright') bot.press('form');
  bot.go(4.4, -50, { timeout: 8, tol: 0.3 });
  steam('steam_1', 0.8); steam('steam_2', -3.2);
  bot.go(-3.6, -50); bot.press('form');
  expect(g.player.form).toBe('upright');
  bot.go(-7.5, -50, { timeout: 4, jumpIf: b => b.p.pos.x < -4.15 && b.p.grounded && b.p.pos.y < 15 });
}
function deckToBelfry() {
  bot.go(-6, -57); bot.go(-6, -59.9, { tol: 0.35 });
  crusher('crusher_1', -10.1); crusher('crusher_2', -13.2);
  bot.go(-14.5, -61.5); bot.go(-23, -61.5, { timeout: 8 }); bot.go(-31.5, -61.8, { timeout: 8, tol: 1.2 });
}

describe('completionist run', () => {
  it('arena as a torso: tutorial pickups, the spire climb, the vault puzzle', () => {
    g.newGame(); bot.settle(); bot.idle(0.3);
    bot.go(-4, 9.5); bot.go(-3.4, 8.1);
    bot.go(1.6, 8, { timeout: 6 });
    bot.go(9.3, 8.2, { tol: 0.9, timeout: 8, jumpIf: b => b.p.pos.x > 5.45 && b.p.pos.x < 6.4 && b.p.grounded });
    bot.settle();
    expect(g.bones.has('lumbar')).toBe(true);
    expect(g.count('fragment')).toBe(4);
    bot.go(8.8, 7); bot.go(10, 5.6); bot.go(10, 1.2);
    // the spire stumps: five bounces, each 0.6 m higher (the challenging optional loop)
    const stumps = [2.5, 1.85, 1.2, 0.55, -0.1].map(a => [-7 + Math.cos(a) * 5.2, -7 + Math.sin(a) * 5.2]);
    bot.go(-13.6, -2.6, { timeout: 16 }); bot.brake();
    let from = [-13.6, -2.6];
    for (let i = 0; i < stumps.length; i++) {
      const [sx, sz] = stumps[i]; const f = from;
      const edge = i === 0 ? 1.0 : 0.85;
      bot.go(sx, sz, { tol: 0.35, timeout: 5, jumpIf: b => Math.hypot(b.p.pos.x - f[0], b.p.pos.z - f[1]) > edge && b.p.grounded && b.p.pos.y < 0.6 * (i + 1) + 0.2 });
      bot.brake(); bot.go(sx, sz, { tol: 0.25, timeout: 4 }); bot.brake();   // landed with momentum: roll back to the middle
      expect(g.player.pos.y).toBeGreaterThan(0.6 * (i + 1) + 0.4);
      from = stumps[i];
    }
    const [lx, lz] = spire(-0.25);
    bot.go(lx, lz, { tol: 0.4, timeout: 5, jumpIf: b => b.p.grounded && b.p.pos.y < 3.8 && Math.hypot(b.p.pos.x - from[0], b.p.pos.z - from[1]) > 0.7 });
    bot.brake();
    expect(g.player.pos.y).toBeGreaterThan(4.0);
    for (const a of [-0.6, -0.9, -1.5, -2.2, -2.8, -3.38]) { const [x, z] = spire(a); bot.go(x, z, { tol: 0.4, timeout: 5 }); bot.brake(); }
    expect(g.count('fragment')).toBe(7);
    // drop off the ledge on the west side and do the vault: push the block onto the plate
    bot.go(-12.2, -5.2, { timeout: 5 }); bot.idle(0.8); bot.brake();
    expect(g.player.pos.y).toBeLessThan(0.7);
    expect(g.gateAmt.gate_vault).toBe(0);
    bot.push('block_vault', 'x', 1, x => x > -6.25);
    bot.push('block_vault', 'z', 1, (_x, z) => z > 4.3);
    bot.idle(0.6);
    expect(g.plateDown.plate_vault).toBe(true);
    expect(g.gateAmt.gate_vault).toBeGreaterThan(0.9);
    bot.go(-8.2, 7.6); bot.go(-10.75, 7.8); bot.go(-10.75, 10.4, { tol: 0.6 });
    expect(has('funny_vault')).toBe(true);
    expect(g.count('fragment')).toBe(8);
    bot.go(-10.75, 7.6);
  });

  it('gong, causeway, sword, town pickups, the lunchbox crate', () => {
    bot.go(-2, 4, { timeout: 10 }); bot.go(4.5, -8, { timeout: 12 });
    bot.rev(11, -8, 1.0); bot.go(10.6, -8, { tol: 0.9, timeout: 5 });
    expect(g.flags.has('gong_arena')).toBe(true);
    bot.go(7, -8); bot.go(7, -3); bot.go(15, -3, { tol: 0.6 }); bot.go(16.2, 0, { tol: 0.6 });
    expect(g.count('fragment')).toBe(10);
    bot.go(20, -2, { tol: 0.5 }); bot.go(20.4, 0.2, { tol: 0.6 }); bot.go(22, 0, { tol: 1.3, timeout: 4 }); bot.settle();
    expect(g.bones.has('sword')).toBe(true);
    bot.go(21.4, 2.3); bot.go(24, 2, { tol: 0.5 }); bot.go(24.2, 0.4, { tol: 0.4 });
    bot.press('attack', { mx: 1 }); bot.idle(0.5);
    bot.go(28.4, 0, { tol: 1.0 }); bot.go(32.4, 0, { tol: 1 });
    expect(g.count('fragment')).toBe(12);
    bot.go(36, -5.5, { tol: 0.6 }); bot.go(40, 3, { tol: 0.6 }); bot.go(46, -5, { tol: 0.6 });
    expect(g.count('fragment')).toBe(15);
    // crates on the road: poke them open
    bot.go(38, 9, { timeout: 16 }); bot.go(38.6, 14.8, { timeout: 20 }); bot.go(39.2, 16.3, { tol: 0.4, timeout: 20 });
    bot.press('attack', { mx: 1 }); bot.idle(0.6);
    expect(g.broken.has('crate_road1')).toBe(true);
    bot.go(40.4, 16.3, { tol: 0.7, timeout: 6 });
    bot.go(39.2, 17.6, { tol: 0.4, timeout: 8 });
    bot.press('attack', { mx: 1 }); bot.idle(0.6);
    expect(g.broken.has('crate_road2')).toBe(true);
    bot.go(40.4, 17.6, { tol: 0.8, timeout: 6 }); bot.settle();
    expect(g.lore.has('lore_lunchbox')).toBe(true);
    expect(g.count('fragment')).toBe(16);
  });

  it('Francis, then the scenic line with every pickup on it', () => {
    bot.go(38, 20.4, { tol: 1.2, timeout: 25 }); bot.go(38, 25.4, { timeout: 6 }); bot.settle();
    bot.fightFrancis();
    expect(g.bones.has('legs')).toBe(true);
    bot.idle(0.5);
    bot.go(38, 21.5, { timeout: 12 }); bot.go(38, 8); bot.go(50, 0.4, { timeout: 14 }); bot.go(55.5, 0, { timeout: 8 }); bot.go(57.4, 0, { tol: 0.7 });
    bot.press('interact'); bot.ride('right');
    expect(has('funny_rail')).toBe(true);
    expect(g.count('fragment')).toBe(19);
  });

  it('works: the pen puzzle with the block (pre-wing solution), corridor pickups', () => {
    bot.idle(0.2);
    bot.go(12, -52, { tol: 0.6 }); bot.go(9, -50, { tol: 0.6 });
    expect(g.count('fragment')).toBe(21);
    expect(g.gateAmt.gate_pen).toBe(0);
    bot.go(9.5, -44, { timeout: 12 });
    bot.push('block_pen', 'x', 1, x => x > 15.2);
    bot.idle(0.6);
    expect(g.gateAmt.gate_pen).toBeGreaterThan(0.9);
    bot.go(17.5, -37.8, { timeout: 8 }); bot.go(18.6, -39.3, { tol: 0.4 }); bot.go(22.2, -40.5, { tol: 0.6 }); bot.go(24.5, -39, { tol: 0.7 }); bot.settle();
    bot.go(26, -37.8, { tol: 0.6 });
    expect(g.lore.has('lore_guide')).toBe(true);
    expect(g.count('fragment')).toBe(23);
    bot.go(22, -39.3); bot.go(18.4, -39.3, { tol: 0.4 }); bot.go(17.4, -37.9); bot.go(12, -46, { timeout: 10 });
    worksToDeck();
    expect(g.count('fragment')).toBe(24);
    bot.go(-8, -50, { tol: 1.2 });
    bot.go(-9, -42, { tol: 0.6 }); bot.go(-12, -45, { tol: 0.6 });
    expect(g.count('fragment')).toBe(26);
    bot.go(-6.4, -52); bot.go(-8, -54.3, { tol: 0.6 }); bot.press('interact');
    expect(g.flags.has('lever_tower')).toBe(true);
    deckToBelfry();
  });

  it('the bat, then back for the wing revisit: glide from the overlook to the north ledge', () => {
    bot.go(-30, -56, { timeout: 6 }); bot.settle();
    bot.fightBat();
    expect(g.bones.has('wing')).toBe(true);
    bot.idle(0.6);
    bot.go(-30, -57.5, { timeout: 10 }); bot.go(-31, -61.6); bot.go(-23, -61.5, { timeout: 8 }); bot.go(-13.2, -61.5, { timeout: 8 });
    crusher('crusher_2', -10.1); crusher('crusher_1', -6); bot.go(-6, -56); bot.go(-7.5, -44, { timeout: 8 });
    bot.go(-3, -41, { timeout: 6 }); bot.go(0, -37.3, { tol: 0.4, timeout: 6 });
    expect(has('funny_ledge')).toBe(false);
    bot.fly(0, -19.6, { tol: 1.0, timeout: 14 });
    expect(g.player.pos.y).toBeGreaterThan(7.2);
    bot.go(-2.2, -19.5, { tol: 0.5 }); bot.go(2.2, -19.5, { tol: 0.5 }); bot.go(0, -19.5, { tol: 0.5 });
    expect(has('funny_ledge')).toBe(true);
    expect(g.count('funny')).toBe(3);
    expect(g.count('fragment')).toBe(28);
  });

  it('two Funny Bones open the cellar: the Spare Spare Rib raises maximum health', () => {
    bot.go(0, -15.5, { timeout: 6 }); bot.idle(0.8);
    bot.go(4, -13, { timeout: 6 }); bot.go(5, -3, { timeout: 8 }); bot.go(15, 0, { timeout: 12 }); bot.go(28.4, 0, { timeout: 12 }); bot.go(32.4, 0, { tol: 1 });
    expect(g.flags.has('cellar_open')).toBe(false);
    bot.go(32.1, -6.4, { timeout: 8 }); bot.settle(); bot.idle(0.8);
    expect(g.flags.has('cellar_open')).toBe(true);
    expect(g.player.maxHealth).toBe(4);
    bot.go(32, -12, { tol: 0.8, timeout: 8 });
    expect(has('upgrade_rib')).toBe(true);
    expect(g.player.maxHealth).toBe(5);
    bot.go(32.1, -7);
  });

  it('express line to Belfry Works, terraces and the updraft perch', () => {
    bot.go(44, 1, { timeout: 10 }); bot.go(50, 0.4, { timeout: 10 }); bot.go(55.5, 0, { timeout: 8 }); bot.go(57.4, 0, { tol: 0.7 });
    bot.press('interact'); bot.settle(5);
    expect(g.mode).toBe('rail');
    bot.ride('left');
    expect(g.flags.has('rode:seg_direct')).toBe(true);
    expect(g.count('fragment')).toBe(31);
    bot.idle(0.2);
    worksToDeck(); bot.go(-8, -50, { tol: 1.2 }); deckToBelfry();
    bot.go(-30, -57); bot.go(-33, -46, { timeout: 8 }); bot.go(-37.6, -40.4, { timeout: 8 });
    bot.go(-38.6, -38.8, { tol: 0.4 }); bot.fly(-43.2, -37.2, { tol: 1.0 }); bot.go(-43, -37.2, { tol: 0.6 });
    expect(g.count('fragment')).toBe(32);
    bot.go(-43.6, -36.4, { tol: 0.4 }); bot.fly(-49, -22, { tol: 1.0 }); bot.go(-49, -22, { tol: 1.0 });
    // ride the updraft to the perch
    bot.go(-50.4, -20.6, { tol: 0.3 });
    bot.press('jump');
    let n = 0;
    while (g.player.pos.y < 24.6 && n++ < 600) { const i = emptyInput(); i.jumpHeld = true; i.mx = (-50.4 - g.player.pos.x) * 2; i.mz = (-20.6 - g.player.pos.z) * 2; bot.step(i); }
    expect(g.player.pos.y).toBeGreaterThan(24.5);
    n = 0;
    while (!g.player.grounded && n++ < 600) { const i = emptyInput(); const dx = -55.6 - g.player.pos.x, dz = -24 - g.player.pos.z, d = Math.hypot(dx, dz) || 1; i.jumpHeld = d > 0.8; i.mx = dx / d; i.mz = dz / d; bot.step(i); }
    expect(g.player.pos.y).toBeGreaterThan(23.2);
    bot.go(-56.2, -24, { tol: 0.4 }); bot.go(-54.9, -24, { tol: 0.4 });
    expect(g.count('fragment')).toBe(34);
    bot.go(-54.4, -22.8, { tol: 0.3 }); bot.fly(-54, -11, { tol: 1.0, timeout: 14 }); bot.go(-54, -11.2, { tol: 1.0 });
    expect(g.checkpointId).toBe('cp_lilith');
  });

  it('Lilith, the shortcut lever, the heart-locked cage in town, and 100% at the world gate', () => {
    bot.go(-56.5, -6, { timeout: 6 }); bot.settle();
    bot.fightLilith();
    expect(g.player.caps.has('heart')).toBe(true);
    bot.idle(0.5);
    bot.go(-64.5, 6.4, { tol: 0.6, timeout: 10 });
    expect(g.count('fragment')).toBe(35);
    // down the east ramp, pull the lever, walk into the arena through the rear gate
    bot.go(-51.5, 0, { timeout: 12 }); bot.go(-36, 0, { timeout: 10 }); bot.go(-22.5, 0.4, { timeout: 10 });
    expect(g.count('fragment')).toBe(36);
    expect(g.gateAmt.gate_west).toBe(0);
    bot.go(-21, 1.2, { tol: 0.6 }); bot.press('interact');
    expect(g.flags.has('lever_west')).toBe(true);
    bot.idle(1);
    bot.go(-16, 0, { timeout: 8 }); bot.go(0, 2, { timeout: 10 }); bot.go(15, 0, { timeout: 10 }); bot.go(32.4, 0, { timeout: 12 });
    bot.go(48, -3, { timeout: 12 }); bot.go(51.2, -5.4, { timeout: 8 });
    expect(g.gateAmt.gate_chest).toBe(0);
    bot.press('ability'); bot.idle(1.5);
    expect(g.flags.has('latch_chest')).toBe(true);
    bot.go(53, -7, { tol: 0.7, timeout: 6 }); bot.idle(0.5);
    expect(g.count('fragment')).toBe(39);
    // back through the arena, up the ramp, through the heart gate
    bot.go(48, -3); bot.go(32.4, 0, { timeout: 12 }); bot.go(15, 0, { timeout: 12 }); bot.go(-16, 0, { timeout: 16 }); bot.go(-24, 0, { timeout: 8 }); bot.go(-51, 0, { timeout: 20 });
    bot.go(-65.6, 0.4, { timeout: 12 }); bot.press('ability'); bot.idle(1);
    bot.go(-71.4, 1.4, { tol: 1.2, timeout: 10 }); bot.go(-77.9, -1.4, { timeout: 16 }); bot.idle(1.3); bot.press('ability'); bot.idle(2.2);
    expect(g.gateAmt.gate_world).toBeGreaterThan(0.9);
    bot.go(-81.5, 0, { timeout: 8 }); bot.go(-84, 3.2, { tol: 0.6, timeout: 8 });
    bot.go(-86.6, 0, { tol: 1.5, timeout: 8, until: b => b.g.mode === 'complete' || b.g.sliceComplete }); bot.settle();
    const st = g.stats();
    console.log(`[100%] fragments ${st.fragments}/${st.fragmentsTotal}, funny ${st.funny}/${st.funnyTotal}, mementos ${st.memos}/${st.memosTotal}, max health ${g.player.maxHealth}, sim time ${(st.time / 60).toFixed(1)} min, deaths ${bot.deaths}, hits taken ${bot.hurt}`);
    expect(st.fragments).toBe(st.fragmentsTotal);
    expect(st.funny).toBe(3);
    expect(st.memos).toBe(2);
    expect(g.sliceComplete).toBe(true);
    expect(g.pickups.filter(p => !g.collected.has(p.def.id)).map(p => p.def.id)).toEqual([]);
  });
});
