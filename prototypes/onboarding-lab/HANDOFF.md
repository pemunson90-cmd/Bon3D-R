# Onboarding lab active checkpoint

2026-12-01. Branch `codex/bon3d-onboarding-lab-20261201`; HEAD/base `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`. Work is local and uncommitted. The prior staging attempt was denied at Git's `index.lock`; this follow-up made no metadata retry or permission change. Exact file paths are in `STAGING_PATHS.txt`.

## Assigned scope and usable result

Pat requested a longer first-visit teaching loop, optional advanced practice, a second approach usable without coaching, better environmental signs, and traces of both paths. Implemented within `prototypes/onboarding-lab/` only:

- Retained the entire original route. Added a 112 by 70 m southern practice floor with outer ring and inner triangle approaches, separate Poke gates, shared leg stand/high step, torso passage and tall bypass, overlook circuit, return latch and a path back to the original stopping bay.
- Optional Rev Circuit requires an actual released charge, five pads and braking; Body Relay chains high jump, collapse through a low passage, reassembly, another high jump and elevated Poke. Both record best times and can be replayed. Advanced practice does not gate completion.
- First-visit completion requires the five original actions, transit return, and braking at home. Completed lessons and the new loop closure are separate. Both paths and advanced practice remain available afterward.
- World shapes, numbered rings, brake inscriptions, clearance frames, activation pads, fork placards, hop stripes, dynamic return/home boards and a geometry-derived route map support play without coaching overlays. Prompts remain optional on either approach.
- Fixed shortcut credit: uninterrupted passage in either direction is required; partial entry followed by a detour earns nothing. A first reverse crossing now counts.

## Working artifact and evidence

`build/Bon3D-R-Onboarding.html`, `Onboarding Lab 0.3 | 2026-12-01`, 885526 bytes, SHA256 `aadd521331b8081237dba20d9eafd6bc76253fad1a9f555947a32cce9b589009`. Final 19-module local build and single-file pack passed. No install or server is needed to open the offline file.

This follow-up ran three new expanded-route scenarios and nine original-route checks, all passed. The outer fresh trace closes at 103.42 simulated seconds with both advanced practices and Express; the inner fresh trace closes at 99.85 seconds with no sign/coaching interactions, Scenic 3/3 hops, and first reverse passage on return. Both use ordinary inputs, no progression writes, no teleport, and no recovery. The isolated negative passage fixture is explicitly labeled. Input dispatch code is unchanged; its three prior passing checks were reused, not rerun. See `QA.md`, `evidence/expanded-results.json`, `expanded-traces.json` and the regenerated original route evidence.

The traces prove mechanical traversal with scripted steering. They do not establish human discovery, visual readability, or ten-minute human pacing. Later changes were sign/view/map changes; the tested passage algorithm, geometry and motor were unchanged. No real rendering, browser, sound listening, Fold7, Xbox, accessibility, frame rate or latency observation occurred. Browser permission remains denied and was not bypassed. Owner acceptance remains pending.

## Recovery and next action

- `checkpoints/m4-pre-expansion-v02-20261201/`: immutable v0.2 artifact, source, evidence and continuation, created before edits. Original artifact SHA is `1b030cb78eba5ef05d9ef809aadc2228dd687cef9d18a82487f24298b4dd2505`.
- `checkpoints/m5-expanded-routes-20261201/`: early expanded build, passing fresh traces and continuation.
- `checkpoints/m6-expanded-final-20261201/`: final build, current source/evidence and this continuation. Prior m1-m3 checkpoints remain.
- `scripts/checkpoint.py UNIQUE-NAME` creates a new checkpoint and refuses to overwrite an existing name.

The owner can open the offline artifact and review `ROUTE_MAP.svg`. Agent-driven browser observation must wait for restored permission. If continuing locally, inspect `src/routes.mjs`, `src/lab.mjs`, `src/route-view.mjs` and the two trace scripts. Reuse the bounded evidence unless new work raises a relevant unresolved question. Keep all writes here; no network installation. No runtime/campaign integration, canon promotion, save access, other workspace writes, main changes, cloud, Claude, paid API, hook, public deployment or push occurred. No work continues asynchronously after this turn.
