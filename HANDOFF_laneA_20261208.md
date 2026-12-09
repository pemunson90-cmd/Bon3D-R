# Lane A handoff: core gameplay fixes (8 December 2026)

Session: Claude Opus 5.5, Lane A (player/world/boot). Worktree `Documents\Claude Cowork Homebase C\worktrees\bon3dr-laneA`.

## Identity

- Branch: `claude/bon3dr-laneA-20261208` (local only, **not pushed**; see "Not done").
- Base: `db7251e` "Record completed Campaign04 development-master reception" (tip of `design/master-layout-20261202` and `integrate/campaign04-recovery-20261205`, the current packaged candidate per `docs/HANDOFF.md`). Lane C uses the same base.
- Commits:
  - `ba061dd` Core fixes from the release review: steep slopes, Lilith dash warning, boot error title.
  - `8c0927b` Haul handles: the prompt only shows where taking hold works.
  - `031bbc8` Scareground loading bridge meets its deck square-on.
- Source of the defect list: `Claude Cowork Homebase C\reports\carry-packets\BON3DR_RELEASE_REVIEW_HANDOFF_20261202.md` (findings F7, F8, F12, F14, cited against Preview 4 `d83027c`).

## What changed

| Finding | State on base `db7251e` | Change |
|---|---|---|
| F7 jump during the death timer | Already fixed: `src/sim/player.ts` `canJump` requires health > 0, not frozen, not knocked, and clears the buffer. Existing `tests/jump-state.test.ts` covers it. | No code change. Added a game-level check (buffered jump, fatal hit, no upward velocity after landing during the timer). |
| F8 grounded slope limit about 69 degrees | Still live (`player.ts` "walkNy = wasGrounded && !jumped ? 0.35"). Torso rolled 17.8 m up a 60 degree slope. | `player.ts`: a grounded contact steeper than 48 degrees is stepped over only when a walkable top lies just past it within 0.3 m (`isLip`, new `TUNE.stepUp`). Otherwise it is a wall. |
| F12 Lilith blink shows the sweep arc | Still live (`src/render/world.ts`). | `bosses.ts`: Lilith projects her dash (`dashTravel`, same fixed steps as the dash). `world.ts`: during `blinkTele` a steady pink lane shows the dash path and stop; the sweep arc shows only for the sweep. No flashing. |
| F14 boot error | `innerHTML` part already fixed (recovery screen uses `textContent`). Remaining: every boot error was titled "Graphics could not start". | `main.ts`: errors after the renderer started are titled "The game could not start". |
| New: Scareground loading bridge | The ramp ran diagonally into the deck's west face; most of its width ended in a 0.24-1.13 m wall. Same on base. | `src/sim/scareground-industrial.ts`: ramp now runs north into the deck's south face at x 2762, z 359.2 to 373.3, same width and slope; ends 8 cm under the deck top. Mesh follows the collider. |
| New: haul prompt vs take | Prompt showed up to 1.5 m, take needed 0.95 m, so pressing at first prompt failed everywhere; at the Scareground seat jig the jig's collision kept the body at 0.90 m (5 cm window). | `grip.ts` `reach()`, used by both `take()` and the prompt in `game.ts`: 0.95 m, or the solid's depth + 0.7 m (1.2 m at the jig). |

Targeted checks: new file `tests/core-defects-laneA.test.ts` (6 cases; "Tests 6 passed (6)"). The bridge case fails on the old ramp: "torso: expected 0 to be greater than 4.9". It is not yet listed in `docs/TEST_INVENTORY.md` (Lane C owns that doc).

Shared files touched minimally: `src/sim/game.ts` (one line, grip prompt range), `src/main.ts` (boot catch title). No input, settings, save or test-tool files edited.

## What was verified, and how

Test runs used `PAT_TEST_APPROVED=1` with exact `PAT_TEST_SCOPE` files, under the dispatch instruction to add a targeted check and verify. Headless means the simulation in Vitest; played means the built game in a browser.

| Check | Kind | Result |
|---|---|---|
| `tests/core-defects-laneA.test.ts` + `tests/jump-state.test.ts` | headless | 11 passed (before grip case); grip case passes on fix |
| Slope check against the original motor | headless | fails as expected: "torso: expected 17.82 to be less than 1.2" |
| Grip check against the original grip code | headless | fails as expected: "ac_graft_haul: expected 'Move beside the timber handle.' to be null" |
| `tests/regress.test.ts` (includes the review's named gate checks and Lilith ring check) | headless | 23 passed |
| `tests/movement.test.ts`, `tests/terrain.test.ts` | headless | all passed (terrain needs a longer `--testTimeout`; 5 parallel sessions share the CPU) |
| `tests/connected-campaign.test.ts` (New Game to epilogue, ordinary inputs, all three bosses) | headless, scratch copy with a 900 s limit instead of its in-file 30 s | 1 passed, 137 s. Its in-file 30 s limit also times out on untouched base. |
| `tests/anatomy-core`, `forest-society`, `coast-kitchen`, `gb-finale` | headless | passed |
| Level scan: pitched boxes between 48 and 69 degrees | headless | 0 of 1,099 colliders; terrain 585 of 83,420 face references |
| Real terrain faces in that band, rolled into for 3 s in the running build | browser (`127.0.0.1:4391`, WebGPU) | 9 of 10 no climb; 1 climbed 5.33 m by an adjacent gentle path (ground ny 0.78-0.85 all the way), not the steep face |
| Lilith `blinkTele` in the running build | browser, renderer state | sweep arc hidden, dash lane visible, travel 15 m |
| Lilith dash lane length equals the actual dash | headless, three player positions | within 0.25 m |
| Door and checkpoint landings, New Game and all-earned | headless scan | all valid except `gb_cp_resolution` before the finale (its floor appears with the finale; it is only assigned after the win) |
| Scareground/Industrial journey: Crypt door, ride, unload, factory door, seat jig haul, belt with clutch, drive catch, fan updraft, high walk | headless bot, ordinary inputs, prerequisites granted | completes (`SI_RIDE`, `SI_JIG`, `SI_WORKS`, `SI_HIGH` all true) after the grip fix |
| Moved bridge, walk and roll up and down | headless bot | torso up to y 5.50 and back down; upright up to y 5.40 at (2762, 375.4); fan and high walk still reached (`SI_HIGH=true`) |
| Moved bridge in the running build | browser (WebGL2), state | hero stood at y 1.51 at (2762, 361.9), on the new ramp; a frame read back from the canvas was not blank (brightness spread 24.8) but I did not view it |
| `tests/connected-review.test.ts`, `tests/regional-journal.test.ts` after the bridge move | headless | "Tests 12 passed (12)" with the lane A file |
| `npm run build`, `tsc --noEmit` | build | both clean |
| Browser console after boot | browser | no errors |

Not verified: no screenshots (the browser pane cannot be shown in a dispatched session), so the new dash lane's look is unchecked by eye. The boot-error title change is code-only. Feel, touch, controller, audio and device play: not checked.

## Pre-existing failures (not caused here; same result on untouched base)

- `tests/checkpoints.test.ts` "keeps every authored save ID on stable ground in both forms": expected `cp_crypt`, got `cp_town`. The test never grants `civic_permit`; real play cannot activate `cp_crypt` without it (`src/sim/game.ts:1025`, `src/sim/civic.ts:43`). Stale fixture. Lane C.
- `tests/gb-observatory.test.ts` "every authored arrival has support": `gb_cp_resolution` has no floor before the finale builds it. Stale expectation. Lane C.
- `tests/connected-campaign.test.ts` in-file 30 s timeout is too short on this machine; the route itself passes.

## Remaining issues (found, not fixed)

1. The moved loading bridge has not been looked at by eye. Render-only steel pillars stand at (2740, 359) and (2758, 359) (`src/render/scareground-industrial.ts:46`); the ramp's west edge is at x 2759.5, 1.3 m clear of the nearer one. Worth a glance in play.
2. F12's reduced-flash option and F14's dead Quit button (`src/ui/ui.ts`, `canQuit` needs standalone display mode, which has no manifest) are settings/UI work: Lane B.
3. The haul refusal text still says "timber handle" for every target, including the seat jig and the observatory counterweight. Wording only.

## Not done

- **Branch not pushed.** The repo is public, and Pat's account rule says a general backup instruction is not a written yes for public output; nobody could answer in this dispatched session. To push: `git push -u origin claude/bon3dr-laneA-20261208` from this worktree (author identity is the GitHub noreply address).
- Shared docs (`docs/MASTER_TEAM_BOARD.md`, `QA_REPORT.md`, `docs/TEST_INVENTORY.md`) not edited, to avoid collisions; this file is the record.
