# Forest study 01 evidence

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
