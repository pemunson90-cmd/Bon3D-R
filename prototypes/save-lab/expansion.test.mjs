import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './runtime.mjs';
import { MemoryKV, SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, loadSave, writeSave, validate } from './baseline.mjs';
import { loadCandidate, writeCandidate, restoreCandidate, rollbackCandidate, decodeSlot } from './engine.mjs';
import { LabKV, MapStore, LOGICAL_KEYS } from './storage.mjs';
import { FailureTimeline, summarizeSlots, deriveRecovery } from './timeline.mjs';
import { caseDefinitions, buildJourney } from './journey.mjs';
import { makeFixture } from './contracts.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const read = lane => lane.name === 'candidate' ? loadCandidate(lane.kv) : loadSave(lane.kv);
const dataIn = raw => decodeSlot(raw).data;

function pair(id, backend = new MapStore()) {
  return ['baseline', 'candidate'].map(name => ({ name, kv: new LabKV(backend, `save-lab-expansion-${id}-20261201`, name) }));
}

function write(lane, data) {
  if (lane.name === 'candidate') return writeCandidate(lane.kv, data);
  const ok = writeSave(lane.kv, data);
  return { ok, status: ok ? 'saved' : 'failed', data: ok ? data : null, detail: 'Unchanged baseline writer.' };
}

function hydrate(data) {
  const kv = new MemoryKV();
  kv.setItem(SAVE_KEY, JSON.stringify(data));
  const game = new Game(kv);
  assert.equal(game.continueGame(), true, 'Actual Game must resume the selected payload');
  return game;
}

function execute(lane, step) {
  if (step.action === 'restart') {
    lane.kv.restart();
    const result = read(lane);
    if (result.data) {
      lane.game = hydrate(result.data);
      const repaired = lane.game.serialize();
      result.repairs = Object.keys(repaired).filter(field => JSON.stringify(repaired[field]) !== JSON.stringify(result.data[field]))
        .map(field => ({field, before: result.data[field], after: repaired[field]}));
    }
    return result;
  }
  lane.kv.arm(step.fault?.kind ?? 'none', step.fault?.at ?? 1);
  if (step.action === 'write') return write(lane, step.data);
  if (lane.name === 'candidate') return step.action === 'restore' ? restoreCandidate(lane.kv) : rollbackCandidate(lane.kv);
  let data;
  if (step.action === 'restore') data = loadSave(lane.kv).data;
  else {
    try { data = JSON.parse(lane.kv.getItem(BACKUP_KEY)); } catch { data = null; }
  }
  return data && validate(data) ? write(lane, data) : { ok: false, status: 'no-backup', data: null };
}

test('Journeys expose two realistic atomic-write cases and cumulative normal-ID saves', () => {
  assert.equal(caseDefinitions.length, 2);
  for (const definition of caseDefinitions) {
    const steps = buildJourney(Game, definition.id);
    assert.ok(steps.length >= 16, 'The expansion must provide a sustained chain');
    assert.equal(new Set(steps.map(s => s.id)).size, steps.length, 'Each step is a distinct timeline operation');
    const faults = steps.filter(s => s.fault);
    assert.equal(faults.length, 1, 'Each case has one named interruption');
    assert.equal(faults[0].fault.kind, 'after', 'These cases must model atomic-write interruption, not torn bytes');
    assert.ok([1, 2].includes(faults[0].fault.at));
    assert.ok(steps.some(s => s.action === 'restart'));
    assert.ok(steps.filter(s => s.action === 'rollback').length >= 2, 'Rollback and reversal must both remain visible');
    let last = null;
    for (const step of steps.filter(s => s.action === 'write')) {
      assert.equal(validate(step.data), true, `${definition.id}: ${step.id}`);
      assert.equal(step.data.schemaVersion, 1);
      assert.ok(new Game(new MemoryKV()).level.checkpoints.some(c => c.id === step.data.checkpointId), step.data.checkpointId);
      if (last) {
        for (const field of ['collectedIds', 'defeatedBossIds', 'flags']) {
          for (const id of last[field]) assert.ok(step.data[field].includes(id), `${step.id} regressed ${field}:${id}`);
        }
        assert.ok(step.data.playTime >= last.playTime, 'Authored write snapshots should advance time');
      }
      last = step.data;
    }
  }
  assert.deepEqual(caseDefinitions.map(d => buildJourney(Game, d.id).find(s => s.fault).fault.at).sort(), [1, 2]);
});

test('Each full journey rotates durable slots without reseeding and actual Continue repairs earned rewards', t => {
  const summaries = [];
  for (const definition of caseDefinitions) {
    const lanes = pair(definition.id);
    const timeline = new FailureTimeline();
    const steps = buildJourney(Game, definition.id);
    let interrupted = null;
    for (const step of steps) {
      for (const lane of lanes) {
        const before = lane.kv.inspect();
        const result = timeline.run(lane, step, () => execute(lane, step));
        const after = lane.kv.inspect();
        if (step.fault) {
          assert.equal(lane.kv.crashed, true);
          assert.equal(result.ok, false, 'Power-off readback must not claim confirmed success');
          const actual = dataIn(after[SAVE_KEY]);
          if (step.fault.at === 1) assert.deepEqual(actual, dataIn(before[SAVE_KEY]), 'Backup-only commit cannot advance the main');
          else assert.deepEqual(actual, step.data, 'Main commit survives a closure before acknowledgement');
          assert.deepEqual(dataIn(after[BACKUP_KEY]), dataIn(before[SAVE_KEY]), 'Previous main remains in backup');
          interrupted = step;
        } else if (step.action === 'write') {
          assert.equal(result.ok, true, `${definition.id}: ${step.id}: ${result.detail}`);
          assert.deepEqual(dataIn(after[SAVE_KEY]), step.data);
          if (before[SAVE_KEY]) assert.deepEqual(dataIn(after[BACKUP_KEY]), dataIn(before[SAVE_KEY]));
        } else if (step.action === 'restart') {
          assert.ok(result.data, `${step.id}: no resumed state`);
          assert.deepEqual(after, before, 'Continue must not silently rewrite durable slots');
          if (interrupted?.fault.at === 2) {
            assert.ok(result.data.defeatedBossIds.includes('bat'));
            assert.equal(result.data.boneIds.includes('wing'), false, 'The saved interrupted reward must still need repair');
            assert.ok(lane.game.bones.has('wing'));
            assert.ok(lane.game.skills.has('wing'));
            assert.ok(lane.game.player.caps.has('glide'));
            assert.ok(result.repairs.some(repair => repair.field === 'boneIds'));
            const recovery = timeline.rows.at(-1).lanes[lane.name].recovery;
            assert.ok(recovery.steps.some(s => s.action === 'save-live' && s.state === 'needed'), 'The UI must say the in-memory repair still needs persistence');
          }
        }
      }
      if (step.action === 'restart') interrupted = null;
    }
    assert.equal(timeline.rows.length, steps.length);
    for (const row of timeline.rows) assert.deepEqual(Object.keys(row.lanes).sort(), ['baseline', 'candidate']);
    const final = lanes.map(lane => read(lane).data);
    assert.deepEqual(final[0], final[1], 'Both contracts must retain the same normal final progression');
    const game = hydrate(final[1]);
    assert.equal(game.sliceComplete, true);
    assert.equal(game.localFavors(), 4);
    assert.equal(game.stats().fragments, 40);
    assert.equal(game.stats().funny, 3);
    assert.equal(game.stats().memos, 2);
    summaries.push({ case: definition.id, steps: steps.length, writeOperations: steps.filter(s => s.action === 'write').length, interruption: steps.find(s => s.fault).fault, checkpoint: game.checkpointId, timelineRows: timeline.rows.length });
  }
  t.diagnostic(JSON.stringify({ sequentialJourneys: summaries }));
});

test('Aligned timeline retains exact write boundaries after arming and restarting storage', () => {
  const lanes = pair('timeline');
  const timeline = new FailureTimeline();
  const first = makeFixture(Game, 'francis');
  const next = makeFixture(Game, 'wing');
  for (const lane of lanes) {
    timeline.run(lane, {id: 'seed', label: 'Previous checkpoint'}, () => write(lane, first));
    lane.kv.arm('after', 1);
    timeline.run(lane, {id: 'cut', label: 'App suspended after backup'}, () => write(lane, next));
  }
  const beforeRestart = clone(timeline.rows);
  for (const lane of lanes) {
    timeline.run(lane, {id: 'resume', label: 'Restart and read'}, () => { lane.kv.restart(); return read(lane); });
  }
  assert.equal(timeline.rows.length, 3);
  assert.deepEqual(timeline.rows.slice(0, 2), beforeRestart, 'Later operations cannot rewrite historical evidence');
  const row = timeline.rows[1];
  for (const lane of lanes) {
    const recorded = row.lanes[lane.name];
    assert.equal(recorded.powerOff, true);
    assert.deepEqual(dataIn(recorded.before[SAVE_KEY]), first);
    assert.deepEqual(dataIn(recorded.after[SAVE_KEY]), first);
    assert.deepEqual(dataIn(recorded.after[BACKUP_KEY]), first);
    const writes = recorded.events.filter(event => event.op === 'set');
    assert.equal(writes.length, 1, 'Main was never attempted after the backup cut');
    assert.equal(writes[0].key, BACKUP_KEY);
    assert.equal(writes[0].persisted, true);
    assert.equal(writes[0].outcome, 'after');
    assert.equal(writes[0].beforeSlots[BACKUP_KEY], null);
    assert.deepEqual(dataIn(writes[0].afterSlots[BACKUP_KEY]), first);
    assert.ok(recorded.events.some(event => event.outcome === 'blocked') || lane.name === 'baseline');
    assert.equal(timeline.rows[2].lanes[lane.name].powerOff, false);
  }
});

test('Failed before-write timeline distinguishes rejected bytes from durable bytes', () => {
  const lane = pair('before-cut')[1];
  const previous = makeFixture(Game, 'francis');
  write(lane, previous);
  const timeline = new FailureTimeline();
  lane.kv.arm('before', 2);
  timeline.run(lane, {id: 'before-main', label: 'Before main commit'}, () => write(lane, makeFixture(Game, 'wing')));
  const events = timeline.rows[0].lanes.candidate.events.filter(event => event.op === 'set');
  assert.equal(events.length, 2);
  assert.equal(events[0].persisted, true);
  assert.equal(events[1].persisted, false);
  assert.equal(events[1].key, SAVE_KEY);
  assert.deepEqual(events[1].beforeSlots, events[1].afterSlots);
  assert.deepEqual(dataIn(events[1].afterSlots[SAVE_KEY]), previous);
});

test('Visible repair guidance follows power, backup recovery, explicit restore and unsupported state', () => {
  const lane = pair('recovery')[1];
  const previous = makeFixture(Game, 'wing');
  write(lane, previous);
  lane.kv.arm('before', 1);
  const failed = write(lane, previous);
  const off = deriveRecovery(lane, failed);
  assert.ok(off.steps.some(step => /restart|power/i.test(step.label + ' ' + step.detail) && step.state !== 'done'));
  lane.kv.restart();
  lane.kv.setItem(BACKUP_KEY, JSON.stringify(previous));
  lane.kv.setItem(SAVE_KEY, '{damaged main');
  const timeline = new FailureTimeline();
  const loaded = timeline.run(lane, {id:'load-broken',label:'Load from backup'}, () => read(lane));
  const guide = deriveRecovery(lane, loaded);
  assert.equal(loaded.status, 'recovered');
  assert.ok(guide.steps.some(step => /restore|repair/i.test(step.label + ' ' + step.detail) && step.state === 'needed'));
  const restored = timeline.run(lane, {id:'restore',label:'Explicit repair'}, () => restoreCandidate(lane.kv));
  assert.equal(restored.status, 'restored');
  assert.equal(timeline.rows[1].lanes.candidate.result.status, 'restored');
  const summary = summarizeSlots(lane.kv.inspect());
  assert.equal(summary[SAVE_KEY].state, 'valid');
  assert.equal(summary[CORRUPT_KEY].state, 'journal');
  lane.kv.setItem(SAVE_KEY, JSON.stringify({...previous,schemaVersion:99}));
  const unsupported = deriveRecovery(lane, read(lane));
  assert.ok(unsupported.steps.some(step => step.state === 'blocked'));
});

test('Timeline observers cannot change save semantics and never escape prototype storage', () => {
  const calls = [];
  const values = new Map([[SAVE_KEY, 'untouched-original-sentinel']]);
  const backend = {
    getItem(key) { calls.push(['get',key]); assert.notEqual(key,SAVE_KEY); return values.get(key) ?? null; },
    setItem(key,value) { calls.push(['set',key]); assert.notEqual(key,SAVE_KEY); values.set(key,value); },
    removeItem() { assert.fail('No deletion'); },
    key() { assert.fail('No enumeration'); },
    get length() { assert.fail('No enumeration'); },
  };
  const lane = pair('isolation', backend)[1];
  const throwing = () => { throw new Error('UI observer failed'); };
  lane.kv.onRecord = throwing;
  const timeline = new FailureTimeline();
  const data = makeFixture(Game,'francis');
  const result = timeline.run(lane,{id:'save',label:'Save with broken observer'},()=>write(lane,data));
  assert.equal(result.ok,true);
  assert.equal(lane.kv.onRecord,throwing,'Prior observer must be restored after capture');
  assert.deepEqual(read(lane).data,data);
  assert.ok(timeline.rows[0].lanes.candidate.events.some(event=>event.op==='set'));
  assert.equal(values.get(SAVE_KEY),'untouched-original-sentinel');
  for (const [,key] of calls) {
    assert.ok(key.startsWith(lane.kv.prefix));
    assert.ok(LOGICAL_KEYS.some(logical=>key.endsWith('.'+logical)));
  }
});
