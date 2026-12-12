import { describe, it, expect } from 'vitest';
import { AIM, assistedThrustYaw, clearThrustPath } from '../src/sim/combat';
import { makeBox } from '../src/sim/colliders';
import { Game } from '../src/sim/game';
import { emptyInput, Player, TUNE } from '../src/sim/player';

it('buffers one Poke for six future motor ticks and resolves aim only on a legal start', () => {
  const run = (presses: number[], interrupt?: (p: Player) => void) => {
    const p = new Player();
    p.caps.add('thrust');
    const starts: number[] = [], aims: number[] = [];
    for (let tick = 0; tick < 70; tick++) {
      if (tick === 30) interrupt?.(p);
      p.step(1 / 60, { ...emptyInput(), attack: tick === 0 || presses.includes(tick) }, [],
        id => { if (id === 'thrust') starts.push(tick); },
        yaw => { aims.push(tick); return yaw; });
      if (tick === 24) expect(p.pokeQueued).toBe(false);
      if (tick === 25 && presses.includes(25)) expect(p.pokeQueued).toBe(true);
    }
    expect(aims).toEqual(starts);
    return starts;
  };
  expect(run([24])).toEqual([0]);
  expect(run([25])).toEqual([0, 31]);
  expect(run([25, 28, 30, 31])).toEqual([0, 31]);
  expect(run([25], p => p.knock(1, 0))).toEqual([0]);
  expect(run([25], p => p.teleport(2, 1, 2))).toEqual([0]);
});

describe('intentional poke assistance', () => {
  const origin = { x: 0, y: 1, z: 0 };
  it('helps only a nearby forward target, with a bounded turn', () => {
    expect(assistedThrustYaw(origin, 0, [{ pos: { x: 1, y: 1, z: 2 } }], [])).toBeCloseTo(AIM.correction);
    expect(assistedThrustYaw(origin, 0, [{ pos: { x: 0, y: 1, z: -2 } }, { pos: { x: 0, y: 1, z: 5 } }], [])).toBeUndefined();
  });
  it('does not aim or hit through even a thin closed wall', () => {
    const target = { x: 0.3, y: 1, z: 2 };
    const wall = makeBox('wall', 0, 1, 1, 2, 1, 0.02, 'stone');
    expect(clearThrustPath([wall], origin, target)).toBe(false);
    expect(assistedThrustYaw(origin, 0, [{ pos: target }], [wall])).toBeUndefined();
    wall.on = false;
    expect(assistedThrustYaw(origin, 0, [{ pos: target }], [wall])).toBeDefined();
  });
  it('checks the path again when a buffered strike reaches a target', () => {
    const play = (closeWall: boolean) => {
      const g = new Game();
      g.newGame(); g.mode = 'play'; g.cutscene = null;
      g.bones.add('sword').add('legs'); g.recomputeCaps();
      const floor = makeBox('practice', 120, -1, 120, 20, 1, 20, 'stone');
      g.cols = [floor];
      const p = g.player;
      p.teleport(120, p.r, 120, 0);
      p.setForm('upright', g.cols); p.grounded = true;
      for (const enemy of g.enemies) enemy.alive = false;
      const enemy = g.enemies[0], hits: number[] = [];
      for (let tick = 0; tick < 55; tick++) {
        if (tick === 25) {
          enemy.pos = { x: p.pos.x + 0.35, y: 0, z: p.pos.z + 1.9 };
          enemy.def = { ...enemy.def, home: { ...enemy.pos }, needFlag: undefined };
          enemy.alive = true; enemy.state = 'stun'; enemy.t = 10;
        }
        if (tick === 28 && closeWall) {
          g.cols.push(makeBox('shutter', p.pos.x, 1, p.pos.z + 1, 2, 1, 0.02, 'stone'));
        }
        g.events.length = 0;
        g.step(1 / 60, { ...emptyInput(), attack: [0, 25, 30].includes(tick) });
        if (g.events.some(e => e.t === 'pokehit')) hits.push(tick);
      }
      return hits;
    };
    expect(play(false)).toEqual([31]);
    expect(play(true)).toEqual([]);
  });
  it('allows the target crate itself while respecting other blockers', () => {
    const crate = makeBox('crate', 0.3, 1, 2, 0.5, 0.5, 0.5, 'wood');
    expect(assistedThrustYaw(origin, 0, [{ pos: crate.c, colliderId: crate.id }], [crate])).toBeDefined();
  });
  it('applies correction to the actual thrust and can be disabled without changing timing', () => {
    const run = (assist: boolean) => {
      const g = new Game(); g.newGame(); g.mode = 'play'; g.cutscene = null;
      g.bones.add('sword'); g.recomputeCaps(); g.aimAssist = assist;
      g.cols = [makeBox('testfloor', 0, -1, 0, 20, 1, 20, 'stone')];
      g.player.teleport(0, 0.5, 0, 0); g.player.grounded = true;
      for (const e of g.enemies) e.alive = false;
      const e = g.enemies[0]; e.alive = true; e.pos = { x: 0.8, y: 0, z: 2.5 };
      g.step(1 / 60, { ...emptyInput(), attack: true });
      return g;
    };
    const modern = run(true), manual = run(false);
    expect(modern.player.yaw).toBeCloseTo(AIM.correction);
    expect(manual.player.yaw).toBe(0);
    expect(modern.player.thrustCd).toBe(TUNE.thrustCooldown);
    expect(manual.player.thrustT).toBe(TUNE.thrustDuration);
  });
});
