# Offline storage-import checkpoint, 2 December 2026

Branch: codex/bon3d-test-applicability-20261202. Starting checkpoint: dead2ffa103dfcc4e23eb903820d9db01e61e82e. Scope: local locked prerequisite and the already reviewed storage-import profile only.

## Verified result

PASS: the guarded storage-import-offline-20261202 launch executed exactly one test file, tests/preview-storage.test.ts, with all ten tests passing, child exit 0 and empty stderr. No assertion or fixture was changed. [Execution receipt](../qa/test-applicability/storage-offline-run-20261202.json) preserves stdout and the exact profile/wrapper hashes. The subsequent Python console-print step could not render a checkmark in Windows cp1252; receipt capture had already succeeded. This was a reporting error, not a test failure or a second test launch.

NOT RUN: a post-run current-byte check found 13 newly generated runtime files under node_modules/.vitest and node_modules/.vitest-cache, no missing files and no changed reviewed file bytes. Despite --no-cache disabling the persistent results cache, Vitest still emits transform cache and API token files. The [membership receipt](../qa/test-applicability/storage-offline-postrun-20261202.json) lists paths only, never token contents. A second guarded invocation refused before child launch, exit 2, stale input membership, as recorded in the [refusal receipt](../qa/test-applicability/storage-offline-refusal-20261202.json). The first PASS remains a valid historical execution result; this profile is not currently rerunnable. No generated file was deleted, moved or added to the approved ledger.

## What changed

[Offline setup review](../reviews/storage-import-offline-20261202.md) and [package receipt](../qa/test-applicability/storage-offline-setup-20261202.json) record 46 Windows x64 package archives verified against lockfile integrity and 3,493 extracted files. Other workspace versions and cache were read-only. No package fetch, install lifecycle script, shared install or package/lock change. The local setup is ignored by Git.

The wrapper accepts the exact paired native-loader/no-cache flags before explicit bound test filenames. Native loading avoids Vite's default temporary bundled config inside reviewed setup. Six synthetic preflight-only command variants confirmed the native and original selection forms are accepted while empty selection, whole suite, config substitution and an extra permissive flag refuse. No child ran for these variants. The byte-bound runtime run then exercised both wrapper and original config guard. Historical synthetic receipts for earlier wrapper versions remain preserved, not relabeled as current proof.

The new profile binds 3,592 files. Prior blocked profile, review, receipts and artifacts are unchanged. src, tests, build, package.json, package-lock.json and vitest.config.mjs have no differences from dead2ffa. No full suite, build, UI, real save, gameplay, other worktree, push, merge or deployment changes.

## Next executable action

No further game run is needed to answer this storage question. If repeatable execution becomes necessary, review Vitest's generated output locations and isolate them from immutable installed package coverage, preserving the existing output files and token privacy. Prove that boundary with synthetic fixtures before any new game run; do not refresh hashes or exclude arbitrary installed inputs just to pass. Other catalog profiles remain NOT RUN until independently reviewed and authorized.
