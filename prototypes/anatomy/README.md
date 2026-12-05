# Bon3D/R Anatomy Lab

This branch opens on **Down the Chute**, a matched downhill roll comparison. Open [the anatomy lab](Bon3D-R-Anatomy-Lab.html), use W to run forward, C to fold and Shift to rev. Select A or B in Experiment. Stay upright and steer around the low hatch to compare the legs route. The finish screen shows the latest run in each mode.

Open [the Poke timing bench](Bon3D-R-Poke-Bench.html) directly or from Controls. F, controller X and the on-screen POKE control feed both policies. Target selects a reachable target or a deliberate miss. See [the movement continuation](MOVEMENT_CONTINUATION.md) for measured results and reproducible commands.

## Previous expanded trial park

The following describes the 0.2.0 baseline preserved on this branch. Its original continuation is [HANDOFF_EXPANSION.md](HANDOFF_EXPANSION.md). The exact prior source and working 0.1.0 artifact were saved first in `checkpoints/pre-expansion-20261201-01/`, without overwriting any earlier checkpoint.

Open **[Bon3D-R-Anatomy-Lab.html](Bon3D-R-Anatomy-Lab.html)** directly in a browser. It is one self-contained offline file, with procedural Three.js geometry, original synthesized feedback and no network requests, installation or server requirement. WebGL2 is required. The first input or Begin starts the timer. Controls opens a guide for the current experiment.

This is a separate playable prototype candidate, not a core-game patch, canon ruling or balance document. Sixteen selectable courses now include ten focused trials, three longer combination runs, two cross-kit puzzles and the shared comparison yard. It opens on Canopy Marathon; the grouped course selector retains every earlier trial. Browser rendering and actual device play were not observed because the prior browser permission denial was respected. Input-only simulation establishes route reachability, not human acceptance.

## Experiments

| Trial | What you actually do | Atlas context |
|---|---|---|
| Long Arm of the Log | Jump from the bank edge, catch a branch, pump the pendulum and release onto the far bank | Mourning Wood |
| Social Climber | Grip two ledges, reel up, mantle and transfer between roofs | Necropolis |
| Manual Handling | Carry and throw a battery onto a socket to open a physical shutter | Industrial Reanimation |
| Leg Day at Last | Chain jumps within the landing window to gain height across ice steps | Bone Chilling Heights |
| Rib Cage, No Queue | Brake, charge, roll through a low tunnel, climb a slope and bounce the gap | Scareground |
| Sea Breeze, No Lungs | Open the Wing in a rising current, gain height and land at the lighthouse | Dead Sea Resort |
| Attractive Nuisance | Pull a relic from a side shelf onto its pedestal to open the tomb route | De Nile |
| Hang Time Extension | Turn a swing release into a Wing flight through suspended rings | Great Beyond |
| Growth Spurt | Pull a seed into its nursery, grow real collision surfaces and holds, then climb them | Mourning Wood |
| Full Body Service | Collapse, rev through a hatch, launch off a ramp, rebuild in the air and glide | Bone Appetit |
| Same Bones, Different Routes | Replay identical geometry with eight kits; use low passages, outer paths, roofs, wind or a Heart door | Comparison yard |
| Canopy Marathon | A roughly 70 m continuous creek swing, two rooftop climbs and offset swing-to-Wing crossing | Mourning Wood |
| Grand Service Circuit | A roughly 96 m route through compact launch, aerial reconstruction, landing-jump rhythm and wind ascent | Bone Appetit |
| Whole Body Relay | A roughly 94 m Heart growth/climb, upper torso/Wing service run and high wind crown | Mourning Wood |
| Nursery Exchange | Plant with Heart, swap to arms at the root dock, climb, swap to Wing on the canopy, then make two flights | Cross-kit growth puzzle |
| Freight Exchange | Throw a battery with arms, swap to torso for a low service route, then swap to Heart to build a counterweight bridge | Cross-kit cargo puzzle |

Required moves and rings are tracked separately. The finish only accepts a grounded arrival after both and all route stages are complete. Longer routes have gated recovery pads: a fall keeps your current kit and solved world state and returns to the latest activated pad. Retry clears the attempt and restores its original kit. Parts are never lost. Standing inside a low roof is refused with feedback. No skull is restored and the hero does not speak.

Numbered rings emphasize the next outstanding target. Map displays route arrows; stage signs, station anatomy symbols, open shutter frames and labeled checkpoint flags distinguish interactions. The HUD shows a live stage guide, next ring, current kit and recovery point. Less text folds the longer guide while keeping the target. These are implemented readability changes; their actual visual comfort has not been observed.

## Controls

| Action | Keyboard | Touch | Xbox mapping |
|---|---|---|---|
| Move | WASD / arrows, camera relative | Left joystick | Left stick / D-pad |
| Jump / extra jump / hold glide | Space | JUMP | A |
| Grab / release / carry / throw | E | GRAB | B |
| Exchange kit at a physical station | E or kit selector | SWAP or kit selector | B |
| Climb a held striped anchor | Forward / backward | Joystick forward / backward | Left stick forward / backward |
| Release a grip upward / mantle | Space | JUMP | A |
| Heart attraction | Hold Q | Hold HEART | Hold Y |
| Attach / fold legs | C | FORM | LB |
| Brake / charge / release rev | Hold Shift, then release | Hold REV, then release | RT |
| Leg long jump | Move + Shift + Space | Move + REV + JUMP | Move + RT + A |
| Camera | Drag the open scene | Drag unused scene space | Right stick |
| Recenter / overview | V / O | CAM / Map button | R3 / Map button |
| Retry / pause | R / P or Escape | Retry / Pause buttons | Menu pauses |

Touch can be shown on any device with the Touch button. Movement, jumping and grabbing use separate pointer ownership. No pointer lock is needed. Sound is optional and starts from a user gesture. Menus use ordinary keyboard focus; controls and results dialogs block gameplay.

The first swing is easier when you jump near the bank edge and catch while rising, producing a shorter rope. JUMP releases upward; GRAB releases without added lift. In the wind trial, stay near the current until above the destination, then steer across and release JUMP to land. These instructions reflect successful input simulations, not observed human play.

## Comparison and records

The comparison yard enables unrestricted kit selection, which starts a clean attempt on the same geometry. The two cross-kit puzzles instead enable the selector only while grounded at an active station. E / B / SWAP cycles that station's listed kits without restarting the world. Remote, airborne, unavailable, cramped, attached or carrying exchanges are refused. Set down a load before exchanging. Eight kits span torso, legs, arms, Wing, Heart and combinations. The comparison yard's broad perimeter is always available.

Completed runs record elapsed time, recoveries, maximum speed/height, grabs, form changes, kit exchanges, stage arrival times, move timeline and sampled route including the active kit. The comparison course shows the selected kit's prior best route as a dashed ghost. A local table compares kits. Export runs includes current kit, original kit, checkpoint, stages and trace. Records use a unique lab storage key and never access campaign saves. If storage is blocked for a local file, session records and export still work. Device timing is exploratory, not a balance verdict.

## Local source and rebuild

- `model.mjs`: independent fixed-step motor and interactions.
- `courses.mjs`: all courses, kits, ring objectives and reversible atlas themes.
- `kits.mjs`, `expansion-runs.mjs`, `expansion-puzzles.mjs`: independent capability catalog and new route modules.
- `render.mjs`: procedural geometry, skeleton animation, state feedback, cameras and route ghost.
- `controls.mjs`, `shell.html`, `style.css`, `app.mjs`: input, interface, audio and lab records.
- `vendor/`: copied local Three.js 0.187.0 with its MIT license. No imported art.
- `build.mjs`: offline single-file packer, using an already installed local Rolldown.

Run `node prototypes/anatomy/build.mjs` from this checkout. It first looks for the local repo bundler, then the known installed bundler in the existing world checkout, read-only. Alternatively set `ANATOMY_ROLLDOWN` to an already installed `rolldown/dist/index.mjs`. No installation or network fallback is attempted. The resulting HTML has no dependency on either checkout.

The bounded verification runners are explicit commands, never hooks: `verify-routes.mjs`, `verify-flight.mjs`, `verify-controls.mjs`, `verify-state.mjs`, `verify-expansion-runs.mjs`, `verify-expansion-puzzles.mjs`, and `verify-expansion-invariants.mjs`. Each writes its scoped evidence under `evidence/`. See [QA.md](QA.md) for the exact checks run, failures found and evidence limits. No core test suite or build was run for this isolated prototype.

## Status and continuation

Source created, standalone built, all eighteen simulated routes pass, and bounded input/state checks pass. Core integration is absent. Browser render, real feel, audio, Fold7, physical controller and owner acceptance remain pending. Deployment: none. See [current continuation](HANDOFF_EXPANSION.md) and [current Dot staging instructions](DOT_HANDOFF_EXPANSION.md). The candidate branch is `codex/bon3d-anatomy-20261201` only. Prior delivery history remains in the older handoff and checkpoint files.
