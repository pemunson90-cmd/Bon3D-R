# Delivery test inventory

## Current inventory, 12 December 2026

Pat's 9 December rule: "I want the literal actual bare minimum amount of testing." Tests must be audited before every run, and duplicate, redundant and prove-a-point tests go to the archive with a reason. Saves are not tested unless Pat asks, except backing out and resuming in the same build.

Audit on `design/master-layout-20261202` at `c87b4841`, static only; nothing was run.

- **Kept, one check:** `scripts/review-connected-entry.mjs`. It opens a packed build offline in Chrome, fails on any page error or network request, then reloads and presses Continue on a seeded save. It is the smallest existing launch check and also covers resume in the same build. It needs `review-approval.mjs` and a local Playwright Core (`LAB_PLAYWRIGHT`). It currently points at `build/Bon3D-R-Connected-Playtest-20261202.html`, not the newest candidate, and writes screenshots into `docs/qa/connected-review/final-entry/`.
- **Kept plumbing, not tests:** `scripts/run-approved.mjs`, `scripts/review-approval.mjs`, `scripts/require-test-approval.cjs` and `scripts/test-approval-setup.mjs`. `vite.config.ts` imports the last two, so moving them would break the build.
- **Active Vitest files: 0.** All 40 test files, the five helpers in `tests/`, 11 review scripts, `tape.mjs`, `save-audit.config.mjs` and `audit-connected-source.py` moved to `Scrap/test-purge-20261212/` under their original paths. `Scrap/test-purge-20261212/WHY.md` gives one reason per file.

After Pat's actual approval for a deliverable, run the kept check with:

`PAT_TEST_APPROVED=1 npm run review:entry`

`npm run build`, `npm run single`, `npm run dev` and `npm run deploy` are production tools, not tests. `check` and `typecheck` are optional type diagnostics, never gates.

Everything below is history from before 12 December. Its file table and commands describe files that are now archived.

## History before 12 December

Lane merge update, 9 December 2026: **40 retained opt-in Vitest source files**. The merge of
lanes A and C adds `tests/core-defects-laneA.test.ts`, `tests/save-persistence.test.ts` and
`tests/save-journey.test.ts`, plus the save audit helpers `tests/save-audit.ts`,
`tests/save-audit-setup.ts` and `scripts/save-audit.config.mjs`. Lane C also repaired stale
fixtures in `checkpoints`, `expansion-state`, `systems` and `gb-observatory` (they failed the
same way on untouched `db7251e`). The lanes ran these files under their own assignments; no
tests were run for the merge, and none is a new requirement.

Earlier consolidation update, 4 December 2026: **37 retained opt-in Vitest source files**.
Campaign02 adds the existing `tests/coast-galley.test.ts`; this is preservation of
a delivered component's check, not a new test requirement or approval. No tests
were run for consolidation. Production packaging is recorded separately in the
[Campaign03 receipt](checkpoints/connected-campaign-03-20261204.md).

## Earlier policy audit, 4 December 2026

Static source audit, 4 December 2026. Branch `design/master-layout-20261202`, pre-change head `954c1eec7c9926d8b83bd5e14a281eac8932e20a`.
No tests or builds were executed for this audit.

At that policy-audit checkpoint, active Vitest source files were **39 before, 36 after**. These are file counts, not executed test-case counts. Helpers and recorded evidence are counted separately from test files. The archive preserves every retired file's original bytes under `Scrap/testing-20261204/`.

## Execution

Ask Pat only when a specific intended deliverable needs unresolved runtime evidence. Agree on the exact files or review journey and use existing evidence where applicable. Production, fixes, content, commits, checkpoints and branch organization need no tests. The flags below only acknowledge actual consent for that invocation.

- After actual approval, `PAT_TEST_APPROVED=1 npm test -- tests/input.test.ts` selects that file only. Append `-- --testNamePattern 'controller'` for a smaller case selection.
- `npm test` without files stops without a default suite. Direct Vitest runs need `PAT_TEST_APPROVED=1` and `PAT_TEST_SCOPE` as a JSON array of exact current paths. The config has no ambient discovery or watch loop.
- After actual approval, `PAT_TEST_APPROVED=1 npm run tape -- route` records only the selected, existing opening route. No completionist fallback.
- After actual approval, `PAT_TEST_APPROVED=1 node scripts/run-approved.mjs scripts/review-campaign.mjs` runs only that browser journey when it applies to the requested artifact. Review commands accept their existing parameters. Their direct entrypoints also check scope and approval before browser/file effects.
- `npm run build`, `npm run single`, `npm run dev`, source recovery and authorized publication remain ordinary production tools. `check` and `typecheck` are optional type diagnostics, never mandatory edit/commit gates.

## File decisions

| Source path before audit | Decision | Current rationale |
|---|---|---|
| `tests/anatomy-core.test.ts` | Retained, opt-in | Earned arms, hauling, movement continuity and return route |
| `tests/arms-combat.test.ts` | Retained, opt-in | Poke/Backhand interaction, interruption and actual strike geometry |
| `tests/audio-mix.test.ts` | Retained, opt-in | Current audio context selection and resource lifecycle |
| `tests/bell-gardens.test.ts` | Retained, opt-in | Retained traversal/activity mechanics after creative renaming; title is historical |
| `tests/camera.test.ts` | Retained, opt-in | Current camera obstruction and readable approach behavior |
| `tests/checkpoints.test.ts` | Retained, opt-in | Current activation, valid landing and recovery behavior |
| `tests/coast-galley.test.ts` | Retained, opt-in | Existing conditional CK5 cellar outcome, earned hatches, finite reward and Continue; its fixture supplies earlier sword/legs progress |
| `tests/coast-hotel.test.ts` | Retained, opt-in | Current hotel routes and resident outcome |
| `tests/coast-kitchen.test.ts` | Retained, opt-in | Current coast/kitchen progression and optional returns |
| `tests/collider-identities.test.ts` | Retained, opt-in | Unique authored collider identities after the accepted Plot Twist repair |
| `tests/combat.test.ts` | Retained, opt-in | Current deliberate targeting, Poke buffering and obstruction |
| `tests/commons.test.ts` | Retained, opt-in | Current town optional progression |
| `tests/core-defects-laneA.test.ts` | Retained, opt-in (added 8 December, lane A) | Slope limit, dead-hero jump, Lilith dash lane length, haul prompt reach, Scareground loading bridge walk and roll |
| `tests/connected-campaign.test.ts` | Retained, opt-in | Current earned New Game to finale path; simulation evidence only |
| `tests/connected-review.test.ts` | Retained, opt-in | Interactions between existing factory/quay branches and audio routing |
| `tests/expansion-state.test.ts` | Retained, opt-in | Current in-progress activities, room copies and continuation |
| `tests/forest-rootyard.test.ts` | Retained, opt-in | Current occupied Root Ward delivery and two-way return |
| `tests/forest-society.test.ts` | Retained, opt-in | Current forest residents, arms, watering and return choices |
| `tests/gb-finale.test.ts` | Retained, opt-in | Current phased defeat, explicit skull claim and repeat-safe epilogue |
| `tests/gb-observatory.test.ts` | Retained, opt-in | Current observatory ability route and return |
| `tests/hn-linen.test.ts` | Retained, opt-in | Current linen quest and finite outcomes |
| `tests/hn-route.test.ts` | Retained, opt-in | Current Heights/De Nile route and resident states |
| `tests/hundred.test.ts` | Archived | Frozen opening-slice completionist script assumes that the original route collects every world pickup. Current regional production and the connected campaign supersede that global completion claim. Original tape/history remain available. |
| `tests/input.test.ts` | Retained, opt-in | Current touch, keyboard, controller and interruption behavior |
| `tests/interiors.test.ts` | Retained, opt-in | Current public room entry, optional tasks and return |
| `tests/jump-state.test.ts` | Retained, opt-in | Current jump buffering boundaries |
| `tests/legacy-jank.test.ts` | Retained, opt-in | Owner-requested optional legacy effects and persistence |
| `tests/movement.test.ts` | Retained, opt-in | Current torso and standing control intent |
| `tests/npc-return-dialogue.test.ts` | Retained, opt-in | Existing NPC responses follow earned milestones without granting progress |
| `tests/performance.test.ts` | Archived | Completed optimization experiment comparing exact geometry/particle bytes to a frozen pre-optimization implementation. It does not measure the actual current device experience and need not recur during content production. |
| `tests/preview-storage.test.ts` | Retained, opt-in | Isolated preview profile selection and fallback |
| `tests/rail-placement.test.ts` | Retained, opt-in | Current physical rail/cart presentation and boarding |
| `tests/rail-turnouts.test.ts` | Retained, opt-in | Current surfaced turnout support |
| `tests/regional-journal.test.ts` | Retained, opt-in | Current earned outcomes, deduplication and hidden discoveries |
| `tests/regress.test.ts` | Retained, opt-in | Current session/encounter/gate recovery cases, selected only for affected delivery |
| `tests/route.test.ts` | Retained, opt-in | Opening-specific earned route and reusable browser tape |
| `tests/save-journey.test.ts` | Retained, opt-in (added 8 December, lane C) | Every save on the earned route reloads identically; copies the route from `connected-campaign`, so change both if the route changes |
| `tests/save-persistence.test.ts` | Retained, opt-in (added 8 December, lane C) | Save round-trip, checkpoint restore, damaged, newer and migrated saves, idempotent acquisition, interrupted rewards, completion. Helpers `tests/save-audit.ts`, `tests/save-audit-setup.ts` and `scripts/save-audit.config.mjs` run the opt-in region save audit |
| `tests/smoke.test.ts` | Archived | Redundant startup/roll checks overlap the retained route and systems checks. Its fixed content/speed expectations belong to the original slice and must not constrain expanded production. |
| `tests/stale-save.test.ts` | Retained, opt-in | Current stale-tab write ownership behavior, never a routine backup gate |
| `tests/systems.test.ts` | Retained, opt-in | Current bounded simulation/world behaviors, select relevant case names |
| `tests/terrain.test.ts` | Retained, opt-in | Current shared physical terrain and reachable routes |
| `tests/ui-controls.test.ts` | Retained, opt-in | Current visible controls and available actions |

Retained does not mean mandatory, currently approved, or proof that every assertion matches every future change. Review affected expectations against the latest owner intent before a delivery check. After delivery, retain only demonstrated continuing value. A simulation pass never substitutes for actual artifact/device evidence.

## Historical policy audit and local adoption

The following scope describes the earlier policy-only change; Campaign03 source reconciliation is recorded separately in the current branch ledger.

The master board identifies the old campaign and Preview 4 branches as historical. They remain untouched. Active lane changes are scoped to policies, runners and their own retired tests; no product feature merge is performed. Existing local owners should fetch their exact branch, preserve dirty work and integrate this policy commit without starting tests. Local checkout adoption is not asserted by a remote commit.

## Mixed-file assertion retirement

Original full sources are preserved under `Scrap/testing-20261204/assertion-snapshots/` for exact historical recovery. The remaining assertions stay opt-in. These partial retirements do not change the file counts above.

- `assertion-snapshots/tests/systems.test.ts`: Retired the opening PDD content-budget matrix while retaining unique progress identities; also removed the obsolete global prohibition on a skull definition on branches that now contain the earned finale skull. Other current system outcomes remain.
- `assertion-snapshots/tests/connected-review.test.ts`: Removed the old 42-fragment global count, whose exclusion list knew only three region prefixes. Retained regional outcomes and identity checks; unrelated content expansion is allowed.
- `assertion-snapshots/tests/hn-route.test.ts`: Removed the old 42-fragment global count, whose exclusion list knew only three region prefixes. Retained regional outcomes and identity checks; unrelated content expansion is allowed.
- `assertion-snapshots/tests/regress.test.ts`: Archived the completed 240-start random collision probe; the deterministic demonstrated centre/arena escape case and current encounter outcomes remain. A new random campaign needs a current question and explicit scope.
- `assertion-snapshots/tests/collider-identities.test.ts`: Retained the actual property, unique authored collider identities. Retired fixed coordinates and required ID spelling, which protected one repair implementation rather than the player outcome.

The opening route is stateful across its cases. Select that complete route when its earned journey is the approved evidence; do not claim that an isolated later case establishes the journey.
