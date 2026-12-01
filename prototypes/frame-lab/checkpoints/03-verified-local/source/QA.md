# Frame lab evidence, 2026-12-01

Created and integrated within the isolated lab: **0.3.0**. Source base `f3363cf`.
Game runtime integration: none. Deployed: no. Owner accepted: no.
Live browser play, renderer output and handheld feel: not observed.
Git staging: denied at this worktree's index.lock on one attempt; exact named paths preserved.

## Offline build

`node prototypes/frame-lab/scripts/build.mjs` passed with local Node v24.14.1,
Three 0.187.0 and rolldown 1.3.4. No network dependencies or installs.
The bundler emitted one IIFE, no external imports and no external page assets; Node parsed
the final script successfully. The only bundler warning is that its inlineDynamicImports
option is deprecated; it still produced the requested single bundle.

- Artifact: `dist/frame-lab.html`, 1,733,316 bytes.
- SHA256: `01f90d31a2cbf3f30b2f2e241d373c57f87b9491354e188462de2f3039c7cc58`.
- Build provenance: `dist/build-manifest.json`.

## Bounded checks and actual observations

| Question | Evidence | Outcome |
| --- | --- | --- |
| Does 90 Hz expose fixed-60 alternation while adaptive45 remains aligned? | `evidence/timing-replay.json` | 361 fixed60 draws: 180 one-refresh and 180 two-refresh intervals; 271 adaptive draws: 270 two-refresh intervals; same 360 fixed ticks. |
| Can stalls/backgrounds replay identically without unbounded catchup or lost accounting? | Same receipt; `evidence/mixed-60hz-1337.json` | All four policies: 1,597 ticks, checksum `0f40753e`, at most five steps/callback. Active time 27,000 ms, hidden 3,000 ms, dropped debt 353.333 ms, boundary discard 16.667 ms, remainder 13.333 ms. Active-time accounting balances. Clock rollback and hidden resume passed. |
| Do quality pressure, dwell, recovery and backing caps work together? | Same receipt | Sustained CPU model pressure reached Reserve with downgrade dwell. Suspension could not grant instant recovery. Eight seconds of fresh headroom recovered a tier. Backing area obeyed the envelope cap. |
| Do actual app handlers reach state/scene/export seams? | `evidence/ui-interactions.json` | Four grouped cases passed: boot/pause/resume/reset; policy/envelope forwarding; replay/invalid seed/JSON/CSV; renderer restart/canvas replacement/disposal/exit. |
| Can an exported input trace be consumed again independently? | `evidence/cli-replay-check.json` | Node CLI verified the stored trace hash and reproduced the entire prior report exactly. Expanded CSV includes scheduledHz and workProxyMs with four result rows. |

The interaction checks executed the real app, scheduler, session and replay code in Node.
DOM, canvas, RAF, graphics and download APIs were explicit stubs. This is event-wiring evidence,
not rendered UI, browser compatibility or actual pointer interaction. The later page-long-task
label clarification changed no event behavior. The later CSV column expansion has its own
CLI/export receipt; original evidence retains its exact source hashes.

One scoped read-only integration inspection found no material mismatch between core APIs,
pause/visibility handling, renderer startup and measurement labels. It did not repeat tests.
No game test suite, game build, browser tool, alternate browser surface or real device was used.

## Example comparison, synthetic only

Mixed scenario, seed 1337, 60 Hz assumption, 30 seconds, balanced envelope, trace `60e73290`:

| Policy | Draws | P95 interval | Modeled over-budget draws | CPU + GPU work proxy | Mean pixel fraction |
| --- | ---: | ---: | ---: | ---: | ---: |
| Every callback | 1,596 | 16.667 ms | 40.163% | 30,657.087 ms | 0.722 |
| Fixed 60 | 1,595 | 16.667 ms | 40.188% | 30,646.512 ms | 0.722 |
| Fixed 30 | 798 | 33.333 ms | 0% | 15,357.956 ms | 0.723 |
| Adaptive | 1,123 | 33.333 ms | 15.672% | 15,950.523 ms | 0.490 |

Adaptive made three quality changes. This is an explicit tradeoff among modeled service cost,
detail and cadence, not a claim that adaptive always wins. Fixed30 had no modeled over-budget
draws in this fixture. The long stall appears in max interval and discarded time even though
it is too rare to change P95 for fixed60. Costs do not delay the shared callback trace.
These values are not GPU measurements, achieved FPS, battery estimates or a Fold7 benchmark.

## Scoped Coherence Pass

- Intent to state: four policies change draw decisions; fixed step duration stays 1/60 s.
- Inputs: normal HTML controls configure the experiment. No duplicate game touch or controller
  mapping. Policy changes reset live samples; pause stops clock/decorative animation and resume
  abandons hidden debt. Comparison suspends live timing and restores the prior pause state.
- Camera and geometry: five source-coordinate views orbit using fixed-clock time plus alpha.
  Quality changes backing dimensions and disposable stress instances. Authored surfaces and
  landmark markers stay present. Terrain uses source faces and normals, with simplified color.
- Feedback: HUD exposes actual renderer backend/counters, CPU timing, unknown GPU timing,
  discarded time, explicit refresh assumptions, quality reason and separate modeled receipts.
- Replay: identical exogenous trace and tick probe across policies. No gameplay determinism
  or save compatibility claim. No save access, sound, haptics, game input or game runtime.
- Player outcome: an inspectable standalone lab and receipts exist; actual rendering,
  controls on a handheld, cadence/thermal behavior and owner acceptance remain open.

## Remaining observation boundary

With explicit browser permission in a future task, inspect both backends, resize/orientation,
labels and stress animation, context loss/restart, actual downloads and pause/background return.
On the real target device, measure panel refresh and physical performance separately from
CPU submit timing; calibrate model costs before using them for product decisions. No such
permission is requested or assumed by this delivery. No deployment or game adoption occurred.
