# Atlas 6 to 9 evidence

Date: 2026-12-01. Candidate: `atlas69-candidate.1`. Starting commit `07f9a86`, branch `codex/bon3d-atlas69-20261201`. No new commit or push was possible: Git could not create `.git/index.lock`. Exact artifact/source hashes are in `evidence/build.json` and `evidence/package-check.json`.

## Status by evidence type

| State | Result |
|---|---|
| Created | Four independent authored destinations, shared simulation, original procedural view, picker, UI, input, sound cues and offline package. |
| Integrated | Within `prototypes/atlas69/` only. Existing preview and campaign unchanged. |
| Playable implementation | Packaged self-contained browser entry, real-time controls and stateful completion routes. Every required and optional route is reachable in ordinary-input simulation. |
| Observed browser rendering | Not performed. Browser gate respected; no alternate browser, port, automation or network bypass attempted. |
| Device/audio/feel | Not performed. Real Fold7, physical controller, audible output, performance, camera comfort and UI readability remain open. |
| Owner accepted / deployed | Neither. |

## Bounded checks and findings

| Unresolved question | Evidence | Answer |
|---|---|---|
| Can the four required courses be completed with movement and actions? | `routes67.mjs/json`, `routes89.mjs/json` | All pass. No teleports, injected flags, forced positions or granted pickups. Ordinary routes had zero unplanned recovery. |
| Do return/reset preserve their advertised meaning? | Same route scripts | Physical return requests picker. Fresh reset clears items/switches/completion. Manual recovery preserves them. Kitchen and Beyond scripts traverse their physical return paths. |
| Are all optional pickups attainable? | `extras67.mjs/json`, `extras89.mjs/json` | All four pass. Pepper uses a running steam launch; comet is reached and left with gravity permits. |
| Does quicksand actually cause recovery, and does clamp actually resist belts? | `extras67.json` | Idle sand recovers to the quay and retains the stamp; identical input yielded 1.6m lateral belt drift unclamped and 0m clamped. |
| Do input sources conflict or stick? | `input-check.mjs/json` | Synthetic keyboard, independent touch pointers, cancellation, blur, pad button edges, D-pad, disconnect and camera drag pass. A denied gamepad API leaves keyboard usable. |
| Does a first goal show its actual completion scene? | Final main route checks | Fixed selection of repeat dialogue on the first completion. First lines now appear; subsequent De Nile/Industrial goal use shows repeat lines. |
| Is offline packaging complete and parseable? | `build.mjs`, `package-check.mjs/json` | Final bundling, inline-script syntax, absence of external script/styles and source hashes checked. No browser execution inferred. |

Simulation times are not human estimates. De Nile goal: 15.83s; Industrial goal: 18.98s. Kitchen goal: 23.13s, physical return: 24.50s. Beyond goal: 24.18s, physical return: 39.42s. Recovery assertions then add frames to receipt totals. Optional routes passed before the final dialogue-only sim adjustment; movement, collision, pickup and world data stayed identical, so those observations were reused. Final primary routes and input check were rerun after their relevant changes, then stopped.

## Scoped Coherence Pass

- Intent/state: only destinations 6 to 9, three required items each, explicit local goals, optional objects, meaningful switch-built surfaces. No prototype reward is presented as a campaign bone.
- Inputs: common action vocabulary, same semantics on keyboard/touch/pad, independent touch capture, controller menu focus and activation, automatic pause on focus loss, always-visible atlas/pause/recovery controls. Main menu wiring inspected in source; DOM interaction is unobserved.
- Camera/render: shared surfaces place the rendered slab at the collision top, exact form heights, original headless actor, locked pickups muted until available, induction rings show latched charge, belt arrows match carry, safe recovery snaps the camera. Source inspection only.
- HUD/feedback: required/optional checklist, form and rule state, sand danger or charge meter, interaction prompt, timed dialogue, distinct synthesized pickup/ability/recovery/goal cues. Mission and rule panels stack by content height. No render/audio claim.
- Reset/save: new run uses fresh Sets; recovery keeps progress; picker retains run objects in memory. Separate results key is optional. Campaign save IDs and existing files are untouched. No replay subsystem is included.
- Outcome: all required routes and optional objects reached through simulated ordinary inputs; completion can remain in-world for exploration or return. First completion no longer skips authored outcome text.

## Remaining acceptance and continuation

When the owner enables browser access, open `Atlas69.html` and evaluate each course with default graphics and `?gl=1`. Observe the actual backend, start and end views, billboard occlusion, camera recovery, first/repeat NPC dialogue, pause/reset/picker resumption, sounds after gesture, and each optional route. Check portrait and unfolded landscape touch, physical Xbox controls including menus, frame rate and input feel. These are acceptance tasks, not claims made by Node scripts.

Known prototype boundaries: axis-aligned graybox platforms; world-aligned movement while orbiting; no general rigid-body food solver; local heat/low gravity are borrowed experiments rather than permanent upgrades; sound is event cues rather than a finished score. In-progress state does not survive closing the page. Decorative distant geometry has no collision and stays outside required routes. Do not integrate these choices into main without an owner decision.

No application-wide test suite, browser, GitHub Action, paid service or deployment was run. Local scripts are manual evidence tools, not hooks.
