## Recovery/Lilith candidate, 2026-12-02

Static-only tranche: typecheck/build, boot/retry source tracing, exact normalized boss-source comparison and footer contrast calculation passed. No runtime or device run. [Candidate, commits, receipt and next checks](docs/checkpoints/recovery-lilith-20261202.md).

## Input and save hardening, 2026-12-02

Reproduced jump, viewport and stale-save failures before fixes. Focused checks passed: 10 jump-related, 17 input and 12 storage scenarios. Typecheck/build and isolated two-tab offline entry passed. Exact commits, artifact hash, test boundaries and receipt: [checkpoint](docs/checkpoints/input-save-hardening-20261202.md).

## Preview storage hardening, 2026-12-02

Eight targeted synthetic checks, typecheck/build and isolated offline HTML reload verification passed. Late source import, local-primary/backup ownership, damaged data retention, source fallback and settings isolation covered. No full suite or actual save access. [Evidence](docs/checkpoints/storage-hardening-20261202.md).

## Industrial readability 02, 2026-12-02

Bounded offline Chrome WebGPU verification passed: first Yard entry, no-Wing gate, inactive fan, failed flight and safe ramp recovery, keyboard retry, completion, permanent ascent, old departure/return, reload and repeat ascent. Landscape and portrait screenshots inspected. Zero network requests/page errors. Typecheck/build passed. Prior saves/artifacts and input/quay source preserved. No full suite, physical device/controller/audio testing or deployment. Exact artifact hash and evidence: [checkpoint](docs/checkpoints/industrial-readability.md).

# Bon3D/R: QA report

## Industrial Air 03

[WebGPU evidence](docs/qa/industrial-air/final03-webgpu/receipt.json) and [WebGL2 evidence](docs/qa/industrial-air/final03-webgl/receipt.json) cover first visit without Wing, inactive fan, later-Wing inspection, safe failure/reset, recovery via the old ramp, success, physical ascent and upper-belt landing, real page reload, preserved entry/return and another successful ascent after reload. Browser E starts the successful attempt. Movement uses ordinary inputs through the production simulation/event/render driver. Fixtures reproduce old industrial save shape, separately without and with Wing; this is not a claim of earning Wing during the test. Both original source slots remain unchanged. TypeScript and the 63-module standalone build passed. No broad suite or hook tests.

The first narrow airflow prototype did not reach the belt. The wider column and marked-side launch now do; steering is needed to land, as with existing glide. [Preservation receipt](docs/qa/industrial-air/preservation.json) verifies all prior standalone artifacts plus input and protected quay/bank source against the start commit. Physical devices, listening, human discoverability and owner acceptance remain open. [Checkpoint](docs/checkpoints/industrial-second-payoff.md).

## Delivery artifact 09

[Artifact 09 WebGPU loop](docs/qa/industrial/final09-webgpu/receipt.json) and [fresh entry](docs/qa/industrial/fresh-entry-09.json) verify the delivered file. Compared with 08, only the decorative coupling moved from the player's boarding mark onto the freight winch and build identity changed. Simulation, progression, inputs, saves and route geometry are unchanged; the 08 fallback and boundary evidence below remains applicable and is not relabeled as an exact-09 run. [Prior-artifact and protected-source preservation](docs/qa/industrial/provenance.json).

## Industrial Region 08, local offline candidate

The exact standalone passed its input-driven region loop in offline Chrome WebGPU and WebGL2: Yard departure, unfinished return, standing hood rejection, torso drive, mid-puzzle reload, standing release, clutch travel against the fast belt, Yard freight repair, Works arrival/reload/return, optional inside catch and both directions of its maintenance passage after reload. [WebGPU receipt](docs/qa/industrial/final08-webgpu/receipt.json) and [WebGL2 receipt](docs/qa/industrial/final08-webgl/receipt.json) include the artifact hash and observations. Both recorded zero HTTP requests and uncaught page errors; source save slots remained byte-identical.

The WebGPU boundary pass additionally used browser C to fold and stand, fell into the catch floor and walked out, and confirmed that the fast return duct resisted torso movement before the clutch. Keyboard E operated the optional catch in both renderers. A [fresh offline entry](docs/qa/industrial/fresh-entry-08.json) clicked New Game, skipped the opening through the normal input driver and moved with browser W. Its post-start `title:false` field means the title text was no longer on screen during play, not a failed title assertion.

TypeScript and the 63-module standalone build passed. Screenshots were inspected for arrival, release, Yard payoff and the low duct; a clutch mesh that previously ignored the hero's near-camera fade was corrected. No full test suite or hook tests ran. Region journeys start from a disposable post-Francis fixture with no industrial flags. They use the production simulation/event/render driver, not teleports or later grants. This is not a fresh full campaign replay, blind navigation test, physical touch/controller test, audio listening test, performance certification or owner acceptance. [Delivery checkpoint and next playcheck](docs/checkpoints/industrial-region-20261202.md).

## Mourning Wood tributary

Both orders of the creek puzzle and the return to Receiving passed on the separate forest HTML, including a missed crossing, mid-puzzle Continue and a reload after planting in the city. [Browser evidence and hardware gaps](docs/checkpoints/mourning-wood-20261202.md)

## Plot Twist local candidate, 2026-12-02

The [local QA checkpoint](docs/checkpoints/dot-plot-twist-20261202.md) records the standalone checksums, nine affected simulation checks, renderer coverage and the save/reload return. See the [locked draft](docs/qa/screens/plot-twist-locked-draft.jpg) and [high-road calipers](docs/qa/screens/plot-twist-calipers.jpg) captured from the packed HTML.

## Historical source-only creative revision status (2026-12-01)

The `dev/plot-twist-20261201` branch contains a creative revision based on `d83027c`. Changed source: `src/sim/last-bell-common.ts`, `src/sim/bell-gardens.ts`, `src/render/props.ts`, `src/render/garden-props.ts`; affected test expectations in `tests/bell-gardens.test.ts` and `tests/terrain.test.ts` were updated. Source changes are committed, but no typecheck, build, test, browser replay or owner playtest has been run for this revision. Prior Preview 4 evidence below is historical and cannot be presented as evidence of the revised build. The committed standalone HTML remains Preview 4. Next authorized verification should check actual new prop/collider alignment, unchanged terrain/form route and save IDs, new dialogue/labels, then build and inspect the revised artifact. Do not rerun unrelated suites merely to increase counts. No new runtime evidence was gathered during chat reconciliation.


## Current local preview 4, 2026-12-01

| Item | Evidence |
|---|---|
| Base | Verified local HEAD `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`, published Preview 3 supplied by Dot; same `codex/bon3d-expanded-world-20261201` branch |
| Baseline preserved first | `build/Bon3D-R-v0.2B-preview3-before-bell-gardens.html`, SHA256 `4BD2432EF74D5B4438DAAFDE3133379B4A9BAC3DC6F13435B11F38E6F2EDBB11`; [receipt](build/checkpoints/SHA256SUMS-preview4-baseline.txt) |
| Delivery identity | `v0.2B preview 4`, package `0.2.0-preview.4`; `build/Bon3D-R.html`, 1,221,890 bytes; SHA256 `A0219708C98D2FB234842FFCCD18EDB5E6EE386619B3DEF889DA1C36ACF852B3` |
| Build before polish | 54-module expansion build; [receipt](docs/qa/v02b-preview4-expansion-build-output.txt). Preserved early HTML is a pre-fix development milestone, not the delivery build. |
| Final build and typecheck | Passed: [55-module production/single build](docs/qa/v02b-preview4-delivery-build-output.txt), [typecheck](docs/qa/v02b-preview4-final-typecheck-output.txt) |
| New paths, activity and turnout | 5 current checks passed; [accepted output](docs/qa/v02b-preview4-additions-output.txt) |
| Existing terrain contract | 5 passed in the [initial expansion run](docs/qa/v02b-preview4-expansion-first-output.txt). That receipt also includes two subsequent corrected failures in new tests. Terrain source was unchanged afterward; no redundant rerun. |
| Current main route | All 8 completionist campaign checks passed; [output](docs/qa/v02b-preview4-campaign-output.txt). Fresh `tapes/hundred.json` recorded, hash `264E11B359EEE8CF549275499A0E35E7FACB40BBC6CFCADC9B60072A934EE734`, byte-identical to Preview 3's campaign tape. |
| Private entry | Vite started at `http://127.0.0.1:5178/`; packed entry `/build/Bon3D-R.html`. Startup observed, browser entry not accessed. |
| Recovery/publication | Final ZIP and checksums under `build/checkpoints/`; exact named staging paths and guarded candidate-only commands in `docs/DOT_GIT_HANDOFF.md`. No Git writes or public deployment by this session. |

### Actual expansion and scoped Coherence Pass

- The Common footprint grows from 1,502.5 to 3,770.5 square metres, a 150.9% increase. The added
  ridge route is 112.68 m in plan view, the meadow alternative 44.29 m, and the crosswalk 22.01 m.
  These are authored geometry/waypoint measurements, not play time or perceived size. See
  [world measurements](docs/qa/v02b-preview4-world-measurements.json).
- Both paths link the existing copper-bell ridge and Quiet Corner. Current simulation checks walk
  them from a town save in both torso and standing form, with no damage/death. Terrain rendering and
  collision still share one mesh, and the existing town seams, camera slope diagnostic and station
  gate boundary remain covered. The former eastern cliff assertions now use the expanded cliff.
- Bell Tender's Round requires recovered Legs, then alternates torso and standing stages. The
  route card explains the pruning arch, wind harp, seed beds, reward and free walking return.
  Tests read it, reject an early start, complete the round with ordinary inputs, reload the earned
  flag and use the unlocked return draft to Dead End. Completion uses existing health/favor/save
  events and the three-favor badge threshold. Markers show shape mismatch; HUD instructions now
  name the required shape even for grounded stages. Control bindings are unchanged.
- `cp_bell_gardens` is the only added checkpoint. Its post and new solid garden props use matching
  collision envelopes. A respawn fixture and camera probes at the keeper/lookout passed. Bell
  flowers, the mechanical keeper and wind harp instantiate as real procedural meshes without a
  renderer. Initial flower construction failed because cone arguments were reversed; this was
  fixed and exercised before the final build. The other initial failure was an incorrect test
  prompt name (`travel` versus existing `door`), not a failed return mechanism.
- The keeper is a local mechanical prop with a readable route card. No NPC conversation engine,
  authored-dialogue lane, experimental atlas, independent transit graph or external asset was added.
  Existing world activities, interiors, lore, saves and public campaign remain in place.

### Turnout evidence and limits

The previous independently oriented rail endpoints differ by 0.3783 m at the fork and 0.1353 m at
merge. Compact 0.45 m swept steel connectors join those roots. Their clipped plan-view union creates
one top surface instead of overlapping branch faces inside the connector. A large flat/fan deck was
rejected after probes showed missing support and up to 0.85 m grade mismatch; a broad swept deck
also mixed the lower express grade with the scenic grade. The final compact surfaces preserve the
existing rail graph, route grades, speeds, pickups, controls and save identities.

The accepted [mesh measurements](docs/qa/v02b-preview4-turnout-measurements.json) use actual Three
geometry, vertical wheel-path probes and closest-surface checks, without GPU rendering:

| Junction | Unsupported wheel samples | Maximum wheel-height difference | Maximum port-to-surface difference | Unique top triangles |
|---|---:|---:|---:|---:|
| Fork | 0 | 0.05163 m | 0.000000018 m | 779 |
| Merge | 0 | 0.02692 m | 0.000000027 m | 665 |

Float32 boundary probes allow 0.000005 m horizontal tolerance. No duplicate top triangles were found.
This addresses the root join; it does not establish perceived smoothness, broader rail crossings,
rendered z-fighting or hardware frame time. Earlier diagnostic receipts, including files with
`first`, `swept`, `diagnostic` and `final` in their historical names, contain prototype failures.
The accepted result is `v02b-preview4-additions-output.txt`; no failure is hidden or counted as a pass.

There are **18 distinct passing current checks**: 5 terrain, 4 gardens, 1 turnout and 8 campaign.
The four gardens checks were rerun after adding matching prop/post solids; the turnout diagnostic
was iterated only while geometry failures remained. Unchanged audio/input/interior/full-suite checks
were not repeated. The fresh main-route tape's identical checksum is additional progression evidence. A subsequent text-only correction removed a misleading color word from the route card to match the actual start marker. The delivery build was regenerated; gameplay code was unchanged.

Created/integrated: expanded terrain, paths, round, local encounter/art and turnout root connectors.
Built/available: private normal-entry single file and local server. Observed: ordinary-input simulation
paths/campaign, procedural meshes and camera/turnout geometry probes. Not observed: Pat's browser
entry, current WebGPU/WebGL2 play/replay, physical Fold7/Xbox, assistive technology, sound, latency,
FPS or feel. Owner acceptance remains pending. Public game unchanged.

Browser origin approval remains denied. No browser retry, alternate surface, CDP or origin probe
was used to bypass it. No other checkout, global hook, service, recorder, security setting or secret
was accessed or changed; Git worktree metadata only was listed. Dot owns candidate publication after
terminal completion. See [active checkpoint](docs/HANDOFF.md) and [Dot guide](docs/DOT_GIT_HANDOFF.md).
## Historical preview 3 evidence, 2026-12-01

| Item | Evidence |
|---|---|
| Source | Working changes over verified Preview 2 `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9` on `codex/bon3d-expanded-world-20261201` |
| Candidate provenance | Rail `c411f8a`, controls `b8ddac2`, audio `450c803`; exact read-only exported patch hashes in [input record](docs/qa/v02b-preview3-inputs.json). No cross-repository Git operation. |
| Identity | `v0.2B preview 3`, package `0.2.0-preview.3` |
| Standalone | `build/Bon3D-R.html`, 1,213,076 bytes; SHA256 `4BD2432EF74D5B4438DAAFDE3133379B4A9BAC3DC6F13435B11F38E6F2EDBB11` |
| Early build | Passed, 52 modules and two inlined assets; [production/single build](docs/qa/v02b-preview3-build-early-output.txt). Runtime source remained unchanged after this build. |
| Typecheck | Passed; [output](docs/qa/v02b-preview3-typecheck-output.txt) |
| Affected checks | 45 passed across rail placement, input, controls UI and audio mix; [output](docs/qa/v02b-preview3-affected-output.txt) |
| One existing full path | All 8 completionist campaign checks passed; [output](docs/qa/v02b-preview3-campaign-output.txt). Fresh `tapes/hundred.json` recorded and included in recovery. No additional critical-path rerun. |
| Entry point | Vite started with `npm run dev -- --port 5178 --strictPort`; `http://127.0.0.1:5178/` or `/build/Bon3D-R.html`. Startup is observed; no browser or HTTP probe was used. |
| Recovery | Exact Preview 2 HTML retained as `build/Bon3D-R-v0.2B-preview2.html`; Preview 3 source, docs, build and fresh tape in `build/checkpoints/v0.2B-preview3-recovery-20261201.zip`. Verify `SHA256SUMS-preview3.txt` beside it. |
| Publication | Dot owns candidate-only Git operations. This session did not commit, push, merge or deploy. |

### Scoped Coherence Pass

- Rail: the current game, both body forms and actual procedural rider meshes are exercised without
  a renderer. Tests cover boarding state, parked tub/wheel collision at both stations, supported
  arrivals and quick travel, interpolated transforms on both branches in both directions, mid-ride
  checkpoint recovery and new-game reset. Simulation and drawing share cart dimensions and pose.
  Existing board prompts, controls, authored pickup envelope and rail progression remain. Branch
  turnout mesh seams and actual camera/rendered appearance are not established by these checks.
- Controls: synthetic DOM/input checks cover any-device help, keyboard/controller focus, slider and
  switch semantics, held-key capture, cancellation, conflicting swaps and settings persistence.
  All existing default actions remain, including gameplay Tab lock. Opening/closing a menu clears
  presses. Controls changes use the existing menu stack; no travel/activity choices were replaced.
  The exported patch omitted styles for its live announcement; the integration adds visually hidden
  presentation, help/status text and table headings. Screen-reader, browser layout and physical
  device behavior still require real acceptance.
- Audio: mocked Web Audio clocks/nodes establish interrupted gain ramps, bounded rapid crossfades,
  scheduling-stall behavior, echo-through-mute routing, independent music/effects/speech controls,
  rail-clack cancellation, hidden/resumed races and permanent device-loss suspension. Existing
  compositions and cue priorities remain, including both interiors. Scene and fanfare trims are
  independent of the saved user volume. This does not establish audible quality or device latency.
- Campaign and state: one existing completionist path reaches the opened world gate with every
  pickup, all three friends, 40 fragments, 3 Funny Bones, 2 memorabilia and the cellar upgrade.
  Save/settings serializers, checkpoint IDs, favor flags, terrain/interior definitions and activity
  logic were not changed. Preview 2 terrain, furnishing and performance evidence is reused below;
  unchanged suites were not repeated. The fresh simulation tape was not replayed in-app.

Created and integrated: all three selected source areas. Built and available: the private standalone
and local server. Observed: source/mesh/DOM/audio-clock checks and simulation campaign. Not observed:
current WebGPU/WebGL2 rendering, Pat's browser entry, in-app replay, Fold7/Xbox, assistive technology,
listening, live performance or feel. Owner acceptance remains pending; public game unchanged.

Browser origin approval remains denied from predecessors. No browser retry, alternate browser,
CDP, native surface or local-origin probe was used to bypass it. Exact publication paths and next
executable actions are in [the active checkpoint](docs/HANDOFF.md) and [Dot guide](docs/DOT_GIT_HANDOFF.md).
## Historical preview 2 evidence, 2026-12-01

| Item | Evidence |
|---|---|
| Source | Working changes over Dot's `07f9a863bb56c8155aa5f7c257e669888c6e9634` on `codex/bon3d-expanded-world-20261201` |
| Identity | `v0.2B preview 2`, package `0.2.0-preview.2` |
| Standalone | `build/Bon3D-R.html`, 1,202,762 bytes; SHA256 `0B5D73265BDDB861CF6020B9051EED457EA340A4634C117E4964B716652E008F` |
| Typecheck and pack | Passed; [typecheck](docs/qa/v02b-preview2-typecheck-output.txt), [49-module production/single build](docs/qa/v02b-preview2-build-output.txt) |
| Performance | 2 differential checks passed; [output](docs/qa/v02b-preview2-performance-output.txt), [measurements](docs/qa/v02b-preview2-performance.json) |
| Terrain | 5 checks passed; [output](docs/qa/v02b-preview2-terrain-output.txt) |
| Interiors | 4 checks passed, including normal interaction with both guides before/after saved favors; [output](docs/qa/v02b-preview2-interiors-output.txt) |
| Campaign | 23 critical-route and 100% checks passed; [output](docs/qa/v02b-preview2-campaign-output.txt). Fresh route tapes were recorded in `tapes/`; not replayed in the browser. |
| Local entry | Vite started at `http://127.0.0.1:5178/`; packed file at `/build/Bon3D-R.html` |
| Publication | Dot owns Git publication. No new commit/push or public deployment is claimed by this session. |

This pass ran **34 affected and campaign checks**, not the full suite again. Prior preview-1 evidence
below remains for unchanged systems. The first three focused receipts show package preview 1 because
the build label was bumped afterward; the tested gameplay changes were not changed before the final
campaign/typecheck/build boundary. Activities and navigation UI modules were not edited.

### Selected integration and Coherence Pass

- Performance `509d943`: on the current box/cylinder, skirt and wall-dressing subset, ordered
  position/normal/UV/baked-color hashes match exactly. Storage including indices fell from
  8,210,268 to 3,661,006 bytes (55.4%). Stored vertices fell from 186,597 to 74,723; 104 meshes and
  186,597 triangle vertices stayed unchanged. This subset excludes the newly added terrain mesh and
  bespoke props. Its one-sample bake measurements, 986 ms versus 798 ms, do not establish live FPS.
- Particle pooling: the same 2,267 spawns over 360 updates used 447 records instead of 2,267 (80.3%
  fewer). Peak active instances stayed 445 and every instance transform/color hash matched. Existing
  capacities, overflow choice, transparency order, effects, audio, controls and save state remain.
- Terrain `e71fc67`: the exact indexed render triangles and normals match the closed collision mesh.
  Ground probes, two flush town seams, cliffs and underside were checked. Both torso and standing
  fixtures traverse both loops and the tucked return with ordinary inputs, no hurt or respawn,
  retain the town save, and cannot skip the station's locked northern boundary. The current camera
  retracts before an uphill surface without lens overlap in its focused diagnostic. Actual camera
  comfort and rendered landscape readability remain unobserved.
- Interiors `301ee02`: the original room geometry, exits, route markers, favor IDs and save schema
  remain. Tapster/The Lodger use existing interaction and dialogue; their hidden body colliders sit
  clear of approaches. Windows, trim, bottles and bedding use the existing static batch. Both rooms'
  previous ordinary-input routes and the new guide interactions passed. No new menu or activity
  framework was introduced.
- Existing campaign: the global collider dispatch and town openings justified one critical and
  completionist replay in simulation. All three friends, 40 fragments, 3 Funny Bones, 2 memorabilia,
  cellar upgrade and end gates still pass. Unchanged input/motor/Legacy Jank suites were not repeated.
- Atmosphere `30e0491`: inspected, not integrated. Its opt-in/comparison menus intersect current UI
  ownership. No disconnected or hidden setting was added. No new sound or lore is claimed for it.

Browser approval remained denied from preceding turns. No browser call or alternate control surface
was used. Current WebGPU/WebGL2 rendering, in-app replay, sound, Fold7/Xbox behavior, real-time
performance and owner acceptance remain unverified. A running server and built artifact are recorded
separately from observed play. Existing parked-cart/turnout limitations remain. The original public
game was not accessed or deployed. Recovery and exact Dot paths are in `docs/HANDOFF.md` and
`docs/DOT_GIT_HANDOFF.md`; independent candidates are in `docs/NATIVE_LANES.md`.

## Historical preview 1 evidence, 2026-12-01

| Item | Current evidence |
|---|---|
| Identity | `v0.2B preview 1`, dated 2026-12-01; package `0.2.0-preview.1` |
| Source | Working changes over `28221a29f24beb0fadc31a29c8286bee94a17c3d`, branch `codex/bon3d-expanded-world-20261201`; Git writes blocked, no new commit claimed |
| Standalone | `build/Bon3D-R.html`, 1,192,815 bytes; SHA256 `FACBEFB58F446B87CE926690851A225BF0877ED9BA18AD10968640BD5F0A7076` |
| Earlier A milestone | `build/Bon3D-R-v0.2A.html`; SHA256 `78AEC3ACCD293A694931E305D245FD723829BBAAE57F7CA5D991EEFBC8DE1318`; source snapshot in `build/checkpoints/` |
| Toolchain | Local Node 24.14.1, npm 11.11.0; existing pinned dependencies recovered locally |
| Type check | Passed: [output](docs/qa/v02b-typecheck-output.txt) |
| Production and single-file build | Passed, 46 modules; [output](docs/qa/v02b-build-output.txt) |
| Final integration | **14 test files, 139 tests passed**; [output](docs/qa/v02b-final-test-output.txt) |
| Replay preparation | Fresh `tapes/route.json` and `tapes/hundred.json` recorded during the final test run; not yet replayed in the app |
| Public deployment | Unchanged in this session; current remote deployment identity was not reverified |

The source is created and integrated, and a local artifact is built. The original campaign and new
optional routes are playable in scripted simulation. Current browser presentation and real-time
playability are not observed, owner acceptance is pending, and the preview is not deployed.

### Scoped Coherence Pass and evidence

- **Camera and geometry:** exact-baseline diagnostics reproduced four camera defects in seven
  cases: a near-plane corner overlap, station roof, tower wall and Lilith dialogue obstruction.
  All seven now pass with shared decorative obstruction bounds. Cart gauge/rider alignment and
  continuous rail slices are implemented; no current screenshots establish their appearance.
- **Checkpoints:** all thirteen old IDs remain; four new interior/commons posts are added. Grounded
  2.5 m activation checks floor height, line of travel and safe landing in both forms. Overlap sticks
  to the active post. Pests are excluded before their update on first arrival; death/load/rail
  recovery resets transient state and grants 1.5 s grace. Actual overlap was causeway/town, not the
  roughly 23 m Belfry pair. Station A moved to `(56.8,0.5,-0.9)`, Station B to `(17,14,-46.2)`,
  World's Edge to `(-71,8,0.6)`, and its nearby pest to `(-74,8,-0.8)`.
- **Old saves:** pre-latch World's Edge resumes safely at The Old Flame after Bat or Dead End before
  him. A locked Station A save also falls back to town. Valid gated posts retain their IDs. The Old
  Flame porch now has the correct zone and music request on Continue. A blocked guest-badge landing
  returns failure without moving the player or checkpoint.
- **Movement and attack:** current tests cover form-specific reversal/steering/braking, a moving
  jump/collapse landing roll, bounded target correction, obstruction and boss vulnerability. Input
  checks include simultaneous move/look/attack and pointer cancellation. HUD, trail, touch hit area
  and optional haptics are wired to the actual attack; their look and physical feedback are unobserved.
- **Legacy Jank:** migration defaults off, master and individual settings persist, reset preserves
  other settings, matching NPC lines are conditional, and simulation/save state stays unchanged.
- **New routes:** tests use declared town progression fixtures, then ordinary controls to enter and
  leave rooms, complete the stock count and shelf climb, circle the commons, climb/descend the ridge,
  and double-jump/glide/land on the isolated perch. Shortcuts lock and persist correctly. New tests
  also check death/Continue during activities, wrong form/floor/blocked stage paths, guest-badge
  restrictions, and repeated visits without duplicate level data. These fixtures do not claim a fresh
  human run from the title.
- **Rendering integration:** activity geometry is constructed once; a headless Three scene probe
  exercised eight doors and four routes across 180 updates without growing its 90-object marker
  tree. This checks scene state only, not GPU rendering. Interior fog/ambient treatment and existing
  music selection are integrated. No new soundtrack was composed or listened to.
- **Existing game:** full ordinary-input critical route and 100% route passed, preserving three
  friendships, 40 fragments, 3 Funny Bones, 2 memorabilia and the cellar upgrade. The crusher test
  driver now observes the withdrawing stroke and exits the hazard fully; its no-damage assertion and
  the game hazard were preserved. Lilith's double-wave challenge remains.

The first integrated B run had 137 passes and two legacy-save failures. Their reproductions and
corrections led to the final 139-pass run above. The earlier output is retained in
`docs/qa/v02b-test-output.txt`; the focused 13-pass checkpoint/state result is retained in
`docs/qa/v02b-checkpoint-output.txt`. No tests are attached to hooks.

### Unverified and remaining

Automatic browser approval rejected `http://127.0.0.1:5178/`, reporting declined origin permission.
No alternative browser/control path was used to bypass it. That prevented testing through Pat's
browser entry point, including the packed HTML. No current WebGPU or WebGL2 replay, screenshot,
touch-layout observation, real-time FPS, listening, Fold7 or physical Xbox test is claimed. Existing
public-game/mobile testimony and historical screenshots below do not establish this preview's quality.

The built preview can be served locally at `http://127.0.0.1:5178/build/Bon3D-R.html` using the dev
server. Direct `file://` loading and storage are untested. Phone preview delivery still needs an
authorized private serving route; no public deployment was made. Next acceptance work is the camera
repro views, original campaign on both renderers, the four activities, simultaneous physical touch,
cart boarding, audio and performance. Parked-cart walk-through and branch-turnout seams remain known
visual/collision polish concerns; no removal of their existing behavior is claimed.

## Historical QA below: earlier revisions only

Date: 1 December 2026. This report replaces the one for build `f9178a8` (still in git history at
commit `9367b39`; its screenshots are kept in [`docs/qa/screens/build-f9178a8/`](docs/qa/screens/build-f9178a8/)).

## Build under test

| What | Identity |
|---|---|
| Source | commit `0ce9da0` on `main` |
| Single file | `build/Bon3D-R.html`, 1,158,397 bytes, SHA-256 `d7885d34e5af7774d4b3a83d7bbecce31e813aecdb0e48134b583eeb0937782f` |
| Site bundle | `assets/index-viR3VVYX.js`, 1,143,133 bytes, SHA-256 `131f0eddba0b61bb6d0f8ae4f94d522816eccf4b54610b860a60e9c1ad568c54`; `assets/index-DDjZswqq.css`, SHA-256 `84ba6f6aba8acfd2f8ecefc6f8a5aba7c32880f7da23eedf131812a7bd6cb335` |
| Live site | https://pemunson90-cmd.github.io/Bon3D-R/ served exactly those two files when checked (hashes computed in the page from the downloaded bytes: "131f0eddba0b61bb6d0f8ae4f94d522816eccf4b54610b860a60e9c1ad568c54 1143133" and "84ba6f6aba8acfd2f8ecefc6f8a5aba7c32880f7da23eedf131812a7bd6cb335 14063") |

**Addendum, later the same day (one change after everything below was gathered).** Pat asked for the
cornered camera to follow the industry standard. The next commit after `0ce9da0` makes the level
camera the default (it keeps its angle, comes closer, and the hero is hidden within 1.15 m) and turns
the overhead camera described in this report into an Options switch, off by default (DECISIONS X50).
For that commit: `npm test` gave "Test Files  7 passed (7) / Tests  104 passed (104)" (the extra test
is the level style in `tests/camera.test.ts`); the single file was rebuilt, 1,158,541 bytes, SHA-256
`d0af404459bcdf81c8a7530d02c4fb4ea34a25b6bfc76c611e348337f2e33ff8`; the site bundle became
`assets/index-BeEHLwT1.js`, SHA-256 `6864682a607af7511101cf8ec6cff26365ad6905a273b52aac1e6c24afa11c8f`.
**The in-app replays, screenshots and browser measurements below were not repeated on it.** They
describe `0ce9da0`, where the overhead camera was always on; screens `30` and `31` now show the
optional style.

Machine: Windows (NT 10.0), Chromium inside the Claude desktop app, WebGPU adapter reported as
"nvidia turing". One machine only.

## Four kinds of evidence

They are not worth the same, so they are kept apart.

- **Automated**: headless tests that step the real simulation (and, new, the real input layer and the
  real camera rig). Raw output: [`docs/qa/test-output.txt`](docs/qa/test-output.txt).
- **In-app replay**: a recorded playthrough fed step for step through the real app in a browser, so the
  event handlers, HUD, menus, world effects and renderer run for a whole game, with the game state
  compared against the headless run every 300 steps.
- **Browser check**: something looked at or measured in the running build. Screenshots are in
  [`docs/qa/screens/`](docs/qa/screens/).
- **Not tested**: said plainly, next.

## What could not be tested, and why it matters

1. **Nobody has played this in real time.** The browser available to the build session is a hidden
   background tab whose frame loop fires a few times a second. Everything in the browser was done by
   stepping the simulation and drawing frames on demand with a simulated clock. So **movement feel,
   camera comfort, difficulty, pacing and frame rate are unverified.** The new drawing of bosses, pests
   and the cart between simulation steps has been checked for correctness, not for how smooth it looks.
2. **Nothing was listened to.** Replays were run with sound deliberately left off (a replay runs many
   times faster than real time and would play that aloud). The music the game asked for during the
   replays was recorded as a list of track names; that is not the same as hearing it.
3. **No Galaxy Z Fold7, no physical touch screen, no physical Xbox controller, no Android browser.**
   Touch was exercised with a synthetic pointer event and emulated screen sizes; the controller with a
   fake pad object in `tests/input.test.ts`. That proves code paths, not hardware.
4. **Opening the single-file build straight from disk (`file://`) was not tested.** It was tested served
   from `http://127.0.0.1:4174`.
5. **Not exercised on any real device:** fullscreen, orientation lock, mouse capture, and what happens
   when the graphics device is lost (the handler exists; it was never triggered).

## Automated tests

`npm test` at `0ce9da0`: **"Test Files 7 passed (7) / Tests 103 passed (103)"**. Type check:
"tsc exit code: 0" ([`docs/qa/typecheck-output.txt`](docs/qa/typecheck-output.txt)). Build:
"✓ built in 330ms" ([`docs/qa/build-output.txt`](docs/qa/build-output.txt)).

| File | Tests | What it covers |
|---|---:|---|
| `tests/route.test.ts` | 15 | **Fresh run + resumed run.** A scripted player finishes the opening act with ordinary inputs only. It never sets flags or teleports. After Nose Fur Alpha 2 the game is rebuilt from the save and carries on from the checkpoint. |
| `tests/hundred.test.ts` | 8 | **Completionist run.** Every pickup, optional puzzle and revisit. |
| `tests/systems.test.ts` | 41 | Movement maths, acquisition, prerequisites, saving, encounters, rail, world rules. |
| `tests/regress.test.ts` | 24 | One test per game-logic bug from the sweep below. Each failed before its fix. |
| `tests/input.test.ts` | 9 | The real input layer against a minimal fake page: lost presses, controller unplugging, what the touch layout offers. |
| `tests/camera.test.ts` | 3 | The real camera rig against the real level: hero pressed against a wall and at the edge of a boss arena. |
| `tests/smoke.test.ts` | 3 | Boot, basic rolling, content counts. |

Tests that set state directly instead of playing to it say so in their names or comments.

Lines printed by the two playthroughs (`docs/qa/test-output.txt`):

- "[route] Francis fight: 16.7s sim time, hits taken 0, deaths 0"
- "[route] Nose Fur Alpha 2 fight: 27.8s sim time, hits taken 1, deaths 0"
- "[route] Lilith fight: 25.1s sim time, hits taken 2, deaths 0"
- "[route] complete: sim play time 2.9 min, fragments 11/40, funny 1/3, total hits taken 2, deaths 0 (since reload)"
- "[100%] fragments 40/40, funny 3/3, mementos 2/2, max health 5, sim time 5.9 min, deaths 0, hits taken 6"

These are a script that never reads, explores or hesitates. They say the game can be finished; they
say nothing about how long or how hard it is for a person.

## In-app replays

`npm run tape` records the two playthroughs above; `tests/replay-browser.ts` replays them inside the
app. A replay stops and reports if anything throws, if `console.error` is called, or if the app's
state differs from the headless run at any of the checks. The route tape contains a "close the tab and
come back" point: the page really is reloaded there and the game continues from its save.

| Build | Renderer | Tape | Result reported by the page |
|---|---|---|---|
| Dev server, source as committed in `0ce9da0` | WebGPU | route, with the page reload | "steps":11864,"at":"play/hollow","hit":false,"div":null,"errs":0,"need":false,"done":true and "backend":"WebGPU","of":11864,"errors":[],"complete":true |
| Dev server, same source | WebGL2 (`?gl=1`) | 100% | "backend":"WebGL2 (fallback)","steps":22344,"of":22344,"done":true,"need":false,"div":null,"errs":[] |
| **Single file** `d7885d34…` at `http://127.0.0.1:4174` | WebGPU | route, with the page reload | "backend":"WebGPU","steps":11864,"of":11864,"done":true,"div":null,"errs":[],"complete":true |
| **Single file**, same | WebGL2 (`?gl=1`) | route, with the page reload | "backend":"WebGL2 (fallback)","steps":11864,"of":11864,"done":true,"div":null,"errs":[],"complete":true |

For the single-file runs the page first hashed the file it had been served:
"served":"d7885d34e5af7774d4b3a83d7bbecce31e813aecdb0e48134b583eeb0937782f","bytes":1158397. The replay
driver and the tape are not part of the single file, so they were loaded into that page from the dev
server; the game code that ran was the single file's own.

Earlier in the same session, one commit back (`17767d4`, before the camera fix), the 100% tape also
ran clean on WebGPU: "backend":"WebGPU","steps":22344,"of":22344,"done":true,"need":false,"div":null,"errs":[].

Music the game asked for across a route replay: "arena","boss_bat","boss_francis","boss_lilith",
"hollow","rail","reunion","town","works".

What a replay does **not** prove: anything about real time. It runs faster than real time with a
simulated clock, drives the simulation with recorded inputs rather than keys, and nothing is heard.

## Browser checks

| Check | Result | Evidence |
|---|---|---|
| WebGPU really in use | Console: "[Bon3D/R] renderer backend: WebGPU \| adapter: nvidia turing \| three r187" | `01-title-webgpu.jpg` |
| WebGL2 fallback (`?gl=1`) | Console: "[Bon3D/R] renderer backend: WebGL2 (fallback) \| adapter: unknown \| three r187 \| WebGL2 was forced by the ?gl=1 option." | `28-webgl2-nose-fur-alpha-2-open.jpg`, `32-single-file-webgl2-after-route.jpg` |
| Live site | HTTPS, "backend":"WebGPU","secureContext":true; bundle hashes as in the table at the top; a new game was started and drawn | `33-live-site-arena.jpg` |
| No outside requests | Live site: "offOrigin":[] and the only resources were "/Bon3D-R/assets/index-viR3VVYX.js" and "/Bon3D-R/assets/index-DDjZswqq.css". Single file: "offOrigin":[],"sameOrigin":[] | — |
| No imported asset files | `git ls-files` filtered for image, model, audio and font extensions outside `docs/qa/screens/` printed "0" | — |
| The game from start to finish | Title, first bone card, Francis, the town, the rail fork, the works, Nose Fur Alpha 2 open to a hit and as a friend, the Bone Wing card, gliding, Lilith's sweep warning, the ending line, both results screens | `01` to `15` |
| Menus | Pause, Bones & Memories, Options, Controls opened and read correctly | `16` to `19` |
| Touch layouts (emulated sizes) | 896×414, 414×896 and 728×656: every button on screen, none over the HUD; the rev button reads BRAKE while standing | `20`, `22`, `23` |
| Touch, upright phone | The talk prompt lay across the TALK button; now above the buttons. Measured after: prompt box top/bottom 570/600 px, TALK button 720/790 px | `21-…-before-fix.jpg`, `22-…-after-fix.jpg` |
| Camera when cornered | Before: hero hidden, camera 1.63 m away at head height (`29`). After: seen from above with the ground ahead in view (`30`, `31`). Measured in the app in Lilith's arena mid-fight, 8 distances from the centre out to the balustrade × 2 starting pitches: the smallest camera-to-hero distance was "hide=2.55" (the hero is hidden below 1.15); walking out to the edge and back, 222 frames: "framesHidden":0,"maxStepPerFrame":0.1 | `29` to `31`, `tests/camera.test.ts` |
| Level fixes from the sweep | Tall walls beside the heart gate, Lilith's hair from behind, side walls on the tower ramp, the cellar roof | `24` to `27` |
| Render load on the live site | One frame from each of seven fixed viewpoints: "arena":"149 draws, 62977 tris","town":"77 draws, 38045 tris","yard":"48 draws, 29005 tris","works":"62 draws, 31057 tris","belfry":"48 draws, 26841 tris","hollow":"78 draws, 26256 tris","overview":"357 draws, 112002 tris" (the last is the whole world from far above, which play never shows) | — |
| Lighting bake at load | "bakeMs":817 and "bakeMs":1155 on two loads of the live site ("verts":199410,"lights":48) | — |

Draw and triangle counts are not a frame rate. No frame rate was measured.

Which screenshots came from which code: `01`, `14`, `16` to `21` and `23` were taken at `cc5cdf0`
(nothing they show changed afterwards); `15`, `22`, `24` to `29` at `17767d4`; `02` to `13`, `30` and
`31` with the source exactly as committed in `0ce9da0`; `32` from the single file; `33` from the live
site. `08`, `24` to `28` use a fixed camera placed for the shot, not the game's own.

Not measured for this build: sound output level (the old figure was for `f9178a8` and is not carried
over).

## Bug sweep

Asked for by Pat after the visual overhaul. Findings came from four directions. Every one that was
acted on was first reproduced by a test or confirmed in the source.

### Found by replaying the game inside the app and looking at it

| Problem | Fix | Proof |
|---|---|---|
| With a wall or a shut fight gate right behind the hero, the camera sat inside their ribcage. A first fix (swing up, stay inside the arena ring, hide the hero as a last resort) still left the hero **hidden for as long as they leaned on a wall or the arena edge**. | The boom pivots a little in front of the hero when the room runs out, so it can stand upright; from above it aims ahead of the hero; its length is found smoothly instead of in quarter-metre steps. | `tests/camera.test.ts`: on the old code "expected 1.0145930659779516 to be greater than 1.15" and "expected 0.9478726960891647 to be greater than 1.15"; passes now. Screens `29` to `31`. |
| A second session on the same page did not play like a first: the random sequence and the hazard clock carried on from the last one. | Every session start resets them with everything else. | `regress`: "a second New Game on the same Game object plays out exactly like the first (pests included)". |
| The camera did not turn to whoever was speaking. | It does. | `03`, `10`, `13`. |
| The title screen took its fog and tint from the saved game's zone. | Always the arena's own. | `01`. |
| Zone titles, toasts, the phone tip and the sound notice sat on top of each other or of menus in several combinations; the log opened scrolled to its end. | Positions and rules sorted out; only system messages show over a menu. | `01`, `03`, `17`, `20`. |
| Option sliders stored values like 0.7000000000000001. | Rounded. | — |
| The folded Bone Wing was nearly invisible; the card did not show it. | Redrawn; the card shows it spread. | `09`. |
| The new tall walls and roofs let the camera sit behind them; the bone-card shot could have the bone's own pedestal in front of the hero. | Solid to the camera; the card shot checks its real line of sight. | `02`, `09`. |
| The single-file packer's guard against a literal closing script tag replaced it with itself. | Fixed. | Single file replays above. |
| Upright phone: the talk prompt covered the TALK button. | Moved above the buttons. | `21`, `22`. |

### Found by an outside review (GPT, of commit `64de332`)

| # | Problem | Fix | Proof |
|---|---|---|---|
| 1 | Die, quit to the title before respawning, then Continue or New Game: the hero was frozen for good. | Session start clears all mid-play state. | `regress`: "dying, quitting to the title inside the death timer, then Continue: the hero can move", and the same for New Game. |
| 2 | Re-centre camera was thrown away on any frame that stepped the simulation. | The simulation no longer consumes it. | `input`: "a re-centre press is still there for the camera after the simulation has taken its input". |
| 3 | Unplugging a controller left its buttons held. | Let go on disconnect and when the pad simply vanishes; keyboard holds survive. | `input`: three "controller" tests. |
| 4 | Starting with a controller only: no sound and no notice saying why. | The notice shows whenever sound has not started; a controller press tries to start it. | `input`: "a controller button press is offered as a gesture (to start sound) once per press"; notice visible in `01` to `13`. |
| 5 | No brake on touch while standing. | The button stays, labelled BRAKE. | `input`: "the button brakes from the start, revs once the torso can, and stays as a brake when standing"; `20`. |
| 6 | The QA report described an older build. | This report. | — |
| notes | README said "what you see is what you bump into" (scenery has no collision); the frame-rate display used a clamped clock. | README reworded; display uses the real frame time. | — |

### Found by three internal reviews run in parallel (game logic, rendering, menus and input)

| Area | Problems | Proof |
|---|---|---|
| Game logic | A boss's body pushed the hero with no collision test (Lilith's dash could carry them through the balustrade). Leaving an arena mid-fight left the fight "on" for good. Three gates could be got round: the heart gate, the tower gate (two ways) and the cellar turnstile (two ways, one of them Heart On pulling the prize through the bars). The act could be ended without opening the gates. A second shockwave from a boss that had been reset. A hit on the frame of the winning blow respawned the hero after the victory scene. The results screen opened during a ride dropped the rider. Pests walked through walls and off edges. A loaded game could start inside a pest's bite. A play time that was not a number passed save validation. | `tests/regress.test.ts`, 24 tests (see `docs/qa/test-output.txt`); screens `24`, `26`, `27`. |
| Menus and input | Skipping dialogue with the pause control opened the pause menu a frame later. On touch: scrolling Options changed whatever row the finger landed on; a tap on bare canvas flipped the game to keyboard prompts and hid the touch controls; fullscreen was asked for before the touch counted as a gesture. A stick held while a menu opened walked through it. Toasts were invisible on the title screen and behind menus. The log could not be scrolled by keys or pad. The click that captures the mouse also poked. Ctrl was a shape key (Ctrl+W closes the tab). | Confirmed in the source and fixed there; the lost-press and controller cases are in `tests/input.test.ts`. The rest have no automated test. |
| Rendering | Lilith's sweep warning was drawn behind her. Her back hair vanished from behind. Bosses, pests, the cart and shadows moved at 60 Hz on faster displays while the hero was smooth. Landed, Nose Fur Alpha 2 sank into the deck. The fork signs stood on a post on the track. Steam puffed per frame instead of per second. Blob shadows ignored slopes. Rock skirts cut island corners. | `06`, `08`, `12`, `25`. Smoothness itself is not verified (see the top). |

### Looked at and left alone

- Pushed blocks are not put back when the hero respawns. Deliberate: progress on a puzzle is kept.
- The mist layer's draw order, and how much memory the lighting bake holds on to after load, were
  questioned by a reviewer. Neither was measured. No visible fault was found in the screenshots.

## Acceptance checklist (PDD §9.2)

**Pass (automated)** = proven by a test. **Pass (replay)** = held through the in-app replays.
**Pass (browser)** = seen in the build. **Partial** = some is proven, the rest is listed.
**Needs Pat** = cannot be judged without playing.

| ID | Status | Basis |
|---|---|---|
| A01 | Pass (browser) | Title menu and new game; every menu row acts on a click, which is also what a tap produces. |
| A02 | Pass (automated + replay) | `route`: torso with exactly pelvis and ribcage at the start; no skull in the bone table. |
| A03 | **Partial** | Movement, jump, buffer, coyote, brake and fall-recovery tests pass; camera collision and the cornered cases are tested. **Responsiveness at the target frame rate and camera comfort: needs Pat.** No exhaustive search for out-of-bounds routes beyond the gates in the sweep. |
| A04 | Pass (automated) | First bone restores Rev Roll; survives save and reload. |
| A05 | Pass (automated + replay) | Francis beaten as a bare torso; losing returns to the checkpoint with the fight reset; victory gives the rail and a friendly Francis. |
| A06 | Pass (automated + replay) | Both branches ridden; the scenic one is longer with barriers and a Funny Bone; return trip, quick travel and cart failure tested. |
| A07 | Pass (automated + replay) | Nose Fur Alpha 2 beaten before the wing exists; the wing gives one extra jump and a capped glide. |
| A08 | Pass (automated + replay) | Terraces need the extra jump and glides; earlier places become reachable; a lever opens a way back. |
| A09 | Pass (automated) for winnable, nobody dies, state persists. **Characterisation: needs Pat.** | Dialogue is in `src/data/defs.ts`. |
| A10 | Pass (automated + replay) | Reload after Francis, after Nose Fur Alpha 2 (a real page reload in the replay) and after completion; damaged and half-written saves handled; a second session on one page is identical to a first. |
| A11 | Pass (automated + replay) | Continue exploring works; all three friends can be talked to; results match (40/40, 3/3, 2/2 in `15-completion-100-percent.jpg`). |
| A12 | Pass (automated) | Vault and pen puzzles change real state; the pen has two tested solutions. |
| A13 | **Partial** | Every zone and character looked at; text readable; sound controls present. **Sound not heard. Cohesion and charm: needs Pat.** |
| A14 | **Partial** | Keyboard, touch and controller paths covered by `tests/input.test.ts` and synthetic events in the build. **No physical touch screen or controller.** |
| A15 | Pass (automated) | Death, fall and cart failure recover; quitting to the title in the middle of dying and coming back works; skipping the victory dialogue still grants the reward. |
| A16 | Pass (automated + replay) | Fresh and resumed runs; limits are in this report. |
| A17 | Pass | Source, `build/Bon3D-R.html`, README, DESIGN_BASELINE, DECISIONS, LICENSES, this report. |
| A18 | Pass (automated + replay) | Shape changes swap real abilities; the pipe needs the torso and the step needs legs. |
| A19 | **Partial** | Code-only content and zero outside requests confirmed. A notice shows whenever sound has not started. **Starting sound from a real tap or a real controller press was not tested**; some browsers do not count a controller press, which is what the notice is for. |
| A20 | Pass (automated + replay) | Heart On trips the heart locks and drags the caged block onto the button; the act ends only at the marker beyond the gate it opens, and only if the gates were really opened. |
| A21 | **Partial, needs Pat** | Landmark spire, townsfolk with jobs, two revisits, zone music and optional finds exist. Whether the place is memorable is his call. |
| A22 | Pass on this PC; **Fold7 not tested** | WebGPU on localhost and on the HTTPS site; the fallback replays the whole route. |
| A23 | Pass (automated + browser) | Spawn is at The Big Finish; nothing requires knowing earlier games. |
| A24 | Pass (automated) | Two Funny Bones open the cellar for a fifth rib; the two ways round its gate found in the sweep (over the top with the wing, Heart On through the bars) are closed. |

## Known limitations

- Feel, difficulty, frame rate and sound quality are unverified (see the top of this report).
- Boss fights are tuned by a script. A person may find them short or easy, or the opposite.
- Backed right against a wall or the edge of a boss arena, with the camera pointing away from it, the
  hero is hidden (at once, not with a fade) and the view is from just behind their head until they
  step away. That is the default since the addendum at the top. With "Overhead camera when cornered"
  switched on, the camera looks down from above instead and the boss can be off the top of the screen.
  Which feels right needs play.
- Only keyboard keys can be rebound; controller and touch layouts are fixed.
- A controller alone may not be able to start the sound until one tap, click or key press.
- No boss rematches, no damage-knocks-pieces-off, no Windows executable (all optional or open in the PDD).
- Signposts and decorative scenery (foliage, arches, trim) have no collision.
- Progress is stored per browser and per address: the phone, the PC and `127.0.0.1` each keep their own save.
- On a very slow device the simulation slows down rather than skipping time (at most five steps per frame).

## Local campaign wave | 2 December 2026

The [campaign checkpoint](docs/checkpoints/campaign-wave-20261202.md) records the exact packed-file checks, old-save journey through two visits, rendered dismount and hardware gaps. [Campaign review](docs/CAMPAIGN_REVIEW.md) describes how to repeat the player-facing checks.

## Independent integrated feature pass, 2 December 2026

Source/artifact commit 1c487c50f429f349e5ce0ce47088028308575e5e. Typecheck and 61-module standalone build passed. One scoped offline browser pass covered both forest/bank orders on WebGPU/WebGL2, touch/simulated-pad air steering, compact touch wayfinding, Francis and Continue. All principal scenarios reported no page exceptions or HTTP requests. A frozen arrival screenshot was diagnosed as an invulnerability-blink harness artifact, not a gameplay camera defect. [Receipts, limits and verdict](docs/checkpoints/feature-review-20261202.md). No new full campaign replay, physical device or listening acceptance.
