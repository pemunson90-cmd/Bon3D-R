# Heights and De Nile | HN-02 source checkpoint | 2 December 2026

## Current receipt

HN-02 native delivery, reload and corrected cave return are now observed on the
exact c1b4e2b7 artifact. See the [native receipt](../qa/heights-nile-HN02-20261202/README.md).
The separate source follow-through faces the guest toward a nearby hero and
changes visible shivering to a settled wrapped pose after delivery. It has not
been repackaged or natively observed. Sparse room staging remains open. HN depth, hardware,
feel, audio and duration remain open. GB production continues in the separate
`codex/bon3d-great-beyond-20261202` worktree from bad77a3; no technical blocker.
The sections below retain the source/package checkpoint history.

## State

Active lane HN, branch `codex/bon3d-heights-nile-20261202`, worktree
`C:/Users/Archi/.codex/worktrees/bon3d-heights-nile-20261202/Dot-Bon3D-Master-Layout-20261202`.
Base `2123698e042aa9bd2b5bd3d87a643e1aa19f661c`. Authority remains Pat's full-game
assignment and master P50/P51 at `d36bc47aad13aae5aa473230cdb7ed7a89026c1b`.

HN-01 source is `6e01971b38b6fe094d96c4f381a1646252e271a6` plus geometry correction
`14b83ba26255257258a40d6deca6e1b86c5d69f0`. Its immutable observed package and
bounded native evidence are retained by `a74c896fb7c591284ee6377f5b381aa0fb4f98bc`.
[HN-01 receipt](../qa/heights-nile-20261202/README.md) stays tied to SHA256
`4f0caf606fa964ae9187478bd7623635a099053ec5f8008cfd415ff3ab61cb43`.

Created and integrated next section: a Heart-carried dry wrapping roll, an occupied
room with a low torso sheet slot and walkable ascending drying racks, an upstairs
resident delivery, a physical Wing updraft to the visible loft and a two-way return
at the middle of the existing snow chute. The roll appears on the current body,
survives save/load and travel, and leaves the body when the guest receives it.
The guest visibly gains dry wrapping and the vent opens with moving cloth vanes.

This source also corrects the observed cave composition: the full return deck is
cut clear of terrain, the arrival is one metre south of its frame and faces north,
and arrival signs face the incoming paths. It does not modify the camera motor.

## Contracts and count

- `hn_linen_taken` is carried state only. `hn_linen_delivered` is the single new
  counted resident outcome. `HN_COMPLETION_IDS` now has four outcomes across HN.
  Two new unique fragments are on the guest balcony and loft. No new currency.
- The main store door at `(1835,4,381)` reaches `(1852,0,402)` in the drying rooms.
  The floor return at `(1852,0,404)` reaches `(1833,4,381)` on the dry ledge.
- The loft door at `(1853,7,395)` reaches `(1714,3,287)` in the snow chute. That
  chute door returns to `(1853,7,394)`. Both require `hn_linen_delivered`.
- Four new checkpoints are `hn_cp_linen_entry`, `hn_cp_linen_guest`,
  `hn_cp_linen_loft`, `hn_cp_linen_chute`. All new IDs start with `hn_`; existing
  save schema and previously shipped IDs remain stable.
- Changed HN-01 cave receiving point: `(1662,19,244)`, facing north, for the upper
  exit and shelter tow; `hn_cp_cave` uses the same point. Departure remains
  `(1662,19,243)` with immediate return prompt within range. City seam unchanged.
- New modules are `src/sim/heights-nile-linen.ts` and
  `src/render/heights-nile-linen.ts`. Existing HN domain delegates call them.
  The one new World call follows the roll on the rendered hero and uses the
  existing near-camera opacity. No new Game hook, arms, traction, underwater,
  save, input or journal framework. Other NPC dialogue is outside HN ownership.

## Evidence and limits

`tests/hn-linen.test.ts` answers two new questions. The delivery check uses an
explicit shifted-store save fixture, walks to the roll, uses ordinary Heart input,
reloads the carried state, enters the annex, folds through the low slot, climbs the
racks, delivers through Interact, walks down, flies the actual updraft, lands on the
loft, travels to the chute, reloads and returns. It passes after correcting three
ramp joins where flat landings initially cut into the ramps. The old unique Quay
fragment survives. The camera/landing check passes for all new endpoints and for
the corrected cave at 16:9 and 9:16 using actual camera collision math.

Only the failed delivery route was rerun after the ramp correction. The passing
camera check and unaffected HN-01 routes were not repeated. Typecheck passed at
the first HN-02 integrated boundary. HN-02 packaging and native rendered evidence
are the next boundary; HN-01 captures do not establish HN-02 observation.

Created, integrated and conditionally traversable in simulation are established.
Native delivery/reload and cave return are established by the later receipt.
Hardware, listening, feel, owner acceptance and duration are not established. HN remains two short authored sections, far short of the
region allocations or full 30-hour requirement. No claim of complete regions.

## Select, exclude and rollback

Select the new linen modules, additive HN module calls, zone label/atmosphere and
own render-follow call, scoped check and local camera composition changes.
Keep master profile/build identity and AC/CK/Quay changes when composing. Root
already owns the combined legacy-fragment expectation, so this source does not
change it. Candidate packaging is a separate next commit, and HN-01 bytes remain.
To remove only HN-02, omit the new modules and their calls/zone; retain HN-01
including the camera composition correction if desired. Move any HN-02 checkpoint
save to an HN-01 checkpoint before omitting the room. Old flags can remain harmless.

No C1, cloud, push, merge, deletion, global configuration, automatic hook tests or
new agent. Source/test fixture labels are explicit. Candidate preview remains a
private loopback-only activity coordinated with M.

## Next action

Retain the completed short native proof and source-only guest reaction correction.
Continue Great Beyond/finale in its supported isolated worktree from stable master
`bad77a343033f1a4135045c0e68745793083f6c4`; shared hooks and receiving seam are
acknowledged by M, with current source checks before implementation. This is
continuing authorized work, not a claim of finished HN regions or measured hours.


## HN-02 package boundary

Source `04c925b7b74c00f8b30e27d8caae29a9db10428f` now has a distinct 69-module
standalone: 1,303,382 bytes, SHA256
`c1b4e2b7d7f4663cded4a2e1fe54c74bb87a75f230c56cbce7be68de6a38e03d`.
[HN-02 QA receipt](../qa/heights-nile-HN02-20261202/README.md) owns bounded native
observation. M received the source for composition and assigned the next production
lane to Great Beyond/finale after this usable checkpoint. HN depth stays open.

HN-02 package receipt commit: `3664f79494aeeb8da5e4c6838e498149b4fd6852`.
Current acceptance: source created and integrated locally, conditional simulation
route and camera checks passed, standalone packaged. Bounded native HN-02 is observed. Owner,
physical Fold/controller, audio/feel and duration acceptance remain open.
The browser queue is coordination, not a technical or permission blocker.
Master owns PDD/current common progress updates; this lane records the authority
pin rather than modifying the master's PDD or copying its historical document.
