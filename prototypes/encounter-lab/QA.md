# Connected gauntlet candidate 0.2 evidence

Current artifact: `build/Bon3D-R-Encounter-Lab.html`, 932,364 bytes, SHA256 `52fd0d3196bcdcc982cb0fb074a08a29a91bdb30960a73f0d82aede0e2dd1550`. Final build and source manifest are in `output/m05-gauntlet-candidate/`. Working candidate 0.1 was preserved before edits as `m03-before-gauntlet`; first expanded and final checkpoints are `m04-gauntlet-first` and `m05-gauntlet-candidate`.

Exact commands run for this expansion:

| Command | Actual result and disposition |
| --- | --- |
| `node prototypes/encounter-lab/scripts/verify-gauntlet.mjs first` | 5 pass, 5 fail. Found the high slab clipping original takeoff. Preserved all results and input/state traces. Passed maintenance timing benefit, local branch fall/retry, legacy migration and then-current save checks |
| `node prototypes/encounter-lab/scripts/verify-gauntlet.mjs clearance routes` | 2 pass, 3 fail. After relocating the slab, direct/direct and maintenance/direct both clear. Raised approaches still failed because the scripted extra jump was too early |
| `node prototypes/encounter-lab/scripts/verify-gauntlet.mjs high-timing high` | 3 pass, 0 fail. Later ordinary extra-jump input clears direct/scaffold, maintenance/scaffold and leave/direct-return to the earned high approach. No motor or fight timing change |
| `node prototypes/encounter-lab/scripts/verify-gauntlet-save.mjs` | 2 pass, 0 fail. Relocated high retry settles grounded with grace and route repairs intact; seven malformed flags/checkpoint fixtures reject without mutation |
| `node prototypes/encounter-lab/scripts/verify-gauntlet-view.mjs` | Run twice. First: 7 pass, 1 fail on selected resource cap, preserved in `gauntlet-view-first-results.json`. After sharing duplicate immutable materials: 8 pass, 0 fail in `gauntlet-view-results.json` |
| `node prototypes/encounter-lab/scripts/typecheck.mjs` | Passed at first expanded integration and final material-sharing boundary |
| `node prototypes/encounter-lab/scripts/build.mjs m04-gauntlet-first` | Passed, first expanded single-file package preserved before final scene resource fix |
| `node prototypes/encounter-lab/scripts/build.mjs m05-gauntlet-candidate` | Passed, final single-file offline artifact, all JS/CSS bundled, no external runtime assets |

All four route choices complete on the final simulation source with ordinary motor inputs, no route teleport or state edit, and zero recoveries. The successful current-source records are the two passes in `gauntlet-results-clearance.json` and three passes in `gauntlet-results-high-timing.json`. Their earlier failures remain visible. Simulated route durations: direct/direct 48.00 s; maintenance/direct 54.35 s; direct/scaffold 55.23 s; both detours 61.58 s. These are scripted execution durations, not user playtime predictions.

The first-run passed checks for +2 seconds of pressure clear time, local branch recovery and v1 migration are reused because those behaviors did not change with high-perch relocation. The relocated checkpoint save check explicitly supersedes the old-position check. Previous candidate input/menu fixtures remain applicable to the unchanged input and menu modules; they were not rerun. No campaign-wide suite, browser, GPU, cloud service or automatic hook was used.

Final simulation hashes: `lab.ts` = `d56f1b7d52a0fe0ad329ad4f5debbe6c167c4c012809307e1382863aa4e47ee4`; `gauntlet.ts` = `bde87d9ddf5d17373f2df10c67ad668d842e6ac41efd76ec9bb557cb817ba5bf`. Final view probe records its own source hashes and direct structural setup separately from the route evidence.

The scene probe checks authoritative colliders under art, route targets/reward feedback, fixed central and high markers, pressure geometry and steam, court waves/safe edges, camera/objective finiteness, latest-motor-step visual sync and bounded resource reuse. It constructs real Three objects with Canvas2D and graphics stubs, creating no browser, renderer or GPU. Resource inventory: 927 nodes, 791 meshes, 16,520 geometry triangles, 138 geometries, 136 materials (down from 167), 84 instanced marks, 25 canvases totaling 2,129,920 pixels. No allocation growth across 24 phase/route/retry transitions. These counts are not draw-call, FPS or visual-quality measurements.

Scoped Coherence Pass traced each fork from movement/collision and ordinary input through target hit checks, rewards, actual hazard timing, retry selection, rendered machinery/tells, HUD route board, audio events and v2 saves. Moving the high perch restored the original jump envelope. Central marker placement was corrected to use its authored service location instead of following the selected checkpoint. Optional branch clocks and warnings are represented separately from the last active fight in the HUD. Scene synchronization now follows the latest fixed motor step without a second full scene pass.

Still unobserved: actual GPU rendering, visual overlap/legibility, sound listening, real-time feel, Fold7 multitouch, physical Xbox, owner acceptance. Prior browser denial was respected, with no substitute headless browser or software-rendering bypass. No deployment occurred. Next acceptance is hands-on play when permitted; no additional broad tests are justified before that without a new defect.

## Preserved candidate 0.1 evidence

Milestone 2: focused TypeScript check and offline build passed. Current artifact is `build/Bon3D-R-Encounter-Lab.html`, 899,936 bytes, SHA256 `6b2efe25b5904eb1f4a6f34ab8d6748f4afad1417f64a4b4b846126a581dd93b`. Build identity is candidate 0.1, dated 2026-12-01. `output/m02-candidate/` contains artifact and source manifests. No campaign build or test suite was run.

The candidate is created and integrated in source, with a launchable offline artifact. Browser permission was denied in other lanes and has not been bypassed. GPU pixels, real-time feel, audio listening, Fold7 multitouch, physical Xbox controller, owner acceptance and deployment are not observed or claimed.

The bounded evidence below answers concrete delivery questions. It was run explicitly during this task, with no hooks, background test jobs or external services. A passing source/build check is not a human playtest.

| Question | Actual evidence | Limit |
| --- | --- | --- |
| Can the compact run be completed with ordinary inputs? | `route-results.json` and `route-trace.json`: all three courts, both bridges, both low passages, raised pads, extra jump/glide and five valid Pokes. No route teleport or direct state modification. 48 simulated seconds, zero recoveries | Scripted navigation, not measured player duration or observed gameplay |
| Are warnings and recovery fair in state? | Locked Clapper warning harmless for 109 frames at 60 Hz before active impact; one rescue, fresh preparation, no repeated damage on safe arrival. Actual walk off floor recovers | Human readability/feel remains pending |
| Can state or geometry trap the player? | Low ceiling refuses stand; ordinary movement exits and standing succeeds. Relay A persists through retry and restore, middle pocket has grace. Six malformed saves rejected without mutation | No claim of exhaustive fuzzing |
| Does the scene reflect the simulation? | `view-results.json`: 14 collider meshes match dimensions/transforms; guarded/open/latched targets, exact hazard height and safe boundary, roof fade, finite camera/objective and bounded hazard mesh reuse | Real Three scene with Canvas2D/gfx stubs. No browser, renderer or GPU created; no pixels rendered |
| Can each input mode reach actions and exits? | `input-results.json`: copied input handler fixtures verify keyboard edges and glide hold, Xbox mappings and unplug cleanup, simultaneous touch move/jump/Poke with independent cancel, Tab/Shift-Tab and controller menu select/GO/back, one activation for Enter/NumpadEnter, boot button guards | Event/DOM/gamepad fixtures; no physical controller or touchscreen observed |
| Does the package compile offline? | `typecheck.txt`, `output/m02-candidate/artifact.json`: TypeScript passed; all JS/CSS inlined, zero external runtime asset references | Actual browser bootstrap remains unobserved |

The route evidence answers 11 focused checks, the structural scene probe 7, and input/menu fixtures 6. These counts describe scope, not a quality score. The final model and view are unchanged since their passing checks; later changes were limited to the menu activation fix, HUD prompts/bearing and audio cue selection. Final typecheck/build covers their integration. No further suite rerun is needed without a new defect or source change.

Scoped Coherence Pass: existing motor and capabilities feed player shape, leg/wing state, Poke trail and cooldown. Target availability drives both hit acceptance and on-object labels/guard geometry. Hazard volumes drive damage and telegraph meshes; safe strip clipping is shared. Completed Pokes/relays feed markers, run completion, safe respawns and isolated save data. Rescue/leave are accessible in pointer, keyboard and controller menus. Audio has different warning/opening/success/rescue patterns and remains supplemental to text and geometry. Narrative remains noncanonical and headless.

Found and corrected during integration: Clapper's warning originally extended into its safe apron; shared box bounds now stop at z=6. Wave visuals stop at the same safe boundary as the simulation. Menus now support controller/keyboard focus and guard against double native activation, including NumpadEnter. Poke/rev feedback uses actual motor state, and the compass points toward offscreen objectives.

Manual acceptance still needed: open the offline file; read each warning without relying on sound; test both form advantages and missed timing; rescue, leave, reload and practice; listen to cues; check camera clearance and text at Fold7 dimensions; use a physical Xbox pad and simultaneous touch controls. The agent has not attempted to bypass browser denial.
