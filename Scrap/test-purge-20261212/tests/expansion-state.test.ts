import { expect, it } from 'vitest';
import { makeBox } from '../src/sim/colliders';
import { Game } from '../src/sim/game';
import { v3 } from '../src/sim/math';
import { MemoryKV, writeSave } from '../src/sim/save';
import { Bot } from './bot';

function fromSave(checkpointId: string, defeatedBossIds: string[] = [], favors: string[] = []) {
  const kv = new MemoryKV();
  const seed = new Game(kv);
  seed.newGame();
  // Load a prior visit or progression state without replaying the opening act. The save is written before the
  // tested game opens it: a write behind an open game is another tab, and SaveSession then refuses that game's saves.
  writeSave(kv, { ...seed.serialize(), checkpointId, defeatedBossIds, flags: ['gong_arena', ...favors] });
  const game = new Game(kv);
  expect(game.continueGame()).toBe(true);
  const bot = new Bot(game);
  bot.idle(0.25);
  return { game, bot };
}

it('death and Continue clear an in-progress replay and keep previous favors', () => {
  const pastFavors = ['pub_shift_done', 'attic_inventory_done'];
  const { game, bot } = fromSave('cp_pub', [], pastFavors);
  const start = game.level.activities.find(a => a.id === 'pub_shift')!.stages[0].pos;
  const begin = () => {
    bot.go(start.x, start.z, { tol: 0.35 });
    expect(game.prompt?.label).toBe('Replay A Short Shift');
    bot.press('interact');
    expect(game.activity?.stage).toBe(1);
  };

  begin();
  // Apply lethal damage through the simulation at the current activity marker.
  bot.idle(1.5);
  game.player.health = 1;
  expect(game.hurtPlayer(start.x - 1, start.z)).toBe(true);
  bot.idle(1.5);
  expect(game.checkpointId).toBe('cp_pub');
  expect(game.activity).toBeNull();
  expect(game.localFavors()).toBe(2);

  begin();
  expect(game.continueGame()).toBe(true);
  expect(game.checkpointId).toBe('cp_pub');
  expect(game.activity).toBeNull();
  expect(game.localFavors()).toBe(2);
});

it('the guest badge needs three favors, safe play, and a clear landing', () => {
  const { game, bot } = fromSave('cp_pub', [], ['pub_shift_done', 'attic_inventory_done']);
  expect(game.returnToTown()).toBe(false);
  // Add a previously earned third favor, then exercise each gameplay state.
  game.flags.add(game.level.activities.find(a => a.id === 'commons_rally')!.flag);
  expect(game.localFavors()).toBe(3);
  game.bosses.francis.start();
  expect(game.returnToTown()).toBe(false);
  game.respawn();

  game.flags.add('rail_unlocked');
  game.board('stationA');
  expect(game.mode).toBe('rail');
  expect(game.returnToTown()).toBe(false);
  game.respawn();

  bot.idle(1.6);
  game.player.health = 1;
  expect(game.hurtPlayer(349, 353)).toBe(true);
  expect(game.returnToTown()).toBe(false);
  bot.idle(1.5);
  expect(game.checkpointId).toBe('cp_pub');

  const destination = game.level.checkpoints.find(c => c.id === 'cp_town')!.pos;
  const obstruction = makeBox('test_town_blocker', destination.x, destination.y + 1, destination.z, 0.8, 1, 0.8, 'stone');
  game.cols.push(obstruction);
  const before = { ...game.player.pos };
  expect(game.returnToTown()).toBe(false);
  expect(game.player.pos).toEqual(before);
  expect(game.checkpointId).toBe('cp_pub');
  obstruction.on = false;

  expect(game.returnToTown()).toBe(true);
  expect(game.checkpointId).toBe('cp_town');
  expect(game.zone).toBe('town');
});

it('requires the correct form, floor, and unobstructed path at an activity stage', () => {
  const { game, bot } = fromSave('cp_pub', ['francis']);
  const start = v3(352, 0, 354);
  const finish = v3(357.2, 0, 353);
  // Isolate each guard with a test course and local geometry in the public room.
  game.level.activities.push({
    id: 'state_test', name: 'State Test', zone: 'pub', flag: 'test_state_done', description: '', reward: '',
    stages: [{ pos: start, radius: 1.1 }, { pos: finish, radius: 1.35, form: 'upright' }],
  });
  bot.go(start.x, start.z, { tol: 0.3 });
  bot.press('interact');
  expect(game.activity?.stage).toBe(1);

  bot.go(finish.x, finish.z, { tol: 0.3 });
  expect(game.player.form).toBe('torso');
  expect(game.activity?.stage).toBe(1);

  bot.go(start.x, start.z, { tol: 0.3 });
  bot.press('form');
  expect(game.player.form).toBe('upright');
  const deck = makeBox('test_deck', finish.x, 1.8, finish.z, 0.7, 0.2, 0.7, 'plank');
  game.cols.push(deck);
  game.player.teleport(finish.x, 2 + game.player.r + 0.01, finish.z);
  bot.idle(0.2);
  expect(game.player.grounded).toBe(true);
  expect(game.activity?.stage).toBe(1);
  deck.on = false;

  const wall = makeBox('test_wall', 356.7, 1, finish.z, 0.1, 1, 1.5, 'stone');
  game.cols.push(wall);
  game.player.teleport(356.05, game.player.r + 0.01, finish.z);
  bot.idle(0.2);
  expect(game.activity?.stage).toBe(1);
  expect(game.flags.has('test_state_done')).toBe(false);
  wall.on = false;
  bot.go(finish.x, finish.z, { tol: 0.3 });
  expect(game.flags.has('test_state_done')).toBe(true);
});

it('repeated requests to enter, reload, and leave an interior keep one copy of its level data', () => {
  const { game, bot } = fromSave('cp_town');
  const counts = () => ({
    colliders: game.cols.length, props: game.level.props.length, signs: game.level.signs.length,
    pickups: game.pickups.length, posts: game.level.checkpoints.length,
    doors: game.level.doors.length, activities: game.level.activities.length,
  });
  const initial = counts();
  for (let visit = 0; visit < 2; visit++) {
    bot.go(40.5, -7.4, { tol: 0.35 });
    bot.press('interact');
    expect(game.zone).toBe('pub');
    expect(game.continueGame()).toBe(true);
    expect(game.zone).toBe('pub');
    bot.go(350, 355.05, { tol: 0.35 });
    bot.press('interact');
    expect(game.zone).toBe('town');
    expect(counts()).toEqual(initial);
  }
});

it.each([
  { defeated: ['francis', 'bat'], fallback: 'cp_lilith', zone: 'hollow' },
  { defeated: ['francis'], fallback: 'cp_town', zone: 'town' },
])('recovers a pre-latch World’s Edge save to $fallback', ({ defeated, fallback, zone }) => {
  const { game } = fromSave('cp_threshold', defeated);
  expect(game.flags.has('latch_gate')).toBe(false);
  expect(game.gateAmt.gate_threshold).toBe(0);
  expect(game.checkpointId).toBe(fallback);
  expect(game.zone).toBe(zone);
});
