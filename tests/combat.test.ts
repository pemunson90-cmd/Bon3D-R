import { describe, it, expect } from 'vitest';
import { AIM, assistedThrustYaw, clearThrustPath } from '../src/sim/combat';
import { makeBox } from '../src/sim/colliders';
import { Game } from '../src/sim/game';
import { emptyInput, TUNE } from '../src/sim/player';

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
