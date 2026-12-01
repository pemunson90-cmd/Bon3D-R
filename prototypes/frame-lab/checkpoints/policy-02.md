# Policy core milestone 2

Date: 2026-12-01. Branch: codex/bon3d-frame-lab-20261201. Base HEAD f3363cf.

Completed scheduler and quality modules plus seven deterministic trace scenarios. Core contract is
in core/CONTRACT.md. Replay exports JSON-ready records and comparison CSV. Samples label modeled
CPU/GPU service, work proxy and overload separately from scheduling cadence. The scheduler reports
long-stall drops and pause-boundary discarded time. Suspension clears quality sample windows without
discarding the chosen quality tier.

Observed locally through Node, no browser:

- Seven scenarios produce equal simulation tick counts and checksum across all four timing modes.
- Two complete mixed comparisons serialized identically for the same seed and settings.
- Steady ten-second traces at 60, 90 and 120 Hz each execute 600 fixed ticks for every policy.
- Fixed 60 on a 90 Hz trace yields 300 one-refresh intervals and 300 two-refresh intervals.
  Adaptive 45 Hz yields 450 two-refresh intervals. At 120 Hz, fixed/adaptive 60 yields 600 pairs.
- A one-second gap returns five steps with over 900 ms explicitly dropped. Hidden resume returns
  zero catchup steps. Timestamp rollback returns zero steps and increments the clock-reset counter.
- Sustained synthetic CPU pressure reaches Reserve. A 2184 by 1968 CSS extent with DPR 3 stays
  inside the active envelope backing-pixel cap.

These checks answer scheduling, bounded-work, interpolation, deterministic replay and backing-size
questions only. No game integration, browser graphics, real GPU timing, Fold7, controls, listening,
thermal behavior or owner acceptance was observed. Root owns artifact assembly, lab UI, final bounded
verification receipts, active continuation checkpoint and Git handling.

Next action: integration owner wires the accepted API, calls policy.suspend() with pause/visibility
events, and reports actual offline build evidence. No asynchronous work continues from this worker.
