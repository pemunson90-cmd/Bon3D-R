// Lane C persistence checks (8 Dec 2026). Pat approved this lane's scope: save round-trip, idempotent
// acquisition, checkpoint restore, corrupt/migrated saves and the completion predicate (PDD 8.3, 8.4, A10, A15).
// These set durable state directly and drive the simulation headless. They are not end-to-end play;
// tests/save-journey.test.ts covers saves made on the earned route.
import { describe, expect, it } from 'vitest';
import { Game } from '../src/sim/game';
import { emptyInput } from '../src/sim/player';
import {
  BACKUP_KEY, CORRUPT_KEY, KV, MIGRATIONS, MemoryKV, NEWER_KEY, SAVE_KEY, SCHEMA, SaveData, loadSave, tributaryStorage,
} from '../src/sim/save';
import { BONES } from '../src/data/defs';
import { STATIONS } from '../src/sim/rail';
import { Bot } from './bot';
import { OVERLOOK } from '../src/sim/level';
import { GB_CLAIM, GB_DEFEATED, GB_RECONCILED } from '../src/sim/great-beyond-finale';

const DT = 1 / 60;
const SETS = ['boneIds', 'skillIds', 'defeatedBossIds', 'unlockedStationIds', 'collectedIds', 'loreIds', 'tutorialIds', 'flags'] as const;
const sorted = (d: SaveData) => Object.fromEntries(SETS.map(k => [k, [...d[k]].sort()]));

/** Counts writes to the main slot so a check can prove that a repeated action saved nothing new. */
class CountingKV extends MemoryKV {
  writes = 0;
  setItem(k: string, v: string) { if (k === SAVE_KEY) this.writes++; super.setItem(k, v); }
}

function fresh(kv: KV = new MemoryKV()) { const g = new Game(kv); g.newGame(); g.mode = 'play'; return g; }

function everyUnlockFlag(game: Game): string[] {
  const L = game.level, out = new Set<string>(['rail_unlocked', 'civic_permit', 'civic_job', 'civic_roof', 'civic_canal']);
  for (const c of L.checkpoints) if (c.needFlag) out.add(c.needFlag);
  for (const d of L.doors) if (d.needFlag) out.add(d.needFlag);
  for (const l of L.latches) { out.add(l.flag); out.add(l.group); out.add('done:' + l.group); }
  for (const a of L.activities) out.add(a.flag);
  for (const w of L.rootWalks) out.add(w.flag);
  return [...out];
}

function data(base: Game, over: Partial<SaveData> = {}): SaveData { return { ...base.serialize(), ...over, schemaVersion: SCHEMA }; }

function boot(d: SaveData | string, kv = new MemoryKV()) {
  kv.setItem(SAVE_KEY, typeof d === 'string' ? d : JSON.stringify(d));
  const game = new Game(kv);
  return { game, ok: game.continueGame(), kv };
}

describe('save round-trip', () => {
  it('restores every durable field written by a save', () => {
    const kv = new MemoryKV(), g = fresh(kv);
    for (const id of ['lumbar', 'sword', 'legs']) g.acquireBone(id);
    g.mode = 'play'; g.card = null;
    g.defeated.add('francis'); g.flags.add('rail_unlocked').add('gong_arena').add('civic_job'); g.stations.add('stationA');
    g.collected.add(g.level.collectibles[0].id); g.lore.add('memo_test'); g.tutorials.add('tut_rev');
    g.player.maxHealth = 5; g.playTime = 123.4; g.checkpointId = 'cp_town'; g.player.setForm('upright', g.cols);
    expect(g.save()).toBe(true);
    const before = JSON.parse(kv.getItem(SAVE_KEY)!) as SaveData;
    const next = new Game(kv);
    expect(next.continueGame()).toBe(true);
    expect(next.loadStatus).toBe('ok');
    const after = next.serialize();
    expect(sorted(after)).toEqual(sorted(before));
    expect([after.checkpointId, after.maxHealth, after.form, after.sliceComplete, after.playTime]).toEqual(['cp_town', 5, 'upright', false, 123]);
    expect(next.player.health).toBe(5);
  });

  it('restores at every registered checkpoint from a full-progress save', () => {
    const base = fresh();
    const full = data(base, {
      boneIds: Object.keys(BONES), defeatedBossIds: ['francis', 'bat', 'lilith'], flags: everyUnlockFlag(base),
      unlockedStationIds: Object.keys(STATIONS), collectedIds: base.level.collectibles.map(c => c.id), sliceComplete: true, maxHealth: 5,
    });
    const moved: string[] = [];
    for (const cp of base.level.checkpoints) {
      const { game, ok } = boot({ ...full, checkpointId: cp.id });
      const p = game.player.pos, d = Math.hypot(p.x - cp.pos.x, p.z - cp.pos.z);
      if (!ok || game.checkpointId !== cp.id || d > 1.5) moved.push(`${cp.id} -> ${game.checkpointId} d=${d.toFixed(1)}`);
    }
    expect(base.level.checkpoints.length).toBeGreaterThan(50);
    expect(moved).toEqual([]);
  }, 60000);

  it('parks the rail car at the saved station on Continue (release review F13)', () => {
    const base = fresh();
    const full = data(base, { boneIds: Object.keys(BONES).filter(b => b !== 'skull'), defeatedBossIds: ['francis', 'bat', 'lilith'],
      flags: everyUnlockFlag(base), unlockedStationIds: Object.keys(STATIONS) });
    for (const st of Object.values(STATIONS)) {
      const { game } = boot({ ...full, checkpointId: st.checkpoint });
      expect(game.cart.at, st.id).toBe(st.id);
    }
  }, 30000);

  it('only assigns checkpoints that exist (doors, stations)', () => {
    const g = fresh(), ids = new Set(g.level.checkpoints.map(c => c.id));
    const missing = [...g.level.doors.map(d => `door ${d.id}:${d.checkpoint}`), ...Object.values(STATIONS).map(s => `station ${s.id}:${s.checkpoint}`)]
      .filter(x => !ids.has(x.split(':')[1]));
    expect(missing).toEqual([]);
  });

  it('resumes an unearned area post at that area\'s outside post, not Dead End', () => {
    const base = fresh();
    const cases: [string, string[], string[], string][] = [
      ['cp_crypt', ['rail_unlocked'], ['francis', 'bat'], 'cp_crypt'],   // Wing owned: resume on the Crypt platform itself (Pat, 8 Dec)
      ['cp_crypt', ['rail_unlocked'], ['francis'], 'cp_central'],        // no Wing and no permit: the outside post
      ['cp_crypt', [], [], 'cp_town'],                                   // the outside post is itself unearned
      ['cp_counting_roof', ['civic_permit', 'rail_unlocked'], ['francis', 'bat'], 'cp_counting'],
    ];
    for (const [cp, flags, defeatedBossIds, expected] of cases) {
      const { game } = boot(data(base, { checkpointId: cp, flags, defeatedBossIds, boneIds: ['ribcage', 'pelvis', 'lumbar', 'sword'] }));
      expect(game.checkpointId, `${cp} with [${flags}]`).toBe(expected);
      const at = game.level.checkpoints.find(c => c.id === expected)!.pos;
      expect(Math.hypot(game.player.pos.x - at.x, game.player.pos.z - at.z)).toBeLessThan(1.5);
    }
  });

  it('a player resumed on the Crypt platform without the permit can walk back to Central (simulated play)', () => {
    const base = fresh();
    const { game } = boot(data(base, { checkpointId: 'cp_crypt', form: 'upright', flags: ['gong_arena'],
      boneIds: ['ribcage', 'pelvis', 'lumbar', 'sword', 'legs', 'wing', 'kissmark'], defeatedBossIds: ['francis', 'bat', 'lilith'] }));
    expect(game.checkpointId).toBe('cp_crypt');
    expect(game.flags.has('civic_permit')).toBe(false);
    const bot = new Bot(game); bot.idle(0.3);
    // Off the east bank onto the tidal shelf, up its two steps and the towpath ramp, then to the Central platform.
    const hop = { jumpIf: (x: Bot) => x.p.grounded && Math.floor(x.t * 4) % 2 === 0, timeout: 12 };
    const route: [number, number, object?][] = [[180, -62], [176, -70], [170, -70, hop], [167, -67.7, hop], [165, -67.7, hop],
      [165, -65.5, hop], [161, -65.5, hop], [161, -60], [141, -61], [145, -57.5]];
    for (const [x, z, o] of route) bot.go(x, z, o ?? {});
    expect(game.zone).toBe('civic');
    const central = game.level.checkpoints.find(c => c.id === 'cp_central')!.pos;
    expect(Math.hypot(game.player.pos.x - central.x, game.player.pos.z - central.z)).toBeLessThan(2);
  }, 60000);

  it('keeps progress when a saved checkpoint no longer exists', () => {
    const base = fresh();
    const { game, ok } = boot(data(base, { checkpointId: 'cp_removed_region', flags: ['gong_arena'], boneIds: ['ribcage', 'pelvis', 'lumbar'] }));
    expect(ok).toBe(true);
    expect(game.checkpointId).toBe('cp_spawn');
    expect(game.bones.has('lumbar') && game.flags.has('gong_arena')).toBe(true);
  });
});

describe('damaged, newer and migrated saves', () => {
  it('falls back to the backup and keeps it until a valid main save exists', () => {
    const kv = new MemoryKV(), g = fresh(kv);
    g.flags.add('gong_arena'); g.save();
    const good = kv.getItem(SAVE_KEY)!;
    kv.setItem(SAVE_KEY, '{"schemaVersion":1,"checkpo');
    kv.setItem(BACKUP_KEY, good);
    const next = new Game(kv);
    expect(next.continueGame()).toBe(true);
    expect(next.loadStatus).toBe('recovered');
    expect(next.flags.has('gong_arena')).toBe(true);
    next.flags.add('lever_west'); expect(next.save()).toBe(true);
    expect(kv.getItem(BACKUP_KEY)).toBe(good);
    expect(loadSave(kv).status).toBe('ok');
  });

  it('sets aside a save that is damaged in both slots, and New Game does not erase the copy', () => {
    const kv = new MemoryKV();
    kv.setItem(SAVE_KEY, 'not json'); kv.setItem(BACKUP_KEY, '{"schemaVersion":1}');
    const g = new Game(kv);
    expect(g.hasSave()).toBe(false);
    expect(g.loadStatus).toBe('corrupt');
    expect(kv.getItem(CORRUPT_KEY)).toBe('not json');
    g.newGame();
    expect(loadSave(kv).status).toBe('ok');
    expect(kv.getItem(CORRUPT_KEY)).toBe('not json');
  });

  it('rejects saves with impossible values instead of loading them', () => {
    const base = fresh();
    const bad: Partial<Record<keyof SaveData, unknown>>[] = [
      { maxHealth: 0 }, { maxHealth: 10 }, { flags: 'gong_arena' }, { form: 'flying' }, { playTime: -1 }, { boneIds: [1] }, { sliceComplete: 'yes' },
    ];
    for (const over of bad) {
      const kv = new MemoryKV();
      kv.setItem(SAVE_KEY, JSON.stringify({ ...base.serialize(), ...over }));
      expect(loadSave(kv).status, JSON.stringify(over)).toBe('corrupt');
    }
  });

  it('keeps a save from a newer build aside so this build cannot erase it', () => {
    const base = fresh();
    const newer = JSON.stringify({ ...base.serialize(), schemaVersion: SCHEMA + 1, flags: ['from_the_future'] });
    const kv = new MemoryKV();
    kv.setItem(SAVE_KEY, newer);
    const g = new Game(kv);
    expect(g.hasSave()).toBe(false);
    expect(g.loadStatus).toBe('newer');
    g.newGame();
    expect(kv.getItem(NEWER_KEY)).toBe(newer);
    // With an older backup present, the backup loads and the newer bytes are still kept.
    const kv2 = new MemoryKV();
    kv2.setItem(SAVE_KEY, newer); kv2.setItem(BACKUP_KEY, JSON.stringify(base.serialize()));
    expect(loadSave(kv2).status).toBe('recovered');
    expect(kv2.getItem(NEWER_KEY)).toBe(newer);
  });

  it('upgrades an older schema through the migration table', () => {
    const base = fresh();
    const { flags: _drop, ...old } = { ...base.serialize(), schemaVersion: SCHEMA - 1 } as any;
    old.legacyFlags = ['gong_arena'];
    MIGRATIONS[SCHEMA - 1] = d => { const { legacyFlags, ...rest } = d; return { ...rest, flags: legacyFlags ?? [] }; };
    try {
      const { game, ok } = boot(JSON.stringify(old));
      expect(ok).toBe(true);
      expect(game.loadStatus).toBe('ok');
      expect(game.flags.has('gong_arena')).toBe(true);
      expect(game.serialize().schemaVersion).toBe(SCHEMA);
    } finally { delete MIGRATIONS[SCHEMA - 1]; }
    // Without a step for that version the save is not guessed at: it is set aside as damaged.
    const kv = new MemoryKV(); kv.setItem(SAVE_KEY, JSON.stringify(old));
    expect(loadSave(kv).status).toBe('corrupt');
  });

  it('reports a failed write and never claims the save worked', () => {
    const kv: KV = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
    const g = new Game(kv); g.newGame();
    expect(g.saveFailed).toBe(true);
    expect(g.events.some(e => e.t === 'toast' && /Could not save/.test((e as any).text))).toBe(true);
  });

  it('retries the campaign import after an empty first visit (release review F4)', () => {
    const kv = new MemoryKV();
    const first = new Game(tributaryStorage(kv, 'lane-c.', ['older.']));
    expect(first.hasSave()).toBe(false);
    const older = fresh(tributaryStorage(kv, 'older.'));
    older.flags.add('gong_arena'); older.save();
    const later = new Game(tributaryStorage(kv, 'lane-c.', ['older.']));
    expect(later.continueGame()).toBe(true);
    expect(later.flags.has('gong_arena')).toBe(true);
  });
});

describe('idempotent acquisition', () => {
  it('grants a bone once', () => {
    const g = fresh();
    expect(g.acquireBone('lumbar')).toBe(true);
    const once = g.serialize(); g.events.length = 0; g.mode = 'play'; g.card = null;
    expect(g.acquireBone('lumbar')).toBe(false);
    expect(sorted(g.serialize())).toEqual(sorted(once));
    expect(g.events.some(e => e.t === 'acquire')).toBe(false);
  });

  it('collects every world pickup once, saves each, and a second touch changes and saves nothing', () => {
    const kv = new CountingKV(), g = fresh(kv);
    for (const pk of g.pickups) { g.collect(pk); g.mode = 'play'; g.card = null; g.dialogue = null; }
    const once = g.serialize(), writes = kv.writes;
    expect(once.collectedIds.length).toBe(g.level.collectibles.length);
    for (const pk of g.pickups) g.collect(pk);
    expect(kv.writes).toBe(writes);
    expect(sorted(g.serialize())).toEqual(sorted(once));
    expect(sorted(JSON.parse(kv.getItem(SAVE_KEY)!))).toEqual(sorted(once));
  });

  it('a pickup of a bone already owned is still recorded on disk', () => {
    const kv = new MemoryKV(), g = fresh(kv);
    const pk = g.pickups.find(p => p.def.type === 'bone')!;
    g.acquireBone(pk.def.ref!); g.mode = 'play'; g.card = null;
    g.collect(pk);
    expect((JSON.parse(kv.getItem(SAVE_KEY)!) as SaveData).collectedIds).toContain(pk.def.id);
  });

  it('reloading is a fixpoint after every acquisition', () => {
    const base = fresh();
    const full = data(base, { boneIds: Object.keys(BONES).filter(b => b !== 'skull'), defeatedBossIds: ['francis', 'bat', 'lilith'],
      flags: everyUnlockFlag(base), collectedIds: base.level.collectibles.map(c => c.id), maxHealth: 5, checkpointId: 'cp_town' });
    const one = boot(full).game.serialize();
    const two = boot(one).game.serialize();
    expect(sorted(two)).toEqual(sorted(one));
    expect(two.checkpointId).toBe(one.checkpointId);
  });

  it('a durable rubble break is saved when it happens', () => {
    const kv = new MemoryKV(), g = fresh(kv);
    const rubble = g.level.crates.find(c => c.kind !== 'crate')!;
    g.breakCrate(rubble.id);
    expect((JSON.parse(kv.getItem(SAVE_KEY)!) as SaveData).flags).toContain('broken:' + rubble.id);
    const next = new Game(kv); next.continueGame();
    expect(next.level.crates.find(c => c.id === rubble.id)!.col.on).toBe(false);
  });
});

describe('interrupted reward transactions (PDD 8.4)', () => {
  it('repairs each boss reward when the game closed during the victory dialogue', () => {
    const base = fresh();
    const rewards: [string, string, string[]][] = [['francis', 'legs', ['stand']], ['bat', 'wing', ['wing']], ['lilith', 'kissmark', ['heart']]];
    const defeated: string[] = [];
    for (const [boss, bone, skills] of rewards) {
      defeated.push(boss);
      const { game } = boot(data(base, { defeatedBossIds: [...defeated], boneIds: ['ribcage', 'pelvis', 'lumbar', 'sword'], flags: ['gong_arena'] }));
      expect(game.bones.has(bone), boss).toBe(true);
      for (const s of skills) expect(game.skills.has(s), `${boss} ${s}`).toBe(true);
      expect(game.bossList.find(b => b.id === boss)!.state).toBe('friend');
    }
    const { game } = boot(data(base, { defeatedBossIds: ['francis'] }));
    expect(game.flags.has('rail_unlocked') && game.stations.has('stationA')).toBe(true);
  });

  it('restores the recovered skull even when another bone was only repaired on load (audit F2)', () => {
    const base = fresh();
    const core = Object.values(BONES).filter(b => b.id !== 'skull').map(b => b.id);
    const { game } = boot(data(base, {
      // Legs (from Francis) and arms (from their pickup) are core bones that only come back through repairDerived.
      defeatedBossIds: ['francis', 'bat', 'lilith'], boneIds: core.filter(b => b !== 'legs' && b !== 'arms'), collectedIds: ['ac_bone_arms'],
      flags: [GB_DEFEATED, GB_CLAIM, 'gb_upper_reached'], checkpointId: 'gb_cp_resolution',
    }));
    expect(game.bones.has('legs') && game.bones.has('arms')).toBe(true);
    expect(game.bones.has('skull')).toBe(true);
  });
});

describe('completion predicate', () => {
  function atMarker(flags: string[]) {
    const kv = new MemoryKV(), base = fresh(kv);
    const { game } = boot(data(base, { defeatedBossIds: ['francis', 'bat', 'lilith'], flags, checkpointId: 'cp_lilith',
      boneIds: ['ribcage', 'pelvis', 'lumbar', 'sword', 'legs', 'wing', 'kissmark'] }), kv);
    game.player.teleport(OVERLOOK.x - 1, 8.5 + game.player.r, OVERLOOK.z);
    for (let i = 0; i < 40 && !game.sliceComplete; i++) game.step(DT, emptyInput());
    return { game, kv };
  }

  it('does not complete the opening act until both Heart locks are open', () => {
    for (const flags of [[], ['latch_gate'], ['latch:plate_world']]) {
      const { game } = atMarker(['gong_arena', ...flags]);
      expect(game.sliceComplete, flags.join()).toBe(false);
    }
  });

  it('completes once, saves at once, and the result survives reload', () => {
    const { game, kv } = atMarker(['gong_arena', 'latch_gate', 'latch:plate_world']);
    expect(game.sliceComplete).toBe(true);
    expect((JSON.parse(kv.getItem(SAVE_KEY)!) as SaveData).sliceComplete).toBe(true);
    const next = new Game(kv); next.continueGame();
    expect(next.sliceComplete).toBe(true);
    next.player.teleport(OVERLOOK.x - 1, 8.5 + next.player.r, OVERLOOK.z);
    for (let i = 0; i < 40; i++) next.step(DT, emptyInput());
    expect(next.dialogue).toBeNull();
  });

  it('keeps the finale epilogue state after reload', () => {
    const base = fresh();
    const core = Object.values(BONES).map(b => b.id);
    const { game } = boot(data(base, { defeatedBossIds: ['francis', 'bat', 'lilith'], boneIds: core,
      flags: [GB_DEFEATED, GB_CLAIM, GB_RECONCILED, 'gb_upper_reached'], checkpointId: 'gb_cp_resolution' }));
    expect(game.bones.has('skull')).toBe(true);
    expect(game.level.doors.some(d => d.id === 'gb_end_return')).toBe(true);
    expect(game.checkpointId).toBe('gb_cp_resolution');
  });
});
