if (process.env.PAT_TEST_APPROVED !== '1') {
  console.error('Testing requires actual Pat approval for this deliverable and scope.');
  process.exit(1);
}
