# Delivery test inventory

Static source audit, 4 December 2026. Branch `main`, pre-change head `d8f894bf77a6ce4df2dcd9ed837718934f0a0021`.
No tests or builds were executed for this audit.

Active Vitest source files: **7 before, 6 after**. These are file counts, not executed test-case counts. Helpers and recorded evidence are counted separately from test files. The archive preserves every retired file's original bytes under `Scrap/testing-20261204/`.

## Execution

Ask Pat only when a specific intended deliverable needs unresolved runtime evidence. Agree on the exact files or review journey and use existing evidence where applicable. Production, fixes, content, commits, checkpoints and branch organization need no tests. The flags below only acknowledge actual consent for that invocation.

- After actual approval, `PAT_TEST_APPROVED=1 npm test -- tests/input.test.ts` selects that file only. Append `-- --testNamePattern 'controller'` for a smaller case selection.
- `npm test` without files stops without a default suite. Direct Vitest runs need `PAT_TEST_APPROVED=1` and `PAT_TEST_SCOPE` as a JSON array of exact current paths. The config has no ambient discovery or watch loop.
- After actual approval, `PAT_TEST_APPROVED=1 npm run tape -- route` records only the selected, existing opening route. No completionist fallback.
- `npm run build`, `npm run single`, `npm run dev`, source recovery and authorized publication remain ordinary production tools. `check` and `typecheck` are optional type diagnostics, never mandatory edit/commit gates.

## File decisions

| Source path before audit | Decision | Current rationale |
|---|---|---|
| `tests/camera.test.ts` | Retained, opt-in | Current camera obstruction and readable approach behavior |
| `tests/hundred.test.ts` | Retained, opt-in | Frozen opening-slice completionist script assumes that the original route collects every world pickup. Current regional production and the connected campaign supersede that global completion claim. Original tape/history remain available. |
| `tests/input.test.ts` | Retained, opt-in | Current touch, keyboard, controller and interruption behavior |
| `tests/regress.test.ts` | Retained, opt-in | Current session/encounter/gate recovery cases, selected only for affected delivery |
| `tests/route.test.ts` | Retained, opt-in | Opening-specific earned route and reusable browser tape |
| `tests/smoke.test.ts` | Archived | Redundant startup/roll checks overlap the retained route and systems checks. Its fixed content/speed expectations belong to the original slice and need no additional routine wrapper. |
| `tests/systems.test.ts` | Retained, opt-in | Current bounded simulation/world behaviors, select relevant case names |

Retained does not mean mandatory, currently approved, or proof that every assertion matches every future change. Review affected expectations against the latest owner intent before a delivery check. After delivery, retain only demonstrated continuing value. A simulation pass never substitutes for actual artifact/device evidence.

## Historical and local adoption

The master board identifies the old campaign and Preview 4 branches as historical. They remain untouched. Active lane changes are scoped to policies, runners and their own retired tests; no product feature merge is performed. Existing local owners should fetch their exact branch, preserve dirty work and integrate this policy commit without starting tests. Local checkout adoption is not asserted by a remote commit.

## Mixed-file assertion retirement

Original full sources are preserved under `Scrap/testing-20261204/assertion-snapshots/` for exact historical recovery. The remaining assertions stay opt-in. These partial retirements do not change the file counts above.

- `assertion-snapshots/tests/systems.test.ts`: Retired the opening PDD content-budget matrix while retaining unique progress identities; also removed the obsolete global prohibition on a skull definition on branches that now contain the earned finale skull. Other current system outcomes remain.
- `assertion-snapshots/tests/regress.test.ts`: Archived the completed 240-start random collision probe; the deterministic demonstrated centre/arena escape case and current encounter outcomes remain. A new random campaign needs a current question and explicit scope.

The opening route is stateful across its cases. Select that complete route when its earned journey is the approved evidence; do not claim that an isolated later case establishes the journey.
