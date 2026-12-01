# Bon3D/R frame lab

An offline prototype of frame scheduling and handheld rendering quality. Open
[`dist/frame-lab.html`](dist/frame-lab.html). It contains the code, styles, Three.js and frozen
scene data in one file. No install, CDN, internet connection or game save is needed.

Version: **0.4.0**, 2026-12-01. Source base: `f3363cf` on
`codex/bon3d-frame-lab-20261201`. This is a lab version, not a Bon3D game release.

For a local origin with WebGPU support, run from the repository root:

```powershell
node prototypes/frame-lab/scripts/serve.mjs 5186
```

The server binds only `127.0.0.1`. Its entry point is
`http://127.0.0.1:5186/frame-lab.html`. The command never opens a browser.
File opening and actual WebGPU/WebGL2 behavior remain unobserved in this task because browser
permission was denied. A backend failure leaves the deterministic comparison available.

## Try the experiment

1. Choose a view of Dead End, Last Bell Common, Big Finish, Belfry or the exterior. The orbit
   and collectible animation use the fixed lab clock. There is no game character controller.
2. Compare adaptive, every-callback, fixed 60 and fixed 30 rendering. Select the assumed display
   refresh explicitly. Observed callback rate is reported separately and can fall under load.
3. Raise decorative stress or the bounded CPU load. After sustained pressure, adaptive can
   lower backing resolution and optional instance count. Reserve also lowers the render target.
   Geometry and landmark records remain. Policy/envelope/refresh changes reset live samples.
4. Pause/resume, reset, or inject one 80 ms CPU stall. The HUD exposes simulation ticks,
   discarded time, CPU submit duration, submission intervals, renderer calls and triangles.
   The first two seconds remain visible in measurements but do not select an adaptive tier.
5. Run a seeded comparison. Eleven scenarios include light load, fill pressure, CPU load,
   a synthetic power squeeze, a long task, background/resume, recurring stalls, oscillating
   bottlenecks, sustained overload and callback jitter. Export its full input trace,
   four policy timelines and checksums as JSON, or the summary as CSV. Live JSON is separate.

Use the force-WebGL checkbox and renderer restart to request the fallback backend. Restart
replaces the canvas, disposes old graphics resources and resets live timing. This wiring was
checked with a stub renderer; actual graphics initialization and device loss remain unobserved.

## Expanded experiment

Start with a player-facing preference. These are reversible lab choices, not device ratings:

| Preset | Timing and detail | Tradeoff |
| --- | --- | --- |
| Responsive | Every callback, small envelope | More draw opportunities with leaner pixels and decoration; overload still stalls |
| Balanced | Adaptive, balanced envelope | Adjusts detail and cadence after sustained pressure |
| Steady 30 | Fixed30, balanced envelope | Stable target with fewer motion and response opportunities |
| Crisp | Fixed60, roomy envelope | More detail with higher hypothetical work cost |

The frame-time graph has a fixed millisecond scale, 16.7/33.3 ms reference lines and a target
budget line. Choose a 5/10/30-second window, freeze a capture or widen the scale. Spikes above
the scale remain marked; they never disappear through automatic rescaling. P99, worst interval
and late-draw counts accompany P95. Frozen captures retain their final target budget.
The recorded graph has a policy selector and a time scrubber with exact source sample values.

Pulse the live response beacon to record handler arrival, next fixed-tick application and CPU
submission. This is a latest-value diagnostic marker, not a copied game input system. Rapid
values can coalesce and are counted; pause/hide clears pending values. The beacon's initial
state is Awaiting pulse. The browser event-handler timestamp is not physical button arrival.

Use **Compare response under load** for the separate same-input model. Every preset gets the
same timestamped axis tape and workload trace. Hypothetical CPU work blocks callback
opportunities, a bounded GPU queue can block submission, and an ideal periodic display selects
completed frames. The table reports stage delays and counts. Some inputs never become visible,
so percentile populations differ. Tick counts may also differ; each run checks its own canonical
probe. This experiment makes no measured-device ranking or equal-image-quality claim.

Its JSON receipt contains the full input tape, workload trace, per-input stage timestamps,
visibility status, frame jobs, queue assumptions and hashes. Details and reconstruction API:
[`replay/RESPONSIVENESS_MODEL.md`](replay/RESPONSIVENESS_MODEL.md).

## What the evidence means

Live timing uses the browser CPU clock around animation, injected work and render submission.
It does not measure GPU execution, physical presentation, input latency, battery or temperature.
The long-task counter belongs to the whole page, including initialization and comparisons.
Comparison work suspends the live clock so its CPU work cannot select a quality tier.

The original pacing replay supplies identical seeded callbacks to every policy. Its CPU/GPU service costs are
explicit hypotheses, not calibrated hardware observations. Those costs do not reschedule
callbacks. Scheduled Hz therefore is not achieved FPS. Work proxy adds CPU and GPU estimates;
it is neither elapsed time nor energy. The checksum covers a tiny fixed-tick probe, not the game.
Every mode can intentionally discard long-stall debt; that loss is separately reported.
The additional responsiveness model explicitly blocks callbacks on those hypothetical costs.
Its results are separate from both pacing replay and live handler-to-submit measurements.

At 90 Hz, fixed 60 alternates one and two refresh intervals. Adaptive selects 45 Hz, then
30 Hz in Reserve, so cadence aligns with a divisor of the assumed panel refresh.
Selecting 90 Hz does not change the device display mode.

## Scope and source

The frozen snapshot includes 239 exterior surfaces, 154 prop records, 48 collectible markers,
15 checkpoint markers and 3,132 existing terrain faces. Eight source hashes are embedded in
`scene/representative.json`. Materials and prop shapes are diagnostic simplifications. Version
0.4 adds region skies/light/fog, copper bell/spire/workshop accents, marker rings and two
decorative families sharing 12,000 allocated instance slots. These remain lab visual choices.
There is no copy of the game's geometry packing, region streaming, saves, touch controls,
campaign, audio or physics. No change is integrated into the game runtime.

The prototype owns:

- `core/`: pure scheduler, quality tiers, device envelopes and pixel limits.
- `replay/`: exogenous traces, blocking responsiveness model and offline receipts/CLI.
- `scene/`: read-only source snapshot and a small local renderer workload adapter.
- `ui/session.mjs` and `app.mjs`: live session state, controls, measurements and receipts.
- `scripts/`: local build, optional loopback host, immutable snapshots and exact staging list.

The integration contract is in [`core/CONTRACT.md`](core/CONTRACT.md). Any future adoption
must be made by the game integration owner. Sampling inputs, consuming input edges, camera,
audio and saves stay with their existing owners. No product decision or new lore is established.

## Build and continue locally

```powershell
node prototypes/frame-lab/scripts/build.mjs
node prototypes/frame-lab/replay/run.mjs --trace evidence/mixed-60hz-1337.json --out evidence/my-replay
```

The build uses existing local Three 0.187.0 and rolldown 1.3.4. It reads the current repository's
dependencies, then the existing world worktree cache, without writing there. If needed,
`FRAME_LAB_NODE_MODULES` can point to another existing local dependency folder. No command
installs or downloads dependencies. Replaying accepts a fresh lab-relative `--out` and refuses
to overwrite an existing named receipt. `--trace` verifies the exported payload hash.

For an explicitly requested bounded verification repeat:

```powershell
node prototypes/frame-lab/verification/timing-replay.mjs
node prototypes/frame-lab/replay/verify-expansion.mjs
node prototypes/frame-lab/verification/graph-checks.mjs
node prototypes/frame-lab/verification/live-input.mjs
node prototypes/frame-lab/verification/ui-interactions.mjs
```

The current results are in [`QA.md`](QA.md); no need to rerun them for documentation changes.
`checkpoints/` preserves the early standalone seed and integrated source/artifact milestones.
[`HANDOFF.md`](HANDOFF.md) is the single current continuation checkpoint for this lab.
Root project documentation is untouched because this assignment permits writes only here.

Three.js MIT license text is embedded in the artifact. No paid service, browser automation,
network dependency, remote push, deployment, other worktree or user save was used or changed.
