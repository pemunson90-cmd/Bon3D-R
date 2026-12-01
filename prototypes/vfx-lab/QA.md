# VFX lab verification

## Current relay delivery: vfx-lab.0.3.0

Preserved first: `checkpoints/followup-baseline-v0.2.1-20261201/` contains the unchanged prior build, source/docs ZIP and evidence. Its playable SHA256 still matches the earlier delivery. No named checkpoint was overwritten.

Current playable: `Bon3D-VFX-Lab.html`, 77,588 bytes, SHA256 `87929dac80516b86db047f2d8e8e78dbf632b6496d8f00b45c35f5f64daee8ef`. `evidence/build.json` and `evidence/verification.json` identify the same packed bytes.

Exact application checks run for this follow-up, in order:

```powershell
node prototypes/vfx-lab/build.mjs
node prototypes/vfx-lab/verify.mjs
```

The build passed. The verifier passed all 9 of 9 groups on its first expanded execution. No further application checks were run. The five existing groups remain, covering offline packaging, original Poke/interaction eligibility, Classic 5 in all six presentations, original effect drawing commands, and packed-page input/replay. Four groups were added:

1. Ten-step relay, using movement ticks and ordinary actions through both bays, all three styles and both motion settings. Every presentation completed with identical outcomes, one deliberately induced base-hazard retry, one relay seal, and clean restart. The scripted time was 21.2392s versus 10.4416s for the existing script. These are simulation times, not human play-time estimates.
2. Timing boundaries: 0.35s early exit fails, 0.25s late exit succeeds; near-field distances 93, 67 and 73 distinguish too far, caught and near miss. A swept shallow chord is caught despite clear endpoints. Mixer attempts without a Poke and with only 0.275s for a 0.28s Poke fail and remain retryable.
3. Grouped rendering: clearance, Poke and sync reward have one timestamp/batch and separate rows in preview and live-world command recordings. New late/near shapes and three styles differ. Reduced icons have stable geometry; labels remain through 3.19s and clear after 3.20s. Full composition clears after 2.80s. Synthetic text bounds and intensity variants were checked. No browser font/layout claim follows from these bounds.
4. Packed annex controls: route and practice selection, touch arming, keyboard movement, pointer cancellation/lost capture, live countdown, and a real simulated mixer hit. The full group survives history, transcript, scrub at 3.19s, and replay while the course remains paused. Returning to the original classic route remains available.

Source inspection before that run corrected duplicate caught events, an update-boundary Poke acceptance bug, the practice seal check mark, and a mismatch between reduced-motion group hold text and renderer duration. These were integrated before the single expanded verification run. No measured latency or frame-rate improvement is claimed.

Scoped Coherence Pass: fixture eligibility, exact warning/active intervals, marker movement and facing, keyboard/pointer actions, fixed bay transfer, drawn boundaries and target/pad, stable DOM countdown, cue grouping, per-route results, once-only seals and reset paths were considered together. The mixer does not award a success before the entire active interval clears. Failed reads do not advance. The cue transcript and longer static composition hold supplement the small canvas on narrow displays; actual responsive readability remains unobserved.

Checkpoint `followup-relay-m1-20261201` preserves the first expanded integration before verification. `followup-relay-verified-v0.3.0-20261201` preserves the verified source, artifact, docs and evidence. All existing snapshots remain.

No browser, browser automation, alternative surface, production suite, network dependency, paid/cloud service, permission change or deployment was used. Actual pixels, file opening, layout, physical touch, controller, audio, frame rate, animation feel and owner acceptance remain unobserved. The existing Git index denial was respected without another metadata-write attempt. Exact paths are in staging-paths.txt.

## Earlier v0.2.1 evidence, preserved

Bounded authorization: build plus a few key interactions, synthetically. No browser permission was requested or used. No production build or test suite is relevant to this standalone artifact.

Milestone 1: the offline HTML built successfully with Node, 25,072 bytes. SHA256 `ae3e24b1b030a729a12f525058743d06f41a7142167d402a669a9c3c251d7ea1`. Preserved at `checkpoints/Bon3D-VFX-Lab-m1.html`.

Milestone 2: integrated three distinctive renderers plus delayed Poke outcomes, blocked contact, correct interaction eligibility, complete danger active interval, cue inspection and session results. Preserved at `checkpoints/Bon3D-VFX-Lab-m2.html`, build identity `vfx-lab.0.2.0`, 50,161 bytes, SHA256 `900948bd935db92f43388ef2474755e88f75e94a02ee19e3a0ac07fb889e682e`.

Final artifact: `Bon3D-VFX-Lab.html`, build identity `vfx-lab.0.2.1`, 50,158 bytes. SHA256 `c33c60d3a97de5e66e22ac2541ede77ebfd0ac9771bb3e477f6e9d96cebd3bb5`. Authoritative machine evidence lives in `evidence/build.json`, `evidence/verification.json` and `evidence/verification.log`.

Milestone 3: the authorized five synthetic check groups passed against the packed artifact:

1. Packaging: three inline scripts, no external references, network or storage APIs, runtime imports or unfilled placeholders.
2. Eligibility: Poke confirms after the 0.28s active window; recovery lasts 0.5s; hit, miss and blocked remain distinct; premature lever and reward interactions cannot succeed.
3. Challenge: ordinary tick-based movement traverses all five stations across three styles and both motion settings. Each script deliberately fails danger once, leaves and retries, then collects one seal and resets. All have the same outcome and 10.4416s synthetic simulation time. This is not a human completion-time estimate.
4. Drawing: all 12 cue kinds produce finite Canvas commands with balanced context state; styles use distinct drawing commands; reduced preview stamps are static and their labels remain visible at 1.39s. Miss geometry is intentionally shared for readability. Recorded command counts are not GPU draw calls or FPS evidence.
5. Page wiring: packed app boots in a fake DOM, four canvases connect, keyboard movement and action inputs work, range inputs retain keyboard focus, pointerup/cancel/lost-capture clear movement, two held movement pointers retain independent ownership, pointer click does not duplicate action, pause/blur release inputs, preview scrub/replay stays separate from paused course, history and a Mixed-settings route result are populated.

The first execution passed all groups. Final source review corrected the HUD's generic unavailable state from "out of reach" to "not ready", because a used object can still be nearby. The bounded five groups were repeated once against the rebuilt final artifact, with a new assertion for the used-lever label; all passed again. The final evidence includes the checked artifact hash. No production tests ran.

Scoped Coherence Pass: fixture intent, actual range and action state, keyboard/pointer paths, fixed camera, drawn contact/guard/lever/seal state, HUD, silent feedback, replay clock and route completion were inspected together. Readiness cannot claim an already-used lever or a locked reward is usable. Consumed live thrust and hazard phases suppress obsolete labels even when comparison previews hold longer. A caught danger cycle must be rearmed by leaving the circle. There are no saves or audio to integrate.

Not observed: rendered pixels in a browser; opening through file://; browser layout at desktop or phone sizes; real simultaneous touch or pointer capture; Fold7; controller; animation feel; audio; performance or FPS; owner acceptance. Node VM and recorded drawing commands cannot establish those outcomes. No deployment or production integration is performed.

Git: the one exact-path staging attempt failed at index.lock with Permission denied. No retry, permission change, commit or push. See GIT_HANDOFF.md and staging-paths.txt. Files and source archives remain on disk.
