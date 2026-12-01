import { expect, it } from 'vitest';
import { defaultLegacyJank, LEGACY_JANK, legacyJankEnabled, type LegacyJankSettings } from '../src/data/legacy-jank';
import { playerCameraOpacity } from '../src/render/characters';
import { Game } from '../src/sim/game';
import { emptyInput, type SimInput } from '../src/sim/player';
import { MemoryKV, SAVE_KEY } from '../src/sim/save';
import { loadSettings, saveSettings, SETTINGS_KEY } from '../src/ui/settings';

it('gives old and malformed settings the modern visual defaults', () => {
  const kv = new MemoryKV();
  kv.setItem(SETTINGS_KEY, JSON.stringify({ music: 0.4, aimAssist: false, bindings: { form: ['KeyC', 'ControlLeft'] } }));
  const migrated = loadSettings(kv);
  expect(migrated.music).toBe(0.4);
  expect(migrated.aimAssist).toBe(false);
  expect(migrated.bindings.form).toEqual(['KeyC']);
  expect(migrated.legacyJank).toEqual(defaultLegacyJank());

  kv.setItem(SETTINGS_KEY, JSON.stringify({ legacyJank: { enabled: 'true', effects: { closeHeroPop: null, looseCartWheels: 1 } } }));
  expect(loadSettings(kv).legacyJank).toEqual(defaultLegacyJank());
});

it('saves individual choices under the master switch and resets only Legacy Jank', () => {
  const kv = new MemoryKV();
  const settings = loadSettings(kv);
  settings.retro = true;
  settings.legacyJank.effects.closeHeroPop = true;
  saveSettings(kv, settings);
  let loaded = loadSettings(kv);
  expect(loaded.legacyJank.effects.closeHeroPop).toBe(true);
  expect(legacyJankEnabled(loaded.legacyJank, 'closeHeroPop')).toBe(false);
  loaded.legacyJank.enabled = true;
  saveSettings(kv, loaded);
  loaded = loadSettings(kv);
  expect(legacyJankEnabled(loaded.legacyJank, 'closeHeroPop')).toBe(true);
  expect(legacyJankEnabled(loaded.legacyJank, 'looseCartWheels')).toBe(false);
  loaded.legacyJank = defaultLegacyJank();
  saveSettings(kv, loaded);
  expect(loadSettings(kv).legacyJank).toEqual(defaultLegacyJank());
  expect(loadSettings(kv).retro).toBe(true);
});

it('uses the historical close-up cutoff while leaving the hero partially visible', () => {
  for (const upright of [false, true]) {
    expect(playerCameraOpacity(1.149, upright, true)).toBe(0.32);
    expect(playerCameraOpacity(1.15, upright, true)).toBe(playerCameraOpacity(1.15, upright));
    expect(playerCameraOpacity(1.149, upright)).toBeGreaterThan(0.32);
    expect(playerCameraOpacity(0.65, upright, true)).toBe(playerCameraOpacity(0.65, upright));
  }
});

it('replays the same steps and saves with independently matching NPC lines', () => {
  const play = (settings: LegacyJankSettings) => {
    const kv = new MemoryKV();
    const game = new Game(kv);
    game.legacyJank = settings;
    const step = (input: Partial<SimInput> = {}) => game.step(1 / 60, { ...emptyInput(), ...input });
    game.newGame();
    for (let i = 0; i < 60; i++) step();
    step({ skip: true });
    const dialogue = LEGACY_JANK.map(({ npcId }) => {
      const { pos } = game.level.npcs.find(npc => npc.id === npcId)!;
      // Start each optional interaction from the same known spot.
      game.player.teleport(pos.x, pos.y + game.player.r, pos.z);
      step({ interact: true });
      expect(game.mode).toBe('dialogue');
      const lines = game.dialogue!.lines.map(({ text }) => text);
      step({ skip: true });
      return lines;
    });
    for (let i = 0; i < 24; i++) step({ mx: -0.3, mz: 0.45 });
    game.save();
    const { pos, vel, health, form } = game.player;
    const state = { pos, vel, health, form, time: game.time, mode: game.mode, save: kv.getItem(SAVE_KEY) };
    return { dialogue, state };
  };
  const modern = play(defaultLegacyJank());
  for (const [enabled, closeHeroPop, looseCartWheels] of [
    [false, true, true], [true, true, false], [true, false, true], [true, true, true],
  ]) {
    const settings = { enabled, effects: { closeHeroPop, looseCartWheels } };
    const trial = play(settings);
    expect(trial.state).toEqual(modern.state);
    expect(trial.dialogue).toEqual(LEGACY_JANK.map(({ id, line }, i) =>
      legacyJankEnabled(settings, id) ? [...modern.dialogue[i], line.text] : modern.dialogue[i]));
  }
});
