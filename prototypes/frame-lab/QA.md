# Frame lab 0.4.0 evidence, 2026-12-01

Current offline artifact: `dist/frame-lab.html`, **1,772,572 bytes**, SHA256
`90fb52e46432545ed0accb92b29dc5dd40772dd6f9faeb18449db16736f8b081`.
Local build passed with Three 0.187.0, rolldown 1.3.4 and Node v24.14.1. One inline bundle,
zero external imports/page assets, Node script parse passed. Deprecation warning about
inlineDynamicImports remains nonfatal. No network install or browser execution occurred.

Created/integrated into the lab: four player presets, four additional worst-case scenarios
(eleven total), frame-time budgets and fixed-scale graphs, spikes/P99/worst interval,
freeze/scrub controls, improved scene visuals, live response beacon and a separate same-input
CPU/GPU pipeline model. Game integration, deployment and owner acceptance: none.

## Commands actually run for this expansion

| Command from repository root | Result and exact evidence |
| --- | --- |
| `node prototypes/frame-lab/scripts/snapshot.mjs 04-before-pat-expansion` | Preserved the original source and working 0.3.0 artifact before edits, without overwriting it |
| `node prototypes/frame-lab/replay/verify-expansion.mjs` | Five focused groups passed; `replay/expansion-verification.json` |
| `node prototypes/frame-lab/verification/graph-checks.mjs` | Three synthetic graph groups passed; `evidence/graph-checks.json` |
| `node prototypes/frame-lab/verification/ui-interactions.mjs` | Four expanded interaction groups passed; `evidence/ui-interactions-v04.json` |
| `node prototypes/frame-lab/verification/live-input.mjs` | Two live-input state/latch groups passed; `evidence/live-input-v04.json` |
| `node prototypes/frame-lab/scripts/build.mjs` | First expansion build, integrated milestone 05 build and final build passed; current `dist/build-manifest.json` |
| `node prototypes/frame-lab/scripts/snapshot.mjs 05-expanded-frame-response` | Preserved integrated source and first verified expanded artifact before final corrections |

The UI command ran at the first integrated boundary and again after final frozen-budget and
table-column corrections. Both runs passed. No full game test suite or original broad lab
suite was rerun. Original scheduling evidence below is reused; the expansion script checks
old default trace hashes and the newly added paths. Model verification was repeated only
when the bounded validator and self-contained receipt support changed.

The five model groups establish original trace compatibility; bounded worst-case schedules;
same input hashes, stage ordering, queue cap and hidden accounting; deterministic repeatability;
and invalid-boundary rejection plus JSON receipt reconstruction. CPU blocking legitimately
changes per-policy tick counts. Every run matched its own canonical fixed-tick probe.

Graph checks used Canvas2D stubs at phone dimensions/DPR, tested budget positions, clipped
spike retention, exact cursor source values and bounded dense data. No raster output was seen.
UI checks ran actual app/model/session code with explicit DOM, renderer, RAF and download
stubs: presets reach quality, pulse reaches submitted scene state, graph freeze/scrub works,
all nine pacing columns align, four response presets export one full input/workload receipt,
invalid seeds preserve the prior valid receipt, and pause/restart/disposal remain wired.

Live-input checks distinguish coalescing before tick from coalescing before submit. Pending
values suspend on pause/hide instead of appearing after a long wait. No catchup or stale
beacon acknowledgement occurs. The initial beacon now says Awaiting pulse. Two decorative
families reserve 9,000 + 3,000 instance slots, with the same total 12,000 ceiling; no live
performance benefit is asserted from that capacity correction.

One scoped read-only review found no additional material queue/causality issue. It raised
a pacing-table header/row mismatch while integration edits were landing; current source
includes the worst-interval cell and the final interaction check verifies nine cells.

## Same-input example, hypothetical overload

Seed 1337, 12 seconds, assumed 120 Hz panel, queue depth 2, same 113 timestamped values:

| Preset | P95 handler-to-simulation model | P95 input-to-submit model | P95 estimated visible | Visible values | Fixed ticks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Responsive | 69.902 ms | 134.756 ms | 283.141 ms | 88/113 | 717 |
| Balanced | 58.591 ms | 120.427 ms | 273.063 ms | 89/113 | 717 |
| Steady 30 | 90.701 ms | 179.169 ms | 373.874 ms | 88/113 | 639 |
| Crisp | 111.580 ms | 223.527 ms | 471.703 ms | 87/113 | 500 |

These are deterministic model results, not measurements. Presets vary detail as well as
cadence. Percentiles exclude values that never reached that stage; visible/not-visible counts
must be read alongside them. The CPU/GPU/display costs are hypotheses, and no physical device
ranking follows. In-flight images from an earlier hidden/visible epoch cannot be selected in
the model after a visibility boundary. Full assumptions: `replay/RESPONSIVENESS_MODEL.md`.

## Current scoped Coherence Pass and limits

Intent to presets to scheduler to quality actuators to HUD/export is connected. Every live
frame still uses fixed 60 Hz lab ticks; render skips preserve the latest diagnostic state.
The pulse is a lab axis marker, not gameplay input. Reference axes stay in CSS pixels while
quality adjusts backing resolution. Scene surfaces/source positions remain; palettes,
landmark accents, two decorative families and response beacon are visualization changes.
State/receipt distinguishes measured CPU submit work from hypothetical visibility. Graph
freeze captures samples and end budget without pausing live work. Scrub reports exact values.

No browser, actual GPU output, fallback/device-loss behavior, physical input delay, display
scanout, Fold7 performance, battery, heat, visual readability or owner acceptance was observed.
Browser denial remains respected. No game runtime, main, other workspace, saves, permissions,
network service or deployment changed. Existing Git metadata denial was not retried.

## Historical 0.3.0 evidence, retained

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
