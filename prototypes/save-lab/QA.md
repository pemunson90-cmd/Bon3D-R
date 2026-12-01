# Current save lab evidence

## Current expansion delivery: save-lab 0.2

Working standalone: `dist/Bon3D-Save-Lab.html`, 293454 bytes, SHA256 `041395A873145F8FD836A9DB5355E68B634985A84FBCE034817E429917DD7932`. Base/branch remain unchanged. This section supersedes the earlier artifact identity below; the M2 evidence is retained as history.

The UI now has an aligned failure/recovery timeline, per-write exact slot transitions, real Continue repair diffs and guided recovery buttons. Two cumulative 22-action chains use the same main/backup/journal slots throughout and include explicit retry, reward persistence, rollback and reversal. The two realistic interruptions occur after backup rotation and after the Bat-defeat main commit. Neither case simulates torn bytes.

Actual commands executed for this expansion:

| Command | Retained evidence and result |
| --- | --- |
| `node --check prototypes/save-lab/journey.mjs` | Passed; authoring smoke details in `JOURNEY-NOTES.md`. |
| `node --check prototypes/save-lab/timeline.mjs` and `node --check prototypes/save-lab/storage.mjs` | Passed syntax checks during model authoring. |
| `node --check prototypes/save-lab/app.mjs` and `node --check prototypes/save-lab/timeline-view.mjs` | Passed at integration; app checked again after UI wiring corrections. |
| `node --test --test-reporter=tap prototypes/save-lab/expansion.test.mjs` | `expansion-evidence.tap`: 6 passed, 0 failed. Two cases across both lanes, 88 operations, without reseeding. |
| `node --test --test-reporter=tap prototypes/save-lab/evidence.test.mjs` | `m5-regression-evidence.tap`: 16 passed, 0 failed, including the existing 60 deterministic fault cuts. Run once after observer instrumentation. |
| `node prototypes/save-lab/build.mjs` | Passed for the early M4 output and final corrected artifact. No production build. |
| `node prototypes/save-lab/artifact-check.mjs` | `expansion-artifact-evidence.json`: passed; 24 source hashes, 33 literal UI targets, 10 required expansion controls, all new modules bundled and script parsing successful. |

The bounded source audit corrected three integration issues before final packaging: empty-run operations were not paired, selected-row details remained closed, and changing the case selector mislabeled the active journey. The final build contains the corrections. The first artifact-check invocation correctly stopped on source drift from those edits; after rebuilding, the final packaging check passed. No repeated campaign suite or browser was used.

Storage engine and actual simulation are unchanged. Namespace spying and guarded-observer tests passed. Real Continue repairs Wing after the recorded Bat defeat without mutating its durable bytes; the separate save makes that repair durable. Both complete histories end at `cp_pub` with all three friends, four favors and 40/3/2 collectibles, after a rollback and reversal.

Created and integrated within the prototype; offline artifact built and locally checked. No browser observation, physical-input acceptance, owner acceptance, production integration, commit, push or deployment is claimed. M3 preserved the working source/build before edits; M4 preserves early expanded output; M5 preserves final source, evidence and continuation. Prior evidence files are not overwritten.

## Previous verified milestone: save-lab 0.1

Build identity: save-lab 0.1, candidate-only, based on `07f9a863bb56c8155aa5f7c257e669888c6e9634`. Standalone: `dist/Bon3D-Save-Lab.html`, 249742 bytes. SHA256: `B92F4F6159D7EB6B666412AC92287E760858B77B127188FF8EB21B54FE2B8954`.

| Delivery state | Evidence |
| --- | --- |
| Created | Source, standalone comparison, fixtures, fault controls, restore/rollback and exports exist here. |
| Integrated in prototype | Actual Game and save contract are bundled from 13 local modules. Autosaves route to the lane writer. |
| Interactive output | Built as a self-contained local HTML page; generated inline script parses. |
| Observed by tools | Node storage/simulation evidence and package/provenance checks below. No browser execution. |
| Production integrated | No. Root tracked source is unchanged. |
| Owner accepted | No. |
| Deployed | No. No network deployment or push attempted. |

## Bounded verification

`evidence.tap`: 16 tests passed, 0 failed. The 60 deterministic cut cases cover baseline/candidate writes, first save, restore and rollback, with before/after/quota/torn faults at each actual write. They include rollback after prior toggles, distinct corruption preservation, unsupported version protection, invalid payloads, legacy migration, unknown compatible fields/IDs, exact readable postcommit confirmation, and power/read-denial persistence across rearming.

Five actual Game Continue/serialize fixtures preserve normal saved fields, abilities, friendships, collectible visibility and checkpoint placement. Completed fixtures retain 40 fragments, 3 Funny Bones, 2 memorabilia, five ribs, and interior favors. Existing interrupted reward repair and gated checkpoint fallback remain intact. These are arranged simulation states, not campaign playthroughs. Exact test input hashes and the earlier failing experiments are retained in `EVIDENCE-NOTES.md`.

`artifact-evidence.json`: passed. The standalone has one inline script which parses, no external resources or connection APIs, and a connection-blocking CSP. Baseline matches actual type-stripped save source. All 21 build input hashes match, including the HTML template and builder. Artifact size/hash match the build manifest.

## Scoped Coherence Pass

Owner intent maps to two isolated save lanes with normal IDs. The real simulation owns progression, collisions, pickups, forms, reward derivation, rail travel, doors and checkpoint fallback. The candidate owns only storage behavior. Candidate envelopes are decoded into normal schema-1 data before actual Continue.

Source inspection found and corrected diagnostic hidden blockers, reversed facing/Poke cues, stale autosave feedback, dialogue advancement labeling, and fault arming that accidentally restored denied storage. The map now follows the actual player, displays all active colliders and mode prompts, supports keyboard/touch/standard-controller mappings, and refreshes results after actual save callbacks. Powered-off lanes stop stepping until restart. All raw storage inspectors remain namespaced.

Audio is absent and labeled. The export contains state and deterministic fault settings/results, not an input replay or human-play recording. Browser drawing, real-time input feel, file-origin persistence, report download behavior, Fold7 and physical controller remain unobserved. No browser permission workaround was attempted.

## Next acceptance actions

When browser use is explicitly permitted, open the standalone and exercise default interrupted write, Restore then reversible Rollback, legacy upgrade, future-version refusal and Arm + play autosave. Check map visibility, multiple touch buttons, gamepad, persistent URL hash resume and export. Do not access the production save. Any production integration needs a separate reviewed load/write bridge and owner decision; this prototype does not grant release approval.
