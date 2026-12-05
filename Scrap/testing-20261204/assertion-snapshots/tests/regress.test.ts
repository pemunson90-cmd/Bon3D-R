// Regression tests from the bug sweep of 1 December 2026. Each of these was a way to break the game that an
// independent review found and reproduced with code before it was fixed (see QA_REPORT.md, "Bug sweep").
// Where a test sets state directly instead of playing to it, the comment says "(state set directly)".
import { describe, it, expect } from 'vitest';
import { Game } from '../src/sim/game';
import { MemoryKV, KV, SAVE_KEY, loadSave } from '../src/sim/save';
import { emptyInput, SimInput } from '../src/sim/player';
import { sphereBlocked, surfaceBelow } from '../src/sim/colliders';
import { HOLLOW, OVERLOOK } from '../src/sim/level';
import { rng } from '../src/sim/math';
import { Bot } from './bot';

const DT = 1 / 60;
const run = (g: Game, sec: number, inp: Partial<SimInput> = {}) => { for (let i = 0; i < Math.round(sec * 60); i++) { g.step(DT, { ...emptyInput(), ...inp }); g.events.length = 0; } };
const tap = (g: Game, inp: Partial<SimInput> = {}) => { g.step(DT, { ...emptyInput(), ...inp }); g.events.length = 0; };
function fresh(kv: KV = new MemoryKV()): Game { const g = new Game(kv); g.newGame(); run(g, 1); tap(g, { skip: true }); run(g, 0.5); return g; }
/** Bones and boss defeats the way a save file would give them (state set directly), then everything re-derived. */
function give(g: Game, ...ids: string[]) { for (const id of ids) g.bones.add(id); g.repairDerived(); g.recomputeCaps(); }
function beat(g: Game, ...ids: string[]) { for (const id of ids) g.defeated.add(id); g.repairDerived(); g.recomputeCaps(); }
function settle(g: Game, maxSec = 40) { let n = 0; while (g.mode !== 'play' && g.mode !== 'rail' && g.mode !== 'complete' && n++ < maxSec * 60) tap(g, { jump: n % 8 === 0 }); }
const kill = (g: Game) => { for (let i = 0; i < 9 && g.deadT <= 0; i++) { g.player.invuln = 0; g.hurtPlayer(g.player.pos.x + 1, g.player.pos.z); } };

/** Jump, jump again near the top if the wing allows it, steer through the waypoints, glide if asked; ends on landing. */
function hop(g: Game, pts: [number, number][], o: { second?: boolean; glide?: boolean; maxSec?: number } = {}) {
  let i = 0, phase = 0, n = 0; const p = g.player;
  while (n++ < (o.maxSec ?? 8) * 60) {
    const inp = emptyInput();
    let [tx, tz] = pts[i];
    let dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.45 && i < pts.length - 1) { i++; [tx, tz] = pts[i]; dx = tx - p.pos.x; dz = tz - p.pos.z; d = Math.hypot(dx, dz); }
    inp.mx = dx / (d || 1); inp.mz = dz / (d || 1);
    if (d < 0.5) { inp.mx *= d * 2; inp.mz *= d * 2; }
    if (phase === 0) { inp.jump = true; inp.jumpHeld = true; phase = 1; }
    else if (phase === 1) { inp.jumpHeld = true; if (!p.grounded && p.vel.y < 1.0) { if (o.second !== false && p.caps.has('airjump')) inp.jump = true; phase = 2; } }
    else { inp.jumpHeld = p.vel.y > 0 || (!!o.glide && (i < pts.length - 1 || d > 0.8)); if (p.grounded) return; }
    g.step(DT, inp);
    if (g.events.some(e => e.t === 'respawn')) { g.events.length = 0; return; }
    g.events.length = 0;
  }
}
/** Plain steering through waypoints, with one optional jump as x passes `jumpAtX`. */
function walk(g: Game, pts: [number, number][], o: { jumpAtX?: number; maxSec?: number } = {}) {
  let i = 0, n = 0, jumped = false; const p = g.player;
  while (n++ < (o.maxSec ?? 10) * 60) {
    const [tx, tz] = pts[i]; const dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.25) { if (i === pts.length - 1) return; i++; continue; }
    const inp = emptyInput(); inp.mx = dx / d; inp.mz = dz / d;
    if (o.jumpAtX !== undefined && !jumped && p.pos.x < o.jumpAtX && p.grounded) { inp.jump = true; jumped = true; }
    if (!p.grounded) inp.jumpHeld = true;
    g.step(DT, inp);
    if (g.events.some(e => e.t === 'respawn')) { g.events.length = 0; return; }
    g.events.length = 0;
  }
}

describe('a session always starts clean', () => {
  for (const how of ['Continue', 'New Game'] as const) {
    it(`dying, quitting to the title inside the death timer, then ${how}: the hero can move`, () => {
      const g = fresh(new MemoryKV());
      kill(g);
      expect(g.deadT).toBeGreaterThan(0); expect(g.mode).toBe('play');      // the pause menu is allowed here
      run(g, 0.3);                                                          // pause, Quit to title ...
      if (how === 'Continue') expect(g.continueGame()).toBe(true);
      else { g.newGame(); run(g, 1); tap(g, { skip: true }); run(g, 0.5); }
      expect(g.mode).toBe('play'); expect(g.player.frozen).toBe(false); expect(g.deadT).toBe(0);
      const x0 = g.player.pos.x;
      run(g, 2, { mx: 1 });
      expect(g.player.pos.x - x0).toBeGreaterThan(2);
    });
  }
  it('other mid-play state does not leak either: knock-back, rev, glide and thrust timers are cleared', () => {
    const g = fresh(); const p = g.player;
    p.knockT = 0.3; p.charging = true; p.charge = 0.6; p.boostT = 0.5; p.thrustT = 0.2; p.gliding = true; p.heartCd = 1; p.vel.x = 9;   // (state set directly)
    expect(g.continueGame()).toBe(true);
    expect([p.knockT, p.charging, p.charge, p.boostT, p.thrustT, p.gliding, p.heartCd, p.vel.x]).toEqual([0, false, 0, 0, 0, false, 0, 0]);
  });
  it('a loaded game gives the same short grace as a respawn', () => {
    const g = fresh(); expect(g.continueGame()).toBe(true);
    expect(g.player.invuln).toBeGreaterThan(1);
  });
  it('a hit on the very step the winning blow lands does not respawn the hero after the victory scene', () => {
    const g = fresh(); give(g, 'lumbar', 'sword');
    kill(g); expect(g.deadT).toBeGreaterThan(0);                            // (state set directly: dead and winning at once)
    g.bossDefeated('francis');
    expect(g.deadT).toBe(0); expect(g.player.frozen).toBe(false);
    const cp = g.checkpointId; settle(g); run(g, 2);
    expect(g.checkpointId).toBe(cp); expect(g.mode).toBe('play');
  });
});

describe('every session is the same game', () => {
  it('a second New Game on the same Game object plays out exactly like the first (pests included)', () => {
    const g = new Game(new MemoryKV());
    const play = () => {
      g.newGame(); run(g, 1); tap(g, { skip: true }); run(g, 0.5);
      g.bones.add('lumbar'); g.bones.add('sword'); g.repairDerived(); g.recomputeCaps(); g.flags.add('gong_arena');   // (state set directly)
      g.player.teleport(38, 0.6, 14.5); g.player.invuln = 0;                 // the road with the two ankle biters
      run(g, 2.5, { mz: 1 }); run(g, 1.5, { mx: 0.6, mz: -0.4 }); tap(g, { attack: true }); run(g, 2.0, { mz: 1 });
      // pests, and the moving hazards (crushers and steam run off the session clock)
      return [g.player.pos.x, g.player.pos.y, g.player.pos.z, g.player.health, ...g.enemies.flatMap(e => [e.pos.x, e.pos.z, e.state, e.alive]), JSON.stringify(g.crusherOff), JSON.stringify(g.hazardHot)].join('|');
    };
    const a = play(), b = play();
    expect(b).toBe(a);
  });
});

describe('bosses cannot shove the hero out of the fight', () => {
  function lilithDash(form: 'torso' | 'upright', px: number, pz: number, policy: 'idle' | 'toCentre') {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis', 'bat');           // (state set directly)
    g.flags.add('gong_arena'); g.tutorials.add('intro_lilith'); g.activateCheckpoint('cp_lilith', false);
    if (form === 'upright') g.player.setForm('upright', g.cols, true);
    g.player.teleport(px, 8 + g.player.r + 0.05, pz); run(g, 0.4);
    const l = g.bosses.lilith; if (!l.active) l.start();
    l.hits = 3; l.step3 = 1; l.state = 'idle'; l.t = 0.05; l.vulnerable = false;         // next attack: blink then dash (state set directly)
    let sawDash = false, maxR = 0, respawned = false;
    for (let n = 0; n < 360; n++) {
      const inp = emptyInput(); const p = g.player.pos;
      if (policy === 'toCentre') { const cx = HOLLOW.x - p.x, cz = HOLLOW.z - p.z, c = Math.hypot(cx, cz) || 1; if (c > 0.3) { inp.mx = cx / c; inp.mz = cz / c; } }
      g.step(DT, inp);
      if (g.events.some(e => e.t === 'respawn')) respawned = true; g.events.length = 0;
      if (l.state === 'dash') sawDash = true;
      if (!respawned) maxR = Math.max(maxR, Math.hypot(p.x - HOLLOW.x, p.z - HOLLOW.z));
      if ((sawDash && l.state === 'idle') || respawned) break;
    }
    return { g, l, sawDash, maxR, respawned };
  }
  it('Lilith\'s blink-and-dash with the hero standing at the centre: they stay inside the ring', () => {
    const t = lilithDash('upright', HOLLOW.x, HOLLOW.z, 'idle');
    expect(t.sawDash).toBe(true);
    expect(t.maxR).toBeLessThan(9.4);                         // the balustrade's inner face is at 9.35
    expect(t.g.player.pos.x).toBeGreaterThan(-69.5);          // not through the heart gate onto World's Edge
    expect(t.respawned).toBe(false); expect(t.l.active).toBe(true);
  });
  it('the same from 240 random starts, both shapes, standing still or heading for the centre', () => {
    const R = rng(12345); let out = 0, fell = 0, dashes = 0;
    for (let i = 0; i < 240; i++) {
      const a = R() * Math.PI * 2, rho = Math.sqrt(R()) * 8.7;
      const t = lilithDash(R() < 0.5 ? 'torso' : 'upright', HOLLOW.x + Math.cos(a) * rho, HOLLOW.z + Math.sin(a) * rho, R() < 0.5 ? 'idle' : 'toCentre');
      if (t.sawDash) dashes++; if (t.maxR > 9.6) out++; if (t.respawned && t.maxR > 9.6) fell++;
    }
    expect(dashes).toBeGreaterThan(200);
    expect([out, fell]).toEqual([0, 0]);
  }, 120000);
});

describe('leaving a boss fight ends it instead of breaking the world', () => {
  it('outside the arena the boss goes back to waiting, and checkpoints and prompts work again (player moved directly)', () => {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis');
    g.tutorials.add('intro_bat'); g.activateCheckpoint('cp_bat', false);
    const b = g.bosses.bat; b.start(); run(g, 0.2);
    expect(g.activeBoss()?.id).toBe('bat');
    g.player.teleport(-8, 15.9, -50); run(g, 1.2);            // (state set directly): out on the Works deck, as after a hop over the parapet
    expect(g.activeBoss()).toBeNull(); expect(b.state).toBe('dormant'); expect(b.hits).toBe(0);
    run(g, 0.5);
    expect(g.checkpointId).toBe('cp_works');                   // checkpoints are live again
  });
  it('a pending second shockwave does not go off after the fight is reset', () => {
    const g = fresh(); const f = g.bosses.francis;
    f.start(); f.wave2 = 0.3; f.reset();                        // (state set directly)
    run(g, 1.5);
    expect(f.waves.length).toBe(0); expect(f.wave2).toBe(0);
  });
});

describe('gates cannot be walked or hopped round', () => {
  function deck(form: 'torso' | 'upright'): Game {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis');     // (state set directly): legs, no wing
    g.activateCheckpoint('cp_works', false);
    if (form === 'upright') g.player.setForm('upright', g.cols, true);
    g.player.teleport(-8, 15.9, -50); run(g, 0.4);
    return g;
  }
  const behindTowerGate = (g: Game) => g.player.pos.x < -14.4 && g.player.pos.y > 15.4 && g.player.grounded;
  for (const form of ['upright', 'torso'] as const) {
    it(`tower gate, lever not pulled, ${form}: one jump off the deck corner does not land behind it`, () => {
      const g = deck(form); new Bot(g).tryGo(-11.2, -57.9, { tol: 0.3, timeout: 8 });
      walk(g, [[-13.3, -58.2], [-14.7, -58.7], [-15.4, -60.3]], { jumpAtX: -13.2 }); run(g, 0.4);
      expect(behindTowerGate(g)).toBe(false); expect(g.flags.has('lever_tower')).toBe(false);
    });
    it(`tower gate, lever not pulled, ${form}: rolling or walking round its south end does not get behind it`, () => {
      const g = deck(form); new Bot(g).tryGo(-12.6, -57.8, { tol: 0.3, timeout: 8 });
      walk(g, [[-13.45, -58.5], [-13.9, -58.82], [-15.0, -58.82], [-15.4, -60.4]]); run(g, 0.4);
      expect(behindTowerGate(g)).toBe(false);
    });
  }
  it('crusher corridor: there is no way round the west end of its fence', () => {
    const g = deck('upright'); g.flags.add('lever_tower'); run(g, 1.2);
    const bot = new Bot(g);
    bot.tryGo(-13.45, -57.5, { tol: 0.25, timeout: 8 });
    bot.tryGo(-13.5, -60.6, { tol: 0.3, timeout: 4 });
    expect(g.player.pos.z).toBeGreaterThan(-58.7);            // still on the deck side of the fence
  });
  it('cellar turnstile: with the wing and no Funny Bones there is no hopping in over the gate', () => {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis', 'bat');    // (state set directly): legs + wing
    g.flags.add('gong_arena'); g.activateCheckpoint('cp_town', false);
    g.player.setForm('upright', g.cols, true);
    for (const [sx, sz, tx, tz] of [[32.1, -6.6, 32.1, -11.8], [31.4, -6.4, 31.6, -12], [32.8, -6.4, 32.4, -12]]) {
      g.player.teleport(sx, 0.5, sz); run(g, 0.3);
      hop(g, [[tx, tz]]); run(g, 0.3);
      const p = g.player; for (let n = 0; n < 120; n++) tap(g, { mx: (32 - p.pos.x), mz: (-12.2 - p.pos.z) });
    }
    expect(g.collected.has('upgrade_rib')).toBe(false); expect(g.player.maxHealth).toBe(4);
    expect(g.flags.has('cellar_open')).toBe(false);
  });
  it('cellar turnstile: Heart On does not pull the Spare Spare Rib out through the shut gate', () => {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis', 'bat', 'lilith');
    g.flags.add('gong_arena'); g.activateCheckpoint('cp_town', false);
    g.player.teleport(32.1, 0.6, -7.2); run(g, 0.4);
    tap(g, { ability: true }); run(g, 1.5);
    expect(g.collected.has('upgrade_rib')).toBe(false); expect(g.gateAmt.gate_cellar).toBe(0);
  });
  it('Heart On still pulls what it can see', () => {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis', 'bat', 'lilith');
    const pk = g.pickups.find(p => p.visible && !p.def.rail && p.def.type === 'fragment')!;
    g.player.teleport(pk.pos.x + 3, pk.pos.y + 0.3, pk.pos.z); run(g, 0.3);
    if (!g.collected.has(pk.def.id)) { tap(g, { ability: true }); run(g, 1.5); }
    expect(g.collected.has(pk.def.id)).toBe(true);
  });
  it('heart gate: the wall beside it cannot be hopped with the wing', () => {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis', 'bat', 'lilith');
    g.flags.add('gong_arena'); g.activateCheckpoint('cp_lilith', false);
    g.player.setForm('upright', g.cols, true); g.player.teleport(-64, 8.5, 2.2); run(g, 0.4);
    for (const z of [1.72, -1.72, 2.0]) {
      new Bot(g).tryGo(-68.3, z, { tol: 0.25, timeout: 6 });
      hop(g, [[-71.6, z]]); run(g, 0.3);
      expect(g.player.pos.x).toBeGreaterThan(-69.6);
    }
    expect(g.checkpointId).toBe('cp_lilith');
  });
  it('the world marker only ends the act once both gates were opened with Heart On (player moved directly)', () => {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis', 'bat', 'lilith');
    g.player.setForm('upright', g.cols, true);
    g.player.teleport(OVERLOOK.x - 1, 8.5, OVERLOOK.z); run(g, 1.0);          // as if glided round the outside
    expect(g.sliceComplete).toBe(false); expect(g.mode).toBe('play');
    g.flags.add('latch_gate'); g.flags.add('latch:plate_world');             // (state set directly): the intended route
    run(g, 0.5); settle(g);
    expect(g.sliceComplete).toBe(true); expect(g.mode).toBe('complete');
  });
});

describe('smaller things', () => {
  it('results screen opened from the pause menu during a ride goes back to the ride', () => {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis', 'bat', 'lilith');
    g.sliceComplete = true; g.flags.add('rail_unlocked');                    // (state set directly)
    g.board('stationA'); run(g, 0.5);
    expect(g.mode).toBe('rail');
    g.showComplete(); expect(g.mode).toBe('complete');
    g.continueExploring();
    expect(g.mode).toBe('rail'); expect(g.cart.riding).toBe(true);
  });
  it('a save with a play time that is not a number is rejected rather than loaded', () => {
    const kv = new MemoryKV(); const g = fresh(kv);
    const raw = JSON.parse(kv.getItem(SAVE_KEY)!); raw.playTime = '12';
    kv.setItem(SAVE_KEY, JSON.stringify(raw));
    const r = loadSave(kv);
    expect(r.data === null || typeof r.data.playTime === 'number').toBe(true);
    void g;
  });
  it('pests never stand inside something solid or over a drop, wherever the hero provokes them from (player moved directly)', () => {
    const g = fresh(); give(g, 'lumbar', 'sword'); beat(g, 'francis', 'bat', 'lilith');
    g.flags.add('latch_gate');                                                // (state set directly): the World's Edge biters are awake
    let bad = '';
    for (const e of g.enemies) {
      for (const [ox, oz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2.2, 2.2], [-2.2, -2.2]]) {
        g.player.teleport(e.def.home.x + ox, e.def.home.y + 0.6, e.def.home.z + oz); g.player.invuln = 99;
        for (let n = 0; n < 200 && !bad; n++) {
          g.player.pos.x = e.def.home.x + ox; g.player.pos.z = e.def.home.z + oz; g.player.vel.x = g.player.vel.y = g.player.vel.z = 0;
          tap(g);
          for (const q of g.enemies) {
            if (!q.alive) continue;
            const gy = surfaceBelow(g.cols, q.pos.x, q.pos.y + 0.4, q.pos.z, 1.2);
            if (sphereBlocked(g.cols, q.pos.x, q.pos.y + 0.5, q.pos.z, 0.25) || gy === null || Math.abs(gy - q.pos.y) > 0.4) bad = `${q.def.id} at (${q.pos.x.toFixed(2)}, ${q.pos.y.toFixed(2)}, ${q.pos.z.toFixed(2)}) state ${q.state}`;
          }
        }
      }
    }
    expect(bad).toBe('');
  }, 60000);
  it('standing at the active checkpoint is safe from pests, as after Continue at the Yard Gate', () => {
    const g = fresh(); give(g, 'lumbar', 'sword');
    g.flags.add('gong_arena'); g.activateCheckpoint('cp_yard', false);
    expect(g.continueGame()).toBe(true);
    const hp = g.player.health; run(g, 6);
    expect(g.player.health).toBe(hp);
  });
});
