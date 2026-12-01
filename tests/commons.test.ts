import { expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { emptyInput } from '../src/sim/player';
import { MemoryKV } from '../src/sim/save';
import { Bot } from './bot';

function townSave(wing = false) {
  const kv = new MemoryKV();
  const game = new Game(kv);
  game.newGame();
  // Supply the pre- or post-Wing town save; all navigation and activities use normal inputs.
  game.checkpointId = 'cp_town';
  game.flags.add('gong_arena');
  game.bones.add('lumbar').add('sword');
  if (wing) {
    game.defeated.add('francis').add('bat');
    game.bones.add('legs').add('wing');
  }
  game.repairDerived();
  game.save();
  expect(game.continueGame()).toBe(true);
  const bot = new Bot(game);
  bot.idle(0.3);
  return { game, bot, kv };
}

function enterCommons(bot: Bot) {
  for (const [x, z] of [[36.8, 4.5], [37.7, 13.5], [37.2, 19.55], [31.6, 20.15], [27, 22]]) {
    bot.go(x, z, { tol: 0.35, guard: false });
  }
  bot.brake();
}

function tryAt(bot: Bot, x: number, z: number, label: string) {
  bot.go(x, z, { tol: 0.25, guard: false });
  bot.brake();
  expect(bot.g.prompt?.label).toContain(label);
  bot.press('interact');
}

it('rolls the lower circuit before Francis, unlocks the lift, and walks back to town via the upper loop', () => {
  const { game, bot, kv } = townSave();
  enterCommons(bot);
  expect(game.zone).toBe('commons');
  expect(game.player.form).toBe('torso');
  const rally = game.level.activities.find(a => a.id === 'commons_rally')!;
  const lift = game.level.doors.find(d => d.id === 'commons_lift')!;
  tryAt(bot, lift.at.x, lift.at.z, 'Bone Dial lift');
  expect(game.player.pos.y - game.player.r).toBeCloseTo(lift.at.y, 1);
  const start = rally.stages[0].pos;
  tryAt(bot, start.x, start.z, 'Rib Rally');
  expect(game.activity?.stage).toBe(1);
  for (const { pos } of rally.stages.slice(1)) bot.go(pos.x, pos.z, { tol: 0.4, guard: false });
  expect(game.flags.has(rally.flag)).toBe(true);
  expect(game.localFavors()).toBe(1);
  tryAt(bot, lift.at.x, lift.at.z, 'Bone Dial lift');
  expect(game.checkpointId).toBe('cp_commons_crest');
  bot.idle(0.3);
  expect(game.player.pos.y - game.player.r).toBeCloseTo(lift.to.y, 1);

  const flight = game.level.activities.find(a => a.id === 'commons_flight')!;
  const launch = flight.stages[0].pos;
  tryAt(bot, launch.x, launch.z, 'Last Flight');
  expect(game.activity).toBe(null);
  expect(game.flags.has(flight.flag)).toBe(false);

  for (const [x, z] of [[13.85, 33.85], [12.25, 30], [12.5, 25], [15, 25.7], [20, 22], [26.3, 22.2], [31.4, 20.5], [36.6, 19.55]]) {
    bot.go(x, z, { tol: 0.4, guard: false });
  }
  expect(game.zone).toBe('town');
  expect(bot.deaths).toBe(0);
  expect(game.defeated.has('francis')).toBe(false);
  expect(game.flags.has('rail_unlocked')).toBe(false);
  const loaded = new Game(kv);
  expect(loaded.continueGame()).toBe(true);
  expect(loaded.flags.has(rally.flag)).toBe(true);
});

it('climbs from the lower bowl and flies the isolated perch with the Bone Wing', () => {
  const { game, bot, kv } = townSave(true);
  enterCommons(bot);
  bot.press('form');
  expect(game.player.form).toBe('upright');
  for (const [x, z] of [[24.9, 28.9], [22.1, 34.7], [19.45, 40.42]]) {
    bot.go(x, z, { tol: 0.45, guard: false });
  }
  const flight = game.level.activities.find(a => a.id === 'commons_flight')!;
  const launch = flight.stages[0].pos;
  tryAt(bot, launch.x, launch.z, 'Last Flight');
  expect(game.activity?.stage).toBe(1);

  bot.go(12.7, launch.z, { tol: 0.25, guard: false });
  bot.press('jump', { mx: -1 });
  for (let i = 0; i < 40 && game.player.vel.y > 0.8; i++) bot.idle(1 / 60, { mx: -1, jumpHeld: true });
  expect(game.player.grounded).toBe(false);
  bot.press('jump', { mx: -1 });
  expect(game.player.airJumps).toBe(1);
  for (let i = 0; i < 150 && game.player.pos.x > 2.1; i++) {
    bot.step({ ...emptyInput(), mx: -1, jumpHeld: true });
  }
  expect(game.activity?.stage).toBe(3);
  for (let i = 0; i < 70 && !game.player.grounded; i++) {
    expect(game.flags.has(flight.flag)).toBe(false);
    bot.step();
  }
  expect(game.player.grounded).toBe(true);
  expect(game.flags.has(flight.flag)).toBe(true);
  expect(game.localFavors()).toBe(1);
  expect(bot.deaths).toBe(0);
  const draft = game.level.doors.find(d => d.id === 'commons_draft')!;
  tryAt(bot, draft.at.x, draft.at.z, 'return draft');
  expect(game.checkpointId).toBe('cp_commons');
  expect(game.player.form).toBe('upright');
  const loaded = new Game(kv);
  expect(loaded.continueGame()).toBe(true);
  expect(loaded.player.pos.x).toBeCloseTo(draft.to.x);
  expect(loaded.flags.has(flight.flag)).toBe(true);
});
