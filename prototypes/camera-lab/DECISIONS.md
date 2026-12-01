# Local camera lab decisions

These are reversible prototype decisions, not production design rulings.

- CL01, 2026-12-01: work only under `prototypes/camera-lab/`. Use a self-contained artifact built with Node built-ins because this checkout has no installed project dependencies. No network, browser, runtime edits, save writes or deployment.
- CL02: compare a simplified retracting boom A with guarded recovery B. The current game already has more safeguards than A; do not call A the shipped baseline. See `REFERENCE.md` for X50/X51 and source authority.
- CL03: use one shared player, terrain, raw input stream and orientation intent. Camera-only side offsets do not steer movement. This makes simultaneous A/B comparison controlled, while deliberately differing from fully camera-relative movement in a production integration.
- CL04: lock is optional landmark orientation, default off, with no combat targeting or auto-acquisition. Manual look, recenter, persistent obstruction and explicit toggle can release it. Lock does not silently resume.
- CL05: preserve requested pitch and zero roll. Bound lateral recovery, wait before extension, and provide sensitivity/inversion/distance/recovery/return controls plus manual recenter and optional delayed follow. Collision safety takes priority over smoothing.
- CL06: original non-canon obstacle course and upright movement fixture only. Rendered solids and collision boxes share one authoring source. Reticles use the exact lock-point coordinates; progress rings represent actual gate conditions.
- CL07: fixed 120 Hz local stepping, short-press buffering, focus-loss pause and input release. Record initial state plus actual per-step inputs/settings for up to 90 seconds. No persistence or automatic download. Explicit comparison reports distinguish body-ray geometry from visible pixels and comfort.
- CL08: do not bypass the browser denial. Verify math, traversal, recording and the bundled application with local synthetic inputs and API doubles. Report browser/GPU/hardware/comfort acceptance as unobserved.
- CL09: preserve incremental source and artifact ZIPs and exact named staging paths because Git metadata is read-only under the session permissions. Do not attempt a Git workaround, change permissions, push or alter another checkout.
