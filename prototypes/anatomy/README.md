# Bon3D/R Anatomy Lab

Open **[Bon3D-R-Anatomy-Lab.html](Bon3D-R-Anatomy-Lab.html)** directly in a browser. It is one self-contained offline file, with procedural Three.js geometry, original synthesized feedback and no network requests, installation or server requirement. WebGL2 is required. The first input or Begin starts the timer. Controls opens a guide for the current experiment.

This is a separate playable prototype candidate, not a core-game patch, canon ruling or balance document. Ten trials and one shared comparison yard are implemented. Browser rendering and actual device play were not observed because the prior browser permission denial was respected. Input-only simulation establishes route reachability, not human acceptance.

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

Required moves and rings are tracked separately. The finish only accepts a grounded arrival after both are complete. A fall restores the starting body and keeps solved steps for that attempt; Retry clears all attempt state. Parts are never lost. Standing inside a low roof is refused with feedback. No skull is restored and the hero does not speak.

## Controls

| Action | Keyboard | Touch | Xbox mapping |
|---|---|---|---|
| Move | WASD / arrows, camera relative | Left joystick | Left stick / D-pad |
| Jump / extra jump / hold glide | Space | JUMP | A |
| Grab / release / carry / throw | E | GRAB | B |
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

Only the comparison yard enables the kit selector. Changing kit starts a clean attempt on the same geometry. Eight kits span torso, legs, arms, Wing, Heart and combinations. The broad perimeter is always available; shortcuts offer different movement vocabularies.

Completed runs record elapsed time, recoveries, maximum speed/height, grabs, form changes, move timeline and sampled route. The comparison course shows the selected kit's prior best route as a dashed ghost. A local table compares kits. Export runs produces a JSON download, including the current attempt. Records use a unique lab storage key and never access campaign saves. If storage is blocked for a local file, session records and export still work. Device timing is exploratory, not a balance verdict.

## Local source and rebuild

- `model.mjs`: independent fixed-step motor and interactions.
- `courses.mjs`: all courses, kits, ring objectives and reversible atlas themes.
- `render.mjs`: procedural geometry, skeleton animation, state feedback, cameras and route ghost.
- `controls.mjs`, `shell.html`, `style.css`, `app.mjs`: input, interface, audio and lab records.
- `vendor/`: copied local Three.js 0.187.0 with its MIT license. No imported art.
- `build.mjs`: offline single-file packer, using an already installed local Rolldown.

Run `node prototypes/anatomy/build.mjs` from this checkout. It first looks for the local repo bundler, then the known installed bundler in the existing world checkout, read-only. Alternatively set `ANATOMY_ROLLDOWN` to an already installed `rolldown/dist/index.mjs`. No installation or network fallback is attempted. The resulting HTML has no dependency on either checkout.

The bounded verification runners are optional explicit commands, never hooks: `verify-routes.mjs`, `verify-flight.mjs`, `verify-controls.mjs`, and `verify-state.mjs`. Each writes its scoped evidence under `evidence/`. See [QA.md](QA.md) for what they do and do not establish. No core test suite or build was run for this isolated prototype.

## Status and continuation

Source created, standalone built, route/input simulation passed. Core integration: intentionally absent. Browser render, real feel, audio, Fold7, physical controller and owner acceptance: pending. Deployment: none. See [the unique handoff](../../docs/HANDOFF_ANATOMY_LAB_20261201.md) and [Dot staging instructions](DOT_HANDOFF.md). The candidate branch is `codex/bon3d-anatomy-20261201` only.
