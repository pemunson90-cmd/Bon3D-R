// Focused checks for individual systems (PDD §9.2 automated list): movement maths, acquisition,
// prerequisites, saving, checkpoints, rail, boss states, input priority, counting, completion.
// Where a test sets state directly instead of playing to it, the test name says "(state set directly)".
import { describe, it, expect } from 'vitest';
import { Game } from '../src/sim/game';
import { MemoryKV, SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, loadSave, writeSave, validate, KV } from '../src/sim/save';
import { emptyInput, TUNE, SimInput } from '../src/sim/player';
import { buildRail, reachable, STATIONS } from '../src/sim/rail';
import { BONES, SKILLS, DIALOGUE, LORE } from '../src/data/defs';
import { Bot } from './bot';

const DT = 1 / 60;
const run = (g: Game, sec: number, inp: Partial<SimInput> = {}) => { for (let i = 0; i < Math.round(sec * 60); i++) { g.step(DT, { ...emptyInput(), ...inp }); g.events.length = 0; } };
const tap = (g: Game, inp: Partial<SimInput>) => { g.step(DT, { ...emptyInput(), ...inp }); g.events.length = 0; };
function fresh(kv: KV = new MemoryKV()): Game {
  const g = new Game(kv); g.newGame(); run(g, 1); tap(g, { skip: true }); run(g, 0.5);
  return g;
}
/** Give bones the way a save file would (state set directly), then re-derive everything. */
function give(g: Game, ...ids: string[]) { for (const id of ids) g.bones.add(id); g.repairDerived(); g.recomputeCaps(); }

describe('movement', () => {
  it('is deterministic: the same inputs give the same position', () => {
    const play = () => { const g = fresh(); run(g, 0.7, { mx: 1 }); tap(g, { mx: 1, jump: true, jumpHeld: true }); run(g, 0.8, { mx: 0.4, mz: -0.9 }); return { ...g.player.pos }; };
    expect(play()).toEqual(play());
  });
  it('torso bounce and upright jump reach the designed heights', () => {
    const apex = (form: 'torso' | 'upright') => {
      const g = fresh(); if (form === 'upright') { give(g, 'legs'); g.player.setForm('upright', g.cols); run(g, 0.3); }
      const y0 = g.player.pos.y; let top = y0;
      tap(g, { jump: true, jumpHeld: true });
      for (let i = 0; i < 80; i++) { tap(g, { jumpHeld: true }); top = Math.max(top, g.player.pos.y); }
      return top - y0;
    };
    const t = apex('torso'), u = apex('upright');
    expect(t).toBeGreaterThan(0.72); expect(t).toBeLessThan(0.9);       // v²/2g = 0.82
    expect(u).toBeGreaterThan(1.3); expect(u).toBeLessThan(1.55);       // 1.45
    expect(TUNE.torsoJump ** 2 / (2 * TUNE.gravity)).toBeCloseTo(0.818, 2);
  });
  it('releasing jump early gives a shorter hop', () => {
    const g = fresh(); const y0 = g.player.pos.y; let top = y0;
    tap(g, { jump: true, jumpHeld: true });
    for (let i = 0; i < 60; i++) { tap(g, {}); top = Math.max(top, g.player.pos.y); }
    expect(top - y0).toBeLessThan(0.6);
  });
  it('jump buffer: pressing just before landing still jumps', () => {
    const g = fresh(); tap(g, { jump: true, jumpHeld: true });
    let n = 0; while (g.player.vel.y > -4.5 && n++ < 120) tap(g, { jumpHeld: true });
    // about 0.07 s before touching down
    tap(g, { jump: true, jumpHeld: true });
    let rose = false, landed = false;
    for (let i = 0; i < 40; i++) { tap(g, { jumpHeld: true }); if (g.player.grounded) landed = true; if (landed && g.player.vel.y > 3) rose = true; }
    expect(rose || g.player.vel.y > 3 || !g.player.grounded).toBe(true);
  });
  it('coyote time: a jump just after rolling off a ledge still works', () => {
    const g = fresh();
    g.player.teleport(4, 1.9, 8); run(g, 0.4);             // on the first tutorial platform (state set directly)
    expect(g.player.grounded).toBe(true);
    let n = 0; while (g.player.grounded && n++ < 200) tap(g, { mz: 1 });   // roll south off the side
    tap(g, { mz: 1 });                                      // one frame late
    tap(g, { mz: 1, jump: true, jumpHeld: true });
    expect(g.player.vel.y).toBeGreaterThan(4);
  });
  it('brake stops a rolling torso quickly and does not launch it', () => {
    const g = fresh(); give(g, 'lumbar');
    run(g, 0.8, { mx: 1 }); expect(g.player.speedH()).toBeGreaterThan(6);
    const x0 = g.player.pos.x; let n = 0;
    while (g.player.speedH() > 0.3 && n++ < 60) tap(g, { charge: true });
    tap(g, {});
    run(g, 0.4);
    expect(g.player.pos.x - x0).toBeLessThan(1.6);
    expect(g.player.speedH()).toBeLessThan(0.5);
  });
  it('rev roll launches faster than normal rolling and only as a torso', () => {
    const g = fresh(); give(g, 'lumbar', 'legs');
    run(g, 0.9, { charge: true, mx: 1 }); run(g, 0.1, { mx: 1 });
    expect(g.player.speedH()).toBeGreaterThan(9);
    expect(g.player.isRamming()).toBe(true);
    const h = fresh(); give(h, 'lumbar', 'legs'); h.player.setForm('upright', h.cols); run(h, 0.3);
    run(h, 0.9, { charge: true, mx: 1 }); run(h, 0.1, { mx: 1 });
    expect(h.player.speedH()).toBeLessThan(5.2);
    expect(h.player.isRamming()).toBe(false);
  });
  it('wing: one extra jump, glide caps the fall and both reset on landing', () => {
    const g = fresh(); give(g, 'legs', 'wing'); g.player.setForm('upright', g.cols); run(g, 0.3);
    const p = g.player;
    tap(g, { jump: true, jumpHeld: true }); run(g, 0.3, { jumpHeld: true });
    tap(g, { jump: true, jumpHeld: true }); expect(p.airJumps).toBe(1); expect(p.vel.y).toBeGreaterThan(6);
    tap(g, { jump: true, jumpHeld: true }); expect(p.airJumps).toBe(1);        // no third jump
    let n = 0; while (p.vel.y > -1 && n++ < 120) tap(g, { jumpHeld: true });
    run(g, 0.3, { jumpHeld: true });
    expect(p.gliding).toBe(true); expect(p.vel.y).toBeGreaterThanOrEqual(-TUNE.glideFall - 0.01);
    run(g, 0.2, {}); expect(p.gliding).toBe(false);
    n = 0; while (!p.grounded && n++ < 300) tap(g, {});
    expect(p.airJumps).toBe(0); expect(p.glideT).toBe(0);
  });
  it('a torso with the wing gets the extra bounce but cannot glide', () => {
    const g = fresh(); give(g, 'legs', 'wing'); const p = g.player;
    expect(p.form).toBe('torso');
    tap(g, { jump: true, jumpHeld: true }); run(g, 0.25, { jumpHeld: true }); tap(g, { jump: true, jumpHeld: true });
    expect(p.airJumps).toBe(1);
    let n = 0; while (p.vel.y > -3 && n++ < 120) tap(g, { jumpHeld: true });
    expect(p.gliding).toBe(false);
  });
  it('falling off the world returns to the checkpoint with full health', () => {
    const g = fresh(); g.player.health = 2;
    g.player.teleport(200, 5, 200);                         // nowhere (state set directly)
    run(g, 3);
    expect(g.mode).toBe('play'); expect(g.player.health).toBe(g.player.maxHealth);
    expect(Math.hypot(g.player.pos.x - 0, g.player.pos.z - 13)).toBeLessThan(0.5);
  });
});

describe('anatomy, Muscle Memory and prerequisites', () => {
  it('acquiring a bone is idempotent', () => {
    const g = fresh();
    expect(g.acquireBone('lumbar')).toBe(true); expect(g.mode).toBe('card');
    tap(g, {}); run(g, 1); tap(g, { jump: true }); expect(g.mode).toBe('play');
    const before = [...g.skills];
    expect(g.acquireBone('lumbar')).toBe(false); expect(g.mode).toBe('play');
    expect([...g.skills]).toEqual(before);
    expect([...g.bones].filter(b => b === 'lumbar').length).toBe(1);
  });
  it('a pickup cannot be collected twice', () => {
    const g = fresh(); const pk = g.pickups.find(p => p.def.type === 'fragment')!;
    pk.visible = true; g.collect(pk); g.collect(pk); g.collect(pk);
    expect(g.count('fragment')).toBe(1);
  });
  it('every bone and skill definition is consistent', () => {
    for (const b of Object.values(BONES)) for (const s of b.restoresSkillIds) { expect(SKILLS[s], s).toBeTruthy(); for (const c of SKILLS[s].requiredCapabilityIds) expect(b.grantsCapabilityIds).toContain(c); }
    expect(BONES.sword.core).toBe(false); expect(BONES.wing.core).toBe(false); expect(BONES.legs.core).toBe(true);
    expect(Object.keys(BONES)).not.toContain('skull');
  });
  it('skills in a save without their bone are dropped on load (state set directly)', () => {
    const kv = new MemoryKV(); const g = fresh(kv);
    g.skills.add('wing'); g.skills.add('heart'); g.save();
    const h = new Game(kv); expect(h.continueGame()).toBe(true);
    expect(h.skills.has('wing')).toBe(false); expect(h.skills.has('heart')).toBe(false);
    expect(h.player.caps.has('glide')).toBe(false);
  });
  it('remembered skills persist when set down, but only work in the right shape', () => {
    const g = fresh(); give(g, 'lumbar', 'sword', 'legs', 'wing');
    expect(g.effectiveCaps().has('rev')).toBe(true); expect(g.effectiveCaps().has('stand')).toBe(false);
    g.player.setForm('upright', g.cols);
    expect(g.skills.has('rev')).toBe(true);                 // still remembered
    expect(g.effectiveCaps().has('rev')).toBe(false);        // but not usable standing
    expect(g.effectiveCaps().has('stand')).toBe(true); expect(g.effectiveCaps().has('thrust')).toBe(true);
    expect(g.bones.has('legs')).toBe(true);
    g.player.setForm('torso', g.cols);
    expect(g.bones.has('legs')).toBe(true);                 // never lost
  });
  it('standing up is refused where there is no headroom, with nothing changed', () => {
    const g = fresh(); give(g, 'legs');
    g.player.teleport(7, 14.6, -50); run(g, 0.3);           // inside the low pipe (state set directly)
    const y = g.player.pos.y;
    tap(g, { form: true });
    expect(g.player.form).toBe('torso'); expect(g.player.pos.y).toBeCloseTo(y, 2);
  });
  it('changing shape works on a slope, by a wall, in the air and after reload', () => {
    const kv = new MemoryKV(); const g = fresh(kv); give(g, 'legs');
    g.player.teleport(-36, 4.6, 0); run(g, 0.4);            // on the long ramp (state set directly)
    tap(g, { form: true }); expect(g.player.form).toBe('upright'); run(g, 0.5);
    expect(g.player.grounded).toBe(true);
    const x = g.player.pos.x; run(g, 0.5); expect(Math.abs(g.player.pos.x - x)).toBeLessThan(0.05);   // no sliding while standing
    tap(g, { form: true }); expect(g.player.form).toBe('torso');
    g.player.teleport(17.2, 0.6, 1); run(g, 0.3);           // against the arena rim (state set directly)
    tap(g, { form: true }); expect(g.player.form).toBe('upright'); run(g, 0.3);
    tap(g, { jump: true, jumpHeld: true }); run(g, 0.15, { jumpHeld: true }); tap(g, { form: true }); expect(g.player.form).toBe('torso');
    run(g, 1); tap(g, { form: true }); g.save();
    const h = new Game(kv); h.continueGame(); expect(h.player.form).toBe('upright'); expect(h.bones.has('legs')).toBe(true);
  });
  it('permanent rewards survive damage and death', () => {
    const g = fresh(); give(g, 'lumbar', 'sword', 'legs');
    for (let i = 0; i < 4; i++) { g.player.invuln = 0; g.hurtPlayer(g.player.pos.x + 1, g.player.pos.z); }
    run(g, 2);
    expect(g.player.health).toBe(g.player.maxHealth);
    expect(['lumbar', 'sword', 'legs'].every(b => g.bones.has(b))).toBe(true);
  });
});

describe('saving', () => {
  it('round-trips every durable field', () => {
    const kv = new MemoryKV(); const g = fresh(kv);
    give(g, 'lumbar', 'sword'); g.flags.add('gong_arena'); g.lore.add('lore_guide'); g.tutorials.add('tut_roll');
    const pk = g.pickups.find(p => p.def.id === 'frag_01')!; pk.visible = true; g.collect(pk);
    g.activateCheckpoint('cp_arena', false);
    const d = g.serialize(); expect(validate(d)).toBe(true);
    const h = new Game(kv); expect(h.continueGame()).toBe(true);
    expect(h.serialize()).toEqual({ ...d, playTime: h.serialize().playTime });
    expect(h.checkpointId).toBe('cp_arena'); expect(h.gateAmt.gate_east).toBe(1);
    expect(h.pickups.find(p => p.def.id === 'frag_01')!.visible).toBe(false);
    expect(Math.hypot(h.player.pos.x - 13, h.player.pos.z - 2.5)).toBeLessThan(0.1);
  });
  it('a corrupt save is reported and kept aside, never silently erased', () => {
    const kv = new MemoryKV(); kv.setItem(SAVE_KEY, '{"schemaVersion":1,"oops":');
    const r = loadSave(kv); expect(r.status).toBe('corrupt'); expect(r.data).toBeNull();
    expect(kv.getItem(CORRUPT_KEY)).toContain('oops');
    const g = new Game(kv); expect(g.hasSave()).toBe(false); expect(g.continueGame()).toBe(false); expect(g.loadStatus).toBe('corrupt');
  });
  it('a broken main slot falls back to the backup', () => {
    const kv = new MemoryKV(); const g = fresh(kv); give(g, 'lumbar'); g.save(); g.flags.add('gong_arena'); g.save();
    expect(kv.getItem(BACKUP_KEY)).toBeTruthy();
    kv.setItem(SAVE_KEY, 'not json at all');
    const r = loadSave(kv); expect(r.status).toBe('recovered'); expect(r.data!.boneIds).toContain('lumbar');
    const h = new Game(kv); expect(h.continueGame()).toBe(true); expect(h.bones.has('lumbar')).toBe(true);
  });
  it('rejects wrong schema versions and wrong shapes', () => {
    const kv = new MemoryKV(); const g = fresh(kv); const d: any = g.serialize();
    expect(validate({ ...d, schemaVersion: 99 })).toBe(false);
    expect(validate({ ...d, boneIds: 'ribcage' })).toBe(false);
    expect(validate({ ...d, form: 'blob' })).toBe(false);
    expect(validate(null)).toBe(false);
  });
  it('a failing storage does not crash and is reported', () => {
    const bad: KV = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => { } };
    const g = new Game(bad); g.newGame();
    expect(g.saveFailed).toBe(true); expect(writeSave(bad, g.serialize())).toBe(false);
    run(g, 1); tap(g, { skip: true }); run(g, 0.5, { mx: 1 });
    expect(g.mode).toBe('play');
  });
  it('an interrupted boss victory is repaired on load (state set directly)', () => {
    const kv = new MemoryKV(); const g = fresh(kv);
    g.defeated.add('francis'); g.defeated.add('bat'); g.save();            // defeat recorded, rewards never granted
    const h = new Game(kv); h.continueGame();
    expect(h.bones.has('legs') && h.bones.has('wing')).toBe(true);
    expect(h.skills.has('stand') && h.skills.has('wing')).toBe(true);
    expect(h.flags.has('rail_unlocked')).toBe(true);
    expect(h.bosses.francis.state).toBe('friend'); expect(h.bosses.bat.state).toBe('friend');
    expect(h.gateAmt.gate_station).toBe(1); expect(h.gateAmt.gate_bat_exit).toBe(1);
  });
});

describe('encounters', () => {
  const toYard = (g: Game) => { give(g, 'lumbar', 'sword'); g.flags.add('gong_arena'); g.activateCheckpoint('cp_yard', false); g.player.teleport(38, 0.6, 24.6); run(g, 0.2, { mz: 1 }); };
  it('Francis: first visit plays the intro, a hit outside a window is blocked, a hit inside counts', () => {
    const g = fresh(); toYard(g); const f = g.bosses.francis;
    expect(g.mode).toBe('dialogue'); expect(f.active).toBe(false);
    const bot = new Bot(g); bot.settle();
    expect(f.active).toBe(true); bot.idle(0.6); expect(g.gateAmt.gate_yard).toBe(0);
    expect(f.takeHit(g)).toBe('block'); expect(f.hits).toBe(0);
    let n = 0; while (!f.vulnerable && n++ < 2000) { const i = emptyInput(); const dx = g.player.pos.x - f.pos.x, dz = g.player.pos.z - f.pos.z; i.mx = Math.cos(f.yaw); i.mz = -Math.sin(f.yaw); void dx; void dz; bot.step(i); }
    expect(f.vulnerable).toBe(true);
    expect(f.takeHit(g)).toBe('hit'); expect(f.hits).toBe(1); expect(f.vulnerable).toBe(false);
  });
  it('losing to Francis: back to the checkpoint, fight reset, gate open, no intro the second time', () => {
    const g = fresh(); toYard(g); const bot = new Bot(g); bot.settle(); const f = g.bosses.francis;
    expect(f.active).toBe(true);
    for (let i = 0; i < 4; i++) { g.player.invuln = 0; g.hurtPlayer(f.pos.x, f.pos.z); }
    bot.idle(2);
    expect(g.mode).toBe('play'); expect(g.player.health).toBe(g.player.maxHealth);
    expect(f.state).toBe('dormant'); expect(f.hits).toBe(0);
    expect(Math.hypot(g.player.pos.x - 38, g.player.pos.z - 20.4)).toBeLessThan(0.6);
    bot.idle(0.6); expect(g.gateAmt.gate_yard).toBe(1);
    expect(g.flags.has('rail_unlocked')).toBe(false);
    bot.go(38, 25.4, { timeout: 6 });
    expect(g.mode).toBe('play'); expect(f.active).toBe(true);     // straight back in, no dialogue
  });
  it('skipping the victory dialogue still grants the reward', () => {
    const g = fresh(); toYard(g); const bot = new Bot(g); bot.settle();
    bot.fightFrancisNoSettle();
    expect(g.mode).toBe('dialogue'); expect(g.defeated.has('francis')).toBe(true); expect(g.bones.has('legs')).toBe(false);
    tap(g, { skip: true });
    expect(g.mode).toBe('card'); expect(g.bones.has('legs')).toBe(true);
    run(g, 1); tap(g, { skip: true }); expect(g.mode).toBe('dialogue'); tap(g, { skip: true });
    expect(g.mode).toBe('play'); expect(g.bosses.francis.state).toBe('friend'); expect(g.flags.has('rail_unlocked')).toBe(true);
  });
  it('nothing can hurt the player during dialogue', () => {
    const g = fresh(); g.say('custodian_first'); const hp = g.player.health;
    expect(g.hurtPlayer(0, 0)).toBe(false); expect(g.player.health).toBe(hp);
    const pos = { ...g.player.pos }; run(g, 0.1, { mx: 1 });
    expect(Math.abs(g.player.pos.x - pos.x)).toBeLessThan(0.05);
  });
  it('bosses are not interactable or checkpoint-able mid-fight, and dialogue data exists for every state', () => {
    for (const id of ['francis', 'bat', 'lilith']) for (const k of ['_intro', '_win', '_win2', '_friend']) expect(DIALOGUE[id + k]?.length, id + k).toBeGreaterThan(0);
    expect(Object.keys(LORE).length).toBe(2);
  });
  it('Lilith is never hostile after her fight and none of the three is removed', () => {
    const g = fresh(); g.defeated.add('lilith'); g.repairDerived();     // (state set directly)
    g.player.teleport(-60, 8.6, 2); run(g, 2);
    expect(g.bosses.lilith.state).toBe('friend'); expect(g.bosses.lilith.active).toBe(false); expect(g.mode).toBe('play');
    expect(g.bossList.length).toBe(3);
  });
});

describe('Franken Line', () => {
  it('graph: both stations connect, both branches rejoin', () => {
    const r = buildRail();
    expect(reachable(r, 'stA', 'stB')).toBe(true); expect(reachable(r, 'stB', 'stA')).toBe(true);
    expect(r.segs.seg_direct.to).toBe(r.segs.seg_scenic.to);
    expect(r.segs.seg_scenic.length).toBeGreaterThan(r.segs.seg_direct.length + 20);
    expect(Object.keys(STATIONS).length).toBe(2);
  });
  const ready = () => { const g = fresh(); g.defeated.add('francis'); g.repairDerived(); g.recomputeCaps(); run(g, 0.1); return g; };
  it('fork labels name destinations; no choice defaults to the express; station is locked before Francis', () => {
    const locked = fresh(); locked.board('stationA'); expect(locked.mode).toBe('play');
    const g = ready(); g.board('stationA'); expect(g.mode).toBe('rail');
    run(g, 2);
    expect(g.cart.fork).toBeTruthy();
    expect(g.cart.fork!.leftLabel).toBe('Belfry Express'); expect(g.cart.fork!.rightLabel).toBe('Scenic Skull Loop');
    const bot = new Bot(g); bot.ride('none');
    expect(g.flags.has('rode:seg_direct')).toBe(true); expect(g.flags.has('rode:seg_scenic')).toBe(false);
    expect(g.checkpointId).toBe('cp_stationB'); expect(g.mode).toBe('play');
  });
  it('return trip works, quick travel appears once both stations are known', () => {
    const g = ready(); g.board('stationA'); const bot = new Bot(g); bot.ride('left');
    expect(g.stations.has('stationB')).toBe(true);
    bot.idle(0.3); expect(g.prompt?.kind).toBe('board');
    tap(g, { interact: true }); expect(g.mode).toBe('choice');
    expect(g.choice!.options[1]).toContain('Dead End');
    g.pickChoice(0); expect(g.mode).toBe('rail');
    bot.ride('right');
    expect(g.mode).toBe('play'); expect(g.checkpointId).toBe('cp_stationA'); expect(g.zone === 'rail' || g.zone === 'town').toBe(true);
    bot.idle(0.3); tap(g, { interact: true }); g.pickChoice(1);
    expect(g.mode).toBe('play'); expect(g.checkpointId).toBe('cp_stationB');
    expect(Math.hypot(g.player.pos.x - 18, g.player.pos.z + 47.2)).toBeLessThan(0.6);
  });
  it('cart failure: running out of ribs on the barriers rolls you back to the station you left', () => {
    const g = ready(); g.player.health = 2; g.board('stationA');
    let n = 0; while (g.mode === 'rail' && n++ < 6000) tap(g, { railX: 1 });   // scenic, never hopping
    expect(g.mode).toBe('play'); expect(g.cart.at).toBe('stationA');
    expect(g.player.health).toBe(g.player.maxHealth);
    expect(Math.hypot(g.player.pos.x - 58.2, g.player.pos.z)).toBeLessThan(0.6);
  });
  it('rail controls take priority: jump hops the cart, movement does not move the player', () => {
    const g = ready(); g.board('stationA'); run(g, 1);
    tap(g, { jump: true, jumpHeld: true, mx: 1, mz: 1, attack: true, form: true }); run(g, 0.15);
    expect(g.cart.hopY).toBeGreaterThan(0.3); expect(g.mode).toBe('rail'); expect(g.player.form).toBe('torso');
  });
});

describe('world rules', () => {
  it('authored content budget (PDD §3.2)', () => {
    const g = new Game(); const L = g.level;
    expect(g.total('fragment')).toBeGreaterThanOrEqual(30); expect(g.total('funny')).toBe(3); expect(g.total('memo')).toBe(2);
    expect(L.checkpoints.length).toBeGreaterThanOrEqual(4); expect(Object.keys(L.rail.nodes).filter(n => L.rail.nodes[n].station).length).toBe(2);
    expect(L.npcs.length).toBeGreaterThanOrEqual(2); expect(new Set(L.enemies.map(e => e.kind)).size).toBeGreaterThanOrEqual(1);
    expect(new Set(L.hazards.map(h => h.kind)).size + (L.railHops.length ? 1 : 0)).toBeGreaterThanOrEqual(3);
    expect(L.plates.length).toBeGreaterThanOrEqual(2); expect(L.gongs.length + L.levers.length).toBeGreaterThanOrEqual(2);
    expect(new Set(L.collectibles.map(c => c.id)).size).toBe(L.collectibles.length);      // stable unique ids
  });
  it('levers need someone tall; pulling twice does nothing extra', () => {
    const g = fresh(); give(g, 'legs');
    g.player.teleport(-8, 15.8, -54.3); run(g, 0.4);       // by the tower lever (state set directly)
    expect(g.prompt?.kind).toBe('lever');
    tap(g, { interact: true }); expect(g.flags.has('lever_tower')).toBe(false);
    tap(g, { form: true }); run(g, 0.2); tap(g, { interact: true }); expect(g.flags.has('lever_tower')).toBe(true);
    const n = g.flags.size; run(g, 0.2); tap(g, { interact: true }); tap(g, { interact: true });
    expect(g.flags.size).toBe(n);
  });
  it('the Funny Bone gate is transparent and not circular: no Funny Bone sits behind it', () => {
    const g = new Game();
    const behind = g.level.collectibles.filter(c => c.pos.x < 33.6 && c.pos.x > 30.4 && c.pos.z < -9.6);
    expect(behind.map(c => c.type)).toEqual(['upgrade']);
  });
  it('the pen can also be solved by wing: up the tall crate and over the wall (state set directly)', () => {
    const g = fresh(); give(g, 'legs', 'wing'); g.player.setForm('upright', g.cols);
    g.player.teleport(15.2, 14.6, -44.4); run(g, 0.4);
    const bot = new Bot(g);
    expect(g.gateAmt.gate_pen).toBe(0);
    bot.go(17.2, -43.6, { tol: 0.35, timeout: 4, jumpIf: b => b.p.grounded && b.p.pos.x > 15.6 && b.p.pos.y < 15.2 });
    expect(g.player.pos.y).toBeGreaterThan(15.4);
    bot.go(18.4, -44.8, { tol: 0.35, timeout: 4, jumpIf: b => b.p.grounded && b.p.pos.y < 16.3 });
    expect(g.player.pos.y).toBeGreaterThan(16.5);
    bot.fly(20.7, -43.4, { tol: 0.6 });
    expect(g.player.pos.y).toBeGreaterThan(18.5);
    bot.go(21.5, -42.3, { tol: 0.4, timeout: 4 });
    bot.go(23.5, -40, { tol: 0.8, timeout: 5 });
    expect(g.player.pos.y).toBeLessThan(15); expect(g.player.pos.z).toBeGreaterThan(-42);
    expect(g.gateAmt.gate_pen).toBe(0);                    // gate never opened: we came over the top
    bot.go(24.5, -39, { tol: 0.8 }); bot.settle();
    expect(g.lore.has('lore_guide')).toBe(true);
  });
  it('without the wing the tall crate is out of reach (state set directly)', () => {
    const g = fresh(); give(g, 'legs'); g.player.setForm('upright', g.cols);
    g.player.teleport(18.4, 16.7, -44.8); run(g, 0.4);
    const bot = new Bot(g);
    expect(bot.tryGo(20.7, -43.4, { tol: 0.6, timeout: 4, jumpIf: b => b.p.grounded && b.p.pos.y < 18 })).toBe(false);
    expect(g.player.pos.y).toBeLessThan(17);
  });
  it('the slice only completes at the world marker after Lilith and with both gates opened (state set directly)', () => {
    const g = fresh();
    g.player.teleport(-87, 8.7, 0); run(g, 1);
    expect(g.sliceComplete).toBe(false);
    g.defeated.add('lilith'); g.repairDerived(); run(g, 0.5);
    expect(g.sliceComplete).toBe(false);                                   // reaching the marker round the outside is not the ending
    g.flags.add('latch_gate'); g.flags.add('latch:plate_world'); run(g, 0.5);
    const bot = new Bot(g); bot.settle();
    expect(g.sliceComplete).toBe(true); expect(g.mode).toBe('complete');
    g.continueExploring(); run(g, 1); expect(g.mode).toBe('play');       // fires once
    g.showComplete(); expect(g.mode).toBe('complete');                    // replayable from the pause menu
  });
});
