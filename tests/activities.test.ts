import { describe, it, expect } from 'vitest';
import { Game } from '../src/sim/game';
import { MemoryKV, SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, loadSave } from '../src/sim/save';
import { emptyInput } from '../src/sim/player';
import { ACTIVITIES, badgeFlag } from '../src/activities/defs';
import { activityStorage, previewActivity, PROTOTYPE_PREFIX } from '../src/activities/prototype';
import { prepareTrial, playTrial } from './activities-driver';
import { Bot } from './bot';
import { touchButtons } from '../src/input/touch-layout';

const candidate = (kv = new MemoryKV()) => new Game(kv, { activities: true });

describe('B3 optional activities: playable state and integration boundary', () => {
  for (const id of ['torso', 'standing', 'wing'] as const) {
    it(`${id}: ordinary inputs finish and badge survives reload, without changing original totals`, () => {
      const kv = new MemoryKV(), g = candidate(kv), b = prepareTrial(g, id);
      g.player.health = 2; g.activities!.active!.health = 2;
      playTrial(b, id);
      expect(g.activities!.active).toBeNull();
      expect(g.player.health).toBe(g.player.maxHealth);
      expect([g.total('fragment'), g.total('funny'), g.stats().memosTotal]).toEqual([40, 3, 2]);
      expect(g.sliceComplete).toBe(false);
      const reload = candidate(kv); expect(reload.continueGame()).toBe(true);
      expect(reload.flags.has(badgeFlag(id))).toBe(true);
      expect(reload.activities!.active).toBeNull();
      expect(reload.activities!.count(reload)).toBe(1);
      console.log(`${id}: ${b.t.toFixed(2)}s, ${b.hurt} hits, ${b.deaths} deaths`);
    });
  }
  it('default-off simulation follows the same inputs and durable state as an idle candidate', () => {
    const plain = new Game(), g = candidate();
    plain.newGame(); g.newGame();
    for (let i = 0; i < 150; i++) { const input = { ...emptyInput(), skip: i === 60, mx: i > 80 ? 0.3 : 0 }; plain.step(1 / 60, input); g.step(1 / 60, input); }
    expect(plain.activities).toBeNull();
    expect(g.serialize()).toEqual(plain.serialize()); expect(g.player.pos).toEqual(plain.player.pos);
    expect(g.level.colliders).toEqual(plain.level.colliders);
  });
  it('locks require earned anatomy and current shape; starting on another floor is rejected', () => {
    const g = candidate(); previewActivity(g, 'torso'); const b = new Bot(g); b.idle(0.5);
    const standing = ACTIVITIES[1];
    g.player.teleport(standing.start.x, 0.5, standing.start.z); b.idle(0.3);
    g.activities!.start(g, standing); expect(g.activities!.active).toBeNull();
    previewActivity(g, 'standing'); b.idle(0.4); b.press('form');
    g.activities!.start(g, standing); expect(g.activities!.active).toBeNull();
    const wing = ACTIVITIES[2];
    g.player.teleport(wing.start.x, 0.5, wing.start.z); g.player.grounded = true;
    g.activities!.start(g, wing); expect(g.activities!.active).toBeNull();
  });
  it('the trial uses the existing touch interact action and preserves the original controls', () => {
    const g = candidate(); previewActivity(g, 'torso'); new Bot(g).idle(0.5);
    expect(g.prompt?.kind).toBe('activity');
    const buttons = touchButtons(g);
    expect(buttons.show.interact).toBe(true); expect(buttons.labels.interact).toBe('TRIAL');
    expect(buttons.show.charge).toBe(true); expect(buttons.labels.charge).toBe('BRAKE');
    expect(buttons.show.form).toBe(false);
    g.step(1 / 60, { ...emptyInput(), interact: true });
    expect(g.choice?.description).toContain('Roll through'); expect(g.mode).toBe('choice');
    g.pickChoice(1); expect(g.activities!.active).toBeNull(); expect(g.mode).toBe('play');
  });
  it('future targets, wrong height and a fly-over cannot count as ordered ground landings', () => {
    const g = candidate(), b = prepareTrial(g, 'standing'), a = g.activities!;
    const final = ACTIVITIES[1].targets.at(-1)!;
    g.player.teleport(final.pos.x, final.pos.y + g.player.r, final.pos.z); b.idle(0.1);
    expect(a.active!.index).toBe(0);
    const t = ACTIVITIES[1].targets[0];
    g.player.teleport(t.pos.x, t.pos.y + 4, t.pos.z); b.step();
    expect(a.active!.index).toBe(0);
    g.player.teleport(t.pos.x, 0.4, t.pos.z); g.player.grounded = true; a.step(g, 1 / 60);
    expect(a.active!.index).toBe(0); expect(a.count(g)).toBe(0);
  });
  it('Wing rings require actual glide, not merely visiting their coordinates', () => {
    const g = candidate(); prepareTrial(g, 'wing');
    const t = ACTIVITIES[2].targets[0];
    g.player.teleport(t.pos.x, t.pos.y + g.player.r, t.pos.z);
    g.activities!.step(g, 1 / 60); expect(g.activities!.active!.index).toBe(0);
  });
  it('pauses clocks in dialogue and cancels on timeout, damage, form change and respawn', () => {
    const g = candidate(); const b = prepareTrial(g, 'torso');
    const elapsed = g.activities!.active!.elapsed;
    g.say([{ who: 'Trial', text: 'Pause check' }]); b.idle(0.1);
    expect(g.activities!.active!.elapsed).toBe(elapsed); b.settle();
    g.activities!.active!.elapsed = 45; b.step(); expect(g.activities!.active).toBeNull();
    prepareTrial(g, 'torso'); g.hurtPlayer(10, 10); b.step(); expect(g.activities!.active).toBeNull();
    prepareTrial(g, 'standing'); b.press('form'); expect(g.activities!.active).toBeNull();
    prepareTrial(g, 'torso'); g.respawn(); expect(g.activities!.active).toBeNull();
  });
  it('partial trials do not survive Continue or New Game; earned flags do not duplicate rewards', () => {
    const kv = new MemoryKV(), g = candidate(kv), b = prepareTrial(g, 'torso');
    b.go(4, -1); expect(g.activities!.active!.index).toBe(1); g.save(); g.continueGame();
    expect(g.activities!.active).toBeNull(); expect(g.activities!.count(g)).toBe(0);
    const b2 = prepareTrial(g, 'torso'); g.flags.add(badgeFlag('torso')); g.player.health = 2; g.activities!.active!.health = 2;
    playTrial(b2, 'torso'); expect(g.player.health).toBe(2); expect(g.activities!.count(g)).toBe(1);
    g.newGame(); expect(g.activities!.count(g)).toBe(0); expect(g.activities!.active).toBeNull();
  });
  it('prototype new/load/backup/corrupt/wipe/settings never access the regular slots', () => {
    const base = new MemoryKV(); const regular = new Game(base); regular.newGame();
    base.setItem('bon3dr.settings.v1', 'regular settings'); base.setItem(BACKUP_KEY, 'regular backup'); base.setItem(CORRUPT_KEY, 'regular corrupt');
    const snapshot = new Map(base.m), kv = activityStorage(base), g = candidate();
    g.kv = kv; expect(g.hasSave()).toBe(false); g.newGame(); g.save(); expect(g.continueGame()).toBe(true);
    kv.setItem('bon3dr.settings.v1', 'prototype settings');
    kv.setItem(SAVE_KEY, 'broken'); kv.setItem(BACKUP_KEY, 'broken too'); expect(loadSave(kv).status).toBe('corrupt'); g.wipeSave();
    for (const [k, v] of snapshot) expect(base.getItem(k)).toBe(v);
    expect([...base.m.keys()].filter(k => !snapshot.has(k)).every(k => k.startsWith(PROTOTYPE_PREFIX))).toBe(true);
  });
});
