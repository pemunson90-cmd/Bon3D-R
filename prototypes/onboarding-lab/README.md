# Bon3D/R onboarding lab

Open [Bon3D-R-Onboarding.html](build/Bon3D-R-Onboarding.html) in a browser with WebGPU or WebGL2. It is a self-contained offline file. No install, server, account, network connection, or existing game save is required.

Choose **Play with optional prompts** or **Play without prompts**. Both play the same route. Pause lets you change prompts, aim assist, sound, and reduced motion, return to safe ground, or start over. Sound is initially off. Without prompts, world signs, control labels, action availability, and mechanical feedback remain; coaching and automatic text popups disappear. Inspecting a route board is always a deliberate action.

This is a first-ten-minutes onboarding study using existing places and mechanics. It has no forced timer. Ten minutes is a proposed exploration and retry session, not a measured playtime. An optimal scripted route is much faster. No campaign files, unlock order, lore, NPC dialogue, powers, worlds, saves, or deployments changed.

## Expanded first-visit loop, v0.3

The original compact route remains playable. A 112 by 70 m southern practice area now adds a longer loop and two physical approaches. Both begin with the four numbered rings and the original stopping bay.

- **Outer rings:** follow the round amber marks through rolling practice, Poke the south thorn gate, borrow legs at the shared stand, jump the high step, collapse through the rib-marked cut, and circle the overlook to the station. The overlook can be skirted. Ride to Belfry, return, open the station-side latch, and follow square marks home. Brake in the starting bay to close the first visit.
- **Inner triangles:** take the mint triangle trail to a separate thorn gate, the shared legs, and the high step. Stay upright on the north bypass. Ride Scenic or Express, then follow the return marks to the east mouth of the low cut. Its first crossing can be east to west. Open the return cut and brake at home. This route was traced without sign interactions or coaching.
- **Optional advanced practice:** interact at the Rev Circuit post to charge, steer through five diamond pads, and brake in its finish bay. The Body Relay combines high jump, collapse through the pipe, reassembly, another high jump, and Poke on an elevated target. Both record best times and can be restarted; neither gates transit or the first-visit loop.

World signs use shape and text as well as color. Return signs call out an unfinished low crossing; the home board reports the next unfinished lesson instead of falsely promising completion. Inspectable route boards show a plan derived from current collision geometry, including opened gates. [ROUTE_MAP.svg](ROUTE_MAP.svg) is a static plan of the fresh layout, not a play screenshot.

Five-action completion and closing the first-visit loop are separate milestones. Closing the loop requires a transit return and braking at home. No forced waiting, countdown failure, or campaign reward was added. No-prompt mode can be used on either physical approach.

## Playable examples

| Example | Do it | What changes |
|---|---|---|
| Movement | Roll through four numbered rings, steer the circuit, brake in the bay. Try revving and bouncing. | Rings acknowledge traversal. The bay records a completed loop; interact there to repeat and compare your time. |
| Poke | Face the brambles and thrust at close range. Two side targets offer repeatable aiming practice. | Actual collision is removed only by a successful Poke. Rev Roll cannot clear it. A directional strike marker and cooldown meter show readiness. |
| Body parts | Borrow the legs, hold Jump to clear the high step, then swap freely. | Visible legs, jump height, speed, and collision change together. The torso cannot clear the high step. |
| Shortcut | Inspect the route board or read the environmental signs. Collapse to fit the low cut, or walk the longer north route. | The 1.26 m roof blocks standing, including assembly inside it. Both routes reach the same station; the cut works on return too. |
| Transit | Board at Dead End, select Express or Scenic before the fork, and arrive at Belfry Works. | The cart follows the existing rail graph. Return is playable. Scenic has the existing three hop bars and records clean hops. Clipped bars cost ribs; every boarding restores four. |

The practice legs and transit access are lab fixtures. The Rev Circuit and Body Relay store practice times only. The real game still awards these through its existing progression. Finishing the five examples leaves the route open for revisits, loop practice, aim practice, and both train branches.

## Controls

| Action | Keyboard | Xbox-style pad | Touch |
|---|---|---|---|
| Move | WASD or arrows | Left stick or D-pad | Movement pad |
| Jump / cart hop | Space, hold for full jump | A | JUMP |
| Poke | F | X | POKE |
| Swap legs / torso | C | LB | SWAP |
| Borrow / read / board / repeat | E | B | ACT |
| Brake / hold then release to rev | Shift | RT | REV |
| Cycle four camera views | V | R3 | Camera |
| Rail choice | Left / right | Left stick / D-pad | Movement pad left / right |
| Pause | Esc or P | Menu | Pause |
| Menus | Tab and Enter | D-pad and A; B returns | Tap |

Movement follows the selected camera view. Rail choice uses raw left/right. Blur pauses the run and releases inputs. No controller rumble or free camera is provided by this study.

## Local development

From the repository root, using Node 24 and an already installed local Vite 8.4.0:

```powershell
node prototypes/onboarding-lab/scripts/build.mjs
node prototypes/onboarding-lab/scripts/verify.mjs
node prototypes/onboarding-lab/scripts/verify-expanded-routes.mjs
node prototypes/onboarding-lab/scripts/verify-controls.mjs
```

The default build tool path is the existing sibling world checkout's `node_modules`. It is read only. To use a different existing installation, set `BON3D_LOCAL_MODULES` to its absolute `node_modules` path before building. The script never downloads dependencies. All generated output stays here. Intermediate `dist/` files are retained; the deliverable is the single HTML in `build/`.

`vendor/sim/*.ts` are frozen source copies. The build emits `.mjs` versions for the prototype and Node checks. It does not import or mutate the live game runtime. Three.js is vendored with its MIT license. See [PROVENANCE.md](PROVENANCE.md).

See [QA.md](QA.md) for exact evidence and limitations, [HANDOFF.md](HANDOFF.md) for the active continuation checkpoint, and `checkpoints/` for the early playable and incremental source snapshots. The v0.2 source and artifact were preserved before expansion in `m4-pre-expansion-v02-20261201`; `m5-expanded-routes-20261201` captures the first passing expansion. This lab is built and synthetically exercised. Browser play, visual quality, audio, Fold7, physical Xbox controls, accessibility, pacing, and owner acceptance remain unobserved. Browser permission was not requested or bypassed.
