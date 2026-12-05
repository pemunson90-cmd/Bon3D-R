# Current test applicability

This review branch adopts Pat's current-test rule for Bon3D/R only. It is based on the documented connected integration tip `c87b2c937390965332be4193f11a4b2df3a5cc03`, not the later isolated Quay candidate. `docs/HANDOFF.md` at that base points to `docs/checkpoints/connected-review-20261202.md`; that checkpoint identifies playable source `4fef99ab100fd40d75b0fb245b950cdc72364bf8` and the selected Quay/Industrial changes. The PDD v0.4 amendment remains design authority. This branch changes verification infrastructure, not game behavior.

## Result contract

- `PASS`, exit 0: reviewed current inputs matched, a child ran and exited zero.
- `NOT RUN`, exit 2: review/setup missing, malformed, stale or different. Refusal occurs before child launch. It is not a pass, failure waiver or assertion result.
- `FAIL`, exit 1: a launched child returned nonzero or a signal. Its original exit/signal is retained in the result. Assertion output is inherited unchanged. No failed assertion is converted to a stale skip or success.

A launch failure before a child starts is `NOT RUN`. A late mutation caught by the child's direct-entry guard may print its refusal, but the parent still reports the launched child's nonzero exit as `FAIL`. This deliberately does not swallow an execution failure.

## Supported entry points

`npm test`, `npm run check`, `npm run typecheck`, `npm run tape`, `npm run review:campaign` and `npm run review:tributary` now select profiles through `scripts/test-applicability.mjs`. Missing profiles currently refuse. `npm run test:profile -- <id>` selects `test-profiles/<id>.json`. No extra wrapper arguments or unreviewed scenario flags are forwarded. A reviewed Vitest command may include the exact pair `--configLoader=native --no-cache` after `run`, before explicit bound test filenames. No other flags are admitted.

All 12 existing `scripts/review-*.mjs` entry points and `scripts/tape.mjs` require the wrapper's reviewed launch context before executing their bodies. `vitest.config.mjs` guards the default raw Vitest entry before test collection. No hooks, CI or startup tests are installed.

The historical console replay has no byte-bound browser/tape adapter yet. Its mutating `load`, `loadEntries`, `go` and `fresh` entry points explicitly refuse with `NOT RUN` before touching the app or session storage. The historical Python source audit also refuses until its old snapshot expectations and Python launch adapter are reviewed. Bodies remain preserved. These are test-only files; the game does not import them.

Raw compiler binaries, an explicitly substituted Vitest config, hand-edited launch contexts and arbitrary external commands are not approved entry points. This is a repository workflow gate, not a security sandbox against someone editing or bypassing it. Historical commands in older documents are provenance, not current run instructions. Use a reviewed wrapper profile; do not invoke an absent historical script or bypass a refusal through another runner.

## Review profile contract

The bounded [storage-import review](reviews/storage-import-20261202.md) found current expectations, but its manifest is `setup-required` because local dependencies are absent; it is not executable approval. A later owner-authorized [offline checkpoint](checkpoints/storage-offline-20261202.md) records one guarded ten-test PASS using a new profile and lock-exact cached setup. Runtime cache additions now make that profile stale, so subsequent execution is NOT RUN. Synthetic proof profiles remain disposable under ignored `.applicability-local/` directories. There is no bless-all, refresh-hashes, force, fallback-to-suite or install-dependencies command.

A profile has these required fields:

| Field | Requirement |
| --- | --- |
| `schema`, `id`, `status` | Schema 1, named bounded purpose, status exactly `reviewed`. |
| `review.by`, `review.reason` | Who reviewed applicability and the unresolved question that justifies this check. |
| `review.expectations` | Explicit current assertions being reviewed, not merely an old pass count. |
| `review.basis` | Repository-relative design/fixture files, each included in the byte ledger. |
| `node` | Exact reviewed Node version. A mismatch refuses. |
| `command.entry`, `command.args` | One local Node entry file and exact argument array. No shell or executable lookup. |
| `coverage` | Explicit files or directory roots covering relevant sources, test/helper code, fixtures, artifact and installed setup. Directory membership is checked as well as bytes. |
| `files` | Exact SHA-256 map for every covered file. Raw bytes, including line endings, are intentional. Runner, entry and review basis must be covered. |
| `env` | Explicit test environment values. Arbitrary inherited scenario/artifact/Node overrides are not passed through. |

Only basic OS path/temp/profile variables are retained for process setup. `NODE_OPTIONS`, `NODE_PATH` and overriding the wrapper context are rejected. Symlinked inputs, paths outside the worktree, missing files, added files in covered roots and changed bytes refuse before spawn. External Playwright/tool locations need a reviewed local setup adapter or repository-local dependency coverage before approval; a historical `LAB_PLAYWRIGHT` value is not authority.

For Vitest, the profile must cover the `src` and `tests` directory memberships, the guard config, package/lock files and installed runner setup. The command must select explicit `tests/*.test.ts` files after `run`; a whole-suite default or arbitrary flags are refused. Broad byte coverage does not approve every test: only the exact selected command is executable. Browser reviews additionally require source coverage and a bound standalone HTML. A reviewer must bind the specific fixture inputs and verify that the selected artifact implements the reviewed source. Hashing alone cannot establish semantic applicability or artifact provenance.

Before approving a profile, inspect its source/fixture import closure, all setup dependencies and outputs. Declare required installed dependency bytes, not just an entry file that happens to exist. Missing declared setup is `NOT RUN`; undeclared setup is a review defect, not a reason to relabel a later failed assertion. No claim is made that the wrapper infers transitive imports or locks files against concurrent edits. It checks immediately before launch and again at guarded child entry.

## Entry-point audit

[Entry inventory](qa/test-applicability/entry-audit.json) records the documented base commands, package aliases, direct review/tape scripts, Vitest and browser replay. The storage-only execution and subsequent refusal are recorded in the offline checkpoint. The separate [next-profile review](TEST_PROFILE_REVIEW.md) and [catalog](../test-profiles/catalog.json) classify all 24 modules from existing evidence only. They are not executable review manifests.

## Proof and boundaries

[Proof receipt](qa/test-applicability/synthetic-proof.json) binds the exact wrapper bytes and records eight disposable scenarios: reviewed pass, stale source, stale fixture, stale expectation, added input, missing setup, current assertion failure and direct-entry refusal. Refused cases have no child marker. The deliberate current failure has a marker, an AssertionError and child exit 1, reported FAIL. The receipt is a wrapper proof, not a game QA result.

Reproduce only when justified with `npm run test:applicability:demo`. It writes unique ignored synthetic inputs and updates the small proof receipt. It invokes no game suite, build, browser, real save or network operation. The intentional inner FAIL is the expected proof result; the harness succeeds only when the wrapper reports it correctly.

Next action is documented in the offline checkpoint: no repeat storage test is needed; review runtime output isolation with synthetic proof only if repeatability is required. Do not refresh the ledger to bless generated output. Other profiles remain unapproved.

Wrapper/proof/audit checkpoint: `a574862ed8931caa10599f65a43870295c74aac5`. Profile classification is a subsequent documentation-only checkpoint.
