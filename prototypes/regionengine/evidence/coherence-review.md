# Scoped Coherence Pass: save and lifecycle controls

2026-12-01. Source inspection of `src/main.ts`, `src/engine.ts` and `src/save.ts`.
This is a finding record for the integration owner, not browser interaction evidence.
No browser gate was retried or bypassed. No GPU, controller hardware, touch, audio
or rendered output was observed during this review.

## Findings at review time

1. **Controller-only resume is inaccessible.** Start is polled inside `controls()`,
   called only while the simulation is unpaused. Once Start pauses the game, its
   resume edge cannot be polled. Poll pause independently of simulation stepping.
2. **Renderer/policy reload can discard unsaved progress.** `reload-mode` navigates
   even when `writeSave` refuses a future slot or encounters denied/full storage.
   Return the persistence result and stop navigation on failure, explaining export.
3. **Pause claims persistence without evidence.** The veil says the checkpoint was
   saved regardless of the persistence result. Display the actual save result.
4. **Failed engine replacement can strand the player.** `setEngine()` disposes the
   old instance before constructing the new one. If imported-region construction
   throws, the import handler only toasts; the disposed old instance remains live
   in the shell. Preserve a recoverable snapshot and restore, or enter an explicit
   failure state instead of continuing a disposed simulation.
5. **Unknown preserved pickup IDs inflate completion.** Save migration intentionally
   retains unknown IDs. HUD totals and completion use the full collected set size,
   allowing an imported save containing 12 unknown IDs to announce completion.
   Count the intersection with actual region pickup definitions for the survey.

The integration owner received these findings directly. This file records the
reviewed defects; final resolution and validation belong in the delivery evidence.

## Coherent paths inspected

- Pending travel snapshots retain the committed source region and position.
- Pausing freezes transition age because simulation stepping stops.
- Cancellation keeps the source region and reconciles destination resources away.
- Future schemas refuse writes to both primary and backup candidate slots.
- Original game import keeps the entire source payload in a separate legacy
  envelope, with no writes to original game keys.
- Candidate-only save verification had already passed nine targeted scenarios;
  this review did not rerun that script or the game test suite.

## Disposition after integration fixes

A second read-only inspection on 2026-12-01 verified all five fixes in the updated
source. This confirms implementation paths, not physical controller or browser
behavior:

1. Start now uses its own edge latch in `frame()` before the paused branch, so
   paused frames can observe release and a subsequent resume press.
2. `persist()` returns success; renderer/policy restart returns without navigating
   when saving fails and tells the player to export JSON.
3. The pause veil uses the actual `saveOK` and save-result message.
4. Engine replacement captures the previous durable snapshot. A failed import
   reconstructs it; failed restoration stops the loop and presents a fatal state.
5. Survey progress counts only IDs in the region pickup registry. Unknown IDs
   remain preserved in saves without falsely satisfying the survey.

Timer and event ownership was also inspected. The shell owns one animation-frame
loop and aborts its registered UI/window listeners on stop. View disposal removes
the WebGL loss listener and releases chunks, hero resources and renderer. Audio
cues end after 0.22 seconds with node disconnection; stopping closes the audio
context. Save export uses a one-second URL revocation timeout that intentionally
finishes its cleanup after stopping. Back/forward cache pagehide retains the live
instance; pageshow resets elapsed-time accumulation. No unbounded repeating timer
or new serious lifecycle defect was found in this source inspection.
