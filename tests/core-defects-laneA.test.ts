// Lane A, 8 December 2026: targeted checks for the release review's confirmed core-gameplay defects.
import { it, expect } from 'vitest';
import { Player, emptyInput, type SimInput } from '../src/sim/player';
import { makeBox, type Collider } from '../src/sim/colliders';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { HOLLOW } from '../src/sim/level';

const DT = 1 / 60;

// Flat floor (top at y=0) up to z=2, then a ramp of `deg` degrees rising toward +z.
function slope(deg: number, extra: Collider[] = []): Collider[] {
  const p = -deg * Math.PI / 180, hy = 1, hz = 10;
  const up = { y: Math.cos(p), z: Math.sin(p) }, along = { y: -Math.sin(p), z: Math.cos(p) };
  const ramp = makeBox('ramp', 0, -up.y * hy + along.y * hz, 2 - up.z * hy + along.z * hz, 5, hy, hz, 'test', 0, p);
  return [makeBox('floor', 0, -0.5, -4, 5, 0.5, 6, 'test'), ramp, ...extra];
}

function roll(cols: Collider[], seconds: number, form: 'torso' | 'upright' = 'torso') {
  const pl = new Player();
  pl.teleport(0, 0.6, -3);
  if (form === 'upright') pl.setForm('upright', cols, true);
  const inp: SimInput = { ...emptyInput(), mz: 1 };
  for (let i = 0; i < 20; i++) pl.step(DT, emptyInput(), cols, () => { });
  let top = pl.pos.y;
  for (let i = 0; i < seconds * 60; i++) { pl.step(DT, inp, cols, () => { }); top = Math.max(top, pl.pos.y); }
  return { pl, top };
}

it('does not walk or roll up a slope steeper than the walk limit', () => {
  for (const form of ['torso', 'upright'] as const) {
    const { top } = roll(slope(60), 3, form);
    expect(top, form).toBeLessThan(1.2);
  }
});

it('still climbs ordinary ramps and steps onto a low lip', () => {
  expect(roll(slope(30), 3).top).toBeGreaterThan(2);
  const lip = [makeBox('floor', 0, -0.5, 0, 5, 0.5, 10, 'test'), makeBox('lip', 0, 0.1, 6, 5, 0.1, 4, 'test')];
  const { pl } = roll(lip, 2);
  expect(pl.pos.z).toBeGreaterThan(4);
  expect(pl.pos.y - pl.r).toBeGreaterThan(0.15);
});

it('a fatal hit with a jump already buffered never hops during the death timer', () => {
  const g = new Game(new MemoryKV());
  g.newGame();
  for (let i = 0; i < 120; i++) g.step(DT, emptyInput());
  const p = g.player;
  p.pos.y += 0.8; p.prev.y = p.pos.y; p.grounded = false;
  g.step(DT, { ...emptyInput(), jump: true, jumpHeld: true });
  p.health = 1; p.invuln = 0;
  expect(g.hurtPlayer(p.pos.x + 1, p.pos.z)).toBe(true);
  expect(g.deadT).toBeGreaterThan(0);
  let landed = false;
  while (g.deadT > 0) {
    g.step(DT, { ...emptyInput(), jump: true, jumpHeld: true });
    if (g.deadT <= 0) break;
    if (p.grounded) landed = true;
    if (landed) expect(p.vel.y).toBeLessThanOrEqual(0.01);
  }
});

it('every haul handle can be taken from where its prompt first shows, including the Scareground seat jig', () => {
  const g = new Game(new MemoryKV());
  g.newGame();
  for (let i = 0; i < 1200 && g.mode !== 'play'; i++) g.step(DT, { ...emptyInput(), jump: i % 8 === 0 });
  for (const id of ['legs', 'arms']) (g as any).grantQuiet(id);
  g.recomputeCaps();
  for (const t of g.level.gripTargets) {
    g.grips.reset(new Set());
    const p = g.player, h = g.grips.handle(t);
    p.teleport(h.x + t.axis.x * 2.5, t.start.y + 1, h.z + t.axis.z * 2.5);
    p.setForm('upright', g.cols, true);
    let shown = false;
    for (let i = 0; i < 240 && !shown; i++) {
      g.step(DT, { ...emptyInput(), mx: -t.axis.x * 0.3, mz: -t.axis.z * 0.3 });
      shown = g.prompt?.label === t.label;
    }
    expect(shown, t.id).toBe(true);
    expect(g.grips.take(t, p, g.flags), t.id).toBeNull();
    g.grips.release();
  }
});

it('the Scareground loading bridge can be walked and rolled up onto its deck once dispatch runs', () => {
  for (const form of ['torso', 'upright'] as const) {
    const g = new Game(new MemoryKV());
    g.newGame();
    g.flags.add('si_dispatch_running');
    for (const w of g.level.rootWalks) if (w.flag.startsWith('si_')) w.col.on = g.flags.has(w.flag);
    const p = g.player;
    p.teleport(2762, 1, 356);
    if (form === 'upright') p.setForm('upright', g.cols, true);
    for (let i = 0; i < 30; i++) p.step(DT, emptyInput(), g.cols, () => { });
    for (let i = 0; i < 600 && p.pos.z < 376; i++) p.step(DT, { ...emptyInput(), mz: 1 }, g.cols, () => { });
    expect(p.pos.y - p.r, form).toBeGreaterThan(4.9);
    expect(p.pos.z, form).toBeGreaterThan(374);
  }
});

it("Lilith's blink-dash warning ends where the dash actually stops", () => {
  const g = new Game(new MemoryKV());
  g.newGame();
  const li = g.bosses.lilith, p = g.player;
  for (const [px, pz] of [[2, 0], [-3, 4], [0, -6]]) {
    li.start(); li.hits = 3;
    p.teleport(HOLLOW.x + px, 30, HOLLOW.z + pz);   // high above the arena: the dash cannot hit
    li.state = 'blinkOut'; li.t = 0.001;
    let promised = 0, from = { x: 0, z: 0 };
    for (let i = 0; i < 200 && li.state !== 'recover'; i++) {
      const before = li.state;
      li.update(DT, g);
      if (li.state === 'blinkTele') promised = li.dashTravel;
      if (before === 'blinkTele' && li.state === 'dash') from = { x: li.pos.x, z: li.pos.z };
    }
    expect(li.state).toBe('recover');
    expect(promised).toBeGreaterThan(1);
    expect(Math.abs(Math.hypot(li.pos.x - from.x, li.pos.z - from.z) - promised)).toBeLessThan(0.25);
  }
});
