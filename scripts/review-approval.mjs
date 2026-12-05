import approval from './require-test-approval.cjs';
import { relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

approval.requireApproval();
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entry = relative(root, resolve(process.argv[1] || '')).replaceAll('\\', '/');
const scope = JSON.parse(process.env.PAT_TEST_SCOPE || '[]');
if (!Array.isArray(scope) || scope.length !== 1 || scope[0] !== entry) {
  throw new Error('Use the approved runner with the exact review script selected.');
}
