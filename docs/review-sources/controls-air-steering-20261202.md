# Torso jump steering

Branch `codex/dot-feature-controls-20261202`, clean base `33ed6a8e350e15b696607d4f57b45a5e574c39d2`.

## Goal

Give a moving torso proportional sideways control after takeoff. The grounded motor already accepts fine analog input. The airborne motor discards the first 5% after the device dead zone, then gives every sideways request the same acceleration when the existing roll is faster than the stick target.

Measure horizontal travel across the launch line during the same twelve airborne ticks of a 6.5 m/s rolling jump. A quarter stick should produce 15 to 35% of the full-stick displacement, a 2.5% stick should give a small measurable correction, and neutral should coast. Full-stick displacement and forward velocity should match the baseline. Compare camera-relative inputs through real Chromium touch contacts and a simulated standard gamepad in offline standalone files using temporary browser profiles. Include a landing in the playable. This lane owns only the airborne torso motor, its focused verification and a uniquely named playable.


## Motor checkpoint

Pat's first playtest in PDD P30 liked the torso's momentum and found it awkward to steer. That made keeping neutral and full throw important. The Mario 64 airborne source uses stick magnitude in airborne forward and sideways control. That observation changed this build: scale the existing torso air acceleration and yaw limits by post-dead-zone magnitude. Keep its launch velocity and existing speed cap. This is an original three-expression adjustment to Bon3D/R's motor. [Airborne actions](https://github.com/n64decomp/sm64/blob/master/src/game/mario_actions_airborne.c)

Miyamoto described the difficulty of judging jumps in 3D when developing Mario 64. Measure where the body lands after the player releases the stick. [Developer interview excerpts](https://nintendoeverything.com/1996-interview-with-miyamoto-super-mario-64-developers-available-in-english-for-the-first-time/)

I viewed six frames (0, 25, 52, 78, 99, 123) of the 133-frame Super Mario 64 triple-jump gameplay GIF. At frame 52 the shadow is still visible by the fence, then Mario rises past the wall and comes down onto the darker ledge. The sequence shows how landing position reads against scenery. It provides no measurement of stick throw. The browser check therefore samples the game's actual street landing as well as the airborne position. No reference images or code were bundled. [Gameplay clip](https://www.mariowiki.com/File:Normal_Triple_Jump_SM64.gif)

The baseline offline file on WebGPU recorded 0, 0, 11.898 and 12.257 cm laterally at twelve frames for neutral, 2.5%, 25% and full throw on both devices. The two largest throws landed 46.113 and 48.083 cm off line. Even the 2.5% request rotated the body 90 degrees. The focused regression failed on the old motor at the fine-steering check. On the candidate all seven movement tests and the typecheck passed.

## Playable checkpoint

[Open the standalone](../../build/Bon3D-R-Torso-Air-Steering.html) in a disposable browser profile for the comparison. The file is 1,247,459 bytes with SHA-256 `568799ebf6ba8c3d228fff65ca8ecb518d41e34a02c908bd3deeb39890a826e5`. Motor commit `75eabbf` contains the integration hunks. The sole runtime overlap is `src/sim/player.ts`, in `Player.step` at the facing and airborne acceleration calculations. The candidate uses the base game's existing save namespace, so use separate profiles for manual A/B on a shared origin.

| Sideways stick after launch | Baseline travel at 12 ticks | Candidate at 12 ticks | Baseline landing offset | Candidate landing offset |
| --- | ---: | ---: | ---: | ---: |
| Neutral | 0 cm | 0 cm | 0 cm | 0 cm |
| 2.5% | 0 cm | 0.31 cm | 0 cm | 1.20 cm |
| 25% | 11.90 cm | 3.04 cm | 46.11 cm | 11.91 cm |
| 100% | 12.26 cm | 12.26 cm | 48.08 cm | 48.08 cm |

At twelve ticks, quarter-stick forward velocity rose from 5.321 to 6.214 m/s, with 25.8 degrees of turn instead of a full right angle. Neutral retained 6.500 m/s. Full throw gave 5.369 m/s on both builds. The small and large corrections in the table are raw post-dead-zone requests. Both device paths agreed to the precision shown.

The replay loads a synthetic post-Francis town save via Continue, positions the torso on Dead End's cobbles facing along the street, then runs the game's normal input, camera, simulation, feedback and rendering loop at controlled 60 Hz. One finger rolls, the other jumps, then the first moves sideways. The gamepad uses raw browser axes and button A. The analog comparison uses a fixed camera yaw. A separate W, Space and D jump lands with the normal chase camera enabled. Every run used a fresh offline Chrome profile. Per file and renderer the replay counted four trusted movement contacts and four trusted jump contacts. The output reported zero page exceptions and zero HTTP requests. [Chromium touch dispatch](https://chromedevtools.github.io/devtools-protocol/tot/Input/#method-dispatchTouchEvent) and [Gamepad axes](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad/axes)

Evidence: [baseline WebGPU](../qa/controls-air-baseline.json), [candidate WebGPU](../qa/controls-air-candidate.json), [candidate WebGL2](../qa/controls-air-webgl.json), [quarter-stick frame with both fingers active](../qa/screens/controls-air-quarter.jpg). This is browser touch emulation and simulated gamepad polling. Physical Fold7 thumb travel, controller feel, audio, latency and owner acceptance remain open.

### Independent evaluation

Run `node scripts/review-torso-air.mjs --baseline` and `node scripts/review-torso-air.mjs` from this checkout. Add `--gl` for the WebGL2 run. The harness uses local Chrome and locally available `playwright-core` (tested with 1.58.2), or `LAB_PLAYWRIGHT` pointing at that module. The seven-test movement suite and TypeScript check passed. Vite built 58 modules. The repository packer inlined both generated assets with the destination set to the unique controls filename.

For an independent feel check, start at the Dead End signpost, roll toward the well, jump and make a shallow sideways correction against a cobblestone seam. Repeat with full stick on the same line, then try the light correction on a downhill launch. Judge how easily the thumb can find the shallow correction and whether the body turns enough to communicate it before landing.
