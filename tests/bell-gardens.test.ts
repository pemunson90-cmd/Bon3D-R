import { describe, expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { BELL_GARDEN_ROUTES } from '../src/sim/bell-gardens';
import { terrainHeight } from '../src/sim/terrain';
import { sphereVs } from '../src/sim/colliders';
import { CameraRig } from '../src/render/camera';
import { gardenProp } from '../src/render/garden-props';
import { emptyInput } from '../src/sim/player';
import { Bot, DT } from './bot';

function fromTown(standing: boolean) {
  const store = new MemoryKV(), game = new Game(store);
  game.newGame(); game.checkpointId = 'cp_town'; game.flags.add('gong_arena');
  game.bones.add('lumbar').add('sword');
  if (standing) game.defeated.add('francis');
  game.repairDerived(); game.save(); expect(game.continueGame()).toBe(true);
  const bot = new Bot(game); bot.idle(0.3);
  if (standing) bot.press('form');
  return { game, bot, store };
}
function walk(bot: Bot, points: [number, number][]) {
  for (const [x, z] of points) bot.go(x, z, { guard: false, timeout: 16 });
}
const toBell: [number, number][] = [[39, 3], [49, 3], [50, 6], [56, 7], [58, 9], [64, 10], [69, 15], [76, 12], [83, 14], [90, 17], [94, 23], [94, 31]];

describe('Bell Gardens through normal world paths', () => {
  it.each([false, true])('walks the long ridge and the reverse meadow route from town (standing %s)', standing => {
    const { game, bot } = fromTown(standing);
    walk(bot, toBell); walk(bot, BELL_GARDEN_ROUTES.ridge);
    walk(bot, [...BELL_GARDEN_ROUTES.meadow].reverse());
    expect(game.zone).toBe('town'); expect(game.checkpointId).toBe('cp_bell_gardens');
    expect(bot.deaths).toBe(0); expect(bot.hurt).toBe(0);
    expect(game.player.form).toBe(standing ? 'upright' : 'torso');
    expect(game.count('fragment')).toBe(1); // the original town-route pickup, no new collectible IDs
  });

  it('explains the route, gates the round by recovered legs, and completes/reloads/uses its return', () => {
    const { game, bot, store } = fromTown(false);
    walk(bot, toBell); walk(bot, [[104, 32], [110, 32], [113, 34]]); bot.brake(); bot.press('interact');
    expect(game.activity).toBeNull();
    walk(bot, [[108.5, 36], [109.5, 38.2]]); bot.brake(); bot.press('interact');
    expect(game.dialogue?.lines[0].who).toBe('PLOT INSPECTOR'); bot.settle();
    walk(bot, [[113, 34], [126, 39], [136, 47], [136, 50.5]]); bot.brake();
    expect(game.prompt?.kind).toBe('door');
    game.step(DT, { ...emptyInput(), interact: true });
    expect(game.events).toContainEqual(expect.objectContaining({
      t: 'toast', text: 'Finish Plot Inspection to open this return to Dead End. The meadow path is always open.',
    }));
    expect(game.checkpointId).toBe('cp_bell_gardens');
    expect(Math.hypot(game.player.pos.x - 136, game.player.pos.z - 50.5)).toBeLessThan(1);
    expect(game.flags.has('bell_garden_round_done')).toBe(false);
    // Continue a legitimate post-Francis save at the new checkpoint; no teleports during the round.
    game.defeated.add('francis'); game.repairDerived(); game.save(); expect(game.continueGame()).toBe(true); bot.settle();
    bot.press('form'); walk(bot, [[113, 34]]); bot.brake(); bot.press('interact');
    expect(game.activity?.id).toBe('bell_garden_round');
    bot.press('form'); walk(bot, [[116, 36.4], [116, 39.2], [126, 39]]);
    expect(game.activity?.stage).toBe(3);
    bot.press('form'); walk(bot, [[136, 47], [132, 57]]);
    bot.press('form'); walk(bot, [[121, 62], [109, 60]]);
    bot.press('form'); walk(bot, [[102, 45], [108, 44], [112, 42], [113, 40], [111, 39], [108.5, 36], [113, 34]]);
    expect(game.activity).toBeNull(); expect(game.flags.has('bell_garden_round_done')).toBe(true);
    expect(game.localFavors()).toBe(1); expect(game.player.health).toBe(game.player.maxHealth);
    expect(bot.deaths).toBe(0); expect(bot.hurt).toBe(0);
    const restored = new Game(store); expect(restored.continueGame()).toBe(true);
    expect(restored.flags.has('bell_garden_round_done')).toBe(true);
    expect(restored.checkpointId).toBe('cp_bell_gardens');
    const back = new Bot(restored); back.settle(); walk(back, [[113, 34], [126, 39], [136, 47], [136, 50.5]]); back.brake();
    expect(restored.prompt?.kind).toBe('door'); back.press('interact'); back.idle(0.6);
    expect(restored.checkpointId).toBe('cp_town'); expect(restored.zone).toBe('town');
    expect(Math.hypot(restored.player.pos.x - 32.4, restored.player.pos.z)).toBeLessThan(0.2);
  });

  it('keeps the new grounded checkpoint safe and the actual camera clear at the keeper and lookout', () => {
    const { game } = fromTown(true), ground = game.cols.find(c => c.id === 'b1_ground')!.terrain!;
    const cp = game.level.checkpoints.find(c => c.id === 'cp_bell_gardens')!;
    game.checkpointId = cp.id; game.save(); expect(game.continueGame()).toBe(true);
    const bot = new Bot(game); bot.idle(2);
    expect(bot.deaths).toBe(0); expect(bot.hurt).toBe(0); expect(game.player.grounded).toBe(true);
    for (const [x, z] of [[109.5, 38.2], [136, 47]]) {
      const floor = terrainHeight(ground, x, z)!;
      game.player.teleport(x, floor + game.player.r, z, Math.PI / 2);
      const camera = new CameraRig(); camera.snapBehind(game.player.yaw);
      for (let i = 0; i < 90; i++) camera.update(game, 0, 0, 1 / 60, { sens: 1, invertX: false, invertY: false, auto: false, lock: false, shakeScale: 0, dist: 5 }, 0, false);
      const p = camera.cam.position, contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
      expect(game.cols.some(c => c.on && !c.noCam && sphereVs(c, p.x, p.y, p.z, 0.18, contact))).toBe(false);
    }
    for (const name of ['bell_flowers', 'bell_tender', 'wind_harp']) {
      const parts = gardenProp(name)!; expect(parts.length).toBeGreaterThan(2);
      for (const part of parts) { part.computeBoundingBox(); expect(Number.isFinite(part.boundingBox!.max.y)).toBe(true); part.dispose(); }
    }
  });
});
