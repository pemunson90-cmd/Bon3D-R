# Renderer support milestone

- Scope: dependency-free WebGL display support contained in `prototypes/camera-lab/renderer.mjs`.
- Implements two equal viewports over the same terrain and player, original code-generated box geometry, lit/fogged materials, headless bone character, depth-tested collection/lock markers, grid top surfaces and capped device pixel ratio.
- Exported API: `createRenderer(canvas)`, `projectPoint(camera, point, width, height, fov)`, `viewBasis(camera)`, `cameraMatrix(camera, aspect, fov)`.
- Near plane: 0.08 m. Field of view uses vertical degrees. Default: 62. No roll, shaking, lens animation or production renderer changes.
- `opts.time` animates limb gait. `opts.completed` is a Set of beacon IDs. `opts.lockedId` highlights a beacon. `opts.showGuides` displays supplied pads.
- Verification: Node syntax passed. Nine algebra comparisons across three views and three aspect ratios passed: matrix projection and `projectPoint` agree to <0.001 pixels, with normalized view bases and positive forward depth. Browser/GPU execution prohibited in this task, so no claim of rendered appearance or shader compilation on an actual device.
- Next executable action: parent integrates the module with the course and camera states, builds a classic inline-script offline artifact, and runs the authorized synthetic checks.
