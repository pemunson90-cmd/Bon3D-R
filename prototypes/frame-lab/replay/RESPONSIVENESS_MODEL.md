# Same-input responsiveness experiment

This is a deterministic counterfactual model. It does not measure physical input latency, a browser
driver, GPU execution, scanout, battery use or a Fold7. The live lab's measured CPU receipt is separate.

## What is held constant

Each contender receives the exact same callback opportunity trace and timestamped input schedule.
The exported receipt contains both schedules, their hashes, the chosen seed, panel assumption and
queue depth. Input timestamps do not depend on rendering phases. Inputs alternate a diagnostic
marker axis, including brief bursts, and carry a revision stamp in the modeled image. This models
latest-value state, not button edges that a game must preserve individually.

The default comparison uses the four timing modes with one quality envelope. Passing
`contenders: PLAYER_PRESETS` instead compares Responsive, Balanced, Steady 30 and Crisp, each with its
own declared envelope. That comparison changes detail as well as timing; it is not equal-image-quality
evidence or a recommendation based on measured hardware performance.

## Pipeline and explicit assumptions

1. The trace offers callback opportunities. A busy CPU misses opportunities; they are not queued
   individually. The next opportunity after CPU release advances the bounded fixed-step scheduler.
2. Each callback spends 0.15 ms polling; each fixed tick costs 0.3 ms. The first tick consumes arrived
   visible inputs in order. All consumed inputs receive a simulation timestamp. Only the latest
   revision remains in the rendered marker state, so earlier revisions can coalesce before submit.
3. A rendered frame incurs the same hypothetical quality-dependent CPU and GPU costs used by the
   pacing trace. CPU submission blocks when the GPU queue lacks credit. Queue depth is two in the UI;
   the API permits one through three for explicit experiments. GPU execution is serial.
4. An ideal periodic display chooses the latest completed image at each refresh. Several images
   completing before one refresh can coalesce. No display processing delay or scanout location is
   modeled. The receipt calls this delay estimated visibility, never measured device latency.
5. Hidden inputs are ignored. Visible inputs still waiting for simulation when the page hides are
   cleared and reported. Already submitted GPU jobs are not forcibly canceled, but their images are
   ineligible after the visibility epoch changes. Hidden time does not create a simulation backlog.
6. Display observation drains the remaining submitted jobs after the callback window ends. Inputs
   that never reach simulation or submission remain explicit window-end outcomes.

The exogenous pacing comparison in replay.mjs deliberately does not block callbacks on modeled
cost. Its policies can compare equal tick counts directly. This responsiveness experiment does
block callbacks and may drop different amounts of simulation debt. Each contender therefore checks
its fixed-tick integrity probe against a canonical run of its own tick count. Equal hashes between
unequal tick counts are neither required nor claimed. The probe is not Bon3D game-state verification.

## Reading the numbers

`summary.inputToSimulationMs`, `inputToSubmitMs` and `estimatedVisibleMs` each contain count, p50,
p95, max and mean. Every percentile includes only inputs that reached that stage. A later-stage
P95 can be smaller because older inputs coalesced before reaching it. Read the population counts
and not-visible total alongside the delays; comparing latency alone can reward lost intermediate
states. For each input that reaches multiple stages, its timestamps remain ordered.

Input statuses are exclusive:

| Status | Meaning |
|---|---|
| estimated-visible | Its revision appears in an image selected by the ideal display model |
| coalesced-before-submit | Simulated, then superseded before any submitted image carried it |
| submitted-not-visible | Submitted at least once, but its image was never selected for visibility |
| simulated-not-submitted | Final simulated revision had no submission before the callback window ended |
| suspended-before-simulation | Arrived while visible but was cleared at a hide boundary |
| unprocessed-at-window-end | Never reached a fixed tick within the callback window |
| hidden | Arrived during a hidden interval and was ignored |

`notVisibleInputs` includes every non-hidden input without an estimated-visible timestamp. It
includes the coalesced, submitted-not-visible and other pending categories, so these columns must not
be summed as independent totals. The identity is inputCount = hiddenInputs + estimatedVisibleInputs
+ notVisibleInputs. Submission counts are frames, not input counts.

## Local verification

Run `node prototypes/frame-lab/replay/verify-expansion.mjs`. Its receipt is
`prototypes/frame-lab/replay/expansion-verification.json`. Five bounded groups cover retained original
trace hashes, four new worst cases, same-input stage ordering and accounting, queue bounds, hidden
behavior, canonical per-run checks, repeatability, invalid-input bounds and full receipt reconstruction.

One 12-second, 120 Hz sustained-overload model run produced 717, 717, 639 and 500 simulation ticks
for Responsive, Balanced, Steady 30 and Crisp respectively. Every run matched its own canonical
probe. This demonstrates why equal tick counts must not be assumed once CPU blocking is modeled;
it establishes no real-device ranking. Exact model summaries and input hash are in the receipt.

## API

- `makeInputSchedule({seed, durationMs})` returns `{events, hash, ...metadata}`.
- `runResponsiveness(trace, {mode, profile, inputs, queueDepth, id, name})` returns one complete run.
- `compareResponsiveness({scenario, seed, durationMs, refreshHz, profile, contenders, queueDepth})`
  returns a self-contained receipt. Supply `trace` and `inputs` from a receipt to repeat it exactly.
- `responsivenessCSV(report)` exports the key summary columns.
- `core/presets.mjs` exports `PLAYER_PRESETS` and `playerPreset(id)`.

The API rejects more than 25,000 inputs, 50,000 callback opportunities, eight contenders, or 180 seconds
per trace. These are bounded local experiments. No network dependency or game runtime is involved.
