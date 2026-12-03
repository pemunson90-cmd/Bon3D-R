# Anatomy core candidate | 2 December 2026

## State

Worker `/root/anatomy_core` owns this isolated AC lane. Branch
`codex/bon3d-anatomy-core-20261202`, base
`2123698e042aa9bd2b5bd3d87a643e1aa19f661c`, worktree
`C:/Users/Archi/.codex/worktrees/bon3d-anatomy-core-20261202/Dot-Bon3D-Master-Layout-20261202`.
Authority: Pat's full assignment `Sentinel_08b422480fc0819193d98661a09559f2`, current
master pin `d36bc47aad13aae5aa473230cdb7ed7a89026c1b`, PDD P50/P51 blob
`493a4a25b98509455f06b96c9c56c052f9cd89c3`, full spec blob
`b5d9d94533dc209e22647d8f0ac69656964851ce`. Full historical PDD was read at
`4d32620a51d1cad9f9768612a479969e26c2adcf` before implementation.

Created and locally integrated: original arms, normal bone acquisition, Muscle
Memory `ac_grip`, animated attached/folded original arms, context haul targets,
two changed crossings and a low store return. Existing pelvis sword, torso,
legs, Wing, Heart, railway, forest/city root and schema 1 remain. No skull/speech.
Typecheck passed. The current bounded motor route and five affected checks passed;
one route recheck followed the render/ground coherence adjustment. The exact isolated HTML is packaged before browser review; rendered evidence
follows in a separate receipt.
Bounded [native gameplay observation](../qa/anatomy-core/native/README.md) confirmed
pickup, attached arms, holding, small timber movement, form release and Continue
ownership. Full draw/return remains simulation-only. Fold7, physical controller,
listening, feel and owner acceptance are not claimed. M reports integration of
the first three source commits; this lane has not pushed or deployed.

Source commits: `20e42362de23566913fbe6a098f098972078fa65`, interruption cleanup
`2940f22f330de48f8d8ecb9e3aac1b4d68499d00`, solid haul beams
`2153f00752572feda4d6b9dcfb856fe39267e291`. The current standalone is
`build/Bon3D-R-Anatomy-Core-20261202.html`, 1,288,243 bytes, SHA-256
`01a6c33efb0d254d54c47f53ba09a017f726ad10724c560843e2fa3da8ee31c8`.
[Machine-readable package receipt](../qa/anatomy-core/package.json).

## Playable scope and contracts

- Stable core bone: `arms`. Capability and Muscle Memory: `ac_grip` / Get a Grip.
  Every other new object, checkpoint, collectible and flag uses `ac_`.
- AC source endpoint `(336,3.2,-180)` on the existing crown bank enters the graft
  beds at `(342,4,-208)`, facing north, checkpoint `ac_cp_landing`. Exit at
  `(342,4,-204)` returns to the crown bank and `cp_tributary`. M acknowledged the
  receiving seam. Both crown and exit routes remain available without arms.
- Arms pickup `ac_bone_arms` at `(422,5.85,-282)` grants ownership, skill, capability,
  original-arm geometry, card and acquisition sound through the existing transaction.
  `ac_cp_graft` is a safe local retry at `(426,5,-279)`.
- Interact uses existing E / B / context. Standing beside a handle, take hold,
  move along its runners, then release with Interact, Jump, Attack, Heart or Form.
  The haul beam is solid and moves with the rendered handle; take the handholds
  from the arrow-marked side. Existing motor collision controls real displacement. A partial pull stays where
  released in the session; Continue resets an unfinished draw safely. Completed
  `ac_drawbridge_open` and `ac_return_open` persist in the existing flags array.
- First safe handle is `(418,5,-287)`, drawing west four metres. Return handle at
  `(348,4,-214)` draws south four metres. Both completed crossing meshes use their
  actual collider transform. The earlier crossing reaches `ac_funny_store`, then
  a low storage rack leads to an always-available outward walk.
- Optional consumer API is `GripTarget` / `GripSystem` in `src/sim/grip.ts` and
  `Level.gripTargets`. Regions need no new input. No later mandatory grip gate is
  introduced by this package. Source placement remains separable. Pat subsequently confirmed continuing the
  forest default, without final art signoff. Swing is not implemented.

## Evidence and provenance

`tests/anatomy-core.test.ts` starts with a labeled synthetic prior-forest save.
It walks from the old timber checkpoint, uses the grown root and normal doorway,
gets denied without arms, physically reaches and collects the real arms pickup,
draws the practice handle, releases by Form with momentum retained, reassembles,
finishes the draw, crosses it, returns to the earlier handle, opens and walks the
new crossing, collects the store reward, rejects cramped standing, exits the low
rack, walks back to the graft checkpoint and cold-loads durable progress.
No post-fixture teleport or grant is used in that route. A separate configuration
check isolates momentum and retained Poke/Rev/Heart/Wing; it is synthetic evidence.

The affected C0 connected-state assertion now checks only the old requested
root flags instead of assuming all future optional crossings are already open.
No broad suite or automatic hook ran. Detected and fixed during the route: ramp
lips, handle interference with a descent, return-deck overlap, and coplanar tops.
The whole-level collider-ID assertion encountered an existing duplicate; the
new check is correctly scoped to AC colliders and all progress identities.

Direct design receipts: full PDD sections 4.1/4.1.1, 6, 7 and master full spec
forest/anatomy/input contracts. Existing actual `tributary-arrival.jpg` and
`tributary-crossing.jpg` were inspected before art authoring. The forest's visible
white limb silhouette and existing grown timber route informed an ordinary
nursery-handling lesson. Alternatives considered: arms used as branch-swing grips,
logging tongs, or sapling braces. Sapling braces were selected provisionally because
the hands already holding a nursery frame explain pickup placement and the two-hand
haul without a new mythology. No prior-game fact or imported asset is invented.

Original source geometry: `src/render/arms.ts` builds humerus, paired forearm bones,
palm, fingers, thumb, handle runners and nursery frame in code. `PlayerView` uses
the same limb geometry with shoulder/elbow articulation, gait, folding, acquisition
pose and grip-point targeting. Original synthesized grab/wood-creak events use
the existing sound/mix path. No audio listening acceptance is inferred.

## Include, exclude and recovery

Include AC domain modules, scoped Level/Game/defs/PlayerView/world/audio/prompt
hooks and affected checks. Include new profile/build identity only when selecting
this isolated candidate. The profile is `anatomy-core-20261202.`, importing one
validated C0 pair first via the unchanged helper. Never union lane saves.
Exclude Quay WP-NR1, R1-R5, other region source and all denied C1 material. Root M
composes shared hunks; no worker rebases or overwrites another lane's Game.

The old C0 artifact and source remain unchanged. Source and package are committed
separately; rollback can omit this AC source package and use the preserved C0.
No reset, deletion, main merge, push or deploy is needed. The QA launcher lives
under `docs/qa/anatomy-core/preview`; it explicitly stages a disposable synthetic
save and refuses to overwrite an existing candidate save. It is not a game menu
or player-facing progression feature.

## Current Backhand checkpoint

Source-only Backhand: `0b8e7e2fd6f3305038c98497a372d5d3d65e01c7`.
Source-only anatomy wording correction: `068f470`.
Package commit: `0d4dde487e9a65701388bb9eca574f17f48cfff4`.
Standalone: `build/Bon3D-R-Anatomy-Backhand-20261202.html`, 1,291,998 bytes,
SHA-256 `14e08cf58c32a07fb5499d075920bb219b0e329b94d708b165e86ba54aea7ea5`.
[Package receipt](../qa/anatomy-backhand/package.json),
[bounded native receipt](../qa/anatomy-backhand/native/README.md).
M reports source composition underway. No push/deployment or owner acceptance.

Existing Attack starts the unchanged Poke. Owned arms make one upright Backhand
available through 0.85s after Poke starts, including the existing final six-tick
queue and 0.35s of ordinary ready time. Its duration is 0.34s, cooldown 0.5s;
the middle 20-80% of the visible right-hand sweep strikes. Rendered knuckles and
hit centre share the same analytical joints. It adds no lunge or damage value.
The sword still cuts brambles. Pausing, knock, travel, folding and taking a haul
handle cancel the transient chain. Two ordinary empty packing crates beside the
graft bed are optional practice; both route and previous handling remain.

Before the first checks, exact changed source and all assertions in
`tests/arms-combat.test.ts`, `tests/combat.test.ts`, `tests/anatomy-core.test.ts`
were manually inspected against current bones, capability and object IDs.
Installed lock-pinned versions: TypeScript 7.0.2, Vitest 5.1.2, Vite 8.4.0,
Three 0.187.0. An impossible synthetic active strike on an already folded player
was repaired before execution. No stale check ran. Typecheck and all 12 selected
checks passed. They resolve earned/late/cancelled timing, touch label and saved
availability, shared visual/hit geometry, side hit/wall/bramble rules, original
Poke queue and the existing full synthetic prior-forest arms/haul route.
All other suites and legacy browser drivers were NOT RUN: unreviewed or unrelated.

Before native observation, the exact candidate hash and intended cue/pose/queue
assertions were compared to this source. Ordinary Continue retained the native
picked-up arms and derived Backhand. Recovery/readiness HUD and corrected Bones
wording were observed, as was torso Poke availability. Short input pulses did
not reliably capture the executed followup pose or queued attack. Those results
remain simulation-only. The native receipt preserves that limit and actual
screenshots. Tab/server are closed. No application source changed during proof,
so unchanged checks were not repeated. Original haul bytes remain preserved.

## Next executable action

Continue the authorized native Mourning Wood cast and physical quest chain in
the owned forest footprint. Use the pinned observed reference reports for
geographically grounded residents, visible cause/recipient feedback, meaningful
later-ability return and finite rewards. This first cast checkpoint will not
claim the full four-hour forest or console-release completion. New AC residents
will not rewrite the separate existing-NPC dialogue/journal lanes. Root M owns
assembly. Shared gravity is reserved for a later exact contract from M.

No current source blocker. Remaining acceptance: executed native Backhand pose/
queue/hits, full manual combat feel, physical Fold7/controller/audio, final art
and Pat acceptance. Preserve those gaps while continuing authorized production.
