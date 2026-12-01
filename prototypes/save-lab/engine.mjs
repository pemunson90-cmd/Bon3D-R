// Candidate storage protocol only. The official payload remains SaveData schema 1.
import { SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, validate } from './baseline.mjs';

export const LAB_FORMAT = 'bon3dr-resilience';
export const ENVELOPE_VERSION = 2;
export const JOURNAL_LIMIT = 1024 * 1024;
export const JOURNAL_BACKUP_KEY = CORRUPT_KEY + '.bak';
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const result = (ok, status, data, detail) => ({ ok, status, data, detail });

// FNV-1a over UTF-16 code units detects accidental changes, not malicious edits.
export function checksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function normalizeSave(input) {
  try {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    if (!validate(input) || !Number.isInteger(input.maxHealth)) return null;
    // Validate again after serialization: custom toJSON and non-JSON extras must
    // never transform a valid in-memory object into an invalid durable payload.
    const data = JSON.parse(JSON.stringify(input));
    if (!validate(data) || !Number.isInteger(data.maxHealth)) return null;
    if (data.playTime === undefined) data.playTime = 0;
    return data;
  } catch { return null; }
}

export function encodeEnvelope(input, sequence = 1) {
  const payload = normalizeSave(input);
  if (!payload || !Number.isSafeInteger(sequence) || sequence < 0) throw new Error('Invalid envelope input');
  const content = { labFormat: LAB_FORMAT, envelopeVersion: ENVELOPE_VERSION, sequence, payload };
  return JSON.stringify({ ...content, checksum: checksum(JSON.stringify(content)) });
}

export function decodeSlot(raw) {
  const bad = (kind, detail) => ({ kind, data: null, sequence: 0, format: null, detail });
  if (raw === null || raw === undefined) return bad('empty', 'Slot is absent.');
  if (typeof raw !== 'string' || !raw.length) return bad('invalid', 'Slot is not JSON text.');
  let value;
  try { value = JSON.parse(raw); } catch { return bad('invalid', 'JSON is truncated or malformed.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return bad('invalid', 'Expected a save object.');
  if (own(value, 'labFormat') || own(value, 'envelopeVersion')) {
    if (value.labFormat !== LAB_FORMAT || value.envelopeVersion !== ENVELOPE_VERSION) {
      return bad('unsupported', 'Envelope version or format is unsupported; original bytes are protected.');
    }
    if (value.payload && typeof value.payload === 'object' && own(value.payload, 'schemaVersion') && value.payload.schemaVersion !== 1) {
      return bad('unsupported', 'Envelope contains an unsupported payload schema; original bytes are protected.');
    }
    if (!Number.isSafeInteger(value.sequence) || value.sequence < 0) return bad('invalid', 'Sequence is invalid.');
    const content = { labFormat: value.labFormat, envelopeVersion: value.envelopeVersion, sequence: value.sequence, payload: value.payload };
    if (value.checksum !== checksum(JSON.stringify(content))) return bad('invalid', 'Checksum does not match envelope contents.');
    const data = normalizeSave(value.payload);
    return data
      ? { kind: 'valid', data, sequence: value.sequence, format: 'envelope-v2', detail: 'Verified lab envelope; payload schema 1.' }
      : bad('invalid', 'Envelope payload violates the SaveData contract.');
  }
  if (own(value, 'schemaVersion') && value.schemaVersion !== 1) return bad('unsupported', 'Payload schema is unsupported; original bytes are protected.');
  const data = normalizeSave(value);
  return data
    ? { kind: 'valid', data, sequence: 0, format: 'legacy-v1', detail: 'Compatible schema 1 payload; upgrade is explicit on save.' }
    : bad('invalid', 'Payload violates the SaveData contract.');
}

function slots(kv) {
  const mainRaw = kv.getItem(SAVE_KEY);
  const backupRaw = kv.getItem(BACKUP_KEY);
  return { mainRaw, backupRaw, main: decodeSlot(mainRaw), backup: decodeSlot(backupRaw) };
}

function unsupported(state) {
  return state.main.kind === 'unsupported' || state.backup.kind === 'unsupported';
}

export function loadCandidate(kv) {
  try {
    const main = decodeSlot(kv.getItem(SAVE_KEY));
    if (main.kind === 'unsupported') return result(false, 'unsupported', null, main.detail);
    if (main.kind === 'valid') return result(true, main.format === 'legacy-v1' ? 'legacy' : 'ok', main.data, main.detail);
    const backup = decodeSlot(kv.getItem(BACKUP_KEY));
    if (backup.kind === 'unsupported') return result(false, 'unsupported', null, backup.detail);
    if (backup.kind === 'valid') return result(true, 'recovered', backup.data, 'Loaded the backup without changing any storage. Restore explicitly to repair the main slot.');
    if (main.kind === 'empty' && backup.kind === 'empty') return result(false, 'none', null, 'Both prototype save slots are absent.');
    return result(false, 'corrupt', null, 'No valid slot. Original bytes remain in place; load performs no writes.');
  } catch { return result(false, 'unavailable', null, 'Storage read failed. This is not an empty save.'); }
}

function decodeJournal(raw) {
  if (raw === null) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || !Array.isArray(value.entries) || !value.entries.every(entry => entry && typeof entry === 'object' && typeof entry.raw === 'string')) return null;
    if (value.journalFormat === 'bon3dr-save-lab-journal-v1') return value.entries;
    const content = { journalFormat: value.journalFormat, entries: value.entries };
    return value.journalFormat === 'bon3dr-save-lab-journal-v2' && value.checksum === checksum(JSON.stringify(content)) ? value.entries : null;
  } catch { return null; }
}

function encodeJournal(entries) {
  const content = { journalFormat: 'bon3dr-save-lab-journal-v2', entries };
  return JSON.stringify({ ...content, checksum: checksum(JSON.stringify(content)) });
}

function addRecords(entries, additions) {
  for (const entry of additions) {
    if (!entries.some(existing => JSON.stringify(existing) === JSON.stringify(entry))) entries.push(entry);
  }
}

function readJournal(kv) {
  const mainRaw = kv.getItem(CORRUPT_KEY), backupRaw = kv.getItem(JOURNAL_BACKUP_KEY);
  const mainEntries = decodeJournal(mainRaw), backupEntries = decodeJournal(backupRaw);
  const entries = [];
  // Backup records precede main records, so findLast chooses the latest target.
  addRecords(entries, backupEntries || []);
  addRecords(entries, mainEntries || []);
  for (const [raw, decoded, slot] of [[mainRaw, mainEntries, CORRUPT_KEY], [backupRaw, backupEntries, JOURNAL_BACKUP_KEY]]) {
    if (raw !== null && !decoded && !entries.some(entry => entry.raw === raw)) {
      entries.push({ reason: 'prior-quarantine', slot, raw });
    }
  }
  return { entries, exists: mainRaw !== null || backupRaw !== null, mainValid: !!mainEntries, backupValid: !!backupEntries };
}

function archive(kv, additions) {
  if (!additions.length) return;
  const journal = readJournal(kv);
  const previous = encodeJournal(journal.entries);
  addRecords(journal.entries, additions);
  const raw = encodeJournal(journal.entries);
  if (raw.length > JOURNAL_LIMIT || previous.length > JOURNAL_LIMIT) throw new Error('Recovery journal limit reached; no slots replaced');
  // Keep a verified previous journal before an append. A torn primary append
  // cannot erase earlier quarantine; a torn backup copy leaves primary intact.
  // If backup is the only intact journal, retain it until primary is repaired.
  if (journal.exists && (journal.mainValid || !journal.backupValid)) {
    kv.setItem(JOURNAL_BACKUP_KEY, previous);
    if (kv.getItem(JOURNAL_BACKUP_KEY) !== previous) throw new Error('Journal backup readback mismatch');
  }
  kv.setItem(CORRUPT_KEY, raw);
  if (kv.getItem(CORRUPT_KEY) !== raw) throw new Error('Journal readback mismatch');
}

function afterFailure(kv, nextRaw, operation) {
  try {
    const raw = kv.getItem(SAVE_KEY);
    const main = decodeSlot(raw);
    if (nextRaw !== null && raw === nextRaw && main.kind === 'valid') {
      return result(true, 'committed', main.data, `${operation} committed before the interruption; readback confirms the exact bytes.`);
    }
    const loaded = loadCandidate(kv);
    return result(false, 'interrupted', loaded.data, `${operation} did not commit. ${loaded.detail}`);
  } catch { return result(false, 'indeterminate', null, `${operation} was interrupted and readback is unavailable. Reload when storage returns; no success is claimed.`); }
}

function commit(kv, input, requestedStatus) {
  let nextRaw = null;
  let state;
  const normalized = normalizeSave(input);
  if (!normalized) return result(false, 'invalid', null, 'Write rejected before touching storage: payload violates the SaveData contract.');
  try { state = slots(kv); } catch { return result(false, 'unavailable', null, 'Cannot inspect existing slots; nothing was written.'); }
  if (unsupported(state)) return result(false, 'unsupported', null, 'An unsupported main or backup version is protected. No slots were changed.');
  try {
    // Preserve extension fields from the current compatible payload when the
    // actual Game.serialize() supplies only its known fields on a later save.
    const prior = state.main.kind === 'valid' ? state.main.data : state.backup.kind === 'valid' ? state.backup.data : {};
    const data = { ...prior, ...normalized };
    const sequence = Math.max(state.main.sequence, state.backup.sequence) + 1;
    nextRaw = encodeEnvelope(data, sequence);
    const damaged = [];
    if (state.main.kind === 'invalid') damaged.push({ reason: 'invalid-main', slot: SAVE_KEY, raw: state.mainRaw });
    if (state.main.kind === 'valid' && state.backup.kind === 'invalid') damaged.push({ reason: 'invalid-backup', slot: BACKUP_KEY, raw: state.backupRaw });
    archive(kv, damaged);
    if (state.main.kind === 'valid') kv.setItem(BACKUP_KEY, state.mainRaw);
    kv.setItem(SAVE_KEY, nextRaw);
    const verified = kv.getItem(SAVE_KEY);
    if (verified !== nextRaw) throw new Error('Main slot readback mismatch');
    const hasPrior = state.main.kind === 'valid' || state.backup.kind === 'valid';
    return result(true, requestedStatus || (state.main.format === 'legacy-v1' ? 'migrated' : 'saved'), data,
      hasPrior ? 'Verified committed main slot. A previous valid save remains available in backup.' : 'Verified the first valid prototype save. No earlier valid rollback target exists.');
  } catch { return afterFailure(kv, nextRaw, requestedStatus === 'restored' ? 'Restore' : 'Save'); }
}

export function writeCandidate(kv, data) { return commit(kv, data, null); }

export function restoreCandidate(kv) {
  const loaded = loadCandidate(kv);
  if (!loaded.ok) return loaded;
  if (loaded.status !== 'recovered') return result(true, 'unchanged', loaded.data, 'Main slot is already valid. No storage changed.');
  return commit(kv, loaded.data, 'restored');
}

export function rollbackCandidate(kv) {
  let state;
  try { state = slots(kv); } catch { return result(false, 'unavailable', null, 'Cannot inspect rollback slots; nothing was written.'); }
  if (unsupported(state)) return result(false, 'unsupported', null, 'An unsupported main or backup version is protected. No slots were changed.');
  let nextRaw = null;
  try {
    let currentRaw = state.mainRaw, current = state.main;
    let targetRaw = state.backupRaw;
    if (current.kind !== 'valid') {
      // If a rollback tore its final main write, backup still holds the newer
      // state. Resume the explicitly requested rollback from its saved target.
      const pending = state.backup.kind === 'valid'
        ? readJournal(kv).entries.findLast(entry => entry.reason === 'rollback-target' && entry.fromRaw === state.backupRaw)
        : null;
      if (!pending || decodeSlot(pending.raw).kind !== 'valid') return restoreCandidate(kv);
      currentRaw = state.backupRaw; current = state.backup; targetRaw = pending.raw;
    }
    // A previous rollback may have stopped after copying main into backup.
    // Its target was journaled first, so retry can complete the same operation.
    if (state.main.kind === 'valid' && (state.mainRaw === state.backupRaw || state.backup.kind === 'invalid' || state.backup.kind === 'empty')) {
      const pending = readJournal(kv).entries.findLast(entry => entry.reason === 'rollback-target' && entry.fromRaw === currentRaw);
      if (pending) targetRaw = pending.raw;
    }
    const target = decodeSlot(targetRaw);
    if (target.kind !== 'valid') return result(false, 'no-backup', current.data, 'There is no valid rollback target. Main is unchanged.');
    nextRaw = encodeEnvelope(target.data, Math.max(current.sequence, target.sequence) + 1);
    const records = [{ reason: 'rollback-target', slot: BACKUP_KEY, raw: targetRaw, fromRaw: currentRaw }];
    if (state.main.kind === 'invalid') records.push({ reason: 'invalid-main', slot: SAVE_KEY, raw: state.mainRaw });
    if (state.backup.kind === 'invalid') records.push({ reason: 'invalid-backup', slot: BACKUP_KEY, raw: state.backupRaw });
    archive(kv, records);
    kv.setItem(BACKUP_KEY, currentRaw);
    kv.setItem(SAVE_KEY, nextRaw);
    if (kv.getItem(SAVE_KEY) !== nextRaw) throw new Error('Rollback readback mismatch');
    return result(true, 'rolled-back', target.data, 'Rollback committed. The replaced main is now the backup, so rollback again restores it.');
  } catch { return afterFailure(kv, nextRaw, 'Rollback'); }
}
