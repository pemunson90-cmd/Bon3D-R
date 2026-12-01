# Movement, input and camera checkpoint

## Initial local inspection

Scope is synthesis only on `codex/bon3d-inspiration-research-20261201` at base `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`. The PDD v0.4 amendment and section 10 define the question: give upright movement expressive practical value while preserving torso momentum, physical configuration gates and Lilith's glide challenge.

Read `src/sim/player.ts`. The current motor already supports an upright-to-torso landing carry on aligned, sufficiently fast falls. Existing movement includes separate ground steering, braking and drag, a torso-only rev, one capability-gated aerial jump and a timed upright glide. This is the starting point for proposals.

Next: trace form handling, input arbitration, camera and presentation, then compare explicitly relevant title evidence as it lands. Nothing was played or run.

## Completion checkpoint

- Completed the report and source register. The register has 22 LOCAL_READ rows, including six peer reports, and three PAGE_READ rows for W3C technical documentation and its linked license.
- First proposal teaches and gives distinct contact feedback to the existing standing jump, airborne collapse and aligned landing roll at an optional practice route. A second prototype candidate lets an upright landing jump better redirect through a corner without increasing vertical impulse or ground speed.
- Source inspection identified a qualified Rev cancellation risk. The input layer can clear held Charge on pointer loss, controller loss or pause, while the motor can interpret ending charge as a launch. The report specifies how to distinguish deliberate release from cleanup and describes acceptance cases.
- Next authorized playable work can inspect routes and compare matched traversal, actual Xbox and Fold7 input, both camera modes, muted and normal feedback, and Lilith's glide. Nothing was run or played for this research assignment. No runtime, Git, settings or save changes.
