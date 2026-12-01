// Session-local evidence only. No storage keys beyond the injected lab KV are opened.
import { SAVE_KEY, BACKUP_KEY, CORRUPT_KEY, validate } from './baseline.mjs';
import { decodeSlot, checksum, JOURNAL_BACKUP_KEY } from './engine.mjs';
import { LOGICAL_KEYS } from './storage.mjs';

const unavailable = '[storage unavailable]';
const copy = value => {
  try { return JSON.parse(JSON.stringify(value)); }
  catch { return { status: 'unserializable-result', detail: 'The diagnostic result could not be copied.' }; }
};
const snapshot = kv => ({ ...kv.inspect() });
const step = (label, detail, state, action = null) => ({ label, detail, state, action });

function journalInfo(raw) {
  let value;
  try { value = JSON.parse(raw); } catch { return null; }
  if (!value || !Array.isArray(value.entries) || !value.entries.every(entry => entry && typeof entry.raw === 'string')) return null;
  if (value.journalFormat === 'bon3dr-save-lab-journal-v1') return { entries: value.entries, verified: false, legacy: true };
  const content = { journalFormat: value.journalFormat, entries: value.entries };
  if (value.journalFormat !== 'bon3dr-save-lab-journal-v2') return null;
  return { entries: value.entries, verified: value.checksum === checksum(JSON.stringify(content)), legacy: false };
}

function classify(raw, laneName) {
  const candidate = decodeSlot(raw);
  if (laneName !== 'baseline' || candidate.kind === 'empty' || candidate.kind === 'unsupported') return candidate;
  try {
    const data = JSON.parse(raw);
    if (validate(data)) return { kind: 'valid', data, sequence: 0, format: 'legacy-v1', detail: 'Accepted by the current save validator.' };
  } catch { /* Baseline rejects malformed JSON. */ }
  return { kind: 'invalid', data: null, sequence: 0, format: null, detail: 'Not accepted by the current save validator.' };
}

/** Slot metadata is compact; exact bytes remain in each timeline snapshot. */
export function summarizeSlots(slots, laneName = 'candidate') {
  return Object.fromEntries(LOGICAL_KEYS.map(key => {
    const raw = slots?.[key] ?? null;
    if (raw === unavailable) return [key, { state: 'unavailable', label: 'Storage unavailable', chars: 0 }];
    if (raw === null) return [key, { state: 'empty', label: 'Empty', chars: 0 }];
    if (key === CORRUPT_KEY || key === JOURNAL_BACKUP_KEY) {
      const journal = journalInfo(raw);
      if (journal && !journal.verified && !journal.legacy) return [key, { state: 'invalid', label: 'Journal checksum mismatch', chars: raw.length, records: journal.entries.length }];
      return [key, {
        state: 'journal', label: journal ? `${journal.entries.length} retained record${journal.entries.length === 1 ? '' : 's'}${journal.legacy ? ' (legacy)' : ''}` : 'Retained raw damage',
        chars: raw.length, records: journal?.entries.length ?? 1, verified: journal?.verified ?? false,
      }];
    }
    const decoded = classify(raw, laneName);
    if (decoded.kind !== 'valid') return [key, { state: decoded.kind, label: decoded.detail, chars: raw.length }];
    const d = decoded.data;
    return [key, {
      state: 'valid', label: `${d.checkpointId} | ${d.collectedIds.filter(id => id.startsWith('frag_')).length} fragments | ${Math.round(d.playTime ?? 0)}s`,
      checkpointId: d.checkpointId, playTime: d.playTime ?? 0, fragments: d.collectedIds.filter(id => id.startsWith('frag_')).length,
      friends: d.defeatedBossIds.length, collected: d.collectedIds.length, sequence: decoded.sequence, format: decoded.format, chars: raw.length,
    }];
  }));
}

/** Explain observed state and safe next actions without invoking load or repair. */
export function deriveRecovery(lane, result = lane.result ?? null) {
  const slots = snapshot(lane.kv), summary = summarizeSlots(slots, lane.name);
  const main = summary[SAVE_KEY], backup = summary[BACKUP_KEY];
  const steps = [];
  if (lane.kv.crashed) {
    steps.push(step('Restore power', 'Restart + Continue restores simulated access, then loads only durable bytes.', 'needed', 'restart'));
    steps.push(step('Verify the surviving snapshot', main.state === 'valid' ? 'The disk inspector sees a complete main. Continue has not yet confirmed the live result.' : 'The disk inspector shows the surviving slots below. No live recovery is claimed while power is off.', 'blocked', 'restart'));
    return { title: 'Power stopped the operation', steps };
  }
  if (lane.kv.denyReads || Object.values(summary).some(slot => slot.state === 'unavailable')) {
    steps.push(step('Restore storage access', 'The lab cannot confirm a durable load. Explicit Restart clears simulated read denial; actual browser denial may require memory mode.', 'needed', 'restart'));
    steps.push(step('Preserve all slots', 'An unavailable store is not an empty save. Do not treat this result as permission to replace it.', 'done'));
    return { title: 'Storage access is unavailable', steps };
  }
  steps.push(step('Storage access', 'Simulated power and reads are available.', 'done'));
  if (main.state === 'unsupported' || backup.state === 'unsupported') {
    steps.push(step('Protect the unsupported version', lane.name === 'candidate' ? 'The candidate refuses a replacement while main or backup uses an unknown format.' : 'The baseline may fall back to older data. Its writer does not protect an unsupported main from replacement.', lane.name === 'candidate' ? 'done' : 'blocked'));
    steps.push(step('Migrate with this reader', 'No supported migration exists for the unknown version. Do not label older backup data as an upgrade.', 'blocked'));
    steps.push(step('Keep these bytes; use a new run', 'This build cannot migrate unknown versions. A new lab namespace leaves these slots intact.', 'needed', 'prepare'));
    return { title: 'Unknown version requires a compatible reader', steps };
  }
  if (main.state !== 'valid' && backup.state === 'valid') {
    steps.push(step('Load the valid backup', `Backup retains ${backup.checkpointId} and ${backup.fragments} fragments.`, result?.status === 'recovered' ? 'done' : 'needed', 'restart'));
    const retained = [CORRUPT_KEY, JOURNAL_BACKUP_KEY].some(key => journalInfo(slots[key])?.entries.some(entry => entry.raw === slots[SAVE_KEY]));
    steps.push(step('Keep the damaged main', retained ? 'Its exact bytes are retained in the recovery journal.' : lane.name === 'candidate' ? 'Restore will journal the damaged bytes before replacing main.' : 'Baseline replay does not promise to preserve a damaged main when a valid backup exists.', retained ? 'done' : lane.name === 'candidate' ? 'needed' : 'blocked', 'restore'));
    steps.push(step('Repair main explicitly', 'Restore writes the recovered payload. Restart afterward verifies the durable repaired save.', 'needed', 'restore'));
    return { title: 'Backup recovery is available', steps };
  }
  if (main.state !== 'valid') {
    const bothEmpty = main.state === 'empty' && backup.state === 'empty';
    steps.push(step(bothEmpty ? 'Prepare a lab fixture' : 'Keep the damaged evidence', bothEmpty ? 'This namespace has no earlier snapshot to restore.' : 'Neither ordinary save slot contains a usable payload. This lab cannot invent lost progression.', bothEmpty ? 'needed' : 'blocked', bothEmpty ? 'prepare' : null));
    return { title: bothEmpty ? 'No save exists in this run' : 'No usable save can be resumed', steps };
  }
  const loaded = ['ok', 'legacy', 'recovered'].includes(result?.status) && !!result?.data;
  steps.push(step('Verify main through Continue', `${main.checkpointId}, ${main.fragments} fragments, ${main.friends} friends. ${loaded ? 'The loader returned this snapshot.' : 'The inspector sees complete bytes; Restart verifies the live character.'}`, loaded ? 'done' : 'needed', 'restart'));
  if (result?.status === 'legacy' && lane.name === 'candidate') steps.push(step('Upgrade only on save', 'The payload remains schema 1. The next candidate write wraps it in the checksummed lab envelope.', 'needed', 'save'));
  const repairs = Array.isArray(result?.repairs) ? result.repairs : [];
  if (repairs.length) {
    steps.push(step('Repair earned progression', `Actual Game Continue changed ${repairs.length} saved field${repairs.length === 1 ? '' : 's'}. The detailed diff shows what was reconstructed.`, 'done'));
    steps.push(step('Persist the reconstructed state', 'Use the live state for the next write or let an ordinary gameplay save commit it. Loading alone does not rewrite the durable payload.', 'needed', 'save-live'));
  }
  steps.push(step('Keep a reversible backup', backup.state === 'valid' ? `${backup.checkpointId} remains available for an explicit rollback.` : 'No previous valid snapshot is present yet. A later successful save can create one.', backup.state === 'valid' ? 'done' : 'needed'));
  return { title: repairs.length ? 'Progression repaired in memory' : loaded ? 'Snapshot resumed' : 'Complete snapshot awaits verification', steps };
}

export class FailureTimeline {
  rows = []; dropped = 0; nextIndex = 1;
  constructor(maxRows = 120) {
    if (!Number.isInteger(maxRows) || maxRows < 1) throw new Error('Timeline capacity must be a positive integer');
    this.maxRows = maxRows;
  }
  run(lane, operation, action) {
    if (!lane || !['baseline', 'candidate'].includes(lane.name) || !lane.kv || typeof action !== 'function') throw new Error('Invalid timeline operation');
    const requestedId = String(operation.id);
    let row = this.rows.findLast(item => item.requestedId === requestedId && !item.lanes[lane.name]);
    if (!row) {
      const index = this.nextIndex++;
      row = { id: this.rows.some(item => item.requestedId === requestedId) ? `${requestedId}:attempt-${index}` : requestedId, requestedId, index, label: operation.label, detail: operation.detail ?? '', lanes: {} };
      this.rows.push(row);
      if (this.rows.length > this.maxRows) { this.rows.shift(); this.dropped++; }
    }
    const before = snapshot(lane.kv);
    const entry = row.lanes[lane.name] = { before, after: before, events: [], omittedEvents: 0, result: null, powerOff: lane.kv.crashed, readDenied: lane.kv.denyReads, recovery: null };
    const previousObserver = lane.kv.onRecord;
    let previousSlots = before;
    lane.kv.onRecord = event => {
      const recorded = { ...event };
      if (event.op === 'set') {
        const after = snapshot(lane.kv);
        recorded.beforeSlots = previousSlots;
        recorded.afterSlots = after;
        recorded.changedKeys = LOGICAL_KEYS.filter(key => previousSlots[key] !== after[key]);
        recorded.observedChange = recorded.changedKeys.includes(event.key);
        if (event.persisted === false && recorded.observedChange) {
          recorded.storageReportedPersisted = false;
          recorded.persisted = true;
          recorded.confirmation = 'Inspector found changed bytes despite the storage exception.';
        }
        previousSlots = after;
      }
      if (entry.events.length < 512) entry.events.push(recorded); else entry.omittedEvents++;
      try { if (typeof previousObserver === 'function') previousObserver(event); } catch { /* Preserve storage semantics. */ }
    };
    try {
      const value = action();
      if (value && typeof value.then === 'function') throw new Error('Timeline operations must be synchronous');
      entry.result = value === undefined ? null : copy(value);
      return value;
    } catch (error) {
      entry.result = { ok: false, status: 'threw', data: null, detail: String(error?.message ?? error) };
      throw error;
    } finally {
      lane.kv.onRecord = previousObserver;
      entry.after = snapshot(lane.kv);
      entry.powerOff = lane.kv.crashed;
      entry.readDenied = lane.kv.denyReads;
      entry.recovery = deriveRecovery(lane, entry.result);
    }
  }
}
