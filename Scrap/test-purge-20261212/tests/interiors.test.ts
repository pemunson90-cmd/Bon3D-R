import { describe, expect, it } from 'vitest';
import { DIALOGUE } from '../src/data/defs';
import { Game } from '../src/sim/game';
import { MemoryKV, loadSave } from '../src/sim/save';
import { Bot } from './bot';

function atTown(standing = false) {
  const kv = new MemoryKV();
  const game = new Game(kv);
  game.newGame();
  const bot = new Bot(game);
  bot.settle();
  game.flags.add('gong_arena');
  if (standing) {
    game.defeated.add('francis');
    game.repairDerived();
    game.recomputeCaps();
    bot.press('form');
  }
  game.activateCheckpoint('cp_town', false);
  game.respawn();
  bot.idle(0.25);
  return { game, bot, kv };
}

describe('Dead End interiors', () => {
  it('restores a pub save and completes the stock count and alley shortcut as a torso', () => {
    const { game, bot, kv } = atTown();
    bot.go(40.5, -7.4, { tol: 0.4 });
    expect(game.prompt?.label).toBe('Enter the Stiff Upper Lip');
    bot.press('interact');
    expect(game.zone).toBe('pub');
    expect(game.checkpointId).toBe('cp_pub');
    expect(loadSave(kv).data?.checkpointId).toBe('cp_pub');

    const resumed = new Game(kv);
    expect(resumed.continueGame()).toBe(true);
    expect(resumed.zone).toBe('pub');
    expect(resumed.player.form).toBe('torso');
    const shift = new Bot(resumed);
    shift.go(344, 351, { tol: 0.35 });
    expect(resumed.prompt?.kind).toBe('practice');
    shift.press('interact');
    expect(resumed.activity?.stage).toBe(1);
    shift.go(344.05, 346.15, { tol: 0.35 });
    expect(resumed.activity?.stage).toBe(2);
    shift.go(349.4, 342.7, { tol: 0.35 });
    expect(resumed.activity?.stage).toBe(3);
    shift.go(356.9, 340.2, { tol: 0.35 });
    expect(resumed.flags.has('pub_shift_done')).toBe(true);
    expect(resumed.activity).toBeNull();

    shift.go(357.2, 339.45, { tol: 0.35 });
    expect(resumed.prompt?.label).toBe('Take the loading hatch');
    shift.press('interact');
    expect(resumed.zone).toBe('town');
    expect(resumed.player.pos).toMatchObject({ x: 43.5, z: -11.5 });
    expect(loadSave(kv).data?.checkpointId).toBe('cp_town');
    expect(loadSave(kv).data?.flags).toContain('pub_shift_done');
  });

  it('keeps the attic entrance and return available before the legs', () => {
    const { game, bot } = atTown();
    bot.go(32.6, 8, { tol: 0.35 });
    expect(game.prompt?.label).toBe('Enter the residence');
    bot.press('interact');
    expect(game.zone).toBe('attic');
    bot.go(406.5, 351.6, { tol: 0.35 });
    expect(game.prompt?.kind).toBe('practice');
    bot.press('interact');
    expect(game.activity).toBeNull();
    bot.go(410, 355.1, { tol: 0.35 });
    expect(game.prompt?.label).toBe('Return to Dead End');
    bot.press('interact');
    expect(game.zone).toBe('town');
    expect(game.player.pos).toMatchObject({ x: 32.6, z: 7.9 });
  });

  it('climbs the attic shelves and catwalk in standing form and opens the parcel chute', () => {
    const { game, bot, kv } = atTown(true);
    bot.go(32.6, 8, { tol: 0.35 });
    bot.press('interact');
    expect(game.zone).toBe('attic');
    expect(game.checkpointId).toBe('cp_attic');
    expect(game.player.form).toBe('upright');

    bot.go(406.5, 351.6, { tol: 0.35 });
    bot.press('interact');
    expect(game.activity?.stage).toBe(1);
    bot.go(406.7, 348.9, { tol: 0.4, jumpIf: b => b.p.grounded && b.p.pos.z < 351.15 && b.p.pos.y < 0.7 });
    expect(game.player.pos.y - game.player.r).toBeCloseTo(0.8, 1);
    expect(game.activity?.stage).toBe(2);
    bot.go(407.3, 346, { tol: 0.4, jumpIf: b => b.p.grounded && b.p.pos.z < 349.15 && b.p.pos.y < 1.6 });
    expect(game.player.pos.y - game.player.r).toBeCloseTo(1.9, 1);
    expect(game.activity?.stage).toBe(3);
    bot.go(412, 344.55, { tol: 0.4, jumpIf: b => b.p.grounded && b.p.pos.x > 407.45 && b.p.pos.y < 2.6 });
    expect(game.player.pos.y - game.player.r).toBeCloseTo(3, 1);
    expect(game.activity?.stage).toBe(4);
    bot.go(417, 344.55, { tol: 0.4 });
    expect(game.flags.has('attic_inventory_done')).toBe(true);

    bot.go(418.5, 342.8, { tol: 0.4 });
    expect(game.prompt?.label).toBe('Ride the parcel chute');
    bot.press('interact');
    expect(game.zone).toBe('town');
    expect(game.player.pos).toMatchObject({ x: 35.7, z: 11.7 });
    expect(loadSave(kv).data?.flags).toContain('attic_inventory_done');
  });

  it('both room guides change their dialogue after the corresponding saved favor', () => {
    const rooms = [
      {
        entrance: [40.5, -7.4], approach: [[346.8, 352.7], [342.4, 352.75]], guide: 'Tapster',
        flag: 'pub_shift_done', before: 'tapster_shift', after: 'tapster_shift_done',
      },
      {
        entrance: [32.6, 8], approach: [[413.35, 354.8]], guide: 'The Lodger',
        flag: 'attic_inventory_done', before: 'lodger_inventory', after: 'lodger_inventory_done',
      },
    ];
    for (const room of rooms) {
      const { game, bot } = atTown();
      bot.go(room.entrance[0], room.entrance[1], { tol: 0.35 });
      expect(game.prompt?.kind).toBe('door');
      bot.press('interact');
      const talk = (key: string) => {
        for (const [x, z] of room.approach) bot.go(x, z, { tol: 0.2 });
        bot.brake();
        expect(game.prompt?.label).toBe(`Talk to ${room.guide}`);
        bot.press('interact');
        expect(game.mode).toBe('dialogue');
        expect(game.dialogue?.lines.slice(1)).toEqual(DIALOGUE[key]);
        expect(game.dialogue?.lines[0].who).toBe(room.guide);
        expect(game.dialogue?.lines[0].text).toContain(room.guide === 'Tapster'
          ? (game.flags.has(room.flag) ? 'finished count' : 'stock list')
          : (game.flags.has(room.flag) ? 'counted the shelves' : 'looking up at the shelves'));
        bot.settle();
      };
      talk(room.before);
      // The other route tests earn these favors. Load a completed visit to isolate the dialogue.
      game.flags.add(room.flag);
      expect(game.save()).toBe(true);
      expect(game.continueGame()).toBe(true);
      talk(room.after);
    }
  });
});
