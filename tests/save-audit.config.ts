// Lane C opt-in config: the normal approved test config plus the save audit setup (tests/save-audit-setup.ts).
// PAT_TEST_APPROVED=1 PAT_TEST_SCOPE='["tests/x.test.ts"]' SAVE_AUDIT_OUT=<file> node node_modules/vitest/vitest.mjs run --config tests/save-audit.config.ts
import { mergeConfig } from 'vite';
import base from '../vite.config';
export default mergeConfig(base as any, { test: { setupFiles: ['./tests/save-audit-setup.ts'], testTimeout: 900000 } });
