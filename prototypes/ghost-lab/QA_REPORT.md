# Ghost lab 0.2.0 expansion evidence

2026-12-01. Current artifact: build/Ghost-Lab.html, 917,057 bytes, SHA256 `80cb014fa7db1dffa87f4b2e81b617a8ce24bf499fa717c16510e89c28ae8d4c`. Local build, strict typecheck and packed-script/source-hash checks passed. No browser or GPU execution occurred.

The original working source/build was preserved before editing in checkpoints/pre-alternate-route-0.1.0-20261201.zip. A named intermediate integration checkpoint was then preserved. The final source/build/evidence is in checkpoints/alternate-route-final-0.2.0-20261201.zip, with its adjacent SHA256 file. Earlier archives are untouched.

## Current player-path comparison

| Path | Gate-to-gate length | Finished score | Recorded trajectory | Result |
| --- | --- | --- | --- | --- |
| Original Marrow Circuit | 136.16 m, 8 gates | 1,317 ticks / display 0:21.95 | 1,317 inputs, 1,318 poses | Previous sample tape remains identical and compatible. |
| Long Way Home, normal | 394.37 m, 19 gates | 3,526 ticks / display 0:58.76 | 3,526 inputs, 3,527 poses | Ordinary inputs clear both low tunnels and all three hop bars. Actual horizontal travel: 377.85 m. |
| Long Way Home, repeated against prior completed ghost | Same route | 3,526 ticks | Every frame and pose identical to normal | All 19 cumulative and sector differences are zero. Tie leaves the original PB. |
| Long Way Home, pause/reset/retry | Same route | 3,526 ticks for the fresh retry | Every retry frame and pose identical to normal | Pause at tick 562 freezes player, ghost, inputs, splits and time over 120 step calls. Reset stores one partial; retry carries it. Only the completed retry earns PB. |

The alternate is 2.90 times the original gate-to-gate length. The scripted score is 2.68 times longer. These are route and simulation measurements, not a human skill target or real-time feel claim. The partial ghost exists through tick 562 and disappears at tick 563. It has four reference splits; later gates have no delta instead of a fabricated zero.

Final cumulative long-route ticks: 99, 247, 409, 547, 714, 960, 1159, 1385, 1626, 1804, 2029, 2280, 2503, 2731, 2875, 3099, 3296, 3440, 3526. Full comparison and pause poses are in qa/expansion-comparison.json. The final input tape is qa/long-reference-attempt.json.

Synthetic UI events on the actual app/input bundle confirmed route selection, 19-ring metadata passed to the view, locking route changes during live/pause states, Reset selecting the partial rival, immediate Retry via T/X, and a 12-tick delayed retry showing `0.20s behind`, `0.20s slower` and `+0.20s`. The status changes when the partial ghost ends. Cross-course histories, PBs and ghosts stay separate. These checks used a recording renderer stub, not a browser.

## Exact verification run in this follow-up

| Command | Executions | Scope and result |
| --- | --- | --- |
| node prototypes/ghost-lab/verify.mjs | 1 | Five retained baseline headless checks passed on the integrated expansion, including the exact 1,317-tick classic sample. |
| node prototypes/ghost-lab/verify-ui.mjs | 2 | Three synthetic UI/input checks passed each time. The second run verifies the final route compatibility ID and current app bundle. |
| node prototypes/ghost-lab/verify-expansion.mjs | 5 | Three bounded route/replay/score checks passed each run. Iterations described below; latest output is qa/expansion-output.txt. |
| node prototypes/ghost-lab/typecheck.mjs | 2 | Strict source typecheck passed at integration and final packaging. |
| node prototypes/ghost-lab/build.mjs | 2 | Offline integration and final artifacts built successfully. |
| node prototypes/ghost-lab/check-artifact.mjs | 2 | Each corresponding packed artifact passed syntax, source hashes, embedded asset and license checks. |

There are eleven distinct current checks across the three bounded test files. No full repository suite, hook test, installed service, network call or browser run was used. The five expansion executions were: initial direct follower on the draft (4,159 ticks); a temporary deliberate steering experiment with the same layout (3,553); restored direct follower to preserve initial evidence (4,159); direct follower after moving the return ring (3,526); final compatibility-ID rejection verification (3,526). No bot steering detour remains in the final follower. Initial output/comparison/tape are preserved under qa/expansion-initial-*; the intermediate deliberate-steer result is recorded here, not presented as final route evidence.

## Scoped Coherence Pass and correction

The initial long-route arrows approached the inner post awkwardly. The direct-input follower still completed, but its return sector took 826 ticks. Moving only that route's return gate to (0,-28) makes the guide clear the post and reduces that sector to 224 ticks. The original circuit and motor remain unchanged. The draft ID `long-way-home-1` is rejected by the final importer; final ID is `long-way-home-2`. This avoids silently interpreting an old draft tape on changed geometry.

Course data now supplies the same gates, collider dimensions and bounds to simulation and view. The renderer's course-swap path releases its old meshes/materials/textures and adapts the overview to the larger island; both low canopies have independent fade logic. Those geometry/camera/resource observations are source inspection only. The UI exposes both routes, course-specific records, prior-rival identity, exact common-gate comparisons and partial-ghost expiry. Local replay stores its comparison snapshot, while export retains only deterministic input data. No save backend, global telemetry, encounter AI or production world was changed.

Created and integrated locally: yes. Offline artifact built and syntactically verified: yes. Ordinary-input routes, timing and UI interactions synthetically observed: yes. Actual browser play, WebGPU/WebGL2 device success, sound, Fold7/Xbox feel and owner acceptance: unobserved. Deployment: unchanged. Git metadata remains denied; no retry or permission bypass occurred this follow-up.

## Historical 0.1.0 evidence

The following records the earlier delivery. Its artifact is retained inside the pre-expansion and milestone-2 checkpoints; the current build is identified above.

# Ghost lab evidence

2026-12-01. Ghost Lab 0.1.0. The verification set is bounded to this lab, as explicitly authorized by Pat. No repository-wide suite, hook test, browser, external service or deployment ran.

## Results

| Check | Result | Evidence |
| --- | --- | --- |
| Offline artifact build | Passed. 906,756 bytes. SHA256 `35bb288f543ab0f26aca0e758d6c23dd766f0cf1a85257287007f89bba4cb25b`. | build/Ghost-Lab.html, build/build-info.json, build/SHA256SUMS.txt |
| Strict TypeScript check | Passed for app, input, core, renderer and transitive production motor imports. | qa/typecheck-output.txt |
| Five headless simulation/replay checks | Passed. Ordinary-input route completed in 1,317 ticks / 21.95 s, with 1,318 poses. | qa/core-output.txt, qa/route-evidence.json |
| Two synthetic event/DOM checks | Passed. Actual app/input code executed in a Node VM; only the renderer module was replaced with a recording stub. | qa/ui-output.txt |
| Packed artifact integrity | Passed. Actual inline script parses, all build input hashes match, one inline script, inline stylesheet, no external asset elements, unique HTML IDs, three.js license included. | qa/artifact-output.txt |

The complete route's cumulative gate ticks are 99, 247, 409, 569, 894, 1087, 1231 and 1317. The route follower uses ordinary directional inputs and a real jump at the bar; it never teleports or edits the motor state to complete a gate. Its export is preserved as qa/reference-attempt.json for optional import. The controller initially missed the bar's jump window; the observed obstruction led to an earlier jump input. No course geometry or player tuning was relaxed to pass that route.

The five simulation checks answer these delivery questions:

1. Can ordinary input complete all eight rings, and do final tick, input count, trajectory endpoints and splits agree?
2. Does countdown exclude scored time, does pause freeze it, does reset retain only an incomplete attempt, and do tied times preserve the existing PB?
3. Do rev charge/release, form change, jump, extra jump and held glide reproduce identical per-frame motion and trajectory when their input tape is replayed and imported?
4. Do 30 Hz and 120 Hz render-frame partitions produce identical 60 Hz input/pose sequences, and does a long frame interruption pause without dropping scored ticks?
5. Does import recompute score and trajectory, ignore forged score fields, and reject incompatible/malformed input and frames following completion?

The two UI checks answer whether keyboard, independent multi-touch holds and standard pad buttons produce one-shot/held input correctly, and whether the actual interface handlers connect countdown, pause/resume, reset, retained partial history, watch, seek, single stepping, playback speed, replay exit, camera selection and rerunning against the last ghost. A paused ghost's pose remains unchanged. Ghost selection and Watch are disabled during a live attempt. Standard pad Menu and View route through the app once per press.

## Scoped Coherence Pass

| Layer | Inspected connection |
| --- | --- |
| Intent and outcome | Ordered route, completed score, PB/last rival, watch and repeat are present in the same interface. Off-course and timeout attempts cannot earn a PB. |
| Simulation and score | Existing Player motor and ordered colliders; initial pose at tick zero; one input per active tick; counted final gate tick; pause/countdown outside scoring. |
| Inputs | Keyboard, touch and pad use the same SimInput fields; jump edge separate from hold; world north remains screen-up in both cameras; rev/brake and form labels track the visible body. |
| Camera and geometry | Both cameras retain a fixed orientation; obstacle meshes use the exact collider centers/extents; low canopy fades when it covers the player; ground footprints show ring capture areas. These are source-inspected, not visual observations. |
| Animation and feedback | Headless torso roll, legs and glide wing follow poses; cyan ghost never owns collision; gold next ring and arrows follow nextGate; charge bar, speed, timer, split and notices follow the same trial state. |
| Audio | Optional generated countdown/gate/finish cues, off by default. No audio was listened to or asserted by the synthetic harness. |
| History and replay | Six recent records plus retained PB; partial resets stay unscored; fixed race rival; manual local export/import re-simulates inputs; no production saves or global telemetry. |

## Found and fixed

- Packed HTML initially used a replacement string that interpreted dollar/backtick sequences inside bundled JavaScript. The first milestone bundle was therefore syntactically invalid despite a successful bundler command. The packer now inserts source through callbacks; the actual packed script passes parsing. Historical failure is documented in qa/milestone-1-packing-failure.md and preserved in checkpoints/milestone-1.zip.
- Input tape validation now explicitly bounds button bitfields before bitwise checks, rejecting large integers that could wrap into valid bits.

## Limits

The user reported denied browser permission in related runs. No browser, screenshot path, alternative browser surface or GPU execution was attempted. These checks do not establish appearance, renderer/backend success on a device, frame rate, real-time feel, sound quality, real Fold7/Xbox behavior, download/file-picker browser behavior or owner acceptance. No production integration or deployment is claimed.

Created: yes. Isolated source integrated and packed: yes. Ordinary-input lap and UI loop synthetically observed: yes. Actual browser play: unobserved. Owner acceptance: pending. Deployed: no.
