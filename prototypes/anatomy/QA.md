# Anatomy lab evidence

Candidate: `codex/bon3d-anatomy-20261201`, base `07f9a863bb56c8155aa5f7c257e669888c6e9634`. Identity: Anatomy Lab 0.1.0, 2026-12-01.

| Delivery state | Evidence |
|---|---|
| Created | Ten independent authored trials, one comparison yard, eight kits, a local motor, procedural renderer, controls and interface |
| Packaged | `Bon3D-R-Anatomy-Lab.html`, 651,619 bytes, SHA256 `6181f41e3181a170b97adbab015832b6586dee226a0a47648cba772c732127cf` |
| Integrated | Only within the standalone lab; no core-game integration or tuning changes |
| Simulated playable | All ten trials and three distinct comparison routes finish from authored spawns with ordinary input and zero falls |
| Input logic | Six bounded keyboard/touch/controller/cancellation/focus checks pass using explicit Node fixtures |
| State coherence | Headroom rejection, fall/retry recovery and 60/120-step agreement pass |
| Browser observed | No. Prior permission denial respected; no alternate browser, origin, screenshot or headless browser attempted |
| Human/device accepted | No. GPU output, visual layout, feel, audio, physical touch, Fold7 and Xbox remain unobserved |
| Git | Staging denied at `.git/index.lock`; no stage, commit or push claimed |
| Deployed | No |

## Bounded evidence

`evidence/routes-worker.json` records nine input-only routes at 120 Hz, including coordinates, rings, sockets and events. `evidence/routes-flight.json` records the other four routes. The scripts import the actual course and motor modules. They do not teleport, inject unlocks, set positions or mark objectives complete. Their world-relative inputs bypass the physical device and UI layers; they therefore prove route reachability only.

| Trial | Verified outcome |
|---|---|
| 01 Long Arm | Bank-edge jump, catch, swing through ring, upward release, far-bank finish |
| 02 Social Climber | Two reels and mantle arcs, both rooftop rings, high finish |
| 03 Manual Handling | Carry, throw, physical socket latch, shutter crossing |
| 04 Leg Day | Timed landing chain and three ascending rings |
| 05 Rib Cage | Charged roll, compact tunnel, slope crest and bounce landing |
| 06 Sea Breeze | Wing opens, catches rising draft, collects high ring, lands on lighthouse |
| 07 Attractive Nuisance | Heart pulls side-shelf relic into pedestal and opens tomb route |
| 08 Hang Time | Swing window, upward release, Wing flight ring and observatory landing |
| 09 Growth Spurt | Heart plants seed, real ledges/holds appear, two climbs reach crown |
| 10 Full Body Service | Torso rev/hatch/ramp, airborne reassembly, Wing transfer and landing |
| Comparison | Legs outer path, torso low passage plus bounce, Heart socket shortcut on identical geometry |

`evidence/controls.json` retains both input runs. The first passed five of six questions and found that toolbar focus could suppress touch movement. The fix gives a touch action or joystick press canvas focus; the second passes all six. Fixtures cover key edge/held behavior, both Shift keys, concurrent joystick/JUMP/GRAB, independent release, cancellation, blur, hidden document, controller disconnect, UI priority and focus restoration. These are synthetic Node EventTarget/DOM fixtures, not browser event propagation or physical touch evidence.

`evidence/state.json` addresses three remaining questions: reconstruction is refused under the actual service hatch; ordinary movement off a pad recovers with kit intact and Retry clears attempt state; a one-second movement differs by about 0.0084 m at 60 versus 120 simulation steps. It is not a comprehensive physics proof.

`evidence/build.json` is the final pack receipt. `evidence/package.json` records syntax/structure checks and source hashes. Build tooling was read from the existing local installation; no dependencies were fetched. No core suite, CI, hook, paid service or deployment was used.

## Scoped Coherence Pass

- **Intent to state:** kit capabilities are independent of current form. Folding legs leaves ownership and equipped specialty parts intact. Featured actions alter momentum, grip, geometry or objects rather than only counters.
- **Inputs:** all required actions have keyboard, touch and controller mappings. Input edges are consumed once at a fixed simulation step. Simultaneous pointer ownership and cancellation are represented; physical event delivery remains pending.
- **Body to collision:** torso fits 1.2 m passages; upright reassembly is rejected there. Climb grips sit outside ledge faces. Mantles use a jump arc and collision checks. Slope mesh vertices match the motor's slope equation.
- **Camera/render:** follow and overview cameras, orbit, recenter, camera shortening, actual rope endpoint, folded legs, arm poses, Wing spread, target outline, Heart tether, socket state, translucent growth previews and finish readiness are wired to simulation. Static source inspection only; actual frames were not viewed.
- **HUD/feedback:** action and ring conditions are shown independently; completion requires a grounded arrival. Controls includes the current trial's steps. Sound is optional synthesized feedback, unlistened to. Pause, help, retry, completion and errors have explicit states.
- **Records/replay:** unique lab storage contains only run metrics and sampled paths. No campaign save read/write. Export preserves the session if local-file storage fails. Dashed ghost is a prior best route, not deterministic replay or device evidence.
- **Actual outcome:** all authored trial routes complete in simulation. Usability, presentation and feel still require owner play.

## Refinements discovered during construction

- Wind acceleration 19 could not overcome gravity 22 while lifting. Draft acceleration is 32 in this lab, and an opened Wing stays open while rising. The lighthouse route subsequently completes at about 5.58 simulation seconds. These are lab constants only.
- Interior-roof holds risked line-of-sight or wall conflicts. Holds moved to the leading edge, and both climb courses complete via collision-tested mantle arcs.
- An early catch in the first swing produced a long rope and stalled at x9.66, y-1.32 below the bank. The first swing-to-Wing driver also missed its swing ring. Bank-edge takeoff and rising catch give a shorter rope; revised guide and drivers now finish both routes. No claim that every release timing works.
- Touch focus behavior was fixed from a failing bounded reproduction. All actual device checks remain pending despite the fixture pass.
- Final static parsing caught a packaging defect: using a replacement string substituted literal dollar sequences from bundled code into the HTML. Replacement callbacks now preserve every byte, and the packer parses the resulting inline script before writing it. The corrected 651,619-byte file passes package validation. The earlier milestone-1 HTML is retained as a failed historical pack, not a usable fallback.

## Owner acceptance still needed

Open the standalone file and experience at least one swing/release, the two-stage climb, crate throw, leg chain, wind ascent, growth route and full-body relay. Use the comparison yard with two or more kits. Inspect camera clearance and body readability, simultaneous touch and pause/retry behavior, controller reconnect, audio, file-mode record persistence/export, portrait/landscape layout and Fold7 performance. These are future manual checks, not completed evidence. Do not deploy or integrate until separately authorized.
