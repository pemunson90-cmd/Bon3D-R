# Forest study 02 evidence

Working artifact: `Mourning-Wood.html`, **913,099 bytes**, SHA256 `4ac045adc99e54b2a8e279cdcd57c684318df917a6805318daaf554b99134c5c`. Runtime/build identity: `FOREST STUDY 02 / BELLWEATHER GROVE / 2026.12.01`. The [build manifest](evidence/build.json) records exact source hashes.

| Final expansion check | Actual result |
|---|---|
| Original opening, puzzle, canopy and return | Passed unchanged at 65.82 simulated seconds; all six spores and stream lift by 99 seconds. [Evidence](evidence/expansion-original-route.json). |
| New ordinary-control paths | Passed in 84 simulated seconds / 5,040 steps, including an intentional missed launch, real retry, three airborne echoes, high landing, bridge return, grove-first original crown/home return, reversible choice and memorial flight back to canopy. [Evidence](evidence/expansion-route.json). These are bot timings. |
| Lore lifecycle | Passed real interact/choice transitions with declared near-NPC/completed-quest fixtures: decline, accept, defer, both outcomes, reconsider/cancel, revisit and save clearing. [Evidence](evidence/expansion-dialogue.json). |
| Geometry | Passed all 174 original plus new downward probes. Maximum sampled difference 0.0561 m, including the raised springcap decal. Three ring positions/apertures, keeper position and reward visibility also agree. 143 meshes, 210,422 finite mesh vertices, 23,328 terrain triangles. [Evidence](evidence/expansion-scene-geometry.json). |
| Placement/persistence | Passed prior elevated placement cases plus a stone safely recovered when the grove bridge is withdrawn. [Evidence](evidence/expansion-weight.json). |
| Offline build | Passed, 18 modules, complete inline HTML. [Output](evidence/expansion-final-build.txt). |
| Input evidence reused | `input.mjs` is unchanged from the preceding verified delivery. Its mocked keyboard/touch/gamepad result remains in `evidence/input-handlers.json`. New dialogue choices use native buttons and the same gamepad modal navigation. |
| Browser/device/owner acceptance | Not observed. No browser gate retried or bypassed; no GPU image, listening, Fold7, physical controller, frame-rate or owner acceptance claim. |

Exact final integration commands actually run:

```powershell
node prototypes/forest/verify-sim.mjs
node prototypes/forest/verify-expansion.mjs
node prototypes/forest/verify-dialogue.mjs
node prototypes/forest/verify-view.mjs
node prototypes/forest/verify-weight.mjs
node prototypes/forest/build.mjs milestone-07-expanded-forest
```

The first final expansion-route attempt failed because its new retry driver tried talking while still on the mushroom, whose valid contextual prompt was `springcap`. The driver now walks to Wicker before retrying. No gameplay change was needed; the corrected route passed. The diagnostic is preserved in [expansion-route-attempt1.txt](evidence/expansion-route-attempt1.txt).

Development checks actually run before final integration: `node --check` for `sim.mjs`, `layout.mjs`, `main.mjs` and `build.mjs`; three incremental `verify-expansion.mjs` executions as persistence and return questions were added; one scoped `verify-view.mjs --grove-only` pass with 45 new probes; first expansion builds at milestones 05 and 06. The final full geometry pass supersedes the scoped numerical evidence. No application-wide suite, new hooks or browser automation ran.

New coherence findings corrected before final build: reconsideration state looping on its own page; alternate canopy access falsely granting original growth on reload; incomplete echo attempts being reactivated while using an earned reward; unsupported seedstone after bridge replacement; grove trunk collision above its rendered height. The new field guide, projected targets, contextual progress, map, NPC, wind/draft geometry, choice state and save flags describe the same outcomes.

The remaining acceptance route is concrete: original loop, eastern chalk approach, lore decline/accept, missed flight/retry, three rings and nest, bridge return, reconsider/cancel, memorial rise and glide return, then reload. Assess visuals, camera comfort, actual control feel, performance and audio on permitted devices. No source check substitutes for those observations.

## Historical study 01 evidence

The following previous-delivery record is preserved. Its old build/source manifests are inside `checkpoints/milestone-04-before-expansion/source-and-evidence.zip`; current `evidence/build.json` describes study 02.

Final artifact: `Mourning-Wood.html`, **888,962 bytes**, SHA256
`b66b1323be98b981feb3189d229e9ecdc34e7e83495d634676d8f38dad79c6eb`.
Source hashes and build time are in [evidence/build.json](evidence/build.json).

## Observed versus unobserved

| State | Evidence |
|---|---|
| Created | Independent terrain, simulation, scene, controls, HUD, audio, content, save and offline packaging source. |
| Integrated | Modules assembled within the forest prototype only. Existing preview and campaign runtime untouched. |
| Browser-playable output built | Vite built 15 modules; JavaScript/CSS and Three license embedded in one offline HTML file. [Build output](evidence/build-output.txt). |
| Ordinary-input simulation observed | Root/puzzle/canopy/return loop completed at 65.82 simulated seconds; stream draft and all six spores by 99 seconds, 5,940 fixed steps. [Route evidence](evidence/interaction-route.json). These are bot timings, not human playtime estimates. |
| Geometry/state agreement observed | CPU scene construction and 129 downward ray probes passed. Maximum sampled difference 0.00205 m. 78 meshes, 137,830 mesh vertices, 11,552 terrain triangles, zero nonfinite vertices. [Scene evidence](evidence/scene-geometry.json). |
| Input handlers observed | Mock handlers passed keyboard-menu access, camera-relative movement, independent touch pointers, action edges, cancellation, focus loss and standard-gamepad mapping. [Input evidence](evidence/input-handlers.json). |
| Weight persistence observed | Focused fixtures passed elevated placement/reload, edge fallback, airborne prompt, wrong-height scale rejection and invalid saved-height repair. [Weight evidence](evidence/weight-placement.json). |
| GPU rendering / actual browser play | **Not observed.** Denied browser gates were not retried or bypassed. No screenshot or live rendering claim. |
| Device / audio / feel | **Not observed:** Fold7, physical Xbox controller, listening, camera comfort, frame rate and browser storage behavior. |
| Owner accepted | Pending. |
| Deployed / main integrated | Neither. No deployment, Actions, main merge or other-checkout edit. |
| Git commit / push | Neither. Normal staging was denied at `.git/index.lock`. Source and exact staging paths preserved for Dot. |

## Scoped Coherence Pass

- Intent to outcome: amber root trail, form-specific tunnel, seedstone pressure, vane direction, growth activation, high route, crown reward and return planting connect in one ordinary-control route.
- Ground and paths: shared terrain and capsule-shaped path surfaces drive collision and visible geometry, including partial growth. The ray probe exposed a cap/slope mismatch; exact capsule mesh construction corrected it before the final build.
- Root passage: upright collision, torso ceiling, roof support, rendered headroom and shell fade agree. The intentionally faded shell yields camera raycasts inside the passage.
- Weight and wind: body pressure demonstrates the scale; a placed stone holds it. Plate checks include height. Carry/drop, vane, visible shutter, wind cues, growing geometry, HUD and save state use the same simulation variables.
- Movement and input: upright precision, faster torso roll, jump and held glide share keyboard, touch and gamepad actions. Torso geometry rolls about its center. Native menu Tab/Space remain available. Blur pauses and clears input. Gentle motion slows decoration without disabling locomotion or functional fades.
- Feedback: prompts and a projected target use real positions. The map depicts root, growth and return routes. Events drive optional synthesized cues; audio is integrated but unheard. Field notes report root/canopy exploration.
- Persistence: an isolated save key protects campaign saves. Completed paths, spores and rewards persist. Recovery selects safe ground. Carried stones return safely; saved elevated stones must match a real restored surface.
- Return: the east bough becomes visible and collidable after the canopy reward. Planting at home completes the loop and leaves free exploration available.

## Bounded commands used

```powershell
node prototypes/forest/verify-sim.mjs
node prototypes/forest/verify-weight.mjs
node prototypes/forest/verify-input.mjs
node prototypes/forest/verify-view.mjs
node prototypes/forest/build.mjs milestone-03-offline-package
```

No repository-wide suite, hook-triggered test, paid service or browser automation ran. Development probes were repeated only after related source corrections. Reuse this evidence unless source changes or a new failure justifies repeating it.

The installed Vite/Rolldown compatibility layer emits an `inlineDynamicImports` deprecation warning. The build still produces one bundled JavaScript asset and packing succeeds; this is not a failed check.

## Remaining acceptance and limits

An authorized human browser session should open the packed file, verify title/backend/controls, and play the documented loop without consulting the simulation route. Inspect central-tree silhouette, low-log camera clearance, growth contact, canopy visibility, return path, optional draft and completion. Check pause/reload/mute, then simultaneous Fold7 touch, physical controller, audio balance and frame rate.

This study has no combat, full NPC conversations, enterable mushroom homes, campaign acquisition path or general rigid-body physics. Some peripheral decoration is noncolliding. Shared terrain, central trunk, low log and authored paths define traversal. Camera and visual quality remain acceptance questions, not guarantees from CPU probes.
