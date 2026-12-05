# Campaign04 remaining recovery source audit

Audited 5 December 2026. Read-only source and Git comparison, with no tests, type diagnostics, builds, replay, browser, or game execution. Compared integration `6314bb328268475076fa77ce18ec134f4702ace3` and production base `95e007b547a4c085e637010f5f7025da31c86f88` against the seven recovery branches below. Denied C1 was not inspected.

## Result

All seven recovered gameplay branches are already incorporated by their actual source changes, or have deliberately newer compatible shared implementations. No missing compatible gameplay delta needs another port. Keep the separate branch histories and standalone evidence as provenance. Importing entire historical branches would restore older boot/profile/UI implementations.

| Recovery branch suffix (under recovery/metaweave-, ending -20261205) | Exact head | Disposition |
|---|---|---|
| feature-encounter | ee4c02005e5b7352a5dcdf11dcf0a892b705ce51 | Francis charge commitment, shared preview path, body cue and renderer all present. |
| feature-interior | 20f1858dd63fdfbc6642ea01ed14596bf1f4dfa5 | Counting Room trolley/scale/roof lift and shared entry/restore/render hooks all present. |
| feature-wayfinding | 9cc503c94dbdb11067c060eab79697fa8c237a1a | Timber Run freight silhouettes, destination signs and colliders present. |
| anatomy-wave | 3e2352f7df149b975dee81131d25eb1dfad7dbda | Momentum carry, reassembly clearance/blend, Last Flight changes and bounded queued Poke present. |
| queue-bon3d-quay | f8526c062856358ef893bbf4bbb58e176729234f | Quay stair, parcel route, receiving/wayfinding and camera changes present. |
| queue-bon3d-region | c7aff84cf56b6832d40acc06b236f936eed1cd7f | Industrial machinery, clutch/airflow, input/storage recovery and Lilith cues present. |
| revisits-wave | df6cd83abb518987b74809546c3ef638fc639546 | Civic rail/return/postal orders/well roof changes present, with later platform and discovery corrections. |

## Comparison details

### Francis encounter

Common base `33ed6a8e350e15b696607d4f57b45a5e574c39d2`. All 36 added boss lines, 25 world-renderer lines and 6 character lines exist in the receiving source. The entire `src/sim/bosses.ts` difference from the recovery tip to the receiving source is the later Lilith `LILITH_WAVE` shared timing constant and its uses. Francis logic is identical, including locked final 0.3-second aim, fixed-step charge preview, reach/speed/rim bounds, and charge telegraph. Keep the current Lilith follow-through.

### Counting Room

Common base `33ed6a8e350e15b696607d4f57b45a5e574c39d2`. `src/render/book-trolley.ts` is byte-identical. All added `src/sim/counting-room.ts`, `src/sim/game.ts`, `src/sim/level.ts`, `src/render/world.ts` and audio lines exist. The only Counting Room module difference is the current `appendQuayStair` import/call. Older candidate-specific `counting-room.` boot/profile handling has been superseded by the connected campaign profile and current valid-primary/backup migration plus `SaveSession`. No port is needed.

### Timber Run wayfinding

Common base `33ed6a8e350e15b696607d4f57b45a5e574c39d2`. All 24 prop-renderer and 10 tributary additions exist in receiving source: pale crosscut log freight, destination text and stepped collision at both ends. Historical `MODE === timber-run` save isolation belongs to that standalone candidate. Current campaign profile ownership and migration supersede it.

### Anatomy wave

Common base `d5cc519f12c210f4bd4e4aad70a060541f7e740f`. `src/sim/commons.ts` is byte-identical, retaining Last Flight's roll-or-run start, real upright glide/landing requirements, route text and elapsed-time display. Shared player retains `carryingRoll`, reassembly extension samples, momentum through glide, and six-tick recovery Poke queue. Shared character renderer contains all 28 added assembly-pose lines. Current `cancelPendingPoke`, ready label, HUD and pause hooks also manage later Backhand and grips. Older two-argument attack labels and cancellation implementation must not replace those newer contracts. Existing receiving commits include `7047b8b` (queued Poke), `7c3e6cd` (carry), `3b98f09` (clearance/feedback), `0078b5e` (shared queue polish) and `94df0ca` (Backhand). No port is needed.

### Quay queue

Common base `ff372203d3f48b5f69937191d0b59680ba389cff`. The following complete modules are byte-identical to receiving source: `src/render/camera.ts`, `src/render/quay-stair.ts`, `src/sim/civic.ts`, `src/sim/counting-room.ts`, `src/sim/quay-parcels.ts`, `src/sim/quay-stair.ts`, `src/sim/quay-wayfinding.ts`, and `src/sim/tributary.ts`. Added prop, tributary-renderer, game and CSS lines are present. Historical candidate profile chains/build ID are superseded by current campaign profile/import order. Current device change callback still only refreshes labels and does not clear accepted input. No port is needed.

### Region queue

Common base `ff372203d3f48b5f69937191d0b59680ba389cff`. Complete `src/render/industrial.ts`, `src/sim/bosses.ts` and `src/sim/expansion-types.ts` match. Shared input contains all 15 candidate input additions, game all 50, level all 5 and player all 3. Current Industrial module differs only by the Campaign04 SI belt addition and a later fitting sign height correction (2.7 to 1.85, receiving commit `4fef99a`). Industrial world group is added with other regional groups instead of alone. Current music adds SI to the same works track. Current save import accepts an ordered list of prior profiles while preserving one source pair. Graphics recovery now additionally handles controller/keyboard navigation and listener cleanup. Region inspections are now discovery-gated instead of disclosing every unseen activity. These are follow-through improvements, not missing recovery work.

### Civic revisits

Common base `d5cc519f12c210f4bd4e4aad70a060541f7e740f`. `src/render/rail-turnouts.ts` is byte-identical; all 21 activities-renderer and 27 prop additions remain. Current Civic module retains every functional recovered change with later stationroof/checkpoint placement and extra Receiving landmark hoods. Current stations add explicit arrival facing and safe platform coordinates. Objective/log discovery uses `knowsNightPost()` instead of prematurely assuming only a central-station visit, and dialogue includes the later Counting Room direction. Postal order flags, Dead End return and well-roof route remain. Receiving commits include `53b74c5`, `9626739`, `c2b7b40` and `1e84b6f`.

## Historical artifacts and scripts

Per-branch standalone HTML outputs, candidate build IDs, profile names, review scripts, screenshots and fixture receipts remain on their exact preserved recovery branches. They describe their own candidates and are not new evidence for Campaign04. None was run or imported. Audio and controls branches were audited separately by the parent before this task and are not re-audited here.
