import { expect, it } from 'vitest';
import { DIALOGUE } from '../src/data/defs';
import { Game } from '../src/sim/game';
import { emptyInput, type SimInput } from '../src/sim/player';
import { MemoryKV } from '../src/sim/save';

const step = (game: Game, input: Partial<SimInput> = {}) => game.step(1 / 60, { ...emptyInput(), ...input });

// Isolated milestone fixtures, not a played campaign. The interaction is real.
function fixture(flags: string[] = []) {
  const kv = new MemoryKV();
  const game = new Game(kv);
  game.newGame();
  step(game, { skip: true });
  step(game, { skip: true });
  for (const flag of ['gong_arena', ...flags]) game.flags.add(flag);
  game.activateCheckpoint('cp_town', false);
  game.continueGame();
  return { game, kv };
}

function talk(game: Game, id: string) {
  const npc = game.level.npcs.find(n => n.id === id)!;
  game.player.teleport(npc.pos.x, npc.pos.y + game.player.r + 0.02, npc.pos.z);
  step(game);
  expect(game.prompt?.label).toBe(`Talk to ${npc.name}`);
  const flags = [...game.flags], bones = [...game.bones], collected = [...game.collected];
  step(game, { interact: true });
  expect(game.mode).toBe('dialogue');
  expect([...game.flags]).toEqual(flags);
  expect([...game.bones]).toEqual(bones);
  expect([...game.collected]).toEqual(collected);
  return game.dialogue!.lines;
}

it('town greetings follow existing outcomes on first talk and reload, retaining every original line', () => {
  const cases = [
    { id: 'mortimer', flags: [], key: 'mortimer', text: 'missing pieces' },
    { id: 'mortimer', flags: ['rail_unlocked'], key: 'mortimer_rail', text: 'plot six pencilled in' },
    { id: 'barb', flags: [], key: 'barb', text: 'shift card' },
    { id: 'barb', flags: ['pub_shift_done'], key: 'barb', text: 'count on the books' },
    { id: 'barb', flags: ['pub_shift_done', 'cellar_open'], key: 'barb_open', text: 'count on the books' },
    { id: 'gourdon', flags: [], key: 'gourdon_closed', text: "won't make this a service" },
    { id: 'gourdon', flags: ['rail_unlocked'], key: 'gourdon_open', text: 'opens the line' },
    { id: 'gourdon', flags: ['rail_unlocked', 'civic_permit'], key: 'gourdon_open', text: "Night post's moving" },
    { id: 'tapster', flags: ['pub_shift_done'], key: 'tapster_shift_done', text: 'finished count' },
    { id: 'lodger', flags: ['attic_inventory_done'], key: 'lodger_inventory_done', text: 'counted the shelves' },
  ];
  for (const row of cases) {
    const { game, kv } = fixture(row.flags);
    const lines = talk(game, row.id);
    expect(lines[0].text).toContain(row.text);
    expect(lines.slice(1)).toEqual(DIALOGUE[row.key]);
    // Existing Jump, Interact and Attack advance past the greeting to real advice.
    for (const action of ['jump', 'interact', 'attack'] as const) {
      game.dialogue!.i = 0; game.dialogue!.shown = 0;
      step(game, { [action]: true });
      expect(game.dialogue!.i).toBe(0);
      step(game, { [action]: true });
      expect(game.dialogue!.lines[game.dialogue!.i]).toEqual(DIALOGUE[row.key][0]);
    }
    step(game, { skip: true });
    expect(game.mode).toBe('play');
    game.save();
    const loaded = new Game(kv);
    expect(loaded.continueGame()).toBe(true);
    expect(talk(loaded, row.id)).toEqual(lines);
    step(loaded, { skip: true });
    expect(loaded.mode).toBe('play');
  }
});

it('keeps the Lodger parcel response and Gourdon setting response alongside greetings', () => {
  const { game } = fixture(['rail_unlocked', 'civic_permit', 'attic_inventory_done']);
  const lodger = talk(game, 'lodger');
  expect(lodger[0].text).toContain('counted the shelves');
  expect(lodger[1].text).toContain('Mabel drops them in the hatch');
  expect(lodger.slice(2)).toEqual(DIALOGUE.lodger_inventory_done);
  step(game, { skip: true });
  game.legacyJank.enabled = true;
  game.legacyJank.effects.looseCartWheels = true;
  const gourdon = talk(game, 'gourdon');
  expect(gourdon[0].text).toContain("Night post's moving");
  expect(gourdon.slice(1, 2)).toEqual(DIALOGUE.gourdon_open);
  expect(gourdon).toHaveLength(3);
});
