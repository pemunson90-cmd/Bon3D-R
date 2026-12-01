# Bon3D/R exploration camera lab

Open **`Camera-Lab.html`** directly as a local file. It contains the entire lab, including geometry, styling and code. No server, install, internet connection or game save is needed. The file was built and checked synthetically; the agent did not open a browser.

## Try the comparison

1. Leave **A + B** selected. Both views show the same player, terrain and input stream.
2. Walk through the dogleg and low roof, jump the four rising platforms, then cross the narrow bridge. Gold rings mark progress gates. The pale fourth step is required even though it has no gate.
3. Use the practice selector to revisit the low roof or upper corner. Practice skips earlier gates and is labeled separately from full-course completion.
4. Try **L / LT press / LOCK** near a visible landmark. Manual look releases lock. Obstruction lasting 0.45 seconds releases it without reacquisition.
5. Choose **Record route**, play a short section, then stop and replay. The starting state, shared controls and comfort settings are restored. The endpoint comparison checks the player's route. Export the report for camera measurements.

| Action | Keyboard / mouse | Controller | Touch |
| --- | --- | --- | --- |
| Move | WASD | Left stick | MOVE pad |
| Jump | Space | A | JUMP |
| Precision walk | Shift | RT | Not mapped |
| Look | Drag scene or arrows | Right stick | Drag scene |
| Toggle landmark lock | L | LT press | LOCK |
| Smooth recenter | V | R3 | CENTER |
| Switch view | C | Y | View buttons |
| Pause | P / Escape | Menu | Pause button |
| Restart | R | UI button | Restart button |

Movement uses the shared manual orientation. Side recovery changes the camera's placement without rotating movement input. Recenter, optional movement following and landmark lock adjust the shared orientation smoothly. Lock is off at launch and steers only the view. This lab uses L for lock so Tab remains available for keyboard navigation.

## What differs between A and B

**A: simple boom.** Immediate collision retraction and eased extension along the requested angle. It is a simplified comparator, not a reconstruction of the current game camera.

**B: sightline recovery.** Conservative expanded-box clearance for the lens and near plane, obstruction dwell, bounded lateral candidates, side-change hysteresis, guarded camera travel and delayed return. Default lateral range is 40 degrees; the recovery slider can reduce it to zero. Pitch stays under player control. Neither camera rolls or shakes.

Comfort settings cover distance, sensitivity, X/Y inversion, recovery strength, return speed, recenter and optional follow after 1.5 seconds without manual look. Presets alter recovery and return speed; other controls remain available. Recordings are limited to 90 seconds. Refresh clears all settings, progress and recordings. Reports are explicit JSON downloads and contain lab telemetry only.

## Local build and bounded checks

From the repository root, using the installed Node runtime:

```powershell
node prototypes/camera-lab/build.mjs
node prototypes/camera-lab/verify.mjs
node prototypes/camera-lab/verify-replay.mjs
node prototypes/camera-lab/verify-artifact.mjs
```

There is no package installation, network fetch, application build, hook or CI step. The packager checks script syntax and writes a self-contained classic script, so local-file module restrictions do not apply. A restrictive content policy disables connections and external resources. The app has no storage API calls.

Source responsibilities: `world.mjs` is shared rendered/collision geometry, `sim.mjs` is the lab movement fixture, `camera.mjs` owns the two solvers, `orientation.mjs` owns lock/recenter, `input.mjs` translates devices, `replay.mjs` records input and measures the cameras, `renderer.mjs` provides only this lab's display, and `app.mjs` connects them. `index.template.html` and `style.css` are packed by `build.mjs`.

## Evidence and limits

Read `QA.md` for verified questions, `HANDOFF.md` for the active checkpoint and `REFERENCE.md` for source/design provenance. Exact JSON evidence is in `evidence/`. Milestone source and artifact archives are in `checkpoints/`.

This is an isolated prototype with a small WebGL display and box terrain. It is not integrated into the production renderer, player, cart, campaign or save system. The movement fixture supports upright walking and jumping only. No audio is authored. Body-ray telemetry is geometric sampling, not pixel visibility or comfort evidence. Tight spaces still bring both cameras close to the hero. The final safe radial fallback can move abruptly when no continuous travel solution is available.

No browser, GPU output, Fold7, real controller, listening, performance or human comfort acceptance was observed. Browser permission was not retried or bypassed. Owner acceptance and any future game integration remain separate.
