// Record only the explicitly selected, owner-approved playthrough.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const names = process.argv.slice(2);
if (!names.length || names.some(name => !['route', 'hundred'].includes(name))) {
  throw new Error('Choose an existing current playthrough explicitly: npm run tape -- route. Retired playthroughs are not available.');
}
const result = spawnSync(process.execPath, [fileURLToPath(new URL('./run-approved.mjs', import.meta.url)), ...names.map(name => `tests/${name}.test.ts`)], {
  stdio: 'inherit', env: { ...process.env, BON_TAPE: '1' },
});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
