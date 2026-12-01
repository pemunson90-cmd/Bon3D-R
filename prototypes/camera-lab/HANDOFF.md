# Camera lab active checkpoint

- Branch: `codex/bon3d-camera-lab-20261201`, base `f3363cf`. All work is confined to `prototypes/camera-lab/`.
- Scope: offline exploration camera experiment only. Shared short obstacle course, simple boom A and guarded recovery B, optional landmark lock, orientation comfort controls.
- Delivered: `Camera Lab 0.4.0 | 2026-12-01`, `Camera-Lab.html`, 71,278 bytes, SHA256 `3f2ecf6dfbf869b2333a8bb7aff9b4232a9f140cf4f8359993a1ab0976919155`.
- Created and integrated within the lab: shared nine-gate course/player, simultaneous A/B and single views, simple boom and guarded recovery, optional landmark lock, comfort controls, keyboard/mouse/touch/gamepad adapters, checkpoints/map/practice, 90-second input recording, replay and JSON comparison report.
- Evidence: local package/parse passed; eight core questions passed with full course completion, four jumps, no falls or camera overlaps; 600-step exact module replay; thirteen packed-app API-double checks, including exact 188-step app replay and buffered short input. See `QA.md` and `evidence/` for hashes and limits.
- Recovery: incremental source plus artifact snapshots at `checkpoints/milestone-1-source-and-playable.zip` and `checkpoints/milestone-2-source-and-playable.zip`; see their milestone notes. All work remains local and uncommitted. Git metadata is read-only; no workaround or mutation attempted. Exact named paths are in `staging-paths.txt`.
- Remaining: human browser/GPU/physical-input/comfort acceptance and any later production integration are unperformed. Tight spaces can still compress the camera below 0.6 m. No blocker remains for the requested local synthetic prototype delivery.
- Next executable action: an authorized human can open `prototypes/camera-lab/Camera-Lab.html` and compare the same route. A future agent should read this checkpoint and QA before making a scoped revision. Do not attempt browser automation unless its denial is explicitly lifted.
- Limits: no game runtime edits, no saves, no network, no permission changes, no deployment or main changes. Browser permission is not being retried or bypassed.
- No work continues asynchronously after this delivery. No notification delivery is claimed.
