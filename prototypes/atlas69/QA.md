# Atlas 6 to 9 candidate 2 evidence

Current working artifact: `Atlas69.html`, `atlas69-candidate.2`, built 2026-12-01 22:19 UTC, 943317 bytes. SHA256 `5f8e0056fa846220e759bd6f9b8095cb29546528ad9e37a042beadd886089dae`. Source/dependency hashes are in `evidence/build.json`. Active continuation is `CONTINUATION.md`; the older candidate 1 report follows intact below.

## Expanded delivery state

| State | Evidence |
|---|---|
| Created | A second connected district in each existing world, four local favors, eight quest objects, new outcome dialogue, shortcut loops and stronger procedural art. |
| Integrated | Within this prototype only; first and second goals tracked independently in state, HUD and the four-way comparison. Map reads actual platform data. Original production runtime and other workspaces untouched. |
| Playable implementation | Built offline HTML and four fresh-spawn input routes through original goal, quest acceptance, second quest and physical return onto original terrain. No unplanned recovery. |
| Observed | CPU simulation, source/ancestry checks, geometry construction and packaging only. No browser or device rendering. |
| Owner accepted | Pending. |
| Deployed | No. |

## Completed and returned routes

All times below are simulated seconds, not estimates of human playtime. Input drivers use movement, jump, form, ability and use actions. They never set player position/velocity, grant objects, inject flags or refill charge.

| World | Original goal | Second quest complete | Physical return and portal | Outcome |
|---|---:|---:|---:|---|
| De Nile | 15.83 | 29.08 | 40.03 | Restore village pump; dry levee rejoins the original archive. |
| Industrial | 18.98 | 44.75 | 56.47 | Restore crew safety catwalk; original quality balcony and dispatch reached. |
| Bone Appetit | 23.13 | 42.15 | 56.02 | Restore night service; descending shelves reach the original kitchen portal. |
| Great Beyond | 24.18 | 43.23 | 67.42 | Repair far-side relay; unpowered gallery joins the original return route and portal. |

The route and data checks also verify that original completion is possible before any new quest item, the second leg starts gated, recovery keeps both legs and returns to supported ground, and reset clears all progression. Original optional objects remain reachable. Idle-sand recovery and clamp resistance remain intact.

## Exact verification commands executed this follow-up

Each successful command below ran once. No application-wide suite, hook-driven test, input-device test or browser automation ran.

1. `node prototypes/atlas69/evidence/second67.mjs`: passed both connected courses; `second67.json` retains the attempt and source hashes.
2. `node prototypes/atlas69/evidence/second89.mjs`: passed both connected courses; `second89.json` retains source hashes and checkpoint/return observations.
3. `node prototypes/atlas69/build.mjs 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-world-20261201/node_modules/rolldown/dist/index.mjs'`: bundled candidate 2 from already-installed local tools, no fetch or install.
4. `node prototypes/atlas69/evidence/motif-check.mjs`: constructed all 12 motif families and 20 world instances on CPU, verified finite geometry/normals/bounds, retained animation references and resource disposal. This is not render or performance evidence.
5. `node prototypes/atlas69/evidence/extras67.mjs ./extras67-candidate2.json`: passed both old optional objects, idle sand recovery and magnetic resistance on current simulation.
6. `node prototypes/atlas69/evidence/extras89.mjs --output ./extras89-candidate2.json`: passed current pepper and comet routes, including real ground return/recovery retention.
7. `node prototypes/atlas69/evidence/preservation-check.mjs`: passed exact comparison of all original surfaces, pickups, interactables and spawn points against candidate commit `4fc8e82`; original bounds remain contained and no new surface/item flag is unproducible. Named baseline HTML hash remains unchanged.
8. `node prototypes/atlas69/evidence/package-check.mjs`: passed inline-script syntax, no external scripts/styles, MIT license inclusion, source hashes, exact four-world registry and separate first/second objective contracts. Result: `package-check-candidate2.json`.

One earlier attempted command, `node prototypes/atlas69/evidence/extras89.mjs ./extras89-candidate2.json`, did not execute a route: the old positional selector treated the filename as a world and copied prior results. Stale hashes exposed the mistake. That output is preserved as `extras89-candidate2-noop-20261201.json` and is not evidence for candidate 2. The parser now uses validated `--world` and `--output` options; the corrected command above actually ran and records current hashes. No game-source defect was hidden by this tooling correction.

The input adapter is unchanged from the earlier verified version. Its existing synthetic keyboard/touch/pad evidence is reused. New UI and map behavior are source-inspected, not claimed as observed DOM interactions.

## Scoped coherence and remaining acceptance

- New requests require the original `core-clear` flag. Original goals ignore quest objects; quest turn-ins require their own objects and entry flag. Quest outcomes open real geometry and drive local machinery/markers.
- First/favor completion remains separate on recovery and in the picker. Candidate 2 records use a new key, leaving candidate 1 and campaign keys intact. Favor times include acceptance and travel after the first goal. Reset clears both legs of a run.
- World-space quest rings and objects have distinct silhouettes; locked objects and request markers show prerequisites. Original goal indicators also ignore quest objects. New motifs stand outside required routes; source/CPU geometry checks cannot establish screen occlusion or comfort.
- Map projection uses actual bounds, surfaces, items and interactions. Active-surface caching invalidates when latched flags grow; tested shortcut returns exercise that transition. HUD updates on state events and at approximately 12Hz while input/simulation keep their original cadence. No measured frame-rate or latency gain is claimed.
- Before approval, observe each district and shortcut in a permitted browser on WebGPU and WebGL2. Check map and mission layout, long dialogue readability, camera against large new motifs, repeated entering/resetting, stored result counts, touch in portrait/unfolded landscape, physical controller menus, audio and frame rate. The browser denial remains in force, so none of these was attempted or bypassed.

New source and built milestones are preserved separately. No current application rebuild is needed for the documentation changes made after the 22:19 build; source hashes still identify the working artifact.

---

# Historical candidate 1 evidence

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
