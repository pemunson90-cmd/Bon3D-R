# Milestone 02: integrated offline artifact

Created 2026-12-01 on `codex/bon3d-frame-lab-20261201` over `f3363cf`.

The first complete 3D lab built successfully to `dist/frame-lab.html` using only local
Three 0.187.0 and rolldown 1.3.4. Initial integrated artifact: 1,733,220 bytes,
SHA256 `9e9411179f5d00b24f21c7c85ce28660122a7cbd941162d1053597b58ba74d59`.
Its source and artifact are preserved in `checkpoints/02-integrated-offline/`.

Includes the frozen authored exterior, five camera views, live timing plots, four policies,
three quality envelopes, CPU/decorative stress, pause/reset, one-shot stall, backend restart,
seven deterministic scenarios, comparison table and JSON/CSV downloads.

Build syntax and self-contained bundle checks passed. No browser or GPU execution observed.
Next: bounded session/UI interaction checks, replay accounting receipt and scoped coherence review.
