# Storage-import offline setup review, 2 December 2026

Continues dead2ffa103dfcc4e23eb903820d9db01e61e82e in the isolated applicability worktree. The owner's new authority permits an offline, worktree-local setup only from matching locked local bits. No gameplay, existing fixture, lockfile or shared install changes.

## Local evidence and setup

Read-only inspection found Vitest 5.1.2 in 15 existing Bon3D worktrees. Installed version labels alone were not accepted as package-byte provenance. The local npm content cache contains all 46 packages selected by this lock for Windows x64. Each complete tarball was verified against its lockfile SHA-512 integrity before extraction. The 45 excluded entries are optional packages for other platforms. See storage-offline-setup-20261202.json for exact package identities and workspace version observations.

All archives were validated before any install write: single archive root, confined relative paths, no links or special files, no duplicate destinations, matching package versions, no install lifecycle scripts. The first validation attempt rejected Chai's legitimate `chai/` archive root before writing any packages. The second accepted a single consistent archive root instead of assuming `package/`. Both scripts remain in the unique ignored .applicability-local/storage-offline-20261202 directory. Exclusive creation wrote 3,493 files into the previously absent local node_modules. No fetch, package-manager mutation, shared write, deletion, move, link, install script or bin shim occurred.

The selected runner is Node 24.14.1, Vitest 5.1.2 and Vite 8.4.0. Native Windows dependencies are present in their exact cached packages. All installed files are bound, not just the entry script. The direct Vitest entry imports its local CLI. Existing native binaries require no compilation.

## Launch-path review

Vite's installed loadConfigFromBundledFile writes and unlinks a temporary module in node_modules/.vite-temp before evaluating the config guard. Binding the entire setup while using this default would cause a real membership refusal. The wrapper now additionally accepts only the exact pair `--configLoader=native --no-cache` after `run`, followed by one or more bound explicit test filenames. No config substitution, arbitrary flags, empty selection or suite default is permitted. Native config loading imports the original guarded vitest.config.mjs without temporary config bundling. No-cache disables the persistent Vitest results cache. All original direct-entry and current-byte guards remain active. This is a launch setup correction, not an assertion correction.

The expectation basis remains the ten-case storage-import-20261202.md review. Source and fixtures were rechecked against its 97-file receipt, with only the deliberately changed wrapper excluded from that unchanged-byte comparison. No assertion correction is warranted. The source import closure and synthetic MemoryKV-only scope remain unchanged.

## Bounded authority

New profile: storage-import-offline-20261202. Exact guarded command:

```powershell
node scripts/test-applicability.mjs storage-import-offline-20261202
```

Exact child: node node_modules/vitest/vitest.mjs run --configLoader=native --no-cache tests/preview-storage.test.ts.

The prior blocked profile and receipt remain historical artifacts. This new profile binds current wrapper bytes, the original expectation basis, this setup review, the setup receipt and all installed files. No broad suite, build, UI, real saves or browser acceptance is authorized. Actual execution and preflight selection checks are recorded separately in storage-offline-run-20261202.json. A launched nonzero child remains FAIL; no retry may silently bless an assertion failure.
