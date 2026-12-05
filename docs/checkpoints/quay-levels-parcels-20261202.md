# Necropolis levels and parcels, 2 December 2026

Worktree: `Dot-Queue-Bon3D-Quay`. Branch: `codex/dot-queue-bon3d-quay-20261202`. Verified clean base: `48a9c8fdf129dfea6b533cc9923056b846c413cf`. Work remains in this lane. The separate integration branch and the prior standalone are untouched.

## First functional piece

Existing history consulted: PDD amendment, active handoff, ledger-stair checkpoint, civic/Counting Room layout and existing ability contracts. No archived prototype, vendor tree, whole branch or external research imported.

Baseline browser views showed a blank bank facade above the small Counting Room door. From the open paving west of Crypt station, the stair and bank roof could fit in one ordinary orbit-camera view, but the lift had no exterior vertical silhouette. Add the book-hoist frame, sheave, suspended accounts and lit brass threshold aligned with the existing public door. Repeat a smaller open ledger at the stair entrance and light the upper turn. No new menu, text exposition, camera behavior, binding, lift destination or prerequisite.

The strong vantage is near `(179, 0, -60.5)`, reached on foot from Crypt station. Evidence uses ordinary camera yaw pi and pitch 0.04, a chosen view rather than an automatic shot. Wide and compact screenshots are in `docs/qa/quay-level-read/`. Before: `before-station-vantage.png`, `before-station-compact.png`. After: `after-vantage-wide.png`, `after-vantage-compact.png`.

`navigation.json` records actual Continue from a synthetic prior save, the station-to-vantage walk, stair ascent, walking back to the Counting Room entrance, the actual interior book lift to height 9, roof lever and stair descent back to the vantage at height 0. Full health, no page errors or external requests, prior source slots byte-identical. A new ledger stand initially obstructed the stair entrance; moving it north beside the approach cleared the measured walk. Typecheck and 64-module build passed.

First functional source checkpoint: `87f45cbcfd94bbce9e7843ab52a8e15eba524ceb`. This milestone is a source checkpoint. One uniquely named combined standalone will be committed after the second piece. No actual saves, physical controller/Fold7 testing, push, deployment or public release.

## Sequential next piece

Use existing Heart On and its familiar visible heart latch for a compact parcel cage behind the Dead Letter Office, in a different nook from the Wing bookrest. Visible fragment is the concrete later reward. No ability redesign or owner design question is needed. Verify early closed approach, earned opening, pickup, exit and reload, with the main routes retained.

## Second functional piece

The existing sorting-yard ground behind the Dead Letter Office now holds a compact parcel cage, about 3.5 by 3.9 m, separate from the bank-side Wing bookrest. There is no new ground slab. Its small roof and walls enclose the reward while keeping both the office-side and canal-side approaches open. A familiar heart latch and the visible fragment supply the first-visit clue. The fragment sits high to the side so the player's silhouette does not hide it at compact size. Parcels use local primitive geometry, no external assets or new lore exposition.

Existing Heart On opens the grille through the unchanged latch mechanism. The concrete reward is one optional fragment, with a new stable collected ID. The previous 41 fragments and all prior IDs remain. No ability, binding, timing, quest, NPC or finale changes. No material ability design question remains for Pat because this uses the established ability contract directly.

`parcel-return.json` is the focused receipt: two isolated synthetic progress profiles before and after Heart On, actual Continue, actual Q key, production motor walks with no teleport setup. The early profile cannot open or collect through the grille. The later profile opens, collects, exits, reloads, walks back through the saved-open grille and retains exactly one reward, its prior Wing pickup and stair latch. Both profiles walk around the cage via the office side and the narrow north path back to the canal bridge. Source primary/backup and campaign sentinel values stay byte-identical.

The later ability is synthetic scenario setup, not a played boss victory. Browser observations are not physical controller/Fold7 testing or owner acceptance.

## Combined delivery

Second functional checkpoint: `436d34a0ca087f4e994080712ac1f6c13948234a`.

One final candidate: [Bon3D-R-Quay-Levels-Parcels-20261202.html](../../build/Bon3D-R-Quay-Levels-Parcels-20261202.html). Build identity: `Quay Levels and Parcels | 2026-12-02 | local candidate`.

SHA-256: `501b89a5155b3ce97394b7f9df6993f9c5a036608732c1244d737a59d176c312`.

Source/artifact commit: `d6e7ab791bb28ff25f42e97ba064194daccf3450`. Subsequent receipt commit is documentation only. Final navigation and parcel receipts both match this exact artifact hash. The 65-module standalone build passed; typecheck passed at the second component integration. No full suite or hooks ran.

| Evidence | Result |
| --- | --- |
| [Before wide](../qa/quay-level-read/before-station-vantage.png) / [after wide](../qa/quay-level-read/after-vantage-wide.png) | Diagonal stair and vertical book hoist share the station-side view. |
| [Before compact](../qa/quay-level-read/before-station-compact.png) / [after compact](../qa/quay-level-read/after-vantage-compact.png) | Both silhouettes and their distinct light/threshold cues remain visible at 812 x 375. |
| [First-visit parcel clue](../qa/quay-level-read/parcel-first-compact.png) / [opened return](../qa/quay-level-read/parcel-open-wide.png) | Visible fragment and familiar heart latch, then an open collectible nook. |
| [Navigation receipt](../qa/quay-level-read/navigation.json) | Walk to both entrances, use existing interior lift, descend stair, return to vantage. No route teleports. |
| [Parcel receipt](../qa/quay-level-read/parcel-return.json) | Early denial, earned Q opening, payoff, exit, reload and both surrounding approaches. No route teleports. |
| [Preservation receipt](../qa/quay-level-read/preservation.json) | Original civic/Counting Room/tributary, motor, ability implementation, input, save schema, camera and readable Poke CSS unchanged. Prior standalone byte-identical. |

New progress uses `quay-levels-parcels-20261202.` and imports the prior stair slots when present, then keeps the existing fallback chain. New latch and collected IDs use schema 1's existing collections. Synthetic source primary/backup and campaign sentinel slots stayed byte-identical. No actual personal saves were accessed. Old progress, including the stair latch and Wing bookrest reward, survived the new candidate's reload.

Created, integrated, packaged and observed in offline desktop Chrome WebGL2. No physical hardware, human first-visit comprehension, controller/audio feel or owner acceptance claim. No blocked browser action occurred. No cross-lane integration, main change, push, deployment, public release or deletion. The prior checkpoint being packed by the integration lane remains unchanged.

## Next executable action

Open the new standalone. From Crypt station, stand on the open paving west of the platform and look north to compare the stair with the book hoist. Use the Counting Room route and return down the stair. On a later Heart On visit, return behind the Dead Letter Office, open the parcel grille, collect the fragment and reload. Human first-visit cue comprehension and physical hardware feel remain acceptance work, not an unresolved ability design decision. The requested independent implementation and local checks are complete; no background work continues.
