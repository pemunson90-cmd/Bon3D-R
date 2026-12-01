# Current QA: expanded onboarding lab v0.3

2026-12-01. Same isolated branch and base: `codex/bon3d-onboarding-lab-20261201`, `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`. Only `prototypes/onboarding-lab/` changed. The v0.2 artifact and source were checkpointed before edits and remain immutable under `checkpoints/m4-pre-expansion-v02-20261201/`.

## Actual verification in this follow-up

| Command or inspection | Result and scope |
|---|---|
| `node prototypes/onboarding-lab/scripts/build.mjs` | Expanded build and single-file pack passed. Final build: 19 modules, 885526 bytes, SHA256 `aadd521331b8081237dba20d9eafd6bc76253fad1a9f555947a32cce9b589009`. The earlier 18-module milestone is retained at m5. Node type-stripper and intentional single-chunk size advisories remain. |
| `node prototypes/onboarding-lab/scripts/verify-expanded-routes.mjs` | Three new scenarios passed: fresh outer loop including both advanced practices and Express; fresh inner approach with Scenic and first reverse passage; isolated partial-entry/detour rejection. See `evidence/expanded-results.json` and `expanded-traces.json`. Later changes were map/sign/view changes, with route simulation unchanged. |
| `node prototypes/onboarding-lab/scripts/verify.mjs` | All nine original route checks passed on the expanded simulation. This preserves the compact route, both rail branches, hop outcomes, recovery, original low cut and bypass, and Rev Roll rejection. |
| Input adapter evidence | Reused the three previously passing Node input-dispatch checks. `controls.mjs` was unchanged; this follow-up did not rerun `verify-controls.mjs`. |
| Archive and artifact integrity | Immutable v0.2 artifact SHA matched before edits. Named expansion checkpoints, final source hashes, single-file asset audit, and exact staging manifest are retained locally. No Git metadata write was retried after the previous permission denial. |

This follow-up ran **12 simulation scenarios**, comprising three new and nine preserved-route checks. No full game suite, root application build, browser, device, screenshot, or listening test was run. No automatic test hooks were added.

## Both traced player paths

| Path | Actions exercised | Synthetic loop closure |
|---|---|---|
| Outer | Original movement rings and brake, released Rev boost, five advanced diamond markers and brake, outer Poke gate, shared leg stand, high jump, continuous west-to-east low cut, reassembly and high target Poke, signed overlook skirt, Express outbound and return, return latch, home brake | 103.42 s; Rev best 9.80 s; Body Relay best 6.73 s |
| Inner with no coaching | Original movement rings and brake, separate inner Poke gate, shared legs and high jump, upright north bypass, Scenic with 3/3 hops, return to the low cut's east mouth, first continuous east-to-west passage, return latch, home brake | 99.85 s; advanced practice skipped |

Both traces start fresh, use ordinary action inputs, perform no teleports or progression writes, open no sign dialogue, use no recovery, and assert single completion events. The negative passage test alone uses an explicitly labeled positioned fixture. Efficient waypoint steering does not establish that a new player will discover these routes from signs, or that the first visit lasts ten human minutes. The outer trace uses the signed skirt around the overlook rather than asserting the optional overlook bounce route.

## Changed Coherence Pass

- The old route remains physically accessible. The south extension opens through two gaps in the old boundary and contains different outer and inner approaches, a shared body-swap lesson, a tall bypass and a real return cut. Gate removal changes collision and geometry together.
- Passage credit now follows continuous occupancy from one mouth to the other, in either direction. Leaving through the entry and taking the bypass does not count. First reverse passage is explicitly tested.
- Rev and Body Relay use the copied motor, existing jumps/swaps and Poke. Active stages, visible pads/targets, world scoreboards, best times and optional sound cues agree with completion state. Recovery clears unfinished attempts but keeps completed records.
- Round, triangular and solid-square floor marks, numbered opening rings, clearance lintels, brake inscriptions, rail branch placards and hop approach stripes are implemented. Start/return activation pads coincide with interaction ranges. Return and home signs show missing actions, including the low cut for players who took the tall way first.
- World text redraws only when its value changes; breadcrumbs use three instanced batches. The HUD avoids repeatedly rebuilding unchanged progress/control markup. These are source-level allocation/draw-call choices, not measured frame-rate or latency improvements.
- The inspectable map is generated from lab colliders and trail data. The exported SVG is a plan diagram only. It is not an alternate browser-rendering observation.
- Five-action completion remains intact. First-visit closure adds a transit return and home brake. The direct original route, optional advanced practice, and both physical approaches stay open afterward.

## Current limitations and next acceptance

Created and integrated within the lab: longer physical loop, two complete approaches, advanced practice, environmental assets, current-state map, return latch and home closure. Built and synthetically traversed: yes. Owner accepted or deployed: no.

Rendering, visual density/readability, map layout, audio, Fold7 touch, physical controller input, real latency, comfort, human wayfinding and ten-minute pacing remain unobserved. Browser permission remains denied and was not bypassed. The next meaningful observation is an authorized human run of both paths, including a first-time no-coaching run. No campaign or canon promotion is implied.

---

## Historical v0.2 evidence, preserved

# Onboarding lab QA

Build identity: `Onboarding Lab 0.2 | 2026-12-01`. Branch `codex/bon3d-onboarding-lab-20261201`, source base `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`. This identity belongs only to the prototype.

## Evidence

- Local Vite production build and single-file packing passed: 16 modules. [build.json](evidence/build.json) records exact artifact bytes and SHA256. Warnings were Node's experimental type stripper and Vite's advisory about a large single chunk; the single chunk is intentional for the offline file.
- Nine focused simulation checks passed. [interaction-results.json](evidence/interaction-results.json) contains the results and [route-trace.json](evidence/route-trace.json) records positions, forms, milestones, and events. The main route starts from a fresh Lab, uses ordinary fixed-step action inputs, and never teleports or writes progression flags. It covers the movement circuit and explicit braking, Poke removing brambles, borrowing legs, jumping onto the high shelf, swapping, cramped assembly rejection, the low cut, Express and Scenic choices, both return trips, missed and successful scenic hops, recovery, and reverse shortcut reuse.
- The separate upright bypass and Rev Roll rejection checks use explicitly labeled positioned fixtures. They do not establish fresh-run completion by themselves.
- Three Node input-dispatch checks passed: keyboard edges plus held movement/jump, simultaneous touch pointers and cancellation/blur, and gamepad title/pause/resume transitions with neutral input before resuming. [input-results.json](evidence/input-results.json). These use event stubs, not a real DOM or physical device.
- A focused negative shelf probe repeatedly jumped a torso from x31, z6 using ordinary inputs after positioning the fixture. Its maximum foot height was 0.7688888888888894 m, x stopped at 32, and it received no shelf credit. The positive route reaches the 1.3 m shelf with legs.

Tests are explicit commands only. No hooks, full game suite, root build, service, browser automation, network request, or paid tool was run. Prior game evidence is provenance, not acceptance evidence for this lab.

## Scoped Coherence Pass

| Layer | Inspection and evidence |
|---|---|
| Intent and simulation | Five tasks are completed through actions. Prompts are UI-only. Practice unlocks are isolated from campaign progression. Copied motor/collision/aim/rail source matches the recorded base. |
| Geometry and state | Level boxes generate the visible collision surfaces. Bramble foliage occupies the barrier's bounds and vanishes with its collider. Borrowed legs disappear from the stand and attach to the character. A parked cart has collision; boarding removes that collider, and arrival moves it to the destination. Rails use the same sampled graph as the cart. |
| Input | Keyboard, touch, and standard gamepad mappings converge on the same action inputs. Edges are separate from held inputs. Menus poll gamepads while simulation is paused. Pointer cancellation and blur clear motion; neutral input is required on controller resume. Dispatch checks pass. |
| Camera and animation | Four camera views transform ground movement consistently. Current camera occluders fade while keeping collision and a visible silhouette. Body rolling, leg attachment, forward sword pose, cart hops, and parked/riding poses are implemented. Rendering and camera comfort are unobserved. |
| HUD and feedback | Current form, Poke readiness, contextual action, rail branch commitment, hop results, and physical state changes are represented. Coaching follows nearby obstacles if a player skips early practice. No-prompt mode suppresses automatic coaching and text popups. Explicit route-board inspection remains available. |
| Sound | Optional procedural event tones, off initially, unlocked by a gesture. All required cues also have visual state. Listening and browser audio policy behavior are unobserved. |
| Saves and replay | No storage API or game save module is used. Progress lives in the Lab instance. Reset position retains completed lessons; fresh run clears progress; closing discards the session. Source-level synthetic routes are repeatable; no in-browser recording/replay system is claimed. |
| Player outcome | The script reaches Belfry and returns using either branch. The low cut and north bypass are usable. Optional repeated loops and three clean scenic hops have stateful outcomes. Human clarity and pacing remain pending. |

## Acceptance boundaries

Created: source, offline artifact, route board, controls, feedback, and local documentation.

Integrated: within `prototypes/onboarding-lab/` only. Not integrated into the game.

Playable: standalone game code built, with complete route exercised synthetically. Opening the HTML in a real browser has not been observed in this run.

Observed: build output, source inspections, Node simulation and event-dispatch results. No screenshots or videos were produced. Script timing is an efficient waypoint replay and must not be reported as a human first-ten-minutes measurement.

Not observed: WebGPU/WebGL2 initialization/rendering, viewport layout, text readability, physical touch/controller behavior, sound, frame rate, comfort, screen-reader behavior, actual first-time comprehension, or ten-minute pacing. The 3D canvas is not a nonvisual gameplay alternative. Browser permission was denied in related runs; no browser or alternate rendering/control surface was used here.

Owner accepted: no. Deployed: no. Published/pushed: no.

Next manual acceptance, only after browser permission is restored: open the standalone, run each prompt mode, use both forms through the low cut, ride both rail branches, inspect touch layout on Fold7, and try Xbox plus sound. Do not infer acceptance from the synthetic route.
