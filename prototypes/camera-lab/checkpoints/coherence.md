# Scoped Coherence Pass

2026-12-01, Camera Lab 0.4.0. Read-only source inspection of the lab's input, shared simulation/orientation, camera consumers, markers, HUD, practice progression and replay. No browser, new test run, runtime integration or camera-algorithm re-review.

## Trace inspected

- Keyboard, pointer and gamepad input become one control sample. Orientation consumes look, opt-in lock and recenter before one movement command advances the shared player. Both cameras receive that same player and orientation. Recovery offsets do not feed back into movement.
- Jump, landing and gate state drive the shared character and progress rings. Renderer solids come from the same box list as movement and camera collision. Beacon display centers match the positions used for lock acquisition and reticles. Lock markers are hidden when the rendered camera lacks a clear ray.
- Manual look releases lock; obscured lock reports its transitional state and then releases. Focus loss pauses and clears input. Pointer cancellation, disconnected gamepad and UI-focused typing have explicit release/isolation paths. These are source observations, not physical-device acceptance.
- Recording copies the starting player, orientation, both cameras, practice flag and options. Each fixed tick records shared controls/options; playback restores the snapshot and feeds the same orientation/movement/camera path. Live movement is excluded during playback, while pause and view switching remain available. Viewport changes may change camera placement, which the exported report states.
- Progress, comfort settings and route tape remain in memory. The export button downloads a comparison report; no browser storage, game save or campaign API is involved. No sound is implemented or claimed. Gate text and visible rings supply feedback.

## Findings sent to integration owner

1. Practice mode pre-skips gates but originally displayed unqualified full-course completion. Parent reported the source fixed to use practice completion, a PRACTICE progress label and a skipped-gates hint.
2. The rising-steps hint originally said the route bends left. With initial heading zero, negative world X is screen-right. Use orientation-neutral wording such as following the pale steps toward the upper court.
3. The generic hint originally called the gold marker the next landing. Step four is a necessary intermediate landing without its own gate. Describe gold rings as progress gates and pale steps as the route.

Parent also reported preserving finish time through respawn and limiting zero-dt camera revalidation to aspect changes. Those fixes belong to the final integration boundary, whose synthetic run is owned by the parent.

## Limits and next action

No other material loss-of-control or shared-state mismatch was found in this scoped read. This does not establish rendered composition, touch layout, camera comfort, real controller behavior or human route readability. Finish the two wording corrections above, rebuild, and run only the already selected final synthetic checks. Real play and owner acceptance remain pending under the existing browser restriction.

## Integration resolution

The parent corrected both route hints, rebuilt the 71,278-byte artifact and completed the selected final checks. Practice and full-course completion remain distinct. Final evidence is in `evidence/verification.json`, `evidence/replay-verification.json` and `evidence/artifact-verification.json`. No open source finding remains from this scoped pass; human acceptance is still pending.
