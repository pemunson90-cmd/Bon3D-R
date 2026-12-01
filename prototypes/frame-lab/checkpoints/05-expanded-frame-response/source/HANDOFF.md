# Frame lab active checkpoint

Pat expansion in progress, 2026-12-01. Same branch/base as below. Before implementation,
the complete 0.3.0 source and artifact were preserved in `checkpoints/04-before-pat-expansion/`.
Assigned finish: stronger worst-case comparisons, four player-facing presets, clear frame-time
graphs, improved scene visuals and same-input response comparisons. No game runtime adoption.

Current new source: live handler-to-tick-to-submit response records and UI scaffold for presets,
graph windows/freeze/scrub, tail metrics and separate modeled response comparison. Independent
workers own replay/presets, scene and graph modules. Next executable action: integrate their
stable APIs into app.mjs, build 0.4.0 and preserve milestone05. No new verification is claimed yet.
Browser denial and Git metadata denial remain; no retry, permission changes or network use.

## Prior 0.3.0 delivery, historical

- Date: 2026-12-01. Branch: `codex/bon3d-frame-lab-20261201`. Base and current HEAD:
  `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`. No new commit.
- Assigned scope completed: isolated offline handheld rendering, frame scheduler and device
  quality lab. Delivery files are confined to `prototypes/frame-lab/`. No game integration.
- Current artifact: **0.3.0**, `dist/frame-lab.html`, 1,733,316 bytes, SHA256
  `01f90d31a2cbf3f30b2f2e241d373c57f87b9491354e188462de2f3039c7cc58`.
- Usable implementation: representative exterior snapshot; WebGPU/WebGL2 adapter; five views;
  four timing policies; fixed 60 Hz clock; three bounded quality envelopes; sustained-pressure
  hysteresis; actual decorative/CPU stress; pause/reset/stall/backend restart; live plots and
  counters; seven deterministic scenarios; JSON/CSV export and stored-trace Node replay.
- Evidence: offline single-file build and syntax passed. Three bounded timing/accounting/quality
  groups and four app interaction groups passed. Stored-trace CLI replay matched the full prior
  report exactly. Node interaction checks stubbed the DOM/graphics/RAF APIs. See `QA.md` and
  `evidence/`. No browser, GPU render, physical display cadence or target device was observed.
- Result example: mixed60 trace `60e73290`, all policies 1,597 probe ticks and checksum
  `0f40753e`. Synthetic modeled costs only, not game FPS or measured GPU/energy evidence.
- Preservation: early standalone at `checkpoints/01-offline-seed.html`; integrated source and
  artifact at `checkpoints/02-integrated-offline/`; final source/artifact in
  `checkpoints/03-verified-local/`. Earlier milestone notes remain in `checkpoints/`.
- Git blocker: one exact-path staging attempt failed with permission denied creating this
  worktree's `index.lock`. No retry, permission change, new commit or remote push. Exact current
  paths are `evidence/staging-paths.txt`; guarded local handoff is `GIT_HANDOFF.md`.
- Remaining acceptance: real browser rendering on both backends, responsive visual inspection,
  device loss, actual downloads, Fold7 cadence/heat/feel and owner acceptance. Browser denial
  remains in force. These are observation gaps, not synthetic results.
- Next executable action: authorized local integrator reviews the named paths and commits only
  this lab on the named branch if metadata access is available. Optional local host command is
  `node prototypes/frame-lab/scripts/serve.mjs 5186`; it does not open a browser. Future browser
  and device checks require restored permission. No deployment or runtime adoption is implied.
- No worker, test, browser or server continues asynchronously after this delivery. No other
  worktree, game runtime, main, permissions, user saves or deployment was changed.
