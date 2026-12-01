// Bounded B2 verification. Outdoor setup uses explicit save/position fixtures;
// room routes below use only the public input step, with no reward/position injection inside.
import { describe, it, expect } from 'vitest';
import { Game } from '../src/sim/game';
import { InteriorGame } from '../src/sim/interior-game';
import { interiorStorage, INTERIOR_SAVE_PREFIX } from '../src/sim/interior-save';
import { MemoryKV, SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, loadSave, writeSave, validate } from '../src/sim/save';
import { emptyInput, SimInput } from '../src/sim/player';
import { RoomId } from '../src/data/interiors';
import { sphereBlocked, surfaceBelow } from '../src/sim/colliders';

const step = (g: Game, input: Partial<SimInput> = {}, n = 1) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, { ...emptyInput(), ...input });
};
function fixture(legs = false) {
  const raw = new MemoryKV(), old = new Game(raw);
  old.newGame(); old.mode = 'play'; old.cutscene = null;
  old.bones.add('lumbar'); old.bones.add('sword');
  if (legs) old.bones.add('legs');
  old.repairDerived(); old.recomputeCaps();
  old.checkpointId = 'cp_town'; old.save();
  const kv = interiorStorage(raw), game = new InteriorGame(kv);
  expect(game.continueGame()).toBe(true);
  return { raw, kv, game, original: raw.getItem(SAVE_KEY) };
}
function enter(g: InteriorGame, id: RoomId) {
  const r = g.rooms.find(r => r.id === id)!;
  // Outdoor approach fixture only. Entry itself goes through the shared Interact action.
  g.player.teleport(r.entrance.pos.x, 0.6, r.entrance.pos.z + (r.entrance.yaw ? -0.8 : 0.8), r.entrance.yaw + Math.PI);
  step(g, {}, 30); step(g, { interact: true });
  expect(g.transition).not.toBeNull(); step(g, {}, 100);
  expect(g.room?.id).toBe(id); step(g, {}, 20);
}
function walk(g: Game, x: number, z: number, max = 600) {
  let i = 0;
  for (; i < max; i++) {
    const dx = x - g.player.pos.x, dz = z - g.player.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.2) break;
    const speed = Math.min(1, d * 1.5);
    step(g, { mx: dx / d * speed, mz: dz / d * speed });
  }
  expect(i, `walk to ${x}, ${z}, actual ${JSON.stringify(g.player.pos)}`).toBeLessThan(max);
  step(g, {}, 20);
}
function pubRun(g: InteriorGame) {
  walk(g, 0, 4); step(g, { charge: true, mz: -1 }, 65);
  step(g, { mz: -1 }, 90);
  expect(g.bellCount).toBe(3);
  walk(g, 0, -10.5); walk(g, 4.2, -10.5); walk(g, 4.2, -8.6);
  step(g, { interact: true });
}

describe('opt-in B2 rooms', () => {
  it('imports schema 1 once and never writes or clears the original slots', () => {
    const { raw, kv, game, original } = fixture();
    game.newGame(); game.wipeSave();
    expect(raw.getItem(SAVE_KEY)).toBe(original);
    expect(interiorStorage(raw).getItem(SAVE_KEY)).toBeNull();
    expect(validate(loadSave(raw).data)).toBe(true);
    expect(kv.getItem(SAVE_KEY)).toBeNull();
  });
  it('default Game stays outdoors with the same totals and checkpoint data', () => {
    const { game, kv } = fixture();
    const base = new Game(kv); base.continueGame();
    expect(base.total('fragment')).toBe(40); expect(base.total('funny')).toBe(3);
    expect(base.stats().memosTotal).toBe(2);
    expect(game.level.checkpoints).toEqual(base.level.checkpoints);
    expect(game.cols).toEqual(base.cols);
  });
  it('does not quarantine or overwrite corrupt original saves while importing', () => {
    const raw = new MemoryKV(); raw.setItem(SAVE_KEY, 'broken original'); raw.setItem(BACKUP_KEY, 'broken backup');
    const kv = interiorStorage(raw);
    expect(raw.getItem(SAVE_KEY)).toBe('broken original'); expect(raw.getItem(BACKUP_KEY)).toBe('broken backup');
    expect(raw.getItem(CORRUPT_KEY)).toBeNull(); expect(loadSave(kv).data).toBeNull();
  });
  it('authored room spawns and outdoor returns have floors and clearance for both forms', () => {
    const { game: g } = fixture(true);
    for (const room of g.rooms) for (const form of ['torso', 'upright'] as const) {
      const r = form === 'torso' ? 0.5 : 0.4;
      for (const [cols, point] of [[room.colliders, room.spawn], ...room.doors.map(d => [g.level.colliders, d.destination] as const)] as const) {
        const p = point.pos, y = p.y + r + 0.08;
        expect(sphereBlocked(cols, p.x, y, p.z, r)).toBe(false);
        if (form === 'upright') expect(sphereBlocked(cols, p.x, y + 1, p.z, r)).toBe(false);
        expect(surfaceBelow(cols, p.x, y, p.z, 2)).toBeCloseTo(p.y, 2);
      }
    }
  });
  it('ram route earns one persisted House Tab, refills ribs, opens the side exit', () => {
    const { game: g, kv, raw, original } = fixture(); enter(g, 'stiff-upper-lip');
    const checkpoint = g.checkpointId;
    pubRun(g);
    expect(g.flags.has('b2:pub:tab')).toBe(true);
    expect(g.total('fragment')).toBe(40); expect(g.total('funny')).toBe(3);
    g.player.health = 1; step(g, {}, 20); step(g, { interact: true });
    expect(g.player.health).toBe(g.player.maxHealth);
    const resumed = new InteriorGame(kv); expect(resumed.continueGame()).toBe(true);
    expect(resumed.room?.id).toBe('stiff-upper-lip');
    expect(resumed.flags.has('b2:pub:tab')).toBe(true);
    walk(g, 4.2, -11.5); walk(g, 8.8, -11.5); step(g, { interact: true }); step(g, {}, 80);
    expect(g.room).toBeNull(); expect(g.player.pos.x).toBeCloseTo(38);
    expect(g.checkpointId).toBe(checkpoint);
    expect(raw.getItem(SAVE_KEY)).toBe(original);
    enter(g, 'stiff-upper-lip');
    expect(g.flags.has('b2:pub:tab')).toBe(true);
    expect([...g.flags].filter(f => f === 'b2:pub:tab')).toHaveLength(1);
  });
  it('attic is traversable with legs using the ramp, jump, bridge and shortcut', () => {
    const { game: g, kv } = fixture(true); enter(g, 'borrowed-room');
    step(g, { form: true }); walk(g, -6.4, 7); walk(g, -6.4, -2.8);
    expect(g.player.pos.y - g.player.r).toBeCloseTo(3, 1);
    step(g, { mx: 1 }, 18);
    step(g, { mx: 1, jump: true, jumpHeld: true });
    step(g, { mx: 1, jumpHeld: true }, 42);
    step(g, {}, 25);
    expect(g.player.pos.y - g.player.r, JSON.stringify(g.player.pos)).toBeGreaterThan(4);
    walk(g, 1.5, -2.8); walk(g, 1.5, -9.8);
    step(g, { interact: true }); expect(g.flags.has('b2:attic:key')).toBe(true);
    const reload = new InteriorGame(kv); reload.continueGame();
    expect(reload.room?.id).toBe('borrowed-room'); expect(reload.flags.has('b2:attic:key')).toBe(true);
    walk(g, 4.7, -10.7); step(g, { interact: true }); step(g, {}, 80);
    expect(g.room).toBeNull(); expect(g.player.pos.x).toBeCloseTo(40.4);
  });
  it('front doors return either form safely; room death and pause restart use the original checkpoint', () => {
    const { game: g, kv } = fixture(true);
    for (const id of ['stiff-upper-lip', 'borrowed-room'] as const) {
      enter(g, id); const r = g.room!; const cp = g.checkpointId;
      step(g, { form: true }); walk(g, 0, 11.2); step(g, { interact: true }); step(g, {}, 80);
      expect(g.room).toBeNull(); expect(g.player.pos.x).toBeCloseTo(r.returnPoint.pos.x);
      expect(g.checkpointId).toBe(cp);
      enter(g, id); g.player.health = 1; g.player.invuln = 0;
      g.hurtPlayer(2, 9); step(g, {}, 100);
      expect(g.room).toBeNull(); expect(g.checkpointId).toBe(cp);
      const reload = new InteriorGame(kv); reload.continueGame(); expect(reload.room).toBeNull();
      enter(g, id); g.respawn(); expect(g.room).toBeNull(); expect(g.checkpointId).toBe(cp);
    }
  });
  it('invalid room metadata falls back to the original checkpoint; flags survive old readers', () => {
    const { game: g, kv, raw } = fixture();
    const d = { ...g.serialize(), flags: ['b2:pub:tab'], b2Interior: { version: 1, roomId: 'missing-room' } };
    writeSave(kv, d);
    expect(g.continueGame()).toBe(true); expect(g.room).toBeNull(); expect(g.checkpointId).toBe('cp_town');
    const oldReader = new Game(kv); oldReader.continueGame(); oldReader.save();
    expect(oldReader.flags.has('b2:pub:tab')).toBe(true);
    expect(raw.getItem(INTERIOR_SAVE_PREFIX + SAVE_KEY)).not.toBeNull();
  });
});
