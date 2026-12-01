# Camera lab delivery evidence

Build: `Camera Lab 0.4.0 | 2026-12-01`.

Artifact: `Camera-Lab.html`, 71,278 bytes, SHA256 `3f2ecf6dfbf869b2333a8bb7aff9b4232a9f140cf4f8359993a1ab0976919155`. The local packager parsed the complete inline JavaScript and found no external resource dependencies. No dependency installation or production build was run.

## Bounded questions answered

| Question | Evidence | Result |
| --- | --- | --- |
| Can the course be completed with ordinary movement and jumps? | `evidence/verification.json` | All nine gates, four jumps, zero falls, 2,864 steps at 120 Hz (23.87 simulated seconds). No waypoint teleports during the route. |
| Do both cameras consume one unchanged player and input intent? | Same report | Shared-pose/target and no-mutation checks passed. Two actual render viewports use the same world/player in the packed-app fixture. |
| Are walls, roofs and near planes respected? | Same report | Eighteen geometry/aspect cases passed; zero expanded-box lens overlaps on the completed course, zero recovery safety resets on that trace. |
| Does recovery help without oscillating sides? | Same report | Pillar fixture: A 1.271 m, B 5.390 m, zero side flips; delayed return reached 5.4 m. This is a specific synthetic fixture, not a universal improvement claim. |
| Do lock and comfort controls behave as labeled? | Same report | No initial lock; visible acquisition; manual-look cancellation; obstruction release; no silent reacquisition; inversion, sensitivity, recenter, turn-rate and zero-recovery checks passed. |
| Are recorded controls repeatable? | `evidence/replay-verification.json` | 600 fixed steps after a JSON roundtrip matched player, orientation and both camera states exactly. Capacity and snapshot isolation passed. |
| Is the packaged UI wired to the real lab modules? | `evidence/artifact-verification.json` | Thirteen integration questions passed using a Node VM with synthetic DOM/WebGL APIs. Startup, split view, controls, movement/jump, focus suppression, pause, lock, controller disconnect, touch cancellation, practice/reset, recording/replay/export and short input edges were exercised. |
| Does app-level replay actually restore the route? | Same report | 188 recorded steps replayed with zero endpoint error and matching gates/falls; pause/resume, ignored live inputs and recorded settings were checked. |

The core eight-question verification, replay check and thirteen-question packaged-app check are bounded evidence for this prototype. No broad game suite or tests from hooks ran. Source hashes and artifact hashes are in the JSON files. The final build reused these successful results; no code changed afterward.

## Scoped Coherence Pass

Traced intent through shared movement, orientation, camera placement, lock targets, rendered geometry, HUD, all input adapters, course progress and in-memory replay. Fixed target-marker height, floor classification, short jump-edge retention, practice-completion labeling, route wording and post-finish timer preservation. The rig samples the same opaque boxes that are drawn. Markers and route rings have no physical collision and do not pretend to be solid architecture.

The lab is intentionally silent. It authors no campaign narrative, combat behavior, persistent settings, save migration, cart camera, production renderer scheduler or VFX. Practice shortcuts explicitly skip gates. Refresh discards all state. The optional JSON export requires a user click.

## Limits and delivery status

- Created: source, self-contained HTML, local packager, bounded verification tools, evidence, source snapshots and continuation notes.
- Integrated: modules inside this isolated lab only. Production runtime integration has not occurred.
- Playable implementation: movement, jumping, course progression and camera/UI controls execute synthetically. The HTML is ready for authorized local human use.
- Observed: local build output, simulation, geometry math, replay and API-double execution. The API doubles record renderer calls; they do not compile GPU shaders or render pixels.
- Not observed: browser execution/appearance, real WebGL output, Fold7, physical controller/touch, audio, FPS or comfort. Browser permission was not requested again or bypassed.
- Owner acceptance: pending. Deployment: none.
- Tight-space limitation: the route's minimum boom lengths were about 0.541 m for A and 0.563 m for B. Keeping sightline rays clear can still leave the hero too close for good visual framing. The safe radial fallback can be abrupt; the course trace did not trigger it. No overhead or transparency fallback is included.
- Prototype limits: boxes and upright movement only, with a small WebGL display rather than production WebGPU/Three.js. This evidence does not validate production colliders, camera integration or campaign behavior.

Git metadata is read-only under the session's permissions. No Git metadata mutation, permission change, commit, push or other-worktree edit was attempted. `staging-paths.txt` preserves exact local paths for later authorized integration review.
