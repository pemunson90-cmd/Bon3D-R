import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, BONES, emptyInput } from './runtime.mjs';
import { MemoryKV, SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, loadSave, writeSave, validate } from './baseline.mjs';
import { loadCandidate, writeCandidate, restoreCandidate, rollbackCandidate, encodeEnvelope, decodeSlot } from './engine.mjs';
import { LabKV, MapStore, LOGICAL_KEYS } from './storage.mjs';
import { fixtureNames, makeFixture } from './contracts.mjs';

const RUN = 'save-lab-evidence-20261201';
const oldSave = makeFixture(Game, 'francis');
const nextSave = makeFixture(Game, 'wing');
const clone = value => JSON.parse(JSON.stringify(value));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function lane(name = 'candidate', seed = {}) {
  const backend = new MapStore();
  const kv = new LabKV(backend, RUN, name);
  for (const [key, value] of Object.entries(seed)) kv.setItem(key, value);
  kv.arm();
  return kv;
}

function state(kv) { return clone(kv.inspect()); }
function canReadEither(data, choices) { assert.ok(choices.some(choice => same(data, choice)), `Recovered an unexpected state: ${JSON.stringify(data)}`); }
function plainGame(data) {
  const kv = new MemoryKV();
  kv.setItem(SAVE_KEY, JSON.stringify(data));
  const game = new Game(kv);
  assert.equal(game.continueGame(), true);
  return game;
}

test('Invalid input is refused before writes; baseline accepts a payload it cannot later load', () => {
  const broken = { ...clone(nextSave), maxHealth: 1.5 };
  assert.equal(validate(broken), true, 'Baseline permits fractional ribs');
  const baseline = lane('baseline', { [SAVE_KEY]: JSON.stringify(oldSave) });
  assert.equal(writeSave(baseline, { ...broken, boneIds: 'not an array' }), true);
  assert.equal(loadSave(baseline).status, 'recovered');
  const cases = [
    broken,
    { ...nextSave, maxHealth: Infinity },
    { ...nextSave, playTime: -1 },
    { ...nextSave, playTime: Infinity },
    { ...nextSave, boneIds: 'not an array' },
    { ...nextSave, form: 'ghost' },
    { ...nextSave, toJSON: () => ({ broken: true }) },
  ];
  for (const invalid of cases) {
    const kv = lane('candidate', { [SAVE_KEY]: JSON.stringify(oldSave) });
    const before = state(kv);
    assert.equal(writeCandidate(kv, invalid).status, 'invalid');
    assert.equal(kv.writes, 0);
    assert.deepEqual(state(kv), before);
  }
});

test('Read denial is unavailable, not an empty save, and does not allow writes', () => {
  for (const name of ['baseline', 'candidate']) {
    const kv = lane(name, { [SAVE_KEY]: JSON.stringify(oldSave) });
    const before = state(kv);
    kv.denyReads = true;
    kv.arm('none');
    assert.equal(kv.denyReads, true, 'Arming a different fault must not repair denied reads');
    assert.equal((name === 'baseline' ? loadSave(kv) : loadCandidate(kv)).status, name === 'baseline' ? 'none' : 'unavailable');
    if (name === 'candidate') assert.equal(writeCandidate(kv, nextSave).status, 'unavailable');
    assert.equal(kv.writes, 0);
    kv.restart();
    assert.deepEqual(state(kv), before);
  }
});

test('Unsupported main or backup versions cannot be silently downgraded', () => {
  const future = JSON.stringify({ ...nextSave, schemaVersion: 99, futureData: ['keep me'] });
  const baseline = lane('baseline', { [SAVE_KEY]: future, [BACKUP_KEY]: JSON.stringify(oldSave) });
  assert.equal(loadSave(baseline).status, 'recovered');
  assert.equal(writeSave(baseline, oldSave), true);
  assert.notEqual(baseline.getItem(SAVE_KEY), future);
  for (const slot of [SAVE_KEY, BACKUP_KEY]) {
    const seed = { [SAVE_KEY]: JSON.stringify(oldSave), [BACKUP_KEY]: JSON.stringify(nextSave), [slot]: future };
    const kv = lane('candidate', seed);
    const before = state(kv);
    if (slot === SAVE_KEY) assert.equal(loadCandidate(kv).status, 'unsupported');
    assert.equal(writeCandidate(kv, oldSave).status, 'unsupported');
    assert.equal(rollbackCandidate(kv).status, 'unsupported');
    assert.deepEqual(state(kv), before);
    assert.equal(kv.writes, 0);
  }
});

test('Checksum detects valid-JSON alteration, and load recovers without changing damaged bytes', () => {
  const envelope = JSON.parse(encodeEnvelope(nextSave));
  envelope.payload.collectedIds = [];
  const badRaw = JSON.stringify(envelope);
  const kv = lane('candidate', { [SAVE_KEY]: badRaw, [BACKUP_KEY]: JSON.stringify(oldSave) });
  const loaded = loadCandidate(kv);
  assert.equal(loaded.status, 'recovered');
  assert.deepEqual(loaded.data, oldSave);
  assert.equal(kv.getItem(SAVE_KEY), badRaw);
  assert.equal(kv.writes, 0);
  const baselineRaw = JSON.stringify({ ...nextSave, collectedIds: [] });
  const baseline = lane('baseline', { [SAVE_KEY]: baselineRaw });
  assert.equal(loadSave(baseline).status, 'ok');
  assert.deepEqual(loadSave(baseline).data.collectedIds, []);
});

test('Both corrupt slots stay byte-exact on load and an impossible restore performs no writes', () => {
  const seed = { [SAVE_KEY]: '{broken primary', [BACKUP_KEY]: '[different broken backup', [CORRUPT_KEY]: 'older evidence' };
  const kv = lane('candidate', seed);
  const before = state(kv);
  assert.equal(loadCandidate(kv).status, 'corrupt');
  assert.equal(restoreCandidate(kv).status, 'corrupt');
  assert.equal(kv.writes, 0);
  assert.deepEqual(state(kv), before);
});

test('Compatible unknown IDs survive the storage boundary while actual Game owns skill repair', () => {
  const input = makeFixture(Game, 'fresh');
  for (const field of ['boneIds', 'skillIds', 'defeatedBossIds', 'unlockedStationIds', 'collectedIds', 'loreIds', 'tutorialIds', 'flags']) {
    input[field].push(`future_${field}`);
  }
  const kv = lane();
  assert.equal(writeCandidate(kv, input).ok, true);
  const restored = loadCandidate(kv).data;
  assert.deepEqual(restored, input);
  const game = plainGame(restored);
  assert.equal(game.skills.has('future_skillIds'), false);
  for (const field of ['boneIds', 'defeatedBossIds', 'unlockedStationIds', 'collectedIds', 'loreIds', 'tutorialIds', 'flags']) {
    assert.ok(game.serialize()[field].includes(`future_${field}`), field);
  }
});

test('Explicit legacy upgrade defaults missing time and preserves normal IDs plus extension fields', () => {
  const legacy = { ...makeFixture(Game, 'interior'), futureCompatibleField: { note: 'retain me', values: [1, 2, 3] } };
  delete legacy.playTime;
  const legacyRaw = JSON.stringify(legacy);
  const kv = lane('candidate', { [SAVE_KEY]: legacyRaw });
  const loaded = loadCandidate(kv);
  assert.equal(loaded.status, 'legacy');
  assert.equal(loaded.data.playTime, 0);
  assert.equal(kv.writes, 0);
  const gamePayload = plainGame(loaded.data).serialize();
  assert.equal(writeCandidate(kv, gamePayload).status, 'migrated');
  const decoded = decodeSlot(kv.getItem(SAVE_KEY));
  assert.equal(decoded.format, 'envelope-v2');
  assert.equal(decoded.data.schemaVersion, 1);
  assert.deepEqual(decoded.data.futureCompatibleField, legacy.futureCompatibleField);
  for (const field of ['checkpointId', 'boneIds', 'skillIds', 'defeatedBossIds', 'unlockedStationIds', 'collectedIds', 'loreIds', 'tutorialIds', 'flags', 'form', 'maxHealth', 'sliceComplete']) {
    assert.deepEqual(decoded.data[field], legacy[field], field);
  }
  assert.equal(kv.getItem(BACKUP_KEY), legacyRaw);
});

test('Every actual save write survives before, after, quota and torn cuts with intact old or new progression', t => {
  const rows = [];
  for (const name of ['baseline', 'candidate']) {
    const writer = name === 'baseline' ? writeSave : writeCandidate;
    const loader = name === 'baseline' ? loadSave : loadCandidate;
    const seed = { [SAVE_KEY]: JSON.stringify(oldSave), [BACKUP_KEY]: JSON.stringify(makeFixture(Game, 'fresh')) };
    const probe = lane(name, seed);
    writer(probe, nextSave);
    const writes = probe.writes;
    assert.ok(writes > 0);
    for (const kind of ['before', 'after', 'quota', 'torn']) {
      for (let at = 1; at <= writes; at++) {
        const kv = lane(name, seed);
        kv.arm(kind, at);
        const outcome = writer(kv, nextSave);
        kv.restart();
        const loaded = loader(kv);
        canReadEither(loaded.data, [oldSave, nextSave]);
        if (name === 'candidate' && outcome.ok) assert.deepEqual(loaded.data, nextSave);
        rows.push({ lane: name, kind, at, result: typeof outcome === 'boolean' ? outcome : outcome.status, recovered: same(loaded.data, oldSave) ? 'old' : 'new' });
      }
    }
  }
  t.diagnostic(JSON.stringify({ saveCutMatrix: rows }));
});

test('First-save interruption is reported honestly when no prior rollback state exists', t => {
  const rows = [];
  for (const kind of ['before', 'after', 'quota', 'torn']) {
    const kv = lane();
    kv.arm(kind, 1);
    const outcome = writeCandidate(kv, oldSave);
    kv.arm('none');
    if (kind !== 'quota') {
      assert.equal(kv.crashed, true, 'Arming a different fault must not restore power');
      assert.throws(() => kv.getItem(SAVE_KEY), /Power is off/);
      assert.equal(loadCandidate(kv).status, 'unavailable');
    }
    kv.restart();
    const loaded = loadCandidate(kv);
    assert.equal(outcome.ok, false);
    assert.equal(loaded.status, kind === 'after' ? 'ok' : kind === 'torn' ? 'corrupt' : 'none');
    rows.push({ kind, result: outcome.status, recovered: loaded.status });
  }
  t.diagnostic(JSON.stringify({ firstSaveCuts: rows }));
});

test('An error after durable main write is confirmed only by exact readable bytes', () => {
  for (const name of ['baseline', 'candidate']) {
    const backend = new MapStore();
    const kv = new LabKV(backend, RUN, name);
    kv.setItem(SAVE_KEY, JSON.stringify(oldSave));
    kv.arm();
    const originalSet = backend.setItem.bind(backend);
    let injected = false;
    backend.setItem = (key, raw) => {
      originalSet(key, raw);
      if (!injected && key === kv.physical(SAVE_KEY)) {
        injected = true;
        throw new Error('Reported failure after durable commit, storage remains readable');
      }
    };
    const outcome = name === 'baseline' ? writeSave(kv, nextSave) : writeCandidate(kv, nextSave);
    assert.equal(injected, true);
    assert.deepEqual((name === 'baseline' ? loadSave(kv) : loadCandidate(kv)).data, nextSave);
    if (name === 'baseline') assert.equal(outcome, false);
    else {
      assert.equal(outcome.ok, true);
      assert.equal(outcome.status, 'committed');
    }
  }
});

test('Explicit restore preserves distinct damaged snapshots and prior opaque quarantine', () => {
  const firstRaw = '{first damaged payload';
  const secondRaw = '{different damaged payload';
  const priorRaw = 'earlier baseline quarantine';
  const kv = lane('candidate', { [SAVE_KEY]: firstRaw, [BACKUP_KEY]: JSON.stringify(oldSave), [CORRUPT_KEY]: priorRaw });
  assert.equal(loadCandidate(kv).status, 'recovered');
  assert.equal(kv.writes, 0);
  assert.equal(restoreCandidate(kv).status, 'restored');
  kv.setItem(SAVE_KEY, secondRaw);
  assert.equal(restoreCandidate(kv).status, 'restored');
  const journal = JSON.parse(kv.getItem(CORRUPT_KEY));
  const raws = journal.entries.map(entry => entry.raw);
  for (const raw of [firstRaw, secondRaw, priorRaw]) assert.ok(raws.includes(raw), raw);
  const before = state(kv);
  assert.equal(restoreCandidate(kv).status, 'unchanged');
  assert.deepEqual(state(kv), before);
});

test('Every restore write cut retains usable progression and can be retried', t => {
  const seed = { [SAVE_KEY]: '{damaged main', [BACKUP_KEY]: JSON.stringify(oldSave), [CORRUPT_KEY]: 'earlier damaged main' };
  const probe = lane('candidate', seed);
  restoreCandidate(probe);
  const rows = [];
  for (const kind of ['before', 'after', 'quota', 'torn']) {
    for (let at = 1; at <= probe.writes; at++) {
      const kv = lane('candidate', seed);
      kv.arm(kind, at);
      const outcome = restoreCandidate(kv);
      kv.restart();
      assert.deepEqual(loadCandidate(kv).data, oldSave);
      const retry = restoreCandidate(kv);
      assert.equal(retry.ok, true, `${kind} at ${at}: ${retry.detail}`);
      assert.deepEqual(loadCandidate(kv).data, oldSave);
      const journal = JSON.parse(kv.getItem(CORRUPT_KEY));
      const preserved = journal.entries.map(entry => entry.raw);
      assert.ok(preserved.includes(seed[SAVE_KEY]), `Damaged primary lost: ${kind} at ${at}`);
      assert.ok(preserved.includes(seed[CORRUPT_KEY]), `Prior quarantine lost: ${kind} at ${at}`);
      rows.push({ kind, at, result: outcome.status, retry: retry.status });
    }
  }
  t.diagnostic(JSON.stringify({ restoreCutMatrix: rows }));
});

test('Rollback is reversible and every write cut can retry the intended target', t => {
  const seed = { [SAVE_KEY]: encodeEnvelope(nextSave, 2), [BACKUP_KEY]: encodeEnvelope(oldSave, 1) };
  const clean = lane('candidate', seed);
  assert.equal(rollbackCandidate(clean).status, 'rolled-back');
  assert.deepEqual(loadCandidate(clean).data, oldSave);
  assert.equal(rollbackCandidate(clean).status, 'rolled-back');
  assert.deepEqual(loadCandidate(clean).data, nextSave);
  const repeatedSeed = Object.fromEntries(Object.entries(state(clean)).filter(([, value]) => value !== null));
  const rows = [];
  for (const [label, initial] of [['first', seed], ['after-two-toggles', repeatedSeed]]) {
    const probe = lane('candidate', initial);
    assert.equal(rollbackCandidate(probe).ok, true);
    for (const kind of ['before', 'after', 'quota', 'torn']) {
      for (let at = 1; at <= probe.writes; at++) {
        const kv = lane('candidate', initial);
        kv.arm(kind, at);
        const outcome = rollbackCandidate(kv);
        kv.restart();
        const recovered = loadCandidate(kv);
        canReadEither(recovered.data, [oldSave, nextSave]);
        if (same(recovered.data, oldSave)) {
          assert.deepEqual(decodeSlot(kv.getItem(BACKUP_KEY)).data, nextSave);
        } else {
          const retry = rollbackCandidate(kv);
          assert.equal(retry.ok, true, `${label}, ${kind} at ${at}: ${retry.detail}`);
          assert.deepEqual(loadCandidate(kv).data, oldSave, `Retry changed intent: ${label}, ${kind} at ${at}`);
          assert.deepEqual(decodeSlot(kv.getItem(BACKUP_KEY)).data, nextSave, `Undo lost: ${label}, ${kind} at ${at}`);
        }
        rows.push({ initial: label, kind, at, result: outcome.status, recovered: same(recovered.data, oldSave) ? 'target' : 'current' });
      }
    }
  }
  t.diagnostic(JSON.stringify({ rollbackCutMatrix: rows }));
});

test('Real Game continue preserves each fixture, capabilities, pickup visibility and safe checkpoint spawn', t => {
  const rows = [];
  for (const { id } of fixtureNames) {
    const input = makeFixture(Game, id);
    assert.equal(validate(input), true);
    const kv = lane();
    assert.equal(writeCandidate(kv, input).ok, true);
    const game = plainGame(loadCandidate(kv).data);
    assert.deepEqual(game.serialize(), input, id);
    assert.equal(game.mode, 'play');
    assert.ok(game.player.invuln > 0);
    assert.ok([game.player.pos.x, game.player.pos.y, game.player.pos.z].every(Number.isFinite));
    const cp = game.level.checkpoints.find(entry => entry.id === input.checkpointId);
    assert.ok(cp, input.checkpointId);
    assert.ok(Math.hypot(game.player.pos.x - cp.pos.x, game.player.pos.z - cp.pos.z) < 0.01);
    assert.ok(game.checkpointLanding(cp.pos) !== null, `${id}: checkpoint landing`);
    for (const boneId of input.boneIds) {
      for (const capability of BONES[boneId]?.grantsCapabilityIds ?? []) assert.ok(game.player.caps.has(capability), `${id}: ${capability}`);
    }
    for (const pickup of game.pickups) if (input.collectedIds.includes(pickup.def.id)) assert.equal(pickup.visible, false, pickup.def.id);
    for (const bossId of input.defeatedBossIds) assert.equal(game.bosses[bossId].state, 'friend', `${bossId} not restored as friend`);
    if (id === 'completed' || id === 'interior') {
      assert.equal(game.stats().fragments, 40);
      assert.equal(game.stats().funny, 3);
      assert.equal(game.stats().memos, 2);
      assert.equal(game.player.maxHealth, 5);
      assert.equal(game.gateAmt.gate_threshold, 1);
    }
    if (id === 'interior') {
      assert.equal(game.localFavors(), 4);
      assert.equal(game.zone, 'pub');
      assert.equal(game.returnToTown(), true);
      assert.equal(game.checkpointId, 'cp_town');
    }
    rows.push({ id, checkpoint: input.checkpointId, bones: input.boneIds.length, collected: input.collectedIds.length });
  }
  t.diagnostic(JSON.stringify({ realGameFixtures: rows }));
});

test('Actual interrupted boss reward derivation and gated checkpoint fallback remain reachable', () => {
  const interrupted = makeFixture(Game, 'fresh');
  interrupted.defeatedBossIds = ['francis', 'bat', 'lilith'];
  interrupted.checkpointId = 'cp_threshold';
  interrupted.form = 'upright';
  const kv = lane();
  writeCandidate(kv, interrupted);
  const game = plainGame(loadCandidate(kv).data);
  assert.equal(game.checkpointId, 'cp_lilith');
  for (const bone of ['legs', 'wing', 'kissmark']) assert.ok(game.bones.has(bone));
  for (const skill of ['stand', 'collapse', 'wing', 'heart']) assert.ok(game.skills.has(skill));
  assert.ok(game.stations.has('stationA'));
  assert.ok(game.flags.has('rail_unlocked'));
  assert.equal(game.player.form, 'upright');
  game.step(1 / 60, emptyInput());
  assert.ok(game.player.health > 0);
  assert.ok(Number.isFinite(game.player.pos.y));
});

test('Backend spy proves all accesses are unique prototype keys with no real-save read, deletion or enumeration', () => {
  const calls = [];
  const values = new Map([[SAVE_KEY, 'PATS REAL SAVE MUST STAY PRIVATE']]);
  const backend = {
    getItem(key) { calls.push(['get', key]); assert.notEqual(key, SAVE_KEY); return values.get(key) ?? null; },
    setItem(key, value) { calls.push(['set', key]); assert.notEqual(key, SAVE_KEY); values.set(key, value); },
    removeItem() { assert.fail('Backend deletion attempted'); },
    key() { assert.fail('Backend enumeration attempted'); },
    get length() { assert.fail('Backend enumeration attempted'); },
  };
  const first = new LabKV(backend, RUN, 'candidate');
  const second = new LabKV(backend, 'save-lab-another-run-20261201', 'candidate');
  const baseline = new LabKV(backend, RUN, 'baseline');
  assert.equal(writeCandidate(first, oldSave).ok, true);
  assert.equal(writeCandidate(first, nextSave).ok, true);
  assert.equal(rollbackCandidate(first).ok, true);
  first.inspect();
  assert.equal(loadCandidate(second).status, 'none');
  assert.equal(loadSave(baseline).status, 'none');
  assert.throws(() => first.getItem('settings'), /Unapproved logical key/);
  assert.throws(() => first.removeItem(SAVE_KEY), /never deletes/);
  assert.equal(values.get(SAVE_KEY), 'PATS REAL SAVE MUST STAY PRIVATE');
  for (const [, key] of calls) {
    assert.ok(key.startsWith('bon3dr.prototype.save-lab-'), key);
    assert.ok(LOGICAL_KEYS.some(logical => key.endsWith(`.${logical}`)), key);
  }
});
