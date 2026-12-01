// Bounded B1 verification: exact ground/contact agreement, optional routes, unchanged progression.
import { describe, it, expect } from 'vitest';
import { buildLevel } from '../src/sim/level';
import { B1_ROUTES, buildB1Level } from '../src/sim/dead-end-b1';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { sphereVs, surfaceBelow } from '../src/sim/colliders';
import { terrainHeight } from '../src/sim/terrain';
import { Batcher } from '../src/render/batch';
import { Baker } from '../src/render/bake';
import { MeshBasicMaterial } from 'three/webgpu';
import { Bot } from './bot';
import { Tape } from './recorder';
import { emptyInput } from '../src/sim/player';

describe('B1 outdoor candidate', () => {
  it('retains progression definitions and default world; changes only two existing plain walls', () => {
    const old = buildLevel(), candidate = buildB1Level();
    for (const k of ['checkpoints', 'collectibles', 'gates', 'enemies', 'hazards', 'rail', 'spawn', 'npcs', 'blocks'] as const) expect(candidate[k]).toEqual(old[k]);
    const changed = old.colliders.filter((c, i) => JSON.stringify(c) !== JSON.stringify(candidate.colliders[i]));
    expect(changed.map(c => [c.c.x, c.c.z])).toEqual([[50.6, 14.7], [59.7, 10]]);
    expect(buildLevel()).toEqual(old);
  });

  it('draws exactly the solid triangles and keeps the slopes below the airborne landing limit', () => {
    const ground = buildB1Level().colliders.find(c => c.id === 'b1_ground')!;
    const batch = new Batcher(); batch.addCollider(ground);
    // Neutral bake isolates geometry equality, not a second copy of the triangulation algorithm.
    const baker = { shade: (_m: string, _x: number, _y: number, _z: number, _nx: number, _ny: number, _nz: number, _q: number, out: number[]) => out.fill(1) } as unknown as Baker;
    const meshes = batch.build(() => new MeshBasicMaterial(), baker);
    const expected = ground.terrain!.faces.flatMap(f => [f.a, f.b, f.c]).map(p => [p.x, p.y, p.z].map(Math.fround).join(',')).sort();
    const actual = meshes.flatMap(m => {
      const p = m.geometry.getAttribute('position');
      return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)].join(','));
    }).sort();
    expect(actual).toEqual(expected);
    expect(Math.min(...ground.terrain!.faces.filter(f => f.n.y > 0).map(f => f.n.y))).toBeGreaterThan(0.67);
    for (const m of meshes) { m.geometry.dispose(); (m.material as MeshBasicMaterial).dispose(); }
  });

  it('supports sphere contacts, exact ground probes, seam points and solid cliff sides', () => {
    const ground = buildB1Level().colliders.find(c => c.id === 'b1_ground')!;
    const t = ground.terrain!, out = { nx: 0, ny: 0, nz: 0, depth: 0 };
    for (const [x, z] of [[60, 10], [57, 15], [73, 24], [90, 23], [80, 38], [94, 31]]) {
      const n = { x: 0, y: 1, z: 0 }, y = terrainHeight(t, x, z, n)!;
      expect(y).not.toBeNull(); expect(surfaceBelow([ground], x, y + 1, z)).toBeCloseTo(y, 8);
      expect(sphereVs(ground, x, y + 0.38, z, 0.5, out)).toBe(true);
      expect(out.ny).toBeGreaterThan(0.67);
      expect(sphereVs(ground, x, y + 3, z, 0.5, out)).toBe(false);
    }
    expect(terrainHeight(t, 110, 27)).toBeNull();
    expect(sphereVs(ground, 103.1, -3, 29, 0.5, out)).toBe(true);
    expect(out.nx).toBeGreaterThan(0.5);
    expect(sphereVs(ground, 103.8, -3, 29, 0.5, out)).toBe(false);
    expect(sphereVs(ground, 80, -9.2, 27, 0.5, out)).toBe(true);
    expect(out.ny).toBeLessThan(-0.9);
  });

  it('walks from a fresh game through both torso loops, the tucked path, town return and unchanged save reload', () => {
    const kv = new MemoryKV(), g = new Game(kv, buildB1Level()), bot = new Bot(g);
    const tape = new Tape('b1'); tape.attach(g, 'new');
    const step = g.step.bind(g); let respawns = 0;
    g.step = (dt, input) => { step(dt, input); respawns += g.events.filter(e => e.t === 'respawn').length; };
    g.newGame(); bot.settle(); bot.idle(0.5);
    // Existing tutorial, using its ordinary inputs. No teleports, grants or gate edits.
    bot.go(-3.4, 8.2); bot.go(1.6, 8);
    bot.go(9.3, 8.2, { tol: 0.9, jumpIf: b => b.p.pos.x > 5.45 && b.p.pos.x < 6.4 && b.p.grounded }); bot.settle();
    bot.go(8.8, 7); bot.go(10, 5.6); bot.go(10, 1.2); bot.go(13, 2.5, { tol: 1.2 });
    bot.go(4.5, -8); bot.rev(11, -8, 1); bot.go(10.6, -8, { tol: 0.9 }); bot.idle(1);
    bot.go(7, -8); bot.go(7, -3); bot.go(15, 0); bot.go(20.4, 0.2, { tol: 0.6 }); bot.go(22, 0, { tol: 1.3 }); bot.settle();
    bot.go(21.4, 2.3); bot.go(24.2, 0.4, { tol: 0.4 }); bot.press('attack', { mx: 1 }); bot.idle(0.5);
    bot.go(28.4, 0, { tol: 1 }); bot.go(32.4, 0, { tol: 1 });
    bot.go(39, 3); bot.go(49, 3); bot.go(50, 6); bot.go(56, 7); bot.go(58, 9);
    const mark = (name: string) => console.log(`[b1] ${name}: step ${Math.round(bot.t * 60)}, ${bot.where()}`);
    mark('entry');
    bot.go(62.2, 10.2); bot.brake(); bot.idle(0.1);
    expect(g.prompt?.kind).toBe('read'); bot.press('interact'); expect(g.mode).toBe('dialogue'); bot.settle();
    for (const [x, z] of B1_ROUTES.bowl) bot.go(x, z, { guard: false });
    mark('bowl and town return');
    bot.go(64, 10); bot.go(69, 15);
    for (const [x, z] of B1_ROUTES.ridge) { bot.go(x, z, { guard: false }); if (x === 94 && z === 23) mark('ridge overlook'); }
    mark('ridge loop');
    bot.go(77, 29); bot.go(81, 36); bot.go(88, 36);
    for (const [x, z] of B1_ROUTES.tucked) { bot.go(x, z, { guard: false }); if (x === 76) mark('quiet corner'); }
    bot.go(60, 21); bot.go(57, 16); bot.go(57, 9); bot.go(56, 7); bot.go(50, 6); bot.go(49, 3); bot.go(39, 3); bot.go(32.4, 0, { tol: 1 });
    expect(bot.deaths).toBe(0); expect(bot.hurt).toBe(0); expect(respawns).toBe(0);
    expect(g.defeated.size).toBe(0); expect(g.gateAmt.gate_station).toBe(0); expect(g.player.form).toBe('torso');
    g.save(); mark('back in town');
    tape.save(g);
    const resumed = new Game(kv, buildB1Level()); expect(resumed.continueGame()).toBe(true);
    expect(resumed.checkpointId).toBe('cp_town'); expect(resumed.collected).toEqual(g.collected);
  }, 30000);

  it('supports standing routes and the original fall recovery (explicit post-Francis fixture)', () => {
    const g = new Game(new MemoryKV(), buildB1Level()), bot = new Bot(g);
    g.newGame(); bot.settle();
    // Fixture only: avoid re-fighting a boss just to exercise the other capsule shape on new terrain.
    g.bones.add('legs'); g.recomputeCaps(); g.player.setForm('upright', g.cols, true);
    g.player.teleport(58, 0.5, 9); g.checkpointId = 'cp_town'; g.zone = 'town'; bot.idle(0.3);
    for (const [x, z] of B1_ROUTES.bowl) bot.go(x, z, { guard: false });
    bot.go(64, 10); bot.go(69, 15);
    for (const [x, z] of B1_ROUTES.ridge) bot.go(x, z, { guard: false });
    expect(bot.deaths).toBe(0); expect(bot.hurt).toBe(0);
    bot.go(80, 26); bot.go(96, 28);
    // Walk off the far edge with ordinary inputs; the original checkpoint handles the fall.
    let fell = false;
    for (let i = 0; i < 300; i++) {
      bot.step({ ...emptyInput(), mx: 1 });
      if (g.player.pos.x < 60) { fell = true; break; }
    }
    expect(fell).toBe(true); bot.idle(0.5);
    expect(g.checkpointId).toBe('cp_town'); expect(g.player.pos.x).toBeCloseTo(32.4, 1);
  });

  it('blocks a direct north-bank jump toward the rail (explicit torso fixture)', () => {
    const g = new Game(new MemoryKV(), buildB1Level()), bot = new Bot(g);
    g.newGame(); bot.settle(); g.player.teleport(62.5, 0.5, 10); bot.idle(0.3);
    const reached = bot.tryGo(64, 4, { timeout: 3, jumpIf: b => b.p.grounded, guard: false });
    expect(reached).toBe(false); expect(g.player.pos.z).toBeGreaterThan(7);
    expect(g.gateAmt.gate_station).toBe(0); expect(bot.deaths).toBe(0);
  });
});
