# Next Bon3D test profiles

Classification from existing integration evidence only. No game suite or build ran. Base `c87b2c937390965332be4193f11a4b2df3a5cc03`. Only the bounded storage-import profile has subsequently run; see its checkpoint. Other statuses remain NOT RUN.

## Inventory and review order

[Entry inventory](qa/test-applicability/entry-audit.json) inventories documented commands/references in all tracked Markdown at the base, package commands, 20 script entries and 24 test modules. [Classification catalog](../test-profiles/catalog.json) lists every test module. Only preview-storage.test.ts has subsequently executed in this lane.

| Next bounded profile | Existing evidence and current classification | Required review before any run |
| --- | --- | --- |
| Storage import | [Offline checkpoint](checkpoints/storage-offline-20261202.md): 10/10 PASS under reviewed locked setup. Post-run cache additions cause NOT RUN on subsequent invocation. | No stale assertions found. Preserve results and runtime files; review output isolation only if another run is needed. |
| Jump/Poke motor | Integration records 14 jump/movement checks on the selected jump fix. REVIEW NEXT, still NOT RUN. | Review `jump-state.test.ts`, `movement.test.ts`, motor/collider/math closure and Poke timing. No physical timing claim. |
| Connected state/audio | Three integration checks cover 41 fragments, unique IDs, combined saves and audio priority. REVIEW NEXT, still NOT RUN. | Bind composed level/source/defs, MemoryKV fixture expectations, audio mix and helpers. Do not import the later 42-fragment Quay candidate into this base. |
| Smoke and completionist | `smoke.test.ts` asserts 40 fragments; current connected contract is 41. `hundred.test.ts` claims every collectible via an older route without the Quay bookrest. STALE EXPECTATIONS, NOT RUN. | Reconcile assertions with current owner scope before changing them. Do not change production behavior to make historical counts green. No assertion was run or failure suppressed here. |
| Critical route / tape / campaign browser | Old route tapes and Campaign HTML are distinct from Connected Playtest. NOT RUN pending artifact, tape and expectation review. | Review a bounded route and implement the browser receipt adapter. Avoid the legacy nested `npx` tape launcher; an eventual tape profile should select the reviewed local Vitest files directly with explicit `BON_TAPE`. |
| Connected browser entry/forest/stair/Industrial/air | Existing receipts distinguish first assembled route hash from final sign-only artifact. REUSE HISTORICAL EVIDENCE within its stated limits, NOT RUN here. | Review exact artifact, fixtures, browser/channel and dependency setup, writable output paths and scenario flags. Never relabel old evidence as a new run. |
| Five-feature / tributary browser scripts | Target older named artifacts. HISTORICAL COMPARISON ONLY until reviewed. | Decide whether the comparison still answers a current question and bind both artifacts where applicable. |
| Missing sibling review scripts | `review-torso-air`, `review-counting-room`, `review-francis`, `review-timber-run` are documented but absent in this base. MISSING SETUP, NOT RUN. | Review the current integrated equivalent; do not copy entire lane branches or silently substitute scripts. |
| Remaining unit/domain modules | Catalog marks each NEEDS DOMAIN REVIEW. No blanket approval from old 104-test claims. | Review affected assertions and dependencies only when a current change makes them useful. Bell-named filenames alone do not make tests obsolete; current Plot Inspection assertions already occur there. |
| Performance differential | Frozen renderer references are intentional comparison inputs, not current game source. SPECIALIZED REVIEW, NOT RUN. | Confirm the CPU metric question, reference provenance and current renderer contract. Do not bless new hashes merely to get agreement. |
| Typecheck/check aggregate | Setup and source expectations not reviewed in this lane; NOT RUN. | A later authorized profile must bind current source/config, local compiler and dependency setup. Do not use `check` to smuggle an unreviewed full suite. |
| Python source audit / backup scan | The source audit pins historical package equality, which this intentional infrastructure change invalidates. NOT RUN pending adapter/review. Backup scan is a completed authorization-specific publishing utility, not a game test. | Preserve historical receipts. Do not rerun the backup scan as publishing authorization. |


## Checkpoint and next action

Wrapper/proof checkpoint: `a574862ed8931caa10599f65a43870295c74aac5`. This classification does not alter tests or authorize their execution. Next: follow the offline checkpoint if repeatable storage execution is needed. All other profiles retain their independent review requirements. No bulk rerun or automatic hash refresh.
