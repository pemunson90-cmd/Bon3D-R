import { describe, expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { makeBox } from '../src/sim/colliders';
import { emptyInput } from '../src/sim/player';
import { MemoryKV, SAVE_KEY, loadSave } from '../src/sim/save';

const DT = 1 / 60;

function fresh(kv = new MemoryKV()) {
  const game = new Game(kv);
  game.newGame();
  game.mode = 'play';
  return game;
}

function idle(game: Game, frames = 30) {
  for (let i = 0; i < frames; i++) game.step(DT, emptyInput());
}

function checkpointSounds(game: Game) {
  return game.events.filter(e => e.t === 'sfx' && e.id === 'checkpoint');
}

describe('checkpoint reach and selection', () => {
  it('saves once on crossing into town, including a return across the removed post', () => {
    const game = fresh();
    for (const x of [27, 28.4, 29.8]) {
      game.player.teleport(x, 0.51, 0);
      idle(game);
      expect(game.checkpointId).toBe('cp_spawn');
    }
    for (const x of [30.2, 32.4, 28.4, 32.4]) {
      game.player.teleport(x, 0.51, 0);
      idle(game);
      expect(game.checkpointId).toBe('cp_town');
    }
    expect(checkpointSounds(game)).toHaveLength(1);
  });

  it('resolves old Causeway saves in memory and preserves both slots until the next save', () => {
    const kv = new MemoryKV();
    const original = fresh(kv).serialize();
    kv.setItem(SAVE_KEY, JSON.stringify({ ...original, checkpointId: 'cp_causeway', flags: ['broken:bramble_2'] }));
    const before = new Map(kv.m);
    const game = new Game(kv);
    expect(game.continueGame()).toBe(true);
    expect(game.checkpointId).toBe('cp_town');
    expect(game.player.pos).toMatchObject({ x: 32.4, z: 0 });
    expect(game.player.yaw).toBeCloseTo(Math.PI / 2);
    expect(kv.m).toEqual(before);
    game.save();
    expect(loadSave(kv).data).toMatchObject({ checkpointId: 'cp_town', flags: ['broken:bramble_2'] });
  });

  it('activates at 2.3 m on approach only after the player lands on the checkpoint floor', () => {
    const game = fresh();
    game.player.teleport(34.7, 1.2, 0);
    idle(game, 1);
    expect(game.checkpointId).toBe('cp_spawn');
    idle(game);
    expect(game.checkpointId).toBe('cp_town');
  });

  it('does not activate through a solid wall or from a different floor', () => {
    const game = fresh();
    game.cols.push(makeBox('checkpoint_wall', 33.55, 1, 0, 0.15, 1, 0.9, 'stone'));
    game.player.teleport(34.7, 0.51, 0);
    idle(game);
    expect(game.checkpointId).toBe('cp_spawn');

    game.cols.pop();
    game.cols.push(makeBox('checkpoint_upper_floor', 34, 0.6, 0, 1.5, 0.6, 1.2, 'stone'));
    game.player.teleport(34.7, 1.71, 0);
    idle(game);
    expect(game.player.grounded).toBe(true);
    expect(game.checkpointId).toBe('cp_spawn');
  });
});

describe('checkpoint recovery', () => {
  it('protects a grounded player on the first frame they reach an eligible checkpoint', () => {
    const game = fresh();
    game.defeated.add('lilith');
    game.flags.add('latch_gate');
    game.repairDerived();
    game.player.health = 1;
    game.player.teleport(-72.4, 8.5, 0.6);

    const biter = game.enemies.find(e => e.def.id === 'biter_3')!;
    biter.pos = { x: -72.8, y: 8, z: 0.6 };
    biter.prev = { ...biter.pos };
    biter.state = 'lunge'; biter.t = 0.3; biter.vx = 7;

    idle(game, 1);
    expect(game.checkpointId).toBe('cp_threshold');
    expect(game.deadT).toBe(0);
    expect(game.player.health).toBe(game.player.maxHealth);
    expect(biter.pos).toEqual(biter.def.home);
  });

  it('continues the existing World’s Edge checkpoint ID safely, repels a lunge and resets enemies on retry', () => {
    const kv = new MemoryKV();
    const original = fresh(kv);
    for (const id of ['francis', 'bat', 'lilith']) original.defeated.add(id);
    original.flags.add('latch_gate');
    original.repairDerived();
    original.recomputeCaps();
    original.player.setForm('upright', original.cols, true);
    original.activateCheckpoint('cp_threshold', false);

    const game = new Game(kv);
    expect(game.continueGame()).toBe(true);
    expect(game.checkpointId).toBe('cp_threshold');
    expect(game.player.pos).toMatchObject({ x: -71, z: 0.6 });
    expect(game.player.form).toBe('upright');
    expect(game.player.invuln).toBe(1.5);

    const cp = game.level.checkpoints.find(c => c.id === 'cp_threshold')!;
    const biter = game.enemies.find(e => e.def.id === 'biter_3')!;
    for (const enemy of game.enemies.filter(e => e.def.needFlag === 'latch_gate')) {
      expect(Math.hypot(enemy.pos.x - cp.pos.x, enemy.pos.z - cp.pos.z)).toBeGreaterThan(5.5);
    }
    idle(game, 180);
    expect(game.player.grounded).toBe(true);
    expect(game.player.health).toBe(game.player.maxHealth);
    expect(game.player.invuln).toBeLessThanOrEqual(0);

    game.player.teleport(cp.pos.x - 2.5, cp.pos.y + game.player.r, cp.pos.z);
    biter.pos = { x: cp.pos.x - 2.65, y: cp.pos.y, z: cp.pos.z };
    biter.state = 'lunge'; biter.t = 0.3; biter.vx = 7; biter.vz = 0;
    idle(game, 1);
    expect(biter.state).toBe('recover');
    expect(biter.pos.x).toBeLessThan(cp.pos.x - 2.6);
    expect(game.player.health).toBe(game.player.maxHealth);

    game.player.health = 1;
    game.player.teleport(-74, 8.4, 0);
    expect(game.hurtPlayer(-75, 0)).toBe(true);
    idle(game, 95);
    expect(game.player.pos).toMatchObject({ x: cp.pos.x, z: cp.pos.z });
    expect(game.player.health).toBe(game.player.maxHealth);
    expect(game.player.invuln).toBeGreaterThan(1);
    expect(biter.pos).toEqual(biter.def.home);
    expect(biter.vx).toBe(0);
    idle(game, 180);
    expect(game.player.health).toBe(game.player.maxHealth);
  });

  it('keeps every authored save ID on stable ground in both forms', () => {
    const game = fresh();
    for (const id of ['francis', 'bat', 'lilith']) game.defeated.add(id);
    for (const flag of ['gong_arena', 'lever_tower', 'latch_gate']) game.flags.add(flag);
    // Later regions add posts that need their own earned flag (Crypt permit, bank dock, finale readiness).
    // Earn them all here; the unearned fallback is covered in tests/save-persistence.test.ts.
    for (const cp of game.level.checkpoints) if (cp.needFlag) game.flags.add(cp.needFlag);
    for (const bone of ['lumbar', 'sword', 'arms']) game.bones.add(bone);
    game.flags.add('gb_upper_reached');
    game.repairDerived();
    game.recomputeCaps();
    for (const cp of game.level.checkpoints) {
      for (const form of ['torso', 'upright'] as const) {
        game.player.setForm(form, game.cols, true);
        game.activateCheckpoint(cp.id, false);
        game.respawn();
        expect(game.checkpointId).toBe(cp.id);
        expect(game.player.form).toBe(form);
        idle(game, 15);
        expect(game.player.grounded, cp.id).toBe(true);
        // Same tolerance as Game.checkpointLanding: a post may sit up to 0.2 m off its floor (some floors are at 0.05).
        expect(Math.abs(game.player.pos.y - game.player.r - cp.pos.y), cp.id).toBeLessThanOrEqual(0.2);
      }
    }
  }, 30000);

  it('keeps a locked threshold from activating and falls back if an old landing becomes blocked', () => {
    const game = fresh();
    game.player.teleport(-71, 8.51, 0.6);
    idle(game);
    expect(game.checkpointId).toBe('cp_spawn');
    game.activateCheckpoint('cp_lilith', false);
    game.cols.push(makeBox('blocked_landing', -54, 9, -11.2, 0.7, 1, 0.7, 'stone'));
    game.respawn();
    expect(game.checkpointId).toBe('cp_spawn');
    expect(game.player.pos).toEqual(game.level.spawn);
  });
});
