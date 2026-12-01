# Onboarding lab active checkpoint

2026-12-01. Branch `codex/bon3d-onboarding-lab-20261201`. HEAD/base `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`. New work is uncommitted because Git staging was denied at the worktree `index.lock`. Do not retry or alter permissions. Exact paths: [STAGING_PATHS.txt](STAGING_PATHS.txt); recovery instructions: [GIT_HANDOFF.md](GIT_HANDOFF.md).

## State

- Assigned scope completed as an isolated prototype: five connected examples teaching movement/braking, Poke, body-part swapping, reading/traversing a low shortcut, and connecting to Franken Line transit. Optional coaching and a no-prompt route share state. The route includes a standing bypass, repeatable movement and aiming practice, both outbound branches, scenic hop bars, return trips, safe recovery, touch/keyboard/controller input, optional sound, and camera/prompt/assist options.
- Artifact: [build/Bon3D-R-Onboarding.html](build/Bon3D-R-Onboarding.html), `Onboarding Lab 0.2 | 2026-12-01`, 867,388 bytes. SHA256 `1b030cb78eba5ef05d9ef809aadc2228dd687cef9d18a82487f24298b4dd2505`. Single offline HTML, no external asset tags. Build receipt and audit are in `evidence/`.
- Evidence: local 16-module Vite build passed; nine simulation checks and three Node input-dispatch checks passed. Fresh action replay completes the five lessons and both rail branches/returns; separate positioned fixtures verify bypass and ram rejection. Torso shelf rejection was also probed. [QA.md](QA.md) distinguishes every scope.
- Preserved: early playable plus source at milestone 1, connected-route artifact/source at milestone 2, and final source/artifact identity at milestone 3. Checkpoint ZIPs preserve meaningful work without Git metadata access.
- All writing stayed in `prototypes/onboarding-lab/`. Live runtime, root docs, other worktrees, permissions, user saves, main and deployment were unchanged. The sibling installed Vite was read only. No network dependencies, browser, Claude, cloud app, paid API, hook, or service was used.

## Remaining acceptance

Browser permission remains unavailable. No WebGPU/WebGL2 rendering, screenshots, audio listening, Fold7, physical controller, frame rate, first-time comprehension, accessibility, or ten-minute human pacing was observed. Scripted first completion is 27.15 simulated seconds and is not a human timing estimate. The full scripted exercise takes 101.23 simulated seconds. Owner acceptance is pending. No campaign integration, publication, or deployment is claimed.

## Next executable action

The owner can open the standalone artifact for review. Agent-driven browser acceptance must wait for restored permission. For local continuation, read this checkpoint and QA, then inspect `src/lab.mjs` and `src/main.mjs`. Reuse the passing bounded evidence unless a relevant change introduces an unresolved question. Build with `node prototypes/onboarding-lab/scripts/build.mjs` using the already installed local toolchain; never install from the network. No work continues asynchronously after this turn.
