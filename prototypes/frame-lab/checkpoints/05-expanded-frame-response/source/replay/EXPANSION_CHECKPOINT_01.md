# Replay expansion checkpoint 1

Date: 2026-12-01. Branch: codex/bon3d-frame-lab-20261201. Owner-authorized expansion from checkpoint 04.

Created four player preference presets in core/presets.mjs, using only existing timing and quality
profiles. Added bursty long tasks, alternating CPU/fill pressure, sustained overload and callback
jitter to the existing exogenous deterministic replay. Existing scenario construction is preserved.

Next action: implement the separate same-input responsiveness model with CPU blocking, a bounded
two-frame GPU queue and explicitly estimated display readiness. Keep simulation, submission and
estimated visibility delays separate, with hidden and coalesced sample accounting. Root owns UI and
artifact integration. No browser, network, game runtime, external worktree or Git metadata touched.
