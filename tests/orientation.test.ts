import { describe, it, expect } from 'vitest';
import { Game } from '../src/sim/game';
import { MemoryKV, SAVE_KEY, BACKUP_KEY, CORRUPT_KEY } from '../src/sim/save';
import { makeBox, surfaceBelow } from '../src/sim/colliders';
import { FieldGuide, relativeNote, compass } from '../src/orientation/guide';
import { candidateStorage, CANDIDATE_PREFIX } from '../src/orientation/storage';
import { sketch } from '../src/orientation/view';

function setup() {
  const raw = new MemoryKV(), game = new Game(candidateStorage(raw));
  game.newGame(); game.mode = 'play'; game.cutscene = null;
  game.player.pos = { x: 0, y: 0.5, z: 13 }; game.player.grounded = true;
  return { raw, game, guide: new FieldGuide(game) };
}

describe('orientation candidate delivery questions', () => {
  it('is off on a fresh run and never reveals a remote landmark, name, count or route', () => {
    const { game, guide } = setup();
    expect(guide.observe(true)).toEqual([]);
    guide.setEnabled(true);
    expect(guide.discovered.map(l => l.id)).toEqual(['crater']);
    const html = sketch(game, guide.discovered);
    expect(html).toContain('The Big Finish crater');
    expect(html).not.toMatch(/Belfry|Old Flame|Station|polyline|marker-end/);
    guide.setEnabled(false);
    game.player.pos = { x: 32.4, y: 0.5, z: 0 };
    expect(guide.observe(true)).toEqual([]);
    expect(guide.discovered).toHaveLength(1);
  });

  it('rejects other floors, airborne players, walls, dead players and dialogue', () => {
    const { game, guide } = setup();
    game.player.pos = { x: 0, y: 6, z: 13 };
    guide.setEnabled(true); expect(guide.discovered).toHaveLength(0);
    game.player.pos = { x: 2, y: 0.5, z: 13 }; game.player.grounded = false;
    expect(guide.observe(true)).toEqual([]);
    game.player.grounded = true;
    const wall = makeBox('guide_test_wall', 1, 1.2, 13, 0.2, 1.2, 2, 'ruin');
    game.cols = [...game.cols, wall];
    expect(guide.observe(true)).toEqual([]);
    wall.on = false; game.deadT = 0.1;
    expect(guide.observe(true)).toEqual([]);
    game.deadT = 0; game.mode = 'dialogue';
    expect(guide.observe(true)).toEqual([]);
    game.mode = 'play'; expect(guide.observe(true)).toEqual(['The Big Finish crater']);
    expect(guide.observe(true)).toEqual([]);
  });

  it('round-trips notes and opt-in state, retains them on death, and clears them for New Game', () => {
    const { game, guide, raw } = setup(); guide.setEnabled(true);
    const resumed = new Game(candidateStorage(raw));
    expect(resumed.continueGame()).toBe(true);
    const journal = new FieldGuide(resumed);
    expect(journal.enabled).toBe(true); expect(journal.discovered.map(l => l.id)).toEqual(['crater']);
    resumed.respawn(); expect(journal.discovered).toHaveLength(1);
    journal.setEnabled(false); expect(journal.discovered).toHaveLength(1);
    resumed.newGame(); expect(journal.enabled).toBe(false); expect(journal.discovered).toHaveLength(0);
    expect(game.flags.has('orientation:recording')).toBe(true);
  });

  it('keeps the regular save, backup, corrupt slot and settings byte-for-byte separate', () => {
    const { raw, game, guide } = setup();
    const keys = [SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, 'bon3dr.settings.v1'];
    keys.forEach(k => raw.setItem(k, 'regular:' + k));
    guide.setEnabled(true); game.save(); game.wipeSave();
    keys.forEach(k => expect(raw.getItem(k)).toBe('regular:' + k));
    expect(raw.getItem(CANDIDATE_PREFIX + SAVE_KEY)).toBe(null);
    const scoped = candidateStorage(raw); scoped.setItem('settings', 'candidate');
    expect(raw.getItem(CANDIDATE_PREFIX + 'settings')).toBe('candidate');
  });

  it('reports cardinal directions and vertical separation without promising a route', () => {
    const { guide } = setup(), crater = guide.landmarks[0];
    expect(compass(0, -10)).toBe('north'); expect(compass(10, 0)).toBe('east');
    expect(compass(0, 10)).toBe('south'); expect(compass(-10, 0)).toBe('west');
    expect(relativeNote({ x: 0, y: 8.5, z: 23 }, 8, crater)).toBe('About 10 m north of you, 8 m below you.');
  });

  it('records once without changing checkpoint, progression, camera inputs or physical state', () => {
    const { game, guide } = setup();
    const before = { checkpoint: game.checkpointId, pos: { ...game.player.pos }, health: game.player.health,
      bones: [...game.bones], collected: [...game.collected], mode: game.mode, cols: game.cols.map(c => c.on) };
    guide.setEnabled(true); guide.observe(true);
    expect({ checkpoint: game.checkpointId, pos: { ...game.player.pos }, health: game.player.health,
      bones: [...game.bones], collected: [...game.collected], mode: game.mode, cols: game.cols.map(c => c.on) }).toEqual(before);
  });

  it('has a real floor and an unobstructed discovery spot for every registered landmark', () => {
    const { game, guide } = setup(); guide.setEnabled(true);
    for (const landmark of guide.landmarks) {
      const spot = landmark.arrival ?? landmark.pos;
      const floor = surfaceBelow(game.cols, spot.x, spot.y + 0.1, spot.z, 2);
      expect(floor, landmark.id + ' floor').not.toBe(null);
      expect(Math.abs(floor! - spot.y), landmark.id + ' floor height').toBeLessThan(0.3);
      game.player.pos = { x: spot.x, y: floor! + game.player.r, z: spot.z };
      guide.observe(true);
      expect(guide.discovered.map(l => l.id), landmark.id + ' recordable').toContain(landmark.id);
    }
    // These are grounded geometry fixtures, not a replay of travel between landmarks.
  });
});
