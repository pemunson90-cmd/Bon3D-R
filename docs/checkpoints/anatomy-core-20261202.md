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

## Next executable action

Source-only anatomy display correction `068f470` follows the native observation.
The exact observed 49c2787 package is preserved. The isolated browser title has
been corrected for the next bundle. M now owns shared composition; CK has the
released browser slot. Continue the approved `ac_backhand` followup on existing
Attack, keeping Poke first, torso behavior and optional routes intact. Package
its source separately from profile and evidence. No new global input or schema.

## Backhand implementation checkpoint before verification

Backhand source is committed as `0b8e7e2fd6f3305038c98497a372d5d3d65e01c7`; it adds `src/sim/arms-combat.ts`
and the scoped Player/Game/PlayerView/feedback hooks. The immutable observed haul
package remains the 49c2787 bytes/hash above. Typecheck and the 12 selected current checks passed after the manual preflight
below. Backhand has not yet been bundled, natively observed or accepted. No shared gravity change is included; M reserves
that future contract after this component.

Existing Attack starts the unchanged Poke. Owned arms make one upright Backhand
available through 0.85s after Poke starts, including the existing final six-tick
queue and 0.35s of ordinary ready time. Its duration is 0.34s, cooldown 0.5s;
the middle 20-80% of the visible right-hand sweep strikes. Rendered knuckles and
hit centre share the same analytical joints. It adds no lunge or damage value.
The sword still cuts brambles. Pausing, knock, travel, folding and taking a haul
handle cancel the transient chain. Two ordinary empty packing crates beside the
graft bed are optional practice; both the route and previous handling remain.

Bounded verification plan, subject to manual preflight: typecheck and the current
`tests/arms-combat.test.ts`, `tests/combat.test.ts`, `tests/anatomy-core.test.ts`.
Questions: earned/late/cancelled timing, saved availability and touch label;
actual side hit versus thin wall/bramble; shared geometry; preserved old Poke
queue and completed arms/haul route after adding practice props. Do not run
unreviewed suites, legacy browser drivers or unchanged physical claims.

Manual preflight before the first Backhand checks: read the exact changed source
and all assertions in the three selected files against current `arms`, `ac_grip`,
`ac_backhand`, practice and return IDs. Installed versions match the lock/pinned
package: TypeScript 7.0.2, Vitest 5.1.2, Vite 8.4.0, Three 0.187.0. The existing
combat file tests no-arms Poke timing and walls, which remain intentional. The
anatomy route has no fixed collectible total and still follows current geometry.
The new cancellation fixture was corrected before running: active hand strikes
now start from actual ordinary-input sequences, rather than fabricating an
impossible active upright strike on an already folded player. No stale check ran.
All other suites and browser drivers are NOT RUN: unneeded for this bounded
question or not reviewed. PDD authority remains the pinned P39/P50 spec already
read; no new design ruling or lore event requires another amendment.

At the first Backhand checkpoint, typecheck passed and all 12 assertions/tests across the three named
current files passed. The new source has a recoverable local commit. The next
command builds a new, separately named `Bon3D-R-Anatomy-Backhand-20261202.html`;
its title/footer identify Backhand and its existing AC profile retains the
normal native-earned arms save. The old haul bundle is not overwritten. No
further test rerun is justified by these presentation/package changes.

Backhand standalone built successfully: 1291998 bytes, SHA-256
`14e08cf58c32a07fb5499d075920bb219b0e329b94d708b165e86ba54aea7ea5`. [Exact package](../qa/anatomy-backhand/package.json).
The old haul hash was compared and remains unchanged. Next is the assigned
native Backhand observation, then the authorized forest-cast expansion using
observed source references. No new test run is needed before the native attempt;
the package source and intended input/pose assertions are already inspected.
