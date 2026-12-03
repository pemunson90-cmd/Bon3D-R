# Coast and kitchen production checkpoint | 2 December 2026

State: first CK section implemented on `codex/bon3d-coast-kitchen-20261202`,
base `2123698e042aa9bd2b5bd3d87a643e1aa19f661c`. Worker `/root/coast_kitchen`,
master receiver `/root` acknowledged. This is a bounded usable section, not the
required 5.5 planned hours for the pair or a full-game completion claim.

Authority read: full 618-line PDD at blob c2cf881f8fa9266fec543a1237a146da5009281f;
then P50/P51 and full FULL_GAME_SPEC at master d36bc47aad13aae5aa473230cdb7ed7a89026c1b,
PDD blob 493a4a25b98509455f06b96c9c56c052f9cd89c3 and spec blob
b5d9d94533dc209e22647d8f0ac69656964851ce. Existing C0 runtime is the implementation
base. No C1 source, artifact or renderer was used.

## Usable content and boundaries

Public launch at `(134,0,-61)` returns safely to `(134.8,0,-61)` and cp_central.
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
  return. Five finite fragment placements supplement the region's one Funny Bone.
- Three original inhabitants are rendered and have local readable conversation
  cards: Mrs. Clack, Ludo and Chef Baste. No predecessor plot or final names ratified.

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
not an implemented main quest or new world canon.

Inspected actual C0 arrival/drive screenshots in
`docs/qa/connected-review/final-entry/arrival-wide.png` and
`docs/qa/connected-review/industrial/connected/drive.png`: retained readable
physical workstation framing and low passage dimensions, but authored pale sand,
teal kitchen tiles, shell-house crab, covered breakfast, shade cloth, oversized
utensils and cooking surfaces in code. No imported images/models/audio.

## Evidence and next action

Four bounded ordinary-input simulation checks pass across their latest affected
runs in `tests/coast-kitchen.test.ts`. Disclosed fixture supplies post-Lilith
abilities/checkpoint before each local route; no local CK reward flags are seeded.
The checks cover public entrance/breakfast/guest lift/city exit, high Wing/form/Heart
return/save/reload, cold stove/pantry reward and shade/veranda return. Failures found
and fixed ramp/slab seams, missing pantry shelf and an unintended ground ascent to
the roof catch. Passing checks are reachability evidence, not human play duration.
Typecheck passed at the first integration boundary. Renderer proof and exact package
identity follow in the packaging receipt. No deployment, push or owner acceptance.

Remaining full-region work: distinct cave/salvage loop, occupied interior with a
second exit, arms equipment handling after AC integration, actual controllable
underwater specialty after its shared implementation, expanded society/objective
consequences and regional audio. Do not fill the duration gap with repeated deliveries.
Next executable action: package under isolated `coast-kitchen-20261202.` profile,
inspect actual first/return views through documented CUA on reserved port 5183,
then continue authored non-underwater region depth after the first recoverable commit.
