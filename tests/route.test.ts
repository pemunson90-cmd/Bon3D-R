// End-to-end: a scripted player completes the whole opening act using only ordinary inputs,
// with save/reload in the middle (fresh run + resumed run, PDD §9.2 A16).
import { describe, it, expect, afterAll } from 'vitest';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { emptyInput } from '../src/sim/player';
import { Bot } from './bot';
import { Tape } from './recorder';

const kv = new MemoryKV();
let g = new Game(kv);
let bot = new Bot(g);
const tape = new Tape('route'); tape.attach(g, 'new');   // only records when BON_TAPE is set
afterAll(() => tape.save(g));

/** Wait beside a steam jet until it has just finished, then cross it. */
function crossSteam(b: Bot, id: string, toX: number, z: number) {
  let n = 0;
  b.brake();
  while ((b.g.hazardHot[id] || b.g.steamWarn(id) < 1.2) && n++ < 600) b.step();
  b.go(toX, z, { timeout: 5, tol: 0.35 });
  b.brake();
}
function crossCrusher(b: Bot, id: string, toX: number, z: number) {
  b.brake();
  let prev = b.g.crusherOff[id];
  for (let n = 0; n < 600; n++) {
    b.step();
    const offset = b.g.crusherOff[id];
    // Take the full opening as the crusher withdraws from the crossing line.
    if (prev >= -0.9 && offset < -0.9) {
      b.go(toX, z, { timeout: 5, tol: 0.3 });
      return;
    }
    prev = offset;
  }
  throw new Error(`No opening at ${id}; bot at ${b.where()}`);
}

describe('full route', () => {
  it('opening: torso spawns at the ruined arena, no skull, rolling works', () => {
    g.newGame();
    expect(g.mode).toBe('cutscene');
    bot.settle();
    bot.idle(0.5);
    expect(g.mode).toBe('play');
    expect(g.player.form).toBe('torso');
    expect([...g.bones].sort()).toEqual(['pelvis', 'ribcage']);
    expect(g.zone).toBe('arena');
  });

  it('tutorial: ramp, bounce the gap, recover the first bone (Muscle Memory: Rev Roll)', () => {
    bot.go(-3.4, 8.2);
    bot.go(1.6, 8, { timeout: 6 });
    // roll along the first platform and bounce across the 2 m gap
    bot.go(9.3, 8.2, { tol: 0.9, timeout: 8, jumpIf: b => b.p.pos.x > 5.45 && b.p.pos.x < 6.4 && b.p.grounded });
    bot.settle();
    expect(g.bones.has('lumbar')).toBe(true);
    expect(g.skills.has('rev')).toBe(true);
    expect(g.player.caps.has('charge')).toBe(true);
  });

  it('rev roll smashes the rubble and rings the bell; east gate opens', () => {
    bot.go(8.8, 7); bot.go(10, 5.6); bot.go(10, 1.2);
    bot.go(13, 2.5, { tol: 1.2 });           // checkpoint
    expect(g.checkpointId).toBe('cp_arena');
    bot.go(4.5, -8, { timeout: 10 });
    expect(g.flags.has('gong_arena')).toBe(false);
    bot.rev(11, -8, 1.0);
    bot.go(10.6, -8, { tol: 0.9, timeout: 5 });
    expect(g.flags.has('gong_arena')).toBe(true);
    bot.idle(1);
    expect(g.gateAmt.gate_east).toBeGreaterThan(0.9);
  });

  it('sword: hilt-first into the pelvis; brambles need it', () => {
    bot.go(7, -8); bot.go(7, -3); bot.go(15, 0); bot.go(19.6, 0);
    // rolling into the brambles without the sword does nothing
    bot.go(21.2, 2.4); bot.go(24.4, 1.6);
    bot.rev(27, 1.6, 0.5);
    expect(g.broken.has('bramble_2')).toBe(false);
    expect(g.broken.has('bramble_3')).toBe(false);
    expect(g.player.pos.x).toBeLessThan(25.6);
    bot.go(21.2, 2.4); bot.go(20.4, 0.2, { tol: 0.6 });
    bot.go(22, 0, { tol: 1.3, timeout: 4 });
    bot.settle();
    expect(g.bones.has('sword')).toBe(true);
    bot.go(21.4, 2.3); bot.go(24.2, 0.4, { tol: 0.4 });
    bot.press('attack', { mx: 1 });
    bot.idle(0.5);
    expect(g.broken.has('bramble_2')).toBe(true);
    bot.go(28.4, 0, { tol: 1.0 });
    expect(g.checkpointId).toBe('cp_arena');
  });

  it('town to the yard; Francis is beatable as a torso with no later upgrades', () => {
    bot.go(32.4, 0, { tol: 1 });
    expect(g.checkpointId).toBe('cp_town');
    bot.go(38, 9); bot.go(38, 14.5, { timeout: 20 });
    bot.go(38, 20.4, { tol: 1.2, timeout: 25 });
    expect(g.checkpointId).toBe('cp_yard');
    expect(g.gateAmt.gate_station).toBe(0);
    bot.go(38, 25.4, { timeout: 6 });
    bot.settle();
    expect(g.bosses.francis.active).toBe(true);
    expect(g.player.form).toBe('torso');
    expect(g.bones.has('legs')).toBe(false);
    { const t0 = bot.t, h0 = bot.hurt, d0 = bot.deaths; bot.fightFrancis(); console.log(`[route] Francis fight: ${(bot.t - t0).toFixed(1)}s sim time, hits taken ${bot.hurt - h0}, deaths ${bot.deaths - d0}`); }
    expect(g.defeated.has('francis')).toBe(true);
    expect(g.bosses.francis.state).toBe('friend');
    expect(g.bones.has('legs')).toBe(true);
    expect(g.player.form).toBe('upright');
    expect(g.flags.has('rail_unlocked')).toBe(true);
    // he stays in the yard as a friend you can talk to
    const f = g.bosses.francis;
    bot.go(f.pos.x + 1.6, f.pos.z - 1.6, { tol: 0.8, timeout: 10 });
    expect(g.prompt?.label).toContain('Francis');
    bot.press('interact'); expect(g.mode).toBe('dialogue'); bot.settle();
    expect(g.hurtPlayer(f.pos.x, f.pos.z)).toBe(true);        // (sanity: damage still works outside dialogue)
    g.player.health = g.player.maxHealth; tape.note('HP', g.player.maxHealth);
  });

  it('save/reload after Francis keeps rewards and the friend state', () => {
    const g2 = new Game(kv);
    expect(g2.continueGame()).toBe(true);
    expect(g2.defeated.has('francis')).toBe(true);
    expect(g2.bosses.francis.state).toBe('friend');
    expect(g2.bones.has('legs') && g2.bones.has('sword') && g2.bones.has('lumbar')).toBe(true);
    expect(g2.flags.has('rail_unlocked')).toBe(true);
    expect(g2.checkpointId).toBe('cp_yard');
  });

  it('Franken Line: scenic branch with hops and a Funny Bone, arrive at Belfry Works', () => {
    bot.idle(0.5);
    expect(g.gateAmt.gate_yard).toBeGreaterThan(0.9);
    bot.go(38, 21.5, { timeout: 12 }); bot.go(38, 8); bot.go(50, 0.4, { timeout: 14 }); bot.go(55.5, 0, { timeout: 8 }); bot.go(57.4, 0, { tol: 0.7 });
    expect(g.prompt?.kind).toBe('board');
    bot.press('interact');
    expect(g.mode).toBe('rail');
    bot.ride('right');
    expect(g.mode).toBe('play');
    expect(g.flags.has('rode:seg_scenic')).toBe(true);
    expect(g.collected.has('funny_rail')).toBe(true);
    expect(g.stations.has('stationB')).toBe(true);
    expect(g.checkpointId).toBe('cp_stationB');
    bot.idle(0.2);
    expect(g.zone).toBe('works');
  });

  it('works: low pipe needs the torso, the step needs legs, lever opens the tower gate', () => {
    bot.go(12, -50);
    // standing tall, the pipe is a wall
    expect(g.player.form).toBe('upright');
    expect(bot.tryGo(4.5, -50, { timeout: 2.5 })).toBe(false);
    expect(g.player.pos.x).toBeGreaterThan(8.9);
    bot.go(11.4, -50);
    bot.press('form');
    expect(g.player.form).toBe('torso');
    bot.go(7, -50, { timeout: 6, tol: 0.3 });
    // no room to stand up inside the pipe
    bot.press('form');
    expect(g.player.form).toBe('torso');
    bot.go(4.4, -50, { timeout: 6, tol: 0.3 });
    const hpBeforeSteam = g.player.health;
    crossSteam(bot, 'steam_1', 0.8, -50);
    crossSteam(bot, 'steam_2', -3.2, -50);
    expect(g.player.health).toBe(hpBeforeSteam);
    // the step: a torso cannot bounce up it
    expect(bot.tryGo(-6.5, -50, { timeout: 3, jumpIf: b => b.p.pos.x < -4.2 && b.p.grounded })).toBe(false);
    expect(g.player.pos.y).toBeLessThan(15.2);
    bot.go(-3.6, -50);
    bot.press('form');
    expect(g.player.form).toBe('upright');
    bot.go(-7.5, -50, { timeout: 4, jumpIf: b => b.p.pos.x < -4.15 && b.p.grounded && b.p.pos.y < 15 });
    expect(g.player.pos.y).toBeGreaterThan(15.5);
    bot.go(-8, -50, { tol: 1.2 });
    expect(g.checkpointId).toBe('cp_works');
    expect(g.gateAmt.gate_tower).toBe(0);
    bot.go(-6.4, -52); bot.go(-8, -54.3, { tol: 0.6 });
    expect(g.prompt?.kind).toBe('lever');
    bot.press('interact');
    expect(g.flags.has('lever_tower')).toBe(true);
  });

  it('crusher corridor and tower ramps up to the Belfry', () => {
    bot.go(-6, -57); bot.go(-6, -59.9, { tol: 0.35 });
    const hpBeforeCrushers = g.player.health;
    crossCrusher(bot, 'crusher_1', -10.1, -59.9);
    crossCrusher(bot, 'crusher_2', -13.2, -59.9);
    expect(g.player.health).toBe(hpBeforeCrushers);
    bot.go(-14.5, -61.5); bot.go(-23, -61.5, { timeout: 8 }); bot.go(-31.5, -61.8, { timeout: 8, tol: 1.2 });
    expect(g.checkpointId).toBe('cp_bat');
    expect(g.player.pos.y).toBeGreaterThan(20.2);
  });

  it('Nose Fur Alpha 2 is beatable from the ground without the wing', () => {
    expect(g.bones.has('wing')).toBe(false);
    bot.go(-30, -56, { timeout: 6 });
    bot.settle();
    expect(g.bosses.bat.active).toBe(true);
    { const t0 = bot.t, h0 = bot.hurt, d0 = bot.deaths; bot.fightBat(); console.log(`[route] Nose Fur Alpha 2 fight: ${(bot.t - t0).toFixed(1)}s sim time, hits taken ${bot.hurt - h0}, deaths ${bot.deaths - d0}`); }
    expect(g.defeated.has('bat')).toBe(true);
    expect(g.bones.has('wing')).toBe(true);
    expect(g.skills.has('wing')).toBe(true);
    expect(g.bosses.bat.state).toBe('friend');
    const nb = g.bosses.bat;
    bot.go(nb.pos.x - 1.5, nb.pos.z - 1.5, { tol: 0.9, timeout: 10 });
    expect(g.prompt?.label).toContain('Nose Fur Alpha 2');
    bot.press('interact'); expect(g.mode).toBe('dialogue'); bot.settle();
  });

  it('resumed run: reload the save after the bat and carry on from the checkpoint', () => {
    g = new Game(kv); tape.attach(g, 'reload');
    expect(g.continueGame()).toBe(true);
    bot = new Bot(g);
    expect(g.checkpointId).toBe('cp_bat');
    expect(g.defeated.has('bat') && g.defeated.has('francis')).toBe(true);
    expect(g.bones.has('wing') && g.bones.has('legs')).toBe(true);
    expect(g.player.form).toBe('upright');
    expect(g.collected.has('funny_rail')).toBe(true);
    bot.idle(1);
    expect(g.gateAmt.gate_bat_exit).toBeGreaterThan(0.9);
    expect(g.gateAmt.gate_tower).toBeGreaterThan(0.9);
  });

  it('wing school: extra jump up the step, glide across to the perch and the porch', () => {
    bot.go(-30, -57); bot.go(-33, -46, { timeout: 8 }); bot.go(-37.6, -40.4, { timeout: 8 });
    expect(g.checkpointId).toBe('cp_terrace');
    // one jump is not enough for the 2.1 m step...
    expect(bot.tryGo(-42.5, -37.6, { timeout: 2.5, jumpIf: b => b.p.pos.x < -39.6 && b.p.grounded })).toBe(false);
    expect(g.player.pos.y).toBeLessThan(21.9);
    // ...the extra jump is
    bot.go(-38.6, -38.8, { tol: 0.4 });
    bot.fly(-43.2, -37.2, { tol: 1.0 });
    expect(g.player.pos.y).toBeGreaterThan(22.3);
    bot.go(-43.6, -36.4, { tol: 0.4 });
    bot.fly(-49, -22, { tol: 1.0 });
    expect(g.player.pos.y).toBeGreaterThan(16.2);
    expect(g.player.pos.y).toBeLessThan(17.2);
    bot.go(-49, -22, { tol: 1.0 });
    expect(g.checkpointId).toBe('cp_t2');
    bot.go(-49.8, -20.6, { tol: 0.4 });
    bot.fly(-54, -11, { tol: 1.0 });
    expect(g.player.pos.y).toBeLessThan(9);
    bot.go(-54, -11.2, { tol: 1.0 });
    expect(g.checkpointId).toBe('cp_lilith');
  });

  it('Lilith: sparring fight, reconciliation, Heart On', () => {
    bot.go(-56.5, -6, { timeout: 6 });
    bot.settle();
    expect(g.bosses.lilith.active).toBe(true);
    { const t0 = bot.t, h0 = bot.hurt, d0 = bot.deaths; bot.fightLilith(); console.log(`[route] Lilith fight: ${(bot.t - t0).toFixed(1)}s sim time, hits taken ${bot.hurt - h0}, deaths ${bot.deaths - d0}`); }
    expect(g.defeated.has('lilith')).toBe(true);
    expect(g.bosses.lilith.state).toBe('friend');
    expect(g.bones.has('kissmark')).toBe(true);
    expect(g.player.caps.has('heart')).toBe(true);
    expect(g.sliceComplete).toBe(false);
  });

  it('Heart On opens the world gate; reaching the threshold completes the slice', () => {
    bot.idle(0.5);
    bot.go(-65.6, 0.4, { timeout: 10 });
    expect(g.gateAmt.gate_threshold).toBe(0);
    bot.press('ability');
    expect(g.flags.has('latch_gate')).toBe(true);
    bot.idle(1);
    bot.go(-71.4, 1.4, { tol: 1.2, timeout: 10 });
    expect(g.checkpointId).toBe('cp_threshold');
    bot.go(-77.9, -1.4, { timeout: 16 });
    expect(g.gateAmt.gate_world).toBe(0);
    bot.idle(1.3);
    bot.press('ability');
    bot.idle(2.2);
    expect(g.plateDown.plate_world).toBe(true);
    expect(g.gateAmt.gate_world).toBeGreaterThan(0.9);
    bot.go(-81.5, 0, { timeout: 8 }); bot.go(-86.6, 0, { tol: 1.5, timeout: 8, until: b => b.g.mode === 'complete' || b.g.sliceComplete });
    bot.settle();
    expect(g.sliceComplete).toBe(true);
    expect(g.mode).toBe('complete');
    const st = g.stats();
    expect(st.bosses).toBe(3);
    console.log(`[route] complete: sim play time ${(st.time / 60).toFixed(1)} min, fragments ${st.fragments}/${st.fragmentsTotal}, funny ${st.funny}/${st.funnyTotal}, total hits taken ${bot.hurt}, deaths ${bot.deaths} (since reload)`);
  });

  it('after completion: keep exploring, friends talk, state survives another reload', () => {
    g.continueExploring();
    expect(g.mode).toBe('play');
    const g3 = new Game(kv);
    expect(g3.continueGame()).toBe(true);
    expect(g3.sliceComplete).toBe(true);
    expect([...g3.defeated].sort()).toEqual(['bat', 'francis', 'lilith']);
    expect(g3.bossList.every(b => b.state === 'friend')).toBe(true);
    expect(g3.flags.has('latch_gate')).toBe(true);
    // walk back and talk to Lilith
    bot.go(-81, 0, { timeout: 8 }); bot.go(-72, 0.5, { timeout: 10 }); bot.go(-66.4, -1.2, { timeout: 8, tol: 1.2 });
    expect(g.prompt?.label).toContain('Lilith');
    bot.press('interact');
    expect(g.mode).toBe('dialogue');
    bot.settle();
  });
});
void emptyInput;
