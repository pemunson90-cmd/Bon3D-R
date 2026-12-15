# Bon3D/R shared master team board

## Current checkpoint, 14 December 2026, Eastern time

Updated about 9:20 PM ET by a Claude cloud session at Pat's request (14 December, 9:12 PM ET). Documentation only; no code, build, package, test or play. The [handoff](HANDOFF.md) has the full Campaign 47 picture; this table is the short version.

| Item | State |
|---|---|
| Newest pushed work | `codex/bon3d-flight46`, head `f1e3b651969472b6c707330e11b33767ee1fd810`, ASTRA, 12 December 2026, 10:42 PM ET. |
| Its base | `design/master-layout-20261202` at `20dd1e7`, plus five ASTRA commits (Campaign 46 `f428667`, fix `1c8d90f`, Campaign 47 `1d95b76`, fix `7f1a461`, Big Finish art `f1e3b65`). |
| Development master | `design/master-layout-20261202` still at `20dd1e7`. Campaign 46 and 47 are not merged into it. Pat decides. |
| Default branch | `main` still `0dfd8ddd5d950ecb693a34ae32a9ee27dd1eee2e`. `gh-pages` not redeployed. |
| Visible identity | `Connected campaign 47 \| 2026-12-12 \| Muscle Memory`; package `0.2.0-campaign.47`. |
| Packaged candidates | `build/Bon3D-R-Connected-Campaign-46-20261212.html` and `build/Bon3D-R-Connected-Campaign-47-20261212.html`. Hashes in the handoff. No receipt records their exact source commit. |
| Save profile in source | Newest key `connected-campaign-44-20261211.`; three save slots. Not confirmed whether staying on the Campaign 44 key is deliberate. |
| Missing from GitHub | Campaign 05 to 47 receipts and the Campaign 45 commits `5ee675b` and `57805a5`; they were only on MetaWeave. |
| Evidence | Source reading only. No test, browser, Fold, controller or audio check of Campaign 46 or 47 is recorded on GitHub. |

**Lane leftovers on `codex/bon3d-flight46` (source only, not checked in play):**
- Lane A haul text "timber handle" on every target: the shared refusal line in `src/sim/grip.ts` now says "Move closer to the handholds."; the tutorial and graft-bed sign still name the one timber handle there. Looks addressed.
- Lane B address bar dropping a held stick: `src/input/input.ts` now ignores height-only viewport changes. Looks addressed; not checked on a device.
- Lane C interrupted ending showing results only in the pause menu: no change found. Still open.

Everything from "Earlier checkpoint" down is the board as it stood before 14 December, unchanged. Its "current" labels mean Campaign 04 and the 9 December lane merge. A copy is also kept at [Scrap/docs-20261214/MASTER_TEAM_BOARD-before-campaign47.md](../Scrap/docs-20261214/MASTER_TEAM_BOARD-before-campaign47.md).

## Earlier checkpoint (history, unchanged)

Current checkpoint: **9 December 2026, Eastern time**. Lanes A, B and C were merged into the
development master; see "Lane merge, 9 December 2026" below. The 5 December record follows.
Marlow completed the Campaign04
recovery integration under Pat's instruction to finish and keep documentation
current. This is the single mutable status record. The [handoff](HANDOFF.md)
routes here; the [Campaign04 receipt](checkpoints/connected-campaign-04-20261205.md)
records exact source/artifact evidence. Product requirements remain in the
[PDD](Bon3D-R_PDD_v0.4.md), [working specification](FULL_GAME_SPEC_20261202.md) and
[world map](MASTER_WORLD_MAP_20261202.md).

## Current source and delivery state

| Item | State |
|---|---|
| Integration scope | Complete: recovered source reconciled, combined offline artifact packaged, documentation updated and package received on the development master. |
| Approved development master | `design/master-layout-20261202`; guarded fast-forward from input `95e007b547a4c085e637010f5f7025da31c86f88` received the Campaign04 package and documents. |
| Receiving branch | `integrate/campaign04-recovery-20261205`; package/documentation checkpoint `bebac2f44b995f0861b00777c9b15fd143380d24` was received and verified identical on both development branches. Later status-only commits may advance their heads without changing the packaged source. |
| Exact application source | `e032785b74c9a108077a4a8d9c3dde2be4ad6a7a`, Git tree `f18c34e93351653db853120c0cf7fc82352ba5d4`. |
| Combined artifact | [Bon3D-R-Connected-Campaign-04-20261205.html](../build/Bon3D-R-Connected-Campaign-04-20261205.html), **1,469,105 bytes**, SHA256 `635831ab072fb0e2e31d5bec849b40be18ecc47f4dfc003c831fa8c73fc32c2d`. |
| Visible identity and save | `Connected campaign 04` dated `2026-12-05`; package `0.2.0-campaign.4`; profile `connected-campaign-04-20261205.`. One valid prior profile imports in order, Campaign03 first. |
| Packaging evidence | `npm run single` succeeded: Vite 8.4.0, 96 modules, two inlined assets. [Exact output](qa/connected-campaign-04-20261205/packaging-output.txt). |
| Current local checkout | `/workspace/scratch/5f65b651e885/Bon3D-R`. The Windows MetaWeave checkout was last observed at Campaign03 during recovery; this work does not claim to update that machine. |
| Preserved candidates | Campaign01, 02 and 03 still match their recorded hashes. [Artifact identity record](qa/connected-campaign-04-20261205/artifact-identities.json). All recovery branches and standalone references remain available. |
| Public/default branches | `main` remains `0dfd8ddd5d950ecb693a34ae32a9ee27dd1eee2e`; `gh-pages` remains `c428d70691380b5b91f4ed8193332de322fbde96`. No deployment. |

**Pat must approve any testing before it begins.** No tests, type diagnostics,
replay, browser/native gameplay or device checks ran. Source inspection and
production packaging are the new evidence; neither is runtime acceptance. The
[testing inventory](TEST_INVENTORY.md) retains the existing opt-in commands.
No new tests were added, and absent tests do not block this integration.

## Lane merge, 9 December 2026

Pat approved the merge on 9 December. Lanes A, B and C (8 December, all based on `db7251e`)
were merged with `--no-ff` into `design/master-layout-20261202` in that order, head `f272cbf`.
No conflicts: lanes A, B and C all edit `src/main.ts`, and lanes A and C both edit
`src/sim/game.ts`, but on different lines. `integrate/campaign04-recovery-20261205`, `main` and
`gh-pages` are unchanged. No build, package, test, browser or device run was made for the merge.

| Lane | Branch head | Changes received |
|---|---|---|
| A, player/world/boot | `6f01c24` | Grounded contacts steeper than 48 degrees act as walls unless a walkable top lies within 0.3 m. Lilith's blink shows her dash lane; the sweep arc shows only for the sweep. Boot errors after the renderer starts read "The game could not start". Haul prompt range equals take range (`grip.ts` `reach()`). Scareground loading bridge rebuilt to meet the deck's south face square-on. |
| B, input/touch/controller/settings | `706a38e` | Controller remap per action, stick dead zone, touch camera drag speed, text size, high-contrast text, tap-to-toggle boss lock, tappable rail forks, draggable sliders. Riding shows only JUMP, II and CAM on touch. Left-handed touch layout. Options grouped into sections; screen shake starts at 0 under reduced motion. On-screen hints relabel when handedness or lock style changes; the disconnect message names the controller. |
| C, saves/checkpoints | `16f489e` | Unearned saved posts resume at their area's outside post, else Dead End; Crypt platform resumes in place with the Wing (Pat, 8 December). Skull kept on load after core bone repair. Rubble and bramble breaks save at once. A pickup of an owned bone saves. Save schema `migrate()` step; a save from a newer build is kept in `bon3dr.save.newer` and reported, not overwritten. |

Open items the lanes reported, not fixed:
- Lane A: the moved loading bridge has not been looked at by eye (render-only pillars at x 2740 and 2758, z 359); the haul refusal text says "timber handle" for every target; F12 reduced-flash option and the F14 Quit button (needs standalone display mode, no manifest) belong to settings/UI.
- Lane B: every `visualViewport` resize releases all input, so an Android address-bar show or hide could drop a held stick (unverified on device); touch buttons are not remappable.
- Lane C: the multi-tab warning appears only at the stale tab's next save; the `bank_lift` door sets `cp_counting_roof` (needs `DOCKED`) while requiring `CITY_WALK`, safe under the fallback; after an ending interrupted during its dialogue, results stay in the pause menu instead of showing on Continue.

## Branch reconciliation result

The [original ledger](BRANCH_CONSOLIDATION_20261204.md) covers the 49 Campaign03
input branches. The [recovery ledger](BRANCH_RECOVERY_INTEGRATION_20261205.md)
accounts for the 17 additional refs and current 66-branch inventory. The original
48 non-master refs are unchanged. Actual feature comparisons, not ancestry alone,
found all nine recovered gameplay deliveries already received or superseded by
compatible newer shared handling. No redundant branch-wide port was needed.

The new fresh SI component comes from independently recovered source
`2a8444f9d9ebf3158aa3272e13b127a60c50796e`. Its two region modules and shared hooks
are now in Campaign04. The excluded C1 source and paired artifact were not opened,
reused, derived from or hosted. Historical prototype engines, research, artifacts
and test-admission tooling remain separately preserved with explicit dispositions.

## Incorporated content and remaining product work

| Area | Incorporated source | Remaining product work |
|---|---|---|
| Opening / Dead End | Three bosses and earned abilities, Plot Twist, interiors/favors, shared controls, camera, Poke queue and repaired collider IDs. | Broader authored social content and polish; physical control/camera/feel acceptance. |
| Necropolis / Financial Crypt | Civic orders, Counting Room, Quay stair/parcel and receiving routes, town milestone dialogue. | Wider inhabited city, purposeful interiors, quest variety and richer returns. |
| Mourning Wood / anatomy | Tributary, original arms/grip, Backhand, native Forest Society and Root Ward with canopy return. | More distinct local problems, interiors and later-ability payoffs; native feel acceptance. |
| Resort / Bone Appetit | Coast/cold store, cave salvage, hotel maintenance/Wing loft, CK5 occupied cellar, rack, finite cupboard reward and receiving hatches. | Wider settlement/quest network, underwater returns and regional encounters. No recovered CK6 implementation. |
| Heights / De Nile | Paired route, drainage/bridge, occupied linen room, guest delivery, drying loft and changed return with guest-facing correction. | Wider geography, tasks, secrets and ice/traction depth. |
| Great Beyond / ending | Observatory haul/Heart/Wing route, final encounter, actual skull, reconciliation/credits and Big Finish return. | Wider society/content, shared local gravity and whole native-campaign acceptance. The ending is already integrated. |
| Scareground / Industrial | Public first visits, branching attraction and foot return, three inhabitants, torso baggage run, arms jig, clutch/torso drive catch, changed seats/dispatch, loading bridge, service corridor and Wing inspection/overhead return. Existing fitting/freight/maintenance remain. | Further inhabited attractions and factory tasks, presentation/feel and full-region depth. Fresh source recovery and integration are complete. |
| Journal / saves | Existing schema-1 session, one-prior-profile import, finite actual outcomes and discoveries. SI outcomes and pickups join the common registry. | Continue registering actual delivered content; no duplicate credit for configuration or repeated return travel. |

Full regional breadth/depth, a working traveling companion, underwater movement,
shared local gravity, physical Fold/controller/audio acceptance, meaningful normal
first-time 30+ hour completion and **Pat's full-game acceptance remain open**.
Those are broader development requirements, not missing branch merges.

## Shared integration decisions

- One Game/Level/World, player, camera, input and save path remains. Region delegates
  supply content; older boot, profile, UI and controller snapshots do not replace it.
- SI uses the shared rail and fork controls. Completion follows actual entry-to-unload
  arrival. Converging merge approaches avoid a default loop back to boarding.
  Continue restores the car at the saved station through the common registry.
- Acquired arms, the original clutch, torso and Wing govern the new machinery and
  returns. One set of saved flags drives collision, visuals, dialogue, audio context,
  journal and doors. Public exits remain available before completing the task.
- SI collider IDs are distinct. The shared belt owns its floor/treads; factory slabs
  avoid that footprint and three other inserts avoid exact coplanar top surfaces.
- Save import preserves prior candidates and chooses one valid earlier profile.
  Intermediate jig/catch flags and repeated routes do not inflate journal totals.

## Evidence and coordination

Three bounded source/document reviews are complete and reconciled. They identified
the remaining ride-junction, floor-plane and visible-car corrections, all included
in the packaged source. No workers are described as continuing after this turn.
Earlier stopped worker IDs and December 1-3 play instructions remain historical.

[Campaign01](checkpoints/connected-campaign-01-20261202.md) and
[Campaign02](checkpoints/connected-coast-cellar-20261203.md) retain their actual
historical simulation/conditional-cellar evidence. [Campaign03](checkpoints/connected-campaign-03-20261204.md)
retains its packaging and source-only consolidation evidence. None proves new
Campaign04 play, device quality or meaningful duration. No denied preview was used.

## Next executable action

The requested integration is complete. No recovered delivered gameplay component
remains queued for a duplicate port, and there is no remaining merge or packaging
blocker. Further production starts from the current development master and the
specific regional/system gaps above. Keep future changes bounded and update the
affected documents. Any future testing still requires Pat's approval before it begins.

## Compact resume checkpoint, P55/P56

This heading preserves historical links. The exact prior current board is in
[Scrap/docs-20261205](../Scrap/docs-20261205/MASTER_TEAM_BOARD-before-campaign04.md);
the older full coordinator/worker history remains under
[Scrap/docs-20261204](../Scrap/docs-20261204/MASTER_TEAM_BOARD-before-consolidation.md).
Use this current source/delivery table and next action to resume. Historical
active labels and test commands do not restart workers or grant testing approval.
