# Bon3D/R current handoff

Updated 14 December 2026, about 9:20 PM Eastern, by a Claude cloud session at Pat's request ("Yes to three and four", 14 December 2026, 9:12 PM ET, accepting "Bon notes brought up to Campaign 47"). Documentation only. No game code, build, package, test, browser or device run was made for this update. Everything below "Earlier checkpoints" is the previous text, kept unchanged as history.

## Where the newest game is

- **Newest pushed work:** branch `codex/bon3d-flight46`, head `f1e3b651969472b6c707330e11b33767ee1fd810`, pushed by ASTRA on 12 December 2026 at 10:42 PM ET.
- **What that branch is:** `design/master-layout-20261202` at `20dd1e7` (the 12 December test purge) plus five ASTRA commits, all made 12 December 2026 ET:

| Commit | Time (ET) | ASTRA's message |
|---|---|---|
| `f428667` | 6:51 PM | Ship Campaign 46 with rebuilt locomotion, character acting and world lighting |
| `1c8d90f` | 6:54 PM | Clear the play area and slot labels on short landscape screens |
| `1d95b76` | 9:59 PM | Campaign 47 Muscle Memory with responsive recoveries, 16 Funny Bones, Dress Rehearsal and the offline game |
| `7f1a461` | 10:02 PM | Lift pickup messages clear of Bon on short landscape screens in Campaign 47 |
| `f1e3b65` | 10:42 PM | Present The Big Finish in three sets from four matched camera positions |

- **Not merged anywhere.** `design/master-layout-20261202` is still at `20dd1e7` and `main` is still at `0dfd8dd`. Whether Campaign 47 becomes the development master is Pat's call.
- **Build identity in source:** `src/build.ts` reads `Connected campaign 47 | 2026-12-12 | Muscle Memory`; `package.json` version `0.2.0-campaign.47`; `index.html` title `Bon3D/R | Connected campaign 47 20261212`.
- **Packaged files on the branch:** `build/Bon3D-R-Connected-Campaign-46-20261212.html` (2,376,016 bytes, SHA256 `4e010baca14403cc36b8a1445fe6e258deb7f515231652b247be32a089c724da`) and `build/Bon3D-R-Connected-Campaign-47-20261212.html` (2,407,997 bytes, SHA256 `431d9e760bc090d14d7c9ae2cf60a7866a3f770718522f8b880d0d12cacd32ca`). Sizes and hashes were read from the pushed files on 14 December. Nothing records which source commit each was packed from; the Campaign 46 and 47 HTML were each changed again by the small fix commit after them (`1c8d90f`, `7f1a461`).
- **Packer:** `scripts/pack-campaign05.mjs` (new in `f428667`). `npm run single` packs Campaign 47 and refuses to overwrite an existing candidate file.

## What Campaign 46 and 47 contain, from the source

This is read from the source on the branch, not from play.

- **Campaigns 05 to 45 arrived inside `f428667`.** That one commit adds 283 files (about 36,000 lines), mostly new region modules under `src/sim/` and `src/render/`: Dead End neighborhood, housing courts, station, west bank, work rounds and handbarrow; Mourning Wood timber mill, sorting fan, canopy house and tram turnout; coast and Bone Appetit galley, guest berth, salvage, spillway and receiving annex; Heights caves and tow siding; De Nile linen press and public chamber; Necropolis archive, concourse, residences and dispatch; Moon casino table, chair shift and lamp walk; Observatory public night; Scareground backstage and dispatch; World's Edge gatehouse; Big Finish afterhouse and chain yard. `.gitignore` lists staging folders for Campaigns 05 to 47.
- **Campaign 46 (per ASTRA's message):** rebuilt locomotion, character acting and world lighting. Files in the same commit that fit that description include `bon-gait.ts`, `bon-locomotion-pose.ts`, `bon-surface-contact.ts`, `regional-light.ts` and per-character reunion poses. The commit does not separate Campaign 46 work from Campaigns 05 to 45.
- **Campaign 47 (`1d95b76`, 31 files):** `bon-personality.ts`, `recovery-act.ts` and `running-gags.ts` (Bon acts out each recovered bone and each Funny Bone); `bone-foley.ts` (a sound for each bone fitting); `data/funny-bones.ts` (16 Funny Bones, each with a short routine); `data/body-notes.ts` (the Muscle Memory journal page); `dress-rehearsal.ts` (a title-menu stage with On cue, At rest, Run and turn, Jump and brake, Funny Bones).
- **Save slots:** `src/sim/save.ts` has three slots. The newest save profile key in `src/main.ts` is still `connected-campaign-44-20261211.`; there is no Campaign 45, 46 or 47 profile key. Not confirmed whether that is deliberate.
- **The Big Finish (`f1e3b65`):** art stills only, under `art/the-big-finish/`, with its own README and an offline gallery ZIP. Its README says the playable game is unchanged.

## Known leftovers

These three were reported open by the 8 December lanes (see the [master board](MASTER_TEAM_BOARD.md)). Their state on `codex/bon3d-flight46`, read from source only:

1. **Haul text said "timber handle" on every haul target.** The refusal line in `src/sim/grip.ts` now reads "Move closer to the handholds." and an already-pinned target shows its own reward text. The tutorial line in `src/data/defs.ts` (`ac_tut_grip`) and the graft-bed sign in `src/sim/arms-grove.ts` still say "timber handle"; both describe the one timber handle at that spot. Not checked in play.
2. **Android address bar could drop a held stick.** `src/input/input.ts` now releases input only when the screen width or window width changes, with a comment that mobile browser bars resize the view vertically. Not checked on a phone or the Fold.
3. **An ending interrupted during its dialogue shows results only in the pause menu.** No change found. The pause menu still offers "Opening act results" (`src/ui/ui.ts`), and nothing new shows the results on Continue. Treat as still open.

## Gaps in what is on GitHub

- **Campaign 05 to 47 receipts were never pushed.** `docs/checkpoints/` stops at Campaign 04. The 11 December book review (branch `docs/bon3dr-inspiration-book-and-assessment-20261211`) cites Campaign 45 package source `5ee675b115d71a47b42ea4d97c1c8de72688b5d7`, a later source-only merge `57805a51524cfa3c86fe3e22a9b75cd99e3e7e51` (World's Edge gatehouse) and receipts such as `docs/checkpoints/campaign45-save-slot-build.md`. None of those commits or files is on GitHub; they were on Pat's PC (MetaWeave). The gatehouse source module itself is on `codex/bon3d-flight46`. Do not try to rebuild those receipts from memory.
- **Other current-state files were not rewritten in this update** and still describe Campaign 04 or earlier: `DESIGN_BASELINE.md`, `QA_REPORT.md`, `DECISIONS.md`, `docs/CONTINUITY.md`, `docs/TEST_INVENTORY.md` (its one kept launch check still points at `build/Bon3D-R-Connected-Playtest-20261202.html`), and `docs/DOT_GIT_HANDOFF.md` (Preview 4 instructions). Their content was not checked against Campaign 47; flagged for whoever next has the facts.
- **The published GitHub Pages site** is still the older opening slice; nothing was deployed.

## Next action

Pat plays Campaign 47 and decides whether `codex/bon3d-flight46` becomes the development master. Agents working from GitHub start from `codex/bon3d-flight46`, not from `design/master-layout-20261202`. Pat must approve any testing before it begins.

## Earlier checkpoints (history, unchanged)

The text below was the whole of this file before 14 December. Its "current" labels refer to Campaign 04 and the 9 December lane merge. A copy is also kept at [Scrap/docs-20261214/HANDOFF-before-campaign47.md](../Scrap/docs-20261214/HANDOFF-before-campaign47.md).


Updated 9 December 2026, Eastern time (lane merge section below). The 5 December text that follows is otherwise unchanged. Marlow leads the requested integration and documentation maintenance. The [master board](MASTER_TEAM_BOARD.md) is the single current record of receiving state, ownership, remaining work and next actions. Read its checkpoint, the PDD front amendment and the source relevant to your task.

## Current packaged candidate

- Development destination: `design/master-layout-20261202`.
- Reversible integration branch: `integrate/campaign04-recovery-20261205`.
- Application/package source: `e032785b74c9a108077a4a8d9c3dde2be4ad6a7a`.
- [Campaign04 receipt](checkpoints/connected-campaign-04-20261205.md): source/tree identity, standalone artifact, save profile, provenance, packaging output and evidence limits.
- [Recovery integration ledger](BRANCH_RECOVERY_INTEGRATION_20261205.md): the fresh SI selection and the nine recovered gameplay branches whose delivered features were already present. The [original 49-branch ledger](BRANCH_CONSOLIDATION_20261204.md) remains the Campaign03 consolidation record.

Campaign04 packages the recovered Scareground attraction and Industrial seat-dispatch floor with the earlier connected campaign. The shared rail, arms/grip, clutch, Wing, journal and saves serve the new component. The source corrections address attraction routing and completion, cart restoration at station checkpoints and overlapping floor surfaces. The board records the actual development-master receiving result; later documentation commits do not change the packaged source.

Source inspection and packaging are complete. No tests, type diagnostics, replay, browser or device play were run for this integration. Prior play receipts keep their original scope. The broader regional depth, missing systems, meaningful 30-hour content and Pat's full-game acceptance remain open.

## Lane merge, 9 December 2026

On Pat's go-ahead (9 December), the three 8 December lanes were merged with `--no-ff` into `design/master-layout-20261202`: lane A `claude/bon3dr-laneA-20261208` (`6f01c24`, core gameplay fixes), lane B `claude/bon3dr-laneB-20261208` (`706a38e`, input, touch, controller, settings, readability), lane C `claude/bon3dr-laneC-20261208` (`16f489e`, saves and checkpoints). All three started from `db7251e`. The merges had no conflicts; merge head `f272cbf`. `integrate/campaign04-recovery-20261205` stays at `db7251e`. `main` and the lane branches are unchanged.

The development head now holds unpackaged source past the Campaign04 package source `e032785`. No build, package, test, browser or device run was made for the merge. Each lane's record is its `HANDOFF_lane{A,B,C}_20261208.md` at the repository root; the [master board](MASTER_TEAM_BOARD.md) lists what each lane changed and left open.

## Resume rules

Preserve existing worktrees and dirty files before writing. Continue from the current development source or a bounded branch based on it. Use the two ledgers before reopening an old lane; selectively received features do not become missing merely because their original commit is outside the current ancestry. Older boot, input, UI and save snapshots must not replace the combined systems. The denied C1 source and artifact remain excluded.

Pat must approve any testing before it begins. Source changes, packaging and the approved development-branch GitHub update do not provide that approval. [Testing inventory](TEST_INVENTORY.md). Keep the board, affected design documents, decisions, continuity, QA and artifact identity aligned with each delivery. Preserve older artifacts and branches. No main merge, deployment, force push or permanent deletion is authorized here.

The [MetaWeave recovery receipt](checkpoints/metaweave-local-recovery-20261205.md) preserves exact recovered refs, original local paths and exclusions. It last observed the Windows production checkout and local standalone at Campaign03. This integration's workspace and GitHub receiving state are recorded separately in the board; a remote branch update does not establish a Windows checkout update. Historical workers are not current sessions.

## Historical handoffs

The [previous handoff](../Scrap/docs-20261205/HANDOFF-before-campaign04.md) preserves the Campaign03 and recovery checkpoint. The [earlier handoff](../Scrap/docs-20261204/HANDOFF-before-consolidation.md) retains December 1-3 instructions and receipts. Their current-state labels and commands belong to those dates and provide no new testing permission.
