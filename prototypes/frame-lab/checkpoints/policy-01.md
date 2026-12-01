# Policy core milestone 1

Date: 2026-12-01. Branch: codex/bon3d-frame-lab-20261201. Starting repository HEAD reported f3363cf.

Created local ES modules for a bounded 60 Hz simulation scheduler, phase-stable render deadlines,
explicit device quality envelopes and seeded replay comparison. Source is confined to
prototypes/frame-lab/core and prototypes/frame-lab/replay. No game runtime, input, geometry,
streaming, storage, other checkout, browser, Git metadata or network was changed by this worker.

Read authority: root AGENTS.md, front PDD amendment, src/main.ts frame loop and src/render/renderer.ts.
Existing runtime uses a five-step 60 Hz accumulator and a DPR cap of two. This lab does not integrate
or replace that runtime. Quality defaults are experimental, reversible lab policies.

Current modules are written, not browser-observed. Root owns first offline artifact and integration.
Next action: run a small Node-only scheduler/replay smoke check, fix any specific failures, and report
stable API and evidence to integration owner. No asynchronous work is claimed.
