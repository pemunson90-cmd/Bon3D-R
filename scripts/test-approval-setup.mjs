import approval from './require-test-approval.cjs';

export default function setup() {
  approval.requireApproval();
  approval.selectedTests();
  if (process.argv.some(arg => ['--watch', '-w', '--ui'].includes(arg) || arg.startsWith('--watch='))) {
    throw new Error('Watch testing is disabled. Request a new bounded delivery check when needed.');
  }
}
