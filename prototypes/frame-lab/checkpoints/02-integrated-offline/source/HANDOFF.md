# Frame lab active checkpoint

- Date: 2026-12-01. Branch: `codex/bon3d-frame-lab-20261201`. Base: `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`.
- Assigned scope: offline rendering/frame scheduler/device quality prototype only, all writes under `prototypes/frame-lab/`.
- Milestone 01 created: `checkpoints/01-offline-seed.html`, self-contained CPU/canvas stress scene with fixed simulation ticks, callback/60/30 Hz choices, pause and stall injection. Source landmarks are explicitly schematic.
- Observed evidence: source and clean starting Git worktree inspected. No browser, GPU, device, audio, controller or owner acceptance observed. Browser denial respected.
- Local dependencies found read-only in the existing world worktree. No installs or other worktree writes.
- In progress: bounded independent workers own scheduler/replay, scene adapter, local build scripts. Integration owner owns app/instrumentation.
- Next executable action: integrate first timing/scene modules and build the self-contained 3D artifact, then run a bounded synthetic check set.
- Constraints: no game runtime, saves, geometry packing, streaming, touch input, main or deployment changes. No network or Git push in this local-only task.
