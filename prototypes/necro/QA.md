# Necropolis expansion evidence, 0.2.0

Current build: `necro-0.2.0-quays`, 2026-12-01 22:26:15 UTC. `playable/Necropolis.html` is 1,227,288 bytes; SHA256 `a46f9d618d4ceac284e14f3aab0e20e3c567d731f9df471a255ae86652762d88`.

## Scope assessment and resulting expansion

The first candidate had several height layers but concentrated most activity around one postal errand. The authorized extension adds a residential canalward with its own people and optional favor, rather than merely extending the old delivery distance. The original street/roof/canal/interior route remains playable and unchanged in its rewards.

Shared city surface footprint increases from 9,620 to 13,722 square metres, counting overlap once, a 42.6% increase. North-south bounds increase from 102 to 183 metres. Authored surfaces increase from 50 to 84, solids from 28 to 47, interaction points from 22 to 34, district IDs from 8 to 11, and stations from three to four. These are source geometry measurements, not claims about human playtime or visual density.

The new ward includes an upper pedestrian bridge, eight-metre residential roof loop with a separate southern descent, clinic terrace, optional ten-metre token deck, dry culvert under the old railway, lower ferry landing, canal return ramp, repairable shortcut and fourth rail stop. Four Quay residents and three existing residents react to the chosen delivery and repair. Distinct scenery includes a pressure cistern, laundry lines, clinic furnishings, a moored ferry, low tunnel lanterns and water-tower structure. The surrounding skyline now lies beyond the larger ward.

## Exactly executed integration checks

`node prototypes/necro/verify.mjs` passed on 2026-12-01 at 22:25:49 UTC using local Node v24.14.1. It explicitly ran only these four scripts. Exact raw results and final runtime source hashes are in [latest-verification.json](evidence/latest-verification.json) and `evidence/check-2026-12-01T22-25-49-768Z/`.

| Check | Observed result |
|---|---|
| `evidence/interaction-probe.mjs` | Original fresh postal route passed in 5,797 fixed ticks, zero recoveries, original permit/lift and safe Financial arrival. Original transit, form clearance, old save, recovery and keepsake checks also passed. The Quay favor remained untouched. |
| `evidence/quays-probe.mjs` | Fresh direct route passed in 5,629 ticks, including optional token, whole upper loop, valve, shortcut, return trains and zero recoveries. Fresh relay route through old canal and dry culvert passed in 4,808 ticks with zero recoveries. Both start without the postal permit, and neither unlocks Financial Crypt. First-choice persistence, no double delivery, wrong-floor rejection, denied valve before handover, old-save defaults and partial imported-pass repair passed. |
| `evidence/ui-probe.mjs` with `--experimental-vm-modules` | Actual main entry-point logic passed 2,796 simulated callbacks under a fake DOM and no-op renderer. Covers original keyboard/touch/controller/menu behavior plus task tabs, alternate delivery lead, new keeper/nurse/valve UI, fourth-stop boarding and notebook tracking. It also checks objective/marker agreement for letters found before visiting Mabel. |
| `evidence/scene-probe.mjs` | CPU Three construction and state update passed: 444 meshes, 59,792 triangles including instances, 34 markers, 47 solid/camera volumes. Both wards stay within the original `<500` headless mesh guard. Gate, drained flood patch, valve rotation, station status and token visibility follow flags. Repeated scene switches remain stable. Old camera cases and new culvert/terrace ceiling cases passed. |

`node prototypes/necro/build.mjs` passed after this verification, transforming 20 modules. Output: [quays-final-build.txt](evidence/quays-final-build.txt). The single-bundle size warning is expected for the offline format. The build contains no external script or stylesheet requirement. The initial expanded build was preserved before later refinements.

## Failures found and addressed

- The first direct-route probe reached delivery, repair and Central arrival, then tried reboarding after 0.33 seconds. The existing cooldown is 0.5 seconds. The driver now waits for the real cooldown; gameplay was not shortened to satisfy the probe.
- The lower-route probe exposed an actual collision error at a 0.46-metre step down into the canal branch. Starting inside a ramp's expanded side caused direction-based collision resolution to select the far face and eject the player across adjacent foundations. The solver now considers the previous position and nearest face. The preserved targeted trace then crossed the seam with at most 0.30015 metres of single-tick displacement and zero retrievals. Both old and new full routes passed after the correction. Details remain in `quays-probe.mjs`.
- The first expanded scene exceeded the old one-ward mesh guard; the run stopped before its later assertions. Rather than increasing that limit, internal batching of moving groups removed 105 meshes while preserving animation. The final two-ward scene passes the same guard. The failed result remains in `quays-scene-first.txt`.
- Scoped source review found an old pre-clerk pickup/marker disagreement, an imported orphan parcel that could not be delivered, and an always-Deliver nurse prompt. These were corrected. Carried-parcel prompts explicitly identify direct versus relay handover; later visits say Speak.

The first new UI pass, targeted relay pass and optional token probe are also recorded in `quays-ui-first.txt` and the header of `quays-probe.mjs`. No historical preview suite, hook or remote CI job ran.

## Coherence and limits

The favor is independent of the original permit. A physical handover to either recipient saves one exclusive choice, clears the carried parcel, authorizes the valve, and ultimately opens the physical shortcut and transit destination together. Geometry, flood patch, valve wheel and station signs show that repair. The journal and resident lines recognize the actual branch. Save schema/key remain v1 with false defaults for old passes; safe recovery retains new rewards.

The enlarged city has separate task tracking, a local minimap, full survey, primary/alternate markers and height guidance. Camera planes are cached from immutable authored bounds to avoid rebuilding them each frame. That is an allocation improvement, not a measured device frame-rate claim. Original synthesized audio is wired to new talk/pickup/unlock/ride events and remains unauditioned.

Created: yes. Integrated into the isolated candidate: yes. Offline artifact built: yes. Scripted old/new player paths and CPU/UI state observed: yes. Browser pixels, live feel, real WebGPU/WebGL2 backend, audio, Fold7 and physical controller: unobserved. Owner acceptance: pending. Public deployment and main integration: none. Previous browser denials were respected without a workaround.

Follow the expanded manual route in `DESIGN.md` during a permitted owner play session. Inspect the dry culvert camera, bridge/train clearance, both roof descents, new crowd/scenery readability, task tabs in landscape touch layout, branch clarity and real device latency. The ferry is a moored prop and NPC relay service, not a new boat-control mode. Draft names and events remain non-canon.

All earlier evidence below is preserved as the historical 0.1.0 record. `CONTINUATION.md` owns the current checkpoint.

---

# Historical Necropolis candidate evidence, 0.1.0

Date: 2026-12-01. Candidate branch: `codex/bon3d-necro-20261201`. Base commit: `07f9a863bb56c8155aa5f7c257e669888c6e9634`.

## Delivery state

| State | Evidence |
|---|---|
| Created | Isolated atlas-2 world, simulation, controls, UI, procedural visuals, audio and packaging under `prototypes/necro/` |
| Integrated | Modules assembled into this standalone candidate only; existing preview/runtime untouched |
| Playable artifact | `playable/Necropolis.html`, build `necro-0.1.0`, 1,197,386 bytes, built 2026-12-01 22:06:26 UTC |
| Artifact SHA256 | `4e65d9a16548fa53ba9767c47dc226d403a7244a90d32146b927420f6f791d4c` |
| Simulation observed | Fresh errand and rail arrival, alternate traversal, persistence and input paths passed |
| Render/device observed | None. No current GPU pixels, browser play, audio audition, Fold7 or physical-controller check |
| Owner accepted | Pending |
| Committed/pushed | Neither. `git add -- prototypes/necro` failed to create `.git/index.lock`: Permission denied |
| Deployed | No deployment; no main merge; no server left running |

## Bounded final verification

Explicit command: `node prototypes/necro/verify.mjs`, local Node v24.14.1. All three candidate-only checks passed on the final runtime source. The exact source hashes and output paths are recorded in [latest-verification.json](evidence/latest-verification.json). No baseline test suite, hook, Actions job or remote service was invoked.

1. **Interaction simulation:** a fresh state follows ordinary movement inputs through the office, west roof ramp, upper crossing, rooftop letter and lift, torso canal duct, canal letter, north standing-route exit, office delivery and an animated Central-to-Financial train ride. It takes 5,797 fixed ticks, discovers all eight district IDs and ends safely at `(40,-4,-42)`, with zero fall retrievals. Separate focused cases establish initially open Central-to-Undertaking transit, locked Financial travel, safe save restoration, both lift directions, invalid/unrelated save handling, standing-versus-torso clearance, preserved letters after recovery and the optional keepsake jump/glide. Declared checkpoint fixtures are used only for the isolated persistence and keepsake cases.
2. **UI logic simulation:** the actual `main.mjs` runs inside Node VM modules with an explicit fake DOM, canvas drawing sink and no-op renderer. It exercises title/start, a jump edge at 144 Hz, keyboard door/clerk/dismiss actions, simultaneous touch movement/brake/jump and pointer cancellation, locked destination display, controller A selection and transit arrival, pause/resume and the isolated storage key. The 1,329 callbacks are simulated frames, not a GPU frame-rate result. This does not establish browser layout or physical input feel.
3. **CPU scene/camera inspection:** Three constructs and updates the procedural city without a renderer. The final headless scene has 344 meshes, 44,528 triangles including instances, 22 interaction markers and 28 explicit camera volumes. This is not a GPU draw-call measurement; browser canvas-sign textures are not rendered by this probe. Collected markers hide, gate geometry follows permit state, train position matches simulation, city/office visibility follows scene changes, and 120 switches do not grow the scene. Camera segment probes cover gallery slabs, ramp volume, office walls and locked/open bridge state.

The build command passed with 17 transformed modules. [final-build.txt](evidence/final-build.txt) records output. Vite's bundle-size warning is expected for this deliberately self-contained offline artifact. Initial packaging found an unnecessary empty CSS import that PostCSS treated as a file; it was removed before the first successful milestone.

## Scoped Coherence Pass

- Owner intent maps to one inhabited city route with upper/lower choices, a meaningful interior counter, initially usable rail stops and a civic reward that removes physical barriers and enables a third stop together.
- Shared surfaces, ramp bottoms, solid tops and slopes drive both collision and geometry. A reproduced tall-ramp-side penetration was fixed. Additional targeted evidence covers the gallery underside and clock-base landing in [simulation-observations.md](evidence/simulation-observations.md) and `volume-probe.mjs`. The final ordinary route still passes.
- Legs, torso, extra jump and held glide use existing post-slice fixture capabilities. Low clearance rejects standing and reassembly. HUD Wing status and visible Wing follow the authoritative glide state. Player facing, map arrow and recenter camera share the same convention.
- Input edges survive frames with no simulation tick; held touch braking and pointer cancellation are implemented. Physical devices remain unverified.
- Camera clipping uses actual volume bottoms and ramp planes, applies before interpolation and rechecks the resulting segment. The office door/lift use a short transition fade. No claim of comfortable rendered framing is made.
- The cart has a hollow interior and floor at rider foot height; wheel bottoms meet the rail height. Rail simulation follows the rendered closed route and disembarks to safe station checkpoints.
- The map shows the city survey and adds neighborhood names as discovered. Height layers do not mask one another. Revisited district banners say `BACK IN`, rather than falsely announcing a new discovery.
- The postal permit, lift, keepsake and discovery flags persist in an independent slot. Loading cancels transient dialogue and rides. Export/import is offered; import checks candidate schema identity. No opening-campaign migration occurs.
- Original oscillator audio and feedback are wired to game events, default off. They have not been heard in this session. Text remains usable with audio off.

## Remaining acceptance and limits

Follow the manual route in [DESIGN.md](DESIGN.md) only in a permitted browser session. Inspect city readability, camera views at roof edges and inside the gallery, rail framing, the large provisional Financial boundary lattice, touch overlap in both orientations, gamepad focus, audio balance and frame time on the intended devices. Check both WebGPU and explicit `?gl=1` WebGL2 paths and direct-file offline startup.

The implementation did not request or bypass the previously denied browser origins. CPU/VM evidence cannot substitute for these observations. Red Fright is frontage and a future-visit notice; its nightclub is deliberately not an enterable service. The postal lift is an explicit transition between safe landings, not a simulated moving elevator. This ward is an authored sample of the grand hub, not a claim that all Necropolis neighborhoods or other atlas regions are complete. Every new name, layout and story detail is reversible prototype material.
