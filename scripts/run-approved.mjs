import approval from './require-test-approval.cjs';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
approval.requireApproval();
const args = process.argv.slice(2);
if (!args.length) throw new Error('Select exact files for the approved deliverable. There is no default suite.');
let command, childArgs, scope;
if (/^scripts\/review-[A-Za-z0-9-]+\.mjs$/.test(args[0]) && args[0] !== 'scripts/review-approval.mjs') {
  if (!existsSync(resolve(root, args[0]))) throw new Error('Unknown review script.');
  scope = [args[0]];
  command = process.execPath;
  childArgs = [resolve(root, args[0]), ...args.slice(1)];
} else {
  const divider = args.indexOf('--');
  scope = divider < 0 ? args : args.slice(0, divider);
  const filters = divider < 0 ? [] : args.slice(divider + 1);
  if (filters.length && !(filters.length === 2 && ['-t', '--testNamePattern'].includes(filters[0]) && filters[1])) {
    throw new Error('Only an optional explicit test-name pattern may follow --.');
  }
  process.env.PAT_TEST_SCOPE = JSON.stringify(scope);
  approval.selectedTests();
  command = process.execPath;
  childArgs = [resolve(root, 'node_modules/vitest/vitest.mjs'), 'run', ...scope, ...filters];
}
const result = spawnSync(command, childArgs, {
  cwd: root, stdio: 'inherit', env: { ...process.env, PAT_TEST_SCOPE: JSON.stringify(scope) },
});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
