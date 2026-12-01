# Transit lab verification

Build: `transit-lab 0.2.0`, local Node v24.14.1. Base commit f3363cf62a7ff0a664c85c548f4fd48ac723d7b9 on codex/bon3d-transit-lab-20261201. Evidence refers to the uncommitted standalone lab sources and artifact, not the production game.

## Artifact evidence

- `build/Franken-Line.html`: 41,661 bytes. SHA256 `38de3eec7a93831d44d63ead2d1da993e2c0583fce209adbe60ce4bfbea5b58b`.
- Local build packed and syntax-checked the combined script successfully. No dependencies were downloaded. The interface verifier also rejects external asset references, module imports, network APIs and save/storage APIs in the artifact.
- Milestone 1: 19,611-byte offline artifact and its source retained under `checkpoints/milestone-1/`.
- Milestone 2: expanded source and the current artifact retained under `checkpoints/milestone-2/`.

## Bounded synthetic evidence

The owner explicitly authorized build and key-interaction synthetic verification. No root application tests, hooks, browser, cloud service, renderer, network dependency installation or paid API were used.

`verify-interface.mjs`: seven checks passed through 69 ordinary UI actions against the exact packed inline script. Its minimal DOM adapter executes actual event handlers and inspects resulting strings and exported journey data. Evidence: `evidence/interface-results.json`, with the artifact hash and full action sequence.

Covered: initial undiscovered routes; destination/next-stop signs; boarding and same-service continuation; station alighting and hub discovery; transfers; Canopy branch opening and return; selected wrong-service warning before boarding; recovery through real return legs; missed-stop recovery; passport and export correspondence; keyboard map activation; explicit reset/cancel. Passing Bone Chilling Heights without alighting correctly leaves its stamp absent.

`verify-network.mjs`: eight checks passed. The complete dispatch loop used 21 ordinary travel legs and seven service changes, visited all ten stations and completed all seven dispatches. Knowledge discovery, matching signs, transfers, continuation, rejected invalid actions, wrong-service recovery, missed-stop recovery, branch prerequisites and all-destination reachability passed. Results and exact route histories are in `evidence/network-results.json`.

| Branch | Main-line legs before | Legs after opening | Directions checked |
| --- | --- | --- | --- |
| K1 / Mourning Wood to Scareground | 2 | 1 | Both |
| K2 / De Nile to Bone Appétit | 5 | 1 | Both |
| K3 / The Industrial Reanimation to Bone Chilling Heights | 2 | 1 | Both |

The initial run is retained in `evidence/network-results-initial.json`: four pass, four fail due to a verifier helper attempting platform selection while aboard. `evidence/network-results-helper2.json` retains seven pass, one fail due to a coastal-stamp assertion made before that dispatch started. Both were harness defects, corrected without changing product behavior or weakening the intended requirement. The final eight-check pass replaces those runs as current evidence.

## Scoped Coherence Pass

| Layer | Implemented and inspected | Limit |
| --- | --- | --- |
| Owner intent | Approved atlas destinations; network boarding/transfer/shortcut loop | Exact topology remains proposal |
| Simulation | Explicit station/riding/arrived phases, knowledge, stamps, branch opening, routing, recovery | Discrete travel abstraction, no region or vehicle simulation |
| Inputs | Touch/mouse buttons, native keyboard controls, keyboard SVG activation, focus restoration | Synthetic events only; no real device acceptance or gamepad mapping |
| Camera and geometry | Entire-network diagram plus station landmark silhouette; pan on narrow screens | No 3D camera, actual rendered layout not observed |
| Animation | Decorative torso travel marker, reduced-motion rule | No rendered animation or feel observation |
| HUD and feedback | Route-card itinerary, line letters and colors, terminal/next-stop signs, boarding warning, recovery instructions, passport and dispatches | Text feedback only, no audio |
| Saves and replay | In-memory state, explicit JSON journey export, synthetic action records | No save access, persistence, import or production replay integration |
| Player outcome | Ordinary actions reach destinations, discover routes, transfer, shorten returns and recover from mistakes | Owner acceptance pending |

## Unverified and excluded

Browser permission remained denied. No browser calls or alternative renderer were used to bypass it. Actual pixels, responsive layout, focus behavior in a real browser, Fold7 touch, Xbox controller, audio and subjective enjoyment remain unverified. The interface is designed for touch and keyboard but only synthetic handler evidence is claimed. No server was started, no deployment performed, and no game runtime, user save, global permission, hook, other worktree or main branch was altered.

Local Git staging was attempted with an exact pathspec file and failed creating this worktree's index.lock due to permission denial. It was not retried. No commit or push is claimed. Root tracked files remained unchanged; all new files are inside prototypes/transit-lab/. Existing Codex turn-ended notification configuration was inspected read-only; no new notification mechanism was installed or manually triggered, and delivery is not claimed.
