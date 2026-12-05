# Storage-import expectation review, 2 December 2026

Reviewed from clean `a817cf4fc8b69ba18ac6630dabfd3e2a709e4e7d` on `codex/bon3d-test-applicability-20261202`. This is the isolated applicability worktree, based on connected integration `c87b2c937390965332be4193f11a4b2df3a5cc03`. No later Quay or Region behavior is imported.

## Decision

The ten cases in `tests/preview-storage.test.ts` have current expectations for this implementation. No stale assertion or fixture correction is warranted. This is static applicability review, not a test pass. Execution status is **NOT RUN** because this worktree has no `node_modules` or local Vitest entry. No dependency installation, copying, linking, cache substitution, raw runner or alternate test implementation was attempted. Provisioning setup requires new authority under the owner's stop condition.

Exact guarded command, including its current refusal:

```powershell
node scripts/test-applicability.mjs storage-import
```

The proposed child is exclusively `node node_modules/vitest/vitest.mjs run tests/preview-storage.test.ts`. It has not launched. The profile is `setup-required`, not `reviewed`; source/fixture review is recorded separately from setup approval. Missing installed bytes are not assigned invented digests. Adding dependencies or changing only the status cannot make this profile applicable: the full covered membership and setup byte ledger would still require completion and review.

## Current basis and scope

The PDD v0.4 amendment remains design authority. The connected-review checkpoint records the selected isolated storage fix and the ordered source-pair/no-merge contract. `src/main.ts` selects the connected profile, explicitly falls back to common settings and saves settings into the profile. These are reviewed as integration context, not exercised by this unit profile.

`src/sim/save.ts` has no runtime imports. The test directly imports its MemoryKV, tributaryStorage, keys and loadSave, plus `src/ui/settings.ts`. The settings dependency closure is input/input, sim/player, sim/colliders, sim/terrain, sim/math and data/legacy-jank. Those imports provide definitions and defaults; the fixture does not construct Input, Game, a browser or renderer. DOM listeners belong to Input construction, which this profile never calls. No localStorage or actual save is read.

The sole save fixture is the inline `raw(time=12)` JSON factory in the test. It includes all schema-1 structural fields, string-array identities, maxHealth 4, finite nonnegative playTime and a string checkpoint. `validate` checks that structure, not whether the earned bones permit the supplied form or checkpoint. Its minimal synthetic progress is therefore appropriate to storage parsing and must not be presented as a played-game fixture. The settings fixture is the inline music/sensitivity JSON; denied storage is an inline throwing KV. There are no external save fixtures, tapes or standalone HTML inputs for this profile.

## Assertion-by-assertion review

| Cases | Existing expected result | Current implementation and evidence |
| --- | --- | --- |
| 1: empty visit/old ready marker | Initial null, later source import at time 12, source bytes unchanged | tributaryStorage ignores the old marker and retries whenever neither local slot parses. Import writes only prefix-local slots. |
| 2-3: valid local primary or backup | Time 3 wins over source time 99; both local slot bytes remain identical | The OR of parsed local primary/backup owns the profile. loadSave can recover from backup without eagerly rewriting damaged primary bytes. |
| 4: invalid local slots | Import valid source pair; preserve `broken` and `{}` in preimport archives | The overwrite loop archives each replaced nonempty local string before writing that source's valid counterpart. Both fixture source slots are valid, so both damaged slots are replaced and archived. |
| 5: source backup only | Time 11 from preferred backup, no mixed base primary | The first valid source pair is selected once. Its invalid primary is skipped, and the independent base time-99 primary is not imported. |
| 6: invalid preferred source/later base | Null initially, then time 5 after a valid base save appears | The source search includes the base pair after preferred prefixes and retries on a later boot while local ownership is absent. |
| 7: settings isolation | Inherit music .23, save local .61, preserve common settings bytes | The fixture explicitly implements the same nullish settings fallback as main boot. saveSettings writes through the prefixed KV; tributaryStorage alone is not being credited with settings fallback. Both values are inside current clamping bounds. |
| 8: denied KV | Constructor does not throw; loadSave has null data | Import catches unavailable persistence; loadSave separately catches reads. This does not assert that persistence works or that writes succeeded. |
| 9: ordered source pair | Skip damaged new primary, use old backup time 17, leave base primary unimported and damaged source untouched | `find` selects the first pair containing either valid slot. Only that pair's valid slots are copied. |
| 10: independent lanes/local ownership | Initial Quay time 24 persists after Region becomes time 100 and source order reverses | Once a local slot is valid, imports are skipped. This is ownership preservation, not latest-timestamp merging. |

The checkpoint's historical ten-test pass count is corroborating provenance, not this run's result. This bounded profile does not cover write interruption, storage events, stale-tab conflict handling, actual browser boot, real saves or all persistence failure modes. Later Region changes are outside the selected base. These limits do not justify silently widening the command.

## Setup boundary and byte binding

Observed Node is 24.14.1. The lock declares Vitest 5.1.2, whose recorded Node engine range includes 24, and Vite 8.4.0. A compatible declared version is not evidence that the installed runner or dependency closure exists. `node_modules` and `node_modules/vitest/vitest.mjs` are absent.

The blocked manifest records exact current raw-byte digests for source/test memberships, wrapper, guard config, package/lock, tsconfig and review basis. The gate requires broad source/test membership coverage for Vitest, but the reviewed command selects this one test file only. Other tests are not approved. `node_modules` is declared as incomplete setup coverage with no invented file hashes. Before a future run, provision only under new authority, review installed tool/platform dependencies, bind their bytes and reassess the existing wrapper/config launch path. Do not assume a missing adapter or unexpected child error is an assertion failure waiver.

No tests, production sources, existing fixtures, packed artifacts or dependency declarations were changed by this review. The execution receipt records the gate's actual refusal, profile hash and zero child launches. No full suite, build, UI run, push, merge or deployment occurred.

Next executable action requires owner authority to provision local locked test dependencies and finish the setup review. After that, recheck byte applicability and run only the exact command above. Stop here while setup authority is absent.
