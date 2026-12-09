# Lane C handoff: save, checkpoint and persistence (8 December 2026)

Session: Claude Opus 5.5, one of several parallel Opus lanes. Lane C owns save/checkpoint/persistence correctness plus automated persistence tests and QA tooling. Lane A owns player/world/boot gameplay; Lane B owns input/touch/controller/accessibility/settings.

## Identity

| Item | Value |
|---|---|
| Worktree | `Documents\Claude Cowork Homebase C\worktrees\bon3dr-laneC` |
| Branch | `claude/bon3dr-laneC-20261208` (pushed as a backup only; no PR, no merge) |
| Base | `db7251e8cae2da683ac9052f18ca809ffefef361` = `integrate/campaign04-recovery-20261205` = `design/master-layout-20261202` ("Record completed Campaign04 development-master reception"). Newest pushed campaign candidate on 8 Dec; 151 commits ahead of public `main` `0dfd8dd`. |
| Commits | see `git log db7251e..claude/bon3dr-laneC-20261208` (listed at the end of this file) |
| node_modules | a directory junction to `repos\Bon3D-R\node_modules` (same vitest 5.1.2, vite 8.4.0, typescript 7.0.2, three 0.187.0). Git-ignored. No install, no new dependency. |

## Testing authority

The repo policy (AGENTS.md, P58) requires Pat's approval before any test runs. Pat's 8 Dec Lane C assignment asked for "reproducible automated checks for save round-trip, idempotent acquisition, checkpoint restore, and the completion predicate" and for persistence defects to be found and fixed. I took that as approval for: the new Lane C files, the existing tests whose code paths I changed or whose fixtures are persistence fixtures, and existing region play scripts used only as drivers for the save audit. No full suite, no browser review script, no build, no packaging was run.

## What changed in the game

All in persistence paths. Shared files touched: `src/sim/game.ts` (Lane A also works in it) and `src/main.ts` (one line).

1. **Checkpoint restore for posts reached before their flag** (`game.ts` `placeAtCheckpoint`, new `CHECKPOINT_OUTSIDE`). Doors can set a checkpoint whose own `needFlag` is not earned yet. Example: Bone Chilling Heights and Scareground return doors land on the Crypt platform (`cp_crypt`, needs `civic_permit`), which a player can reach by Wing before Mabel's permit (Count Ledger even says "You flew over?"). Before: Continue or death sent that player to Dead End (`cp_town`). Now: `cp_crypt` resumes at `cp_central`, `cp_counting_roof` at `cp_counting`, `gb_cp_approach` at `gb_cp_upper`, each only if that outside post is itself earned; otherwise Dead End as before. The `cp_threshold` rule (Lilith's post after the Bat, else Dead End) is unchanged. I chose a fixed table over "nearest checkpoint" on purpose: nearest can be past a gate the player cannot cross (the existing pre-latch World's Edge test shows the hazard).
   - **Pat's decision, 8 Dec:** the Crypt platform resumes in place when the player owns the Wing (`CHECKPOINT_KEPT_WITH` in `game.ts`), after a check that such a player can get back: a scripted walk from the Crypt platform with no permit reaches Central by the canal shelf steps and towpath (new case "a player resumed on the Crypt platform without the permit can walk back to Central"). Without the Wing and without the permit it still resumes at Central.
2. **Skull lost on load when a core bone was only repaired** (`game.ts` `repairDerived`). The Great Beyond restore ran before the quiet bone repairs (legs from Francis, arms from their pickup), so a save with the claimed skull but a missing core bone loaded without the skull. It now runs again after the repairs. Shown failing on the base and passing after ("Tests 1 failed" then "1 passed").
3. **Rubble and bramble breaks save when they happen** (`game.ts` `breakCrate`). They set a durable `broken:` flag but did not save, so the break reverted if the game closed before the next save.
4. **A pickup of a bone already owned is now saved** (`game.ts` `collect`). `acquireBone` returns false without saving in that case, so the pickup was not on disk.
5. **Save schema migration and newer-build saves** (`save.ts`). New `MIGRATIONS` table and `migrate()` applied on every parse, so the next schema bump has a place for its upgrade step (release review: "SCHEMA = 1 has no migration path"). A save written by a newer build is now kept in `bon3dr.save.newer` and reported as status `newer`, instead of being treated as damaged and later overwritten; if an older valid backup exists it still loads, and the newer bytes are still kept. Title note added in `main.ts` for status `newer`.

## What I verified, and how

Flag-manipulation checks (state set directly, simulation only) are marked [F]. Earned simulated play (scripted inputs from New Game, headless) is marked [P]. Nothing here is native input, rendering, device, audio or Pat acceptance.

| Check | Kind | Result |
|---|---|---|
| `tests/save-persistence.test.ts`, 23 cases: full round-trip; all 62 checkpoints restore in place from a full-progress save; F13 cart re-parked at all 6 stations; every door and station checkpoint is registered; unearned-post fallbacks; unknown checkpoint keeps progress; backup fallback; both-slots-damaged quarantine survives New Game; 7 impossible-value saves rejected; newer-build save kept; migration step applied; failed write reported; F4 import retry; bone granted once; every world pickup collected once with no extra writes on a second touch; reload fixpoint; rubble saved; three interrupted boss rewards repaired; skull repair; completion needs both Heart locks; completion saved at once and not replayed; finale epilogue kept | [F] plus short sim steps | 23 passed. 6 of these fail on the unfixed base (`git stash` of `src`: 5 in one run, the corrected skull case in a second), and pass with the fixes |
| `tests/save-journey.test.ts` with `tests/save-audit.ts`: the `connected-campaign` route (New Game, three bosses, Necropolis, Mourning Wood, arms, observatory, finale, skull, epilogue). After every step that wrote a save, the save is loaded into a fresh Game: nothing durable may be lost, a second reload must change nothing, checkpoint and completion must match, and flag-derived world state (solids, gate intent, doors, root walks, visible pickups) must match the live game | [P] | Passed. 79 saves checked; 0 unexpected. The 7 expected notes are the three boss rewards granted on load when a save falls inside the victory dialogue (PDD 8.4 repair) and `gb_final_ready` derived on load |
| Region save audit (`scripts/save-audit.config.mjs` + `tests/save-audit-setup.ts`): the same per-save comparison attached to 18 existing region play scripts | [P] | 234 saves, 0 unexpected. See "Region audit" below |
| Existing checks on changed paths: `checkpoints`, `expansion-state`, `systems`, `stale-save`, `preview-storage`, `gb-finale`, `hn-route`, `connected-review` | [F]/[P] | All pass after the stale repairs below |

Code-read only (no new test): settings are per-profile with inheritance (`main.ts:48-49`, saved at `main.ts:96`), so release review F6 is already fixed on this base; F4 import retry is in `save.ts` `tributaryStorage` (and now has a test); F5 multi-tab is handled by `SaveSession` (stale tab refuses to save; `stale-save.test.ts`); skipping dialogue or a card still runs its reward callback (`game.ts` `stepDialogue` `close`, card step), so A15 "skip dialogue doesn't lose reward" holds.

## Stale checks repaired (not product defects)

These four failed identically on the untouched base `db7251e` (Campaign04 was packaged without tests).

- `tests/checkpoints.test.ts` "keeps every authored save ID on stable ground": later regions added posts that need their own flag; the fixture now earns them. Its height tolerance now matches the game's own landing rule (0.2 m; some floors sit 0.05 m above the post).
- `tests/expansion-state.test.ts` `fromSave`: wrote the save behind an open game, which `SaveSession` correctly treats as another tab, so every later save in that test was refused. The fixture now writes before opening the game.
- `tests/systems.test.ts`: "every bone and skill definition is consistent" assumed one bone grants all of a skill's needs; the arms Backhand also needs the sword's thrust. "both stations" counted exactly 2 stations; there are now 6.
- `tests/gb-observatory.test.ts`: checked finale posts without the finale flags that raise their floors. Its route case also gets an explicit 30 s limit (timing only).

## Region audit

Final run (8 Dec, after all fixes): 18 existing region play scripts under `scripts/save-audit.config.mjs`, "Test Files 18 passed (18)", "Tests 81 passed (81)". 234 saves audited, 0 unexpected:

| Script | Saves audited |
|---|---|
| route | 40 |
| coast-kitchen | 32 |
| rail-placement | 24 |
| hn-route | 20 |
| coast-hotel | 14 |
| interiors, commons | 13 each |
| gb-finale | 12 |
| gb-observatory, coast-galley | 11 each |
| bell-gardens, forest-society | 9 each |
| hn-linen | 8 |
| expansion-state | 7 |
| anatomy-core | 6 |
| forest-rootyard | 5 |
| connected-review, regional-journal | 0 (no save written during a step) |

Two earlier notes were harness artifacts, now handled in `tests/save-audit.ts`: the reloaded game collecting a fragment during its one settle step (hn-linen), and the hotel bed solid, which `coast-hotel.ts:18-20` re-derives from its saved flag every frame inside the hotel. Allowed and documented differences: boss rewards granted on load when the save fell inside the victory dialogue, `gb_final_ready` derived on load, tutorial hints written with the next save.

Under the audit's extra load some region scripts exceed their own 30 s limits when run together with other files; run alone or with the config's long timeout they pass. The `tests/gb-observatory.test.ts` route case had no explicit limit and timed out at the default 5 s once in a parallel run (alone: "Tests 2 passed (2)", 5.74 s); it now has a 30 s limit like its neighbours.

Final Lane C set (`save-persistence`, `save-journey`, `checkpoints`, `expansion-state`, `systems`, `stale-save`, `preview-storage`, `gb-observatory`): "Tests 1 failed | 94 passed (95)", the one being the gb-observatory timeout above; journey audit "saves checked=79 problems=7" (all 7 allowed).

## Remaining issues and suggestions (not done)

- **Multi-tab warning is reactive only.** A stale tab learns at its next save (toast). A `storage` listener that warns immediately would touch `main.ts`/UI (shared); not done.
- **Crypt resume rule decided** (Pat, 8 Dec): resume on the Crypt platform with the Wing; recorded above. Walking into the Crypt post without the permit still does not activate it (unchanged).
- **`bank_lift` door** requires `CITY_WALK` but sets `cp_counting_roof`, which needs `DOCKED`. Geometry makes `DOCKED` implied (helper finding, I did not re-trace the geometry). Safe now either way because of the fallback.
- **Tutorial IDs** are written with the next save; losing one only re-shows a hint.
- **Completion screen after an interrupted ending**: `sliceComplete` is saved before the ending dialogue (`game.ts` updateTriggers); if the game closes during that dialogue the results screen is not shown automatically, but it stays available from the pause menu (`ui.ts` "Opening act results"). Not changed: an auto-show on Continue would alter many existing fixtures that load completed saves.
- **Real-browser evidence**: none of this ran in a browser or on the packed single file; no build was made. `scripts/review-connected-entry.mjs` and its siblings can check localStorage across a real reload once Pat approves a build and a browser run.
- **Type check**: `tsc --noEmit -p .` reports 0 errors on this branch (optional diagnostic, not a gate).
- **Duplicate route code**: `tests/save-journey.test.ts` copies the route from `tests/connected-campaign.test.ts`. If the route changes, change both, or fold `connected-campaign` into the journey file.
- Release review items outside Lane C, not touched: F7 jump during frozen, F8 slope, F9-F11 input, F12 Lilith telegraph, F14 boot error (Lanes A/B).
- Docs not updated in shared files to avoid collisions: `docs/HANDOFF.md`, `docs/MASTER_TEAM_BOARD.md`, `docs/TEST_INVENTORY.md`, `DECISIONS.md`. Suggested rows for the integrator:
  - TEST_INVENTORY: `tests/save-persistence.test.ts` (retained, opt-in: save round-trip, checkpoint restore, damaged/newer/migrated saves, idempotent acquisition, interrupted rewards, completion); `tests/save-journey.test.ts` (retained, opt-in: every save on the earned route reloads identically); helpers `tests/save-audit.ts`, `tests/save-audit-setup.ts`, `scripts/save-audit.config.mjs` (opt-in region save audit).
  - DECISIONS: "Unearned saved post resumes at its area's outside post (table in game.ts), else Dead End. Fixed table, not nearest post, to avoid resuming past a locked gate." Pat, 8 Dec: the Crypt platform resumes in place when the player owns the Wing (a walk back to Central exists).

## How to rerun (only with Pat's approval)

```
PAT_TEST_APPROVED=1 node scripts/run-approved.mjs tests/save-persistence.test.ts tests/save-journey.test.ts
```
Region audit (set PAT_TEST_SCOPE to the exact files):
```
PAT_TEST_APPROVED=1 PAT_TEST_SCOPE='["tests/coast-kitchen.test.ts"]' SAVE_AUDIT_OUT=<file> node node_modules/vitest/vitest.mjs run --config scripts/save-audit.config.mjs
```

## Commits

- `768f0ef` Lane C: fix save restore defects and add persistence checks
- `70c14f6` Lane C: region save audit tool, cart restore check, observatory fixture
- `9ae8383` Lane C: keep the save audit type-clean and free of harness artifacts (recorded only the config rename)
- `96622bd` Lane C: save audit harness contents for the previous commit
- plus the commit that adds this handoff and the gb-observatory time limit
