// Normal slots and additive journal redundancy always live under a unique lab run.
export const LOGICAL_KEYS = ['bon3dr.save.v1', 'bon3dr.save.bak', 'bon3dr.save.corrupt', 'bon3dr.save.corrupt.bak'];
export const RUN_PATTERN = /^save-lab-[a-zA-Z0-9-]{16,80}$/;

export class MapStore {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
}

export class LabKV {
  trace = []; writes = 0; crashed = false; fault = null; denyReads = false; eventSerial = 0; onRecord = null;
  constructor(backend, run, lane) {
    if (!RUN_PATTERN.test(run) || !['baseline', 'candidate'].includes(lane)) throw new Error('Invalid lab namespace');
    this.backend = backend;
    this.prefix = `bon3dr.prototype.${run}.${lane}.`;
  }
  physical(key) {
    if (!LOGICAL_KEYS.includes(key)) throw new Error(`Unapproved logical key: ${key}`);
    return this.prefix + key;
  }
  record(entry) {
    const recorded = {event: ++this.eventSerial, ...entry};
    this.trace.push(recorded);
    if (this.trace.length > 300) this.trace.shift();
    // Diagnostics must never turn a successful storage operation into failure.
    try { if (typeof this.onRecord === 'function') this.onRecord({ ...recorded }); } catch { /* Observer only. */ }
  }
  getItem(key) {
    const physical = this.physical(key);
    if (this.crashed || this.denyReads) {
      this.record({op: 'get', key, outcome: 'blocked'});
      throw new Error(this.crashed ? 'Power is off' : 'Read denied');
    }
    try {
      const value = this.backend.getItem(physical);
      this.record({op: 'get', key, outcome: value === null ? 'empty' : `${value.length} chars`});
      return value;
    } catch (error) { this.record({op: 'get', key, outcome: 'storage error'}); throw error; }
  }
  setItem(key, value) {
    const physical = this.physical(key);
    if (this.crashed) { this.record({op: 'set', key, outcome: 'blocked', persisted: false}); throw new Error('Power is off'); }
    const n = ++this.writes;
    const fault = this.fault?.at === n ? this.fault.kind : 'none';
    if (fault === 'before' || fault === 'quota') {
      this.crashed = fault === 'before';
      this.record({op: 'set', key, write: n, outcome: fault, persisted: false});
      throw new Error(fault === 'quota' ? 'Quota exceeded (simulated)' : 'Power cut before write');
    }
    const next = fault === 'torn' ? String(value).slice(0, Math.max(1, Math.floor(String(value).length / 2))) : String(value);
    try { this.backend.setItem(physical, next); }
    catch (error) { this.record({op: 'set', key, write: n, outcome: 'storage error', persisted: false}); throw error; }
    this.record({op: 'set', key, write: n, outcome: fault === 'none' ? 'committed' : fault, persisted: true, chars: next.length});
    if (fault === 'after' || fault === 'torn') { this.crashed = true; throw new Error(`Power cut ${fault} write`); }
  }
  removeItem(key) { this.physical(key); throw new Error('The lab never deletes slots. Create a new run.'); }
  arm(kind = 'none', at = 1) {
    if (!['none', 'before', 'after', 'quota', 'torn'].includes(kind) || !Number.isInteger(at) || at < 1) throw new Error('Invalid fault');
    this.fault = {kind, at}; this.writes = 0; this.trace = [];
  }
  restart() { this.fault = null; this.writes = 0; this.crashed = false; this.denyReads = false; }
  // Inspector bypasses simulated power only. It still uses exactly the same scoped keys.
  inspect() {
    return Object.fromEntries(LOGICAL_KEYS.map(key => {
      try { return [key, this.backend.getItem(this.physical(key))]; }
      catch { return [key, '[storage unavailable]']; }
    }));
  }
}
