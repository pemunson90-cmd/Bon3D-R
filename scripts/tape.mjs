import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
// Records the two scripted playthroughs (critical path and 100% run) to tapes/*.json, for replaying
// inside the real app in a browser: see tests/replay-browser.ts.
import { spawnSync } from 'node:child_process';

const r = spawnSync('npx vitest run tests/route.test.ts tests/hundred.test.ts', { stdio: 'inherit', shell: true, env: { ...process.env, BON_TAPE: '1' } });
process.exit(r.status ?? 1);
