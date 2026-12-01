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
