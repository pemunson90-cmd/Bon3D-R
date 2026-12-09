// Lane C QA tool (opt-in). Attaches tests/save-audit.ts to every Game in a run, so existing region play scripts
// also prove that each save they make reloads to the same durable state. Run it through scripts/save-audit.config.mjs:
//   PAT_TEST_APPROVED=1 PAT_TEST_SCOPE='["tests/x.test.ts"]' SAVE_AUDIT_OUT=<file> \
//     node node_modules/vitest/vitest.mjs run --config scripts/save-audit.config.mjs
// The report lists only unexpected findings (see SaveAudit.unexpected). It never changes the audited game.
import { afterAll, expect } from 'vitest';
// @ts-ignore Node types are not installed in this project; Vitest runs this setup in Node.
import { appendFileSync } from 'node:fs';
import { Game } from '../src/sim/game';
import { MemoryKV, SAVE_KEY } from '../src/sim/save';
import { SaveAudit } from './save-audit';

declare const process: { env: Record<string, string | undefined> };

const audit = new SaveAudit();
let file = '', busy = false;
const step = Game.prototype.step;
Game.prototype.step = function (this: Game, dt, inp) {
  const source = (this.kv as any).source;
  const before = !busy && source instanceof MemoryKV ? source.getItem(SAVE_KEY) : undefined;
  step.call(this, dt, inp);
  if (before === undefined) return;
  const raw = source.getItem(SAVE_KEY);
  // Only saves this game wrote during this step. Fixture writes between steps, and other games' saves, are not audited.
  if (raw === null || raw === before) return;
  file ||= expect.getState().testPath?.replace(/^.*[\/]tests[\/]/, 'tests/') ?? '?';
  busy = true;
  try { audit.check(this, source); } finally { busy = false; }
};

afterAll(() => {
  const bad = audit.unexpected();
  const text = `[save-audit] ${file} saves checked=${audit.saves} unexpected=${bad.length}\n`
    + bad.map(p => `  #${p.save} t=${p.time}s ${p.kind} at ${p.where}: ${p.detail}\n`).join('');
  if (process.env.SAVE_AUDIT_OUT) appendFileSync(process.env.SAVE_AUDIT_OUT, text);
  console.log(text);
});
