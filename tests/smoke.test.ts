import { describe, it, expect } from 'vitest';
import { Game } from '../src/sim/game';
import { emptyInput } from '../src/sim/player';
import { reachable } from '../src/sim/rail';

const DT = 1 / 60;
function run(g: Game, seconds: number, inp = emptyInput()) { for (let i = 0; i < seconds * 60; i++) g.step(DT, inp); }

describe('sim smoke', () => {
  it('starts, skips the opening and rests on the arena floor', () => {
    const g = new Game();
    g.newGame();
    expect(g.mode).toBe('cutscene');
    run(g, 1);
    const skip = emptyInput(); skip.skip = true;
    g.step(DT, skip);
    expect(g.mode).toBe('play');
    run(g, 1);
    expect(g.player.grounded).toBe(true);
    expect(g.player.pos.y).toBeGreaterThan(0.45);
    expect(g.player.pos.y).toBeLessThan(0.56);
  });
  it('rolls when told to', () => {
    const g = new Game(); g.newGame();
    const skip = emptyInput(); skip.skip = true; run(g, 1); g.step(DT, skip);
    const x0 = g.player.pos.x;
    const inp = emptyInput(); inp.mx = 1;
    run(g, 1.2, inp);
    expect(g.player.pos.x).toBeGreaterThan(x0 + 4);
    expect(g.player.speedH()).toBeGreaterThan(6);
    expect(g.player.speedH()).toBeLessThan(6.6);
  });
  it('has the authored content counts', () => {
    const g = new Game();
    expect(g.total('fragment')).toBe(40);
    expect(g.total('funny')).toBe(3);
    expect(g.total('memo')).toBe(2);
    expect(g.level.checkpoints.length).toBeGreaterThanOrEqual(4);
    expect(reachable(g.level.rail, 'stA', 'stB')).toBe(true);
  });
});
