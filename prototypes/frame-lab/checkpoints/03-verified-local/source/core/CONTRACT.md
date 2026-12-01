# Frame policy seam

These experimental modules own clock decisions and visual work envelopes. They do not own game
simulation, geometry packing, streaming, saves, touch layout, input sampling, audio or world data.
The host keeps sampling inputs at its normal callback cadence and consumes edges once per fixed tick.

`FrameScheduler.advance(timestampMs)` produces a step count at exactly 1/60 second, interpolation
alpha in [0,1), and whether a draw is due. Simulation ticks run even on callbacks where drawing is
skipped. Five steps and 100 ms accepted delta are the default caps. Excess whole ticks are counted in
`totalDroppedMs`; the fractional remainder is preserved. No backlog grows without bound.

`setVisible(false, now)` suspends scheduling. `setVisible(true, now)` restarts the clock without hidden
catchup. `totalBoundaryDiscardMs` reports the remainder and unstepped interval deliberately abandoned
at a pause boundary. `totalHiddenMs` accounts hidden deltas. Clock rollback resets the phase and is
counted, with no negative simulation step. Call `QualityPolicy.suspend()` on pause or visibility change
to clear pending sample windows while preserving the current visual tier.

Uncapped renders on each callback. Fixed modes request 60 or 30 Hz and keep one profile envelope.
Adaptive starts at the chosen profile, stepping through Clear, Balanced, Lean and Reserve tiers.
Reserve requests a panel divisor at or below 30 Hz; other tiers use a divisor at or below 60 Hz.
Thus adaptive requests 45 Hz on a 90 Hz panel. Fixed 60 exposes its honest 11/22 ms alternation there.
These functions do not detect panel refresh. The lab operator supplies 60, 90 or 120 Hz.

Quality adaptation requires 750 ms sustained pressure, two seconds minimum downgrade dwell and
eight seconds uninterrupted headroom for an upgrade. Smoothed CPU service and optional supplied GPU
service are separate. Missing GPU data remains unknown. Callback lateness is a pressure proxy with
an explicitly unconfirmed cause. A GPU submission CPU duration is not a GPU duration. The host should
measure its total CPU callback work, including fixed steps, scene update and draw submission.

`backingSize(cssWidth, cssHeight, dpr, quality)` caps DPR and backing pixel area before allocation.
It does not modify CSS dimensions, projection aspect or input coordinate space. `density` applies
only to disposable lab decoration, never mandatory geometry, simulation or accessible choices.

Replay uses an identical, seeded, exogenous callback trace for each policy. Quality-dependent costs
are hypothetical CPU/GPU service estimates and do not reschedule those callbacks. Its fixed-tick
checksum proves scheduling-probe integrity only. It does not prove game determinism or save safety.
The compatibility field `presentedHz` equals `scheduledHz`: attempted-draw cadence calculated from
intervals, not actual scanout, device FPS, GPU completion, power draw or thermal telemetry.
