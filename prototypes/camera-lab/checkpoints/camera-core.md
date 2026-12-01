# Camera core checkpoint

2026-12-01. Scope: isolated exploration camera in `prototypes/camera-lab/camera.mjs`.

## Milestone 1: independent camera module

- Read operating contract, active handoff, PDD amendment, camera baseline decisions X28/X50/X51, continuity introduction, current camera source and obstacle source.
- Implemented pure module with classic radial boom and recovery camera, continuous expanded-box intersection, near-plane clearance, 50 degree bounded lateral candidates, minimum obstruction dwell, side hysteresis, delayed return and final travel checks.
- Both modes receive the same player pose and user orientation. No player state, lock semantics, cart, game runtime, saves or renderer is modified.
- Camera offset does not change movement input. No roll, shake, dynamic FOV or automatic overhead adjustment.
- The classic view also has safe radial collision. It is a controlled comparison, not a claim to reproduce an exact historical game version.
- State exposes obstruction ID, selected side angle, boom distance, sampled body visibility, clearance radius and safety-retract fallback.
- Direct local Node probe: 180 steps facing a 1.3 m wide pillar at 2 m. Classic settled at 1.786 m; recovery settled at 5.392 m with a -36 degree side offset. Both retained all three subject sample rays and zero expanded-box penetrations. Slab cast returned the expected first hit at segment fraction 0.4. This is geometric evidence only.

## Limits and next action

- Axis-aligned expanded boxes conservatively approximate a sphere and can over-retract at box corners.
- If no point has both a clear travel segment from the old camera and a clear sightline to a moving subject, safety requires an immediate radial retraction. This is exposed as `safetyReset`; it is not claimed to be visually smooth.
- An actual target overlapping a solid has no guaranteed valid camera placement. The caller must supply collision-safe player poses. `no clearance` is exposed if it occurs.
- Body visibility is three geometric sample rays. It does not prove rendered coverage or perceptual comfort.
- Parent integration owner will build the offline artifact and run the bounded synthetic verification. Browser/device observation and owner acceptance remain unperformed.
