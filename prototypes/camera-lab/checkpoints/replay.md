# Replay module checkpoint

2026-12-01. Scope: `prototypes/camera-lab/replay.mjs` and bounded local verification.

## Milestone 1: capture, replay and comparison telemetry

- Implemented plain JSON snapshots of initial player, orientation, both cameras and practice status.
- Each captured fixed step stores controls and effective options. Capture has a hard ceiling of 10,800 frames and 90 seconds.
- Playback receives independent copies and returns cloned frames. It cannot change the source capture.
- Comparison reports include distance range/mean, sampled body visibility, obstruction duration, lateral side switches, angle motion and safety-reset episodes for both camera modes.
- Reports call this runtime telemetry and explicitly avoid comfort, pixel-visibility, frame-rate or real-device claims.
- Parent integrates recording controls and restores recorded state/options in the app's fixed 120 Hz loop.
- No game saves, local storage, browser access, network requests or outside files are used.

## Milestone 2: bounded synthetic verification

- Ran `node prototypes/camera-lab/verify-replay.mjs` locally and passed.
- Replayed 600 fixed steps at 120 Hz after a complete JSON roundtrip. Final player, orientation, classic-camera and recovery-camera states matched exactly.
- Sequence included movement, jumps, precision movement, look input, lock, recenter, inversion and camera-option changes.
- Confirmed initial/frame snapshots survive caller mutation, completed tapes reject more input, the small capacity boundary auto-stops exactly, and the global 10,800-frame ceiling remains enforced.
- Evidence is `evidence/replay-verification.json`, explicitly labeled synthetic Node verification. It does not establish DOM wiring, GPU rendering, physical controls or comfort.
- Next action: parent integrates the app controls, recorded effective aspect and fixed-step input retention, then builds the offline artifact. No asynchronous work remains in this module lane.
