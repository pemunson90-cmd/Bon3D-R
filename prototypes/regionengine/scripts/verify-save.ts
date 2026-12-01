// Bounded save-continuity verification, run explicitly with Node 24.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { REGIONS } from '../src/regions.ts';
import { CHUNK_SIZE } from '../src/contracts.ts';
import {
  BACKUP_KEY, CORRUPT_KEY, MAX_SAVE_BYTES, SAVE_KEY,
  MemoryKV, freshSave, loadSave, migrateSave, writeSave,
} from '../src/save.ts';

const cases: string[] = [];
const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), 'utf8'));
const verify = (name: string, run: () => void) => { run(); cases.push(name); };

verify('Candidate v1/v2 aliases retain progression and resume coordinates', () => {
  const old = migrateSave(fixture('save-v1'));
  assert.equal(old.status, 'migrated-v1');
  assert.equal(old.data?.regionId, 'mourning-wood');
  assert.deepEqual(old.data?.collectedIds, ['dead-end:stamp', 'mourning-wood:stamp']);
  assert.deepEqual(old.data?.position, { x: 7, z: -4 });
  assert.equal(old.data?.elapsedTicks, 7200);
  const next = migrateSave(fixture('save-v2'));
  assert.equal(next.status, 'migrated-v2');
  assert.equal(next.data?.regionId, 'archive');
  assert.deepEqual(next.data?.collectedIds, ['dead-end:stamp', 'archive:seal']);
  assert.equal(next.data?.flags[0], 'route:archive-found');
});

verify('Existing game payload round-trips verbatim and its storage key is untouched', () => {
  const input = fixture('game-v1');
  const imported = migrateSave(input);
  assert.equal(imported.status, 'imported-game');
  assert.ok(imported.data);
  assert.equal(imported.data.regionId, 'dead-end');
  assert.deepEqual(imported.data.legacy, input);
  const kv = new MemoryKV();
  kv.setItem('bon3dr.save.v1', JSON.stringify(input));
  assert.equal(writeSave(kv, imported.data).ok, true);
  assert.deepEqual(loadSave(kv).data?.legacy, input);
  assert.equal(kv.getItem('bon3dr.save.v1'), JSON.stringify(input));
});

verify('Canonical v3 save survives write/load without changing progress', () => {
  const kv = new MemoryKV();
  const data = migrateSave(fixture('save-v2')).data!;
  assert.equal(writeSave(kv, data).ok, true);
  assert.deepEqual(loadSave(kv).data, data);
  assert.equal(writeSave(kv, data).ok, true);
  assert.equal(kv.getItem(BACKUP_KEY), null);
});

verify('Damaged primary recovers backup and remains quarantined', () => {
  const kv = new MemoryKV();
  const before = freshSave();
  assert.equal(writeSave(kv, before).ok, true);
  assert.equal(writeSave(kv, { ...before, elapsedTicks: 60 }).ok, true);
  kv.setItem(SAVE_KEY, '{damaged');
  assert.equal(loadSave(kv).status, 'recovered');
  assert.deepEqual(loadSave(kv).data, before);
  assert.equal(kv.getItem(CORRUPT_KEY), '{damaged');
  assert.equal(kv.getItem(SAVE_KEY), '{damaged');
  assert.equal(writeSave(kv, before).ok, true);
  assert.equal(kv.getItem(CORRUPT_KEY), '{damaged');
});

verify('Future primary and backup versions refuse replacement', () => {
  const kv = new MemoryKV();
  const future = JSON.stringify({ ...freshSave(), schemaVersion: 9, future: 'retain' });
  kv.setItem(SAVE_KEY, future);
  kv.setItem(BACKUP_KEY, JSON.stringify(freshSave()));
  assert.equal(loadSave(kv).status, 'future');
  const snapshot = [...kv.m];
  assert.equal(writeSave(kv, freshSave()).ok, false);
  assert.deepEqual([...kv.m], snapshot);
  kv.setItem(SAVE_KEY, JSON.stringify(freshSave()));
  kv.setItem(BACKUP_KEY, future);
  const withFutureBackup = [...kv.m];
  assert.equal(writeSave(kv, freshSave()).ok, false);
  assert.deepEqual([...kv.m], withFutureBackup);
});

verify('Unknown regions and unsafe coordinates fall back without losing durable IDs', () => {
  const input = { ...freshSave(), regionId: 'missing-region', position: { x: 9000, z: -9000 }, collectedIds: ['future:collectible'], flags: ['future:flag'] };
  const migrated = migrateSave(input).data!;
  assert.equal(migrated.regionId, 'dead-end');
  assert.deepEqual(migrated.position, { x: 0, z: 0 });
  assert.deepEqual(migrated.collectedIds, input.collectedIds);
  assert.deepEqual(migrated.flags, input.flags);
  assert.deepEqual(migrateSave({ ...freshSave(), position: { x: Number.NaN, z: Infinity } }).data?.position, { x: 0, z: 0 });
  assert.deepEqual(migrateSave({ ...freshSave(), regionId: 'archive', position: { x: 35, z: 0 } }).data?.position, { x: 0, z: 0 });
});

verify('Malformed lists, counters and oversized input are refused', () => {
  assert.equal(migrateSave({ ...freshSave(), flags: ['x'.repeat(129)] }).data, null);
  assert.equal(migrateSave({ ...freshSave(), flags: Array(4097).fill('x') }).data, null);
  assert.equal(migrateSave({ ...freshSave(), elapsedTicks: 1.5 }).data, null);
  assert.equal(migrateSave({ ...freshSave(), elapsedTicks: Infinity }).data, null);
  assert.equal(migrateSave({ ...fixture('game-v1'), maxHealth: 99 }).data, null);
  const kv = new MemoryKV();
  const raw = 'x'.repeat(MAX_SAVE_BYTES + 1);
  kv.setItem(SAVE_KEY, raw);
  assert.equal(loadSave(kv).data, null);
  assert.equal(writeSave(kv, freshSave()).ok, false);
  assert.equal(kv.getItem(SAVE_KEY), raw);
});

verify('Full quarantine prevents loss of damaged primary', () => {
  const kv = new MemoryKV();
  for (let index = 0; index < 4; index++) kv.setItem(index === 0 ? CORRUPT_KEY : `${CORRUPT_KEY}.${index}`, `damage-${index}`);
  kv.setItem(SAVE_KEY, 'damage-new');
  const snapshot = [...kv.m];
  assert.equal(writeSave(kv, freshSave()).ok, false);
  assert.deepEqual([...kv.m], snapshot);
});

verify('Denied read/write storage and primary quota failure remain explicit', () => {
  const denied = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  assert.equal(loadSave(denied).status, 'storage-unavailable');
  assert.equal(writeSave(denied, freshSave()).ok, false);
  const kv = new MemoryKV();
  writeSave(kv, freshSave());
  const raw = kv.getItem(SAVE_KEY);
  const failPrimary = {
    getItem: (key: string) => kv.getItem(key),
    setItem(key: string, value: string) { if (key === SAVE_KEY) throw new Error('quota'); kv.setItem(key, value); },
    removeItem: (key: string) => kv.removeItem(key),
  };
  assert.equal(writeSave(failPrimary, { ...freshSave(), elapsedTicks: 99 }).ok, false);
  assert.equal(kv.getItem(SAVE_KEY), raw);
  assert.deepEqual(loadSave(kv).data, freshSave());
});

verify('All twelve regions round-trip expanded coordinates and durable task stages under v3', () => {
  for (const region of REGIONS) {
    const edge = region.radius * CHUNK_SIZE + CHUNK_SIZE / 2 - 3;
    const data = { ...freshSave(), regionId: region.id, position: { x: edge, z: -edge },
      visitedRegions: REGIONS.map(item => item.id), collectedIds: region.pickups.map(item => item.id),
      flags: [`task:${region.task!.id}:stage:1`, `task:${region.task!.id}:stage:2`, region.task!.rewardFlag] };
    const kv = new MemoryKV(); assert.equal(writeSave(kv, data).ok, true);
    assert.deepEqual(loadSave(kv).data, data);
    const unsafe = migrateSave({ ...data, position: { x: edge + 10, z: 0 } });
    assert.deepEqual(unsafe.data?.position, region.spawn); assert.deepEqual(unsafe.data?.flags, data.flags);
  }
});
verify('Pre-expansion v3 remains valid with old seal IDs and unknown future durable IDs', () => {
  const old = { ...freshSave(), regionId: 'canopy', position: { x: 42, z: -22 }, visitedRegions: ['dead-end', 'canopy'],
    collectedIds: ['dead-end:stamp', 'canopy:seal', 'unknown:preserve'], flags: ['old-flag:preserve'] };
  assert.deepEqual(migrateSave(old).data, old);
  assert.equal(SAVE_KEY, 'bon3dr.regionengine.candidate.v3');
});
const result = { suite: 'regionengine expanded save continuity', status: 'passed', command: 'node --experimental-strip-types prototypes/regionengine/scripts/verify-save.ts', passed: cases.length, cases };
const evidence = new URL('../evidence/', import.meta.url); mkdirSync(evidence, { recursive: true });
writeFileSync(new URL('save-v02.json', evidence), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
