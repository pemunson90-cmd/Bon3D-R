const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function requireApproval() {
  if (process.env.PAT_TEST_APPROVED !== '1') {
    throw new Error('Testing requires actual Pat approval for this deliverable and scope. The flag only acknowledges that consent.');
  }
}

function selectedTests(strict = true) {
  try {
    const files = JSON.parse(process.env.PAT_TEST_SCOPE || '[]');
    if (!Array.isArray(files) || !files.length || new Set(files).size !== files.length) throw new Error('Select exact test files.');
    for (const file of files) {
      if (typeof file !== 'string' || !/^tests\/[A-Za-z0-9_/-]+\.test\.ts$/.test(file) || file.split('/').includes('..') || !fs.statSync(path.join(root, file)).isFile()) {
        throw new Error('Only existing exact test files under tests/ may run.');
      }
    }
    return files;
  } catch (error) {
    if (strict) throw error;
    return [];
  }
}

module.exports = { requireApproval, selectedTests };
if (require.main === module) requireApproval();
