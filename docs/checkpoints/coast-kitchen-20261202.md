# Coast and kitchen production checkpoint | 2 December 2026

Active continuation: [CK3 source and next actions](coast-kitchen-ck3-20261202.md).

State: CK2 adds the cold-store interior and repairs observed seam/support issues, implemented on `codex/bon3d-coast-kitchen-20261202`,
base `2123698e042aa9bd2b5bd3d87a643e1aa19f661c`. Worker `/root/coast_kitchen`,
master receiver `/root` acknowledged. This is a bounded usable section, not the
required 5.5 planned hours for the pair or a full-game completion claim.

Authority read: full 618-line PDD at blob c2cf881f8fa9266fec543a1237a146da5009281f;
then P50/P51 and full FULL_GAME_SPEC at master d36bc47aad13aae5aa473230cdb7ed7a89026c1b,
PDD blob 493a4a25b98509455f06b96c9c56c052f9cd89c3 and spec blob
b5d9d94533dc209e22647d8f0ac69656964851ce. Existing C0 runtime is the implementation
base. No C1 source, artifact or renderer was used.

## Usable content and boundaries

Public launch at `(135.5,0,-61)` returns to `(135.7,0,-61)` and cp_central.
M acknowledged the revised seam. Ordinary-input simulation confirms both positions
are supported and the launch prompt is accessible. Native observation of this revised
position remains pending; the old 134 seam produced an overshoot fall in preview.
It needs existing railway access. Resort arrival `(1120,0,266)`, facing east,
checkpoint `ck_cp_shore`; kitchen court `(1246,6,292)`, checkpoint `ck_cp_kitchen`.
The pair is continuous across shore, cliff road, service courtyard and kitchen.
Doors reset transient movement using the existing contract. City exit remains
available before any local objective. M accepted receiving ownership.

- Breakfast is carried: visible covered tray follows the active objective,
  shoreline and cliff delivery, compact dish rack, standing counter arrival.
  `ck_breakfast_delivered` restores the two-way guest lift permanently.
- Public kitchen roof leads to a Wing coast gap, narrow compact gutter and high
  Heart catch. `ck_service_return` opens the physical straight lower service road.
  A flagged roof lift provides safe descent after pulling the catch.
- Three cold burners: physical heat cycles, safe stove edge, pantry cage and one
  finite Funny Bone. `ck_pantry_open` and `ck_pantry_funny` persist separately.
- No sun, no problem: hotel platform and Wing route, `ck_guest_shade`, veranda
  return. Six finite fragment placements supplement the region's two Funny Bones.
- Tide-side cold store: reached from the shallow shelf without a swimming gate.
  Souse occupies the interior. Push the sealed trolley onto the floor scale to latch
  `latch:ck_cold_scale`, open the cage, collect `ck_cold_funny`, and earn a permanent
  second exit into the kitchen court. The tide hatch stays usable before completion.
- Four original inhabitants are rendered and have local readable conversation
  cards: Mrs. Clack, Ludo, Souse and Chef Baste. No predecessor plot or final names ratified.

Implementation only adds own modules and minimal level/world/zone/objective hooks.
The common player, input, save helper/schema and progression rules are unchanged.
All local activity flags opt out of the old three-favor badge. Existing SFX supply
pickup, Heart, opening and completion feedback. Bespoke regional music is not yet
implemented; physical audio/controller/Fold7 acceptance remains unverified.

## Creative provenance

Direct PDD section 16 supplies the undead holiday, overcast shore, housing-market
hermit crab, giant kitchen and chefs' stock interest. The master pair contract
supplies the working service road and earned return. Three considered structures:
resort baggage ferry, stolen-sun power installation, and restaurant service route.
Selected service route combines both places without inventing a new required bone,
remote minigame or generic key collection. Stolen sun is one guest's local line,
not an implemented main quest or new world canon. The cold store extends the selected
service structure into an occupied physical-object task and two-exit interior. A
roaming seafood delivery and a code-lock freezer were considered; the floor scale
uses visible weight and existing push/Heart rules without another key or timer.

Inspected actual C0 arrival/drive screenshots in
`docs/qa/connected-review/final-entry/arrival-wide.png` and
`docs/qa/connected-review/industrial/connected/drive.png`: retained readable
physical workstation framing and low passage dimensions, but authored pale sand,
teal kitchen tiles, shell-house crab, covered breakfast, shade cloth, oversized
utensils and cooking surfaces in code. No imported images/models/audio.

## Evidence and next action

Five bounded ordinary-input simulation checks passed together after CK2 in
`tests/coast-kitchen.test.ts`; typecheck also passed. The disclosed fixture supplies
post-Lilith abilities/checkpoint before each local route; no local CK reward flags
are seeded. Checks cover revised public entrance/breakfast/guest lift/city exit,
high Wing/form/Heart return/save/reload, stove/pantry reward, shade/veranda return,
and shelf entrance/trolley/cold-store reward/receiving exit/save/reload. They answer
reachability and persistence questions, not human play duration.

The first source rollback point is 4f1fe454b67cd3bdc2ffdfca7df230a87d4375fd. Its
exact package was observed via documented CUA on 127.0.0.1:5183: successful ordinary
city launch and coast arrival, form response, and roof movement/jump response. The
full native Wing/form/Heart return was not completed. The old city seam allowed an
overshoot fall, and the hotel high roof read as unsupported. CK2 moves the seam
inward and adds colliding hotel structure/supports, a delivery detour and arrow,
plus the occupied cold store. The original observed package is preserved. See
`docs/qa/coast-kitchen-20261202/README.md` for exact source/package identities,
individual screenshot meanings and inclusion/exclusion instructions.

Remaining full-region work: a distinct salvage/cave loop, arms equipment handling
after AC integration, controllable underwater specialty after shared implementation,
expanded society/objective consequences and regional audio. The occupied interior
and second exit now exist; neither implies the planned hours have been supplied.
No deployment, push, owner acceptance or physical controller/Fold7/audio acceptance.
Historical next action at original source checkpoint: Next executable action: record CK2 source identity, package it separately, then
request a bounded browser turn for revised seam/support views and the return route.

Later source-lane update:
CK2 source 4863529e9a1b3c16d9054658f2788759bc830c07 is packaged with SHA256
7A33EAF4BE472CD7D959F58A09F36D174C0599EBFA5A9D490DAF84987D39F4A7. Bounded native
CK2 proof observed revised prompt/arrival, supported hotel, form response, Heart
opening, earned lift descent and Continue persistence after explicitly disclosed
position-only setup. Full Wing/gutter traversal remains simulation-only. Both own
tab and temporary server were closed. See the linked QA receipt for exact boundaries.

M approved source-only AC imports 20e42362de23566913fbe6a098f098972078fa65,
2940f22f330de48f8d8ecb9e3aac1b4d68499d00 and
2153f00752572feda4d6b9dcfb856fe39267e291 after this immutable CK2 proof. AC and CK
acknowledged the optional `ck_wreck_drawbar` / `ck_wreck_towpath` contract: existing
upright ac_grip capability, context and movement; fresh translated collider and
renderer, partial release/reload reset, permanent completed return, no new controls
or save schema. M has the same AC source already, so keep dependency import separate.

Pat's new verification rule applies going forward: manually review exact source,
installed dependencies and expected IDs/rules before each test. Do not execute stale,
missing or unreviewed checks. No new test infrastructure is authorized or added.
Next executable action: import approved AC source only, then build a distinct coast
salvage/cave loop with a useful earlier visible optional arms return and finite outcome.
