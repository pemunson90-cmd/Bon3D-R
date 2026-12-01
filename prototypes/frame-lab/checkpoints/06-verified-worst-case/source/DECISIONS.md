# Lab decisions, 2026-12-01

- FL01: This is an isolated frame-policy experiment at source base f3363cf. It is not a game
  integration or a new game design ruling. Latest owner scope limits all delivery files here.
- FL02: Use existing local Three.js and rolldown read-only. Emit a self-contained HTML IIFE
  with inline data/styles/license. Provide an optional loopback host without browser launch.
- FL03: Keep fixed 60 Hz steps independent of draw cadence, with five-step catchup and
  100 ms accepted elapsed-time caps. Report whole dropped ticks, partial boundary discard,
  hidden time and remaining fractional interpolation debt separately.
- FL04: Adaptive render targets divide the assumed refresh: 60 at 60/120, 45 at 90;
  Reserve uses a divisor at or below 30. Fixed 60 intentionally exposes 90 Hz alternation.
- FL05: Quality has four tiers and three explicit envelopes. Sustained pressure for 750 ms
  can lower one tier, at least two seconds apart. Recovery requires eight seconds of headroom.
  GPU timing stays unknown live; CPU submission and late callbacks are named proxies.
- FL06: Resolution and optional synthetic decorations are the only quality actuators.
  All authored surfaces/markers remain. CSS size, projection aspect and logical input space
  are independent of backing pixel size. No feature gating or hidden game-state change.
- FL07: Snapshot existing exterior data with source hashes; reuse exact terrain faces.
  Simplified materials/prop shapes make a representative workload, not a fork of production
  packing, shading or streaming. No runtime Game or save adapter is instantiated.
- FL08: Replay uses the same exogenous callbacks and uncalibrated service model for every
  policy. Costs do not delay future callbacks. Integrity means identical probe ticks/hash,
  not an assertion about game simulation, GPU throughput or battery life.
- FL09: Browser denial remains in force. Verify source, offline build and a few synthetic
  interaction groups. Keep browser, physical-device, GPU rendering and owner acceptance open.
- FL10: Preserve source/artifact milestone snapshots and exact staging paths. Never alter
  main, deployment, another worktree, permissions or saves. No network push in this assignment.

## Pat-authorized expansion

- FL11: Preserve 0.3.0 source/build as `04-before-pat-expansion` before editing. Expanded lab
  version 0.4 is experimental and does not promote visual or performance choices to game canon.
- FL12: Add four named player preferences mapping the existing timing/envelope controls.
  Preferences state tradeoffs; none is a measured Fold7, power or battery recommendation.
- FL13: Keep the original exogenous pacing comparison. Add a separate same-input pipeline
  model with CPU blocking, bounded GPU queue credit and ideal mailbox-like display selection.
  Preserve dropped/coalesced/hidden/end-of-window outcomes and population counts. Different
  tick totals are permitted under blocking; verify each run against its own canonical probe.
- FL14: Live beacon records event-handler arrival, fixed-tick application and render submission.
  It represents latest-value axis state only. Never call it physical input or photon latency.
  Pending values clear on pause/hide and remain visible as suspended receipt entries.
- FL15: Frame-time graphs use explicit fixed scales, reference budgets, extrema-preserving
  reduction, clipped-spike marks and exact scrub readouts. Freeze is a graph-only action.
- FL16: Improve lab region lighting, sky, fog and recognizable landmarks with code-generated
  local assets. Keep source surfaces unchanged. Both decorative families share 12,000 total
  allocated slots; quality affects their active count, backing pixels and scheduling only.
