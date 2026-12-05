# Quay input parity checkpoint | 2 December 2026

## State

Playable source/artifact checkpoint: `90cc12ed6c969cd9fe084336a34c359c14708990`. Subsequent exact-SHA recording is documentation only.

Branch `codex/dot-queue-bon3d-quay-20261202`, only workspace `C:/Users/Archi/Documents/Codex Homebase C/Dot-Queue-Bon3D-Quay`. Verified clean baseline `01fdd44a1b4e34d46c50e0845e2c0c68749f3bdb`, whose playable is Quay Return Final at `8f1f5f95051d9ad410169dea12abb345efe7bd17`.

**Use [Quay Input Parity](../../build/Bon3D-R-Quay-Input-Parity-20261202.html)**, SHA-256 `0626e4e9ddaf2e6a85e3e201501622cff0691cdecf239972a6b882d1f1fa333d`. Created, integrated and exercised through the actual offline HTML/Continue entry: yes. Owner accepted, physical hardware tested, pushed or deployed: no. No cross-lane edits, merge, deletion, services or external spend.

## Demonstrated mismatch and only gameplay fix

Single-device overlap already worked. The problem was `main.ts` treating an active-device label change as a gameplay interruption and calling `cancelPendingPoke()`. A movement key, touch activation or controller camera input could silently discard a previously accepted early Poke. The HUD stopped saying queued, and no thrust occurred despite uninterrupted play.

The callback now refreshes labels without cancelling the motor's accepted action. No new input buffer, combat timing, bindings, movement, camera tuning, touch layout or controller mapping. Actual pause, knockback, teleport, frozen/capability and mode interruptions retain their existing cancellation rules. Packaging adds an isolated save prefix, not a schema change.

## Real-browser comparison and timing

The same six scenarios ran against the preserved baseline and final artifact in disposable offline Chrome/WebGL2 contexts. Continue starts a synthetic post-Francis save. Debug placement puts the hero on the existing Dead End street, then trusted browser keyboard, mouse and multi-touch events run through Input and the production frame loop. Standard gamepad state is supplied through `navigator.getGamepads`; no physical controller claim. The browser animation loop is stepped at 60 Hz for exact timing, not a hardware latency measurement. All six scenarios retained movement for all 96 observed motor ticks.

| Overlap | Press ticks | Baseline thrusts | Candidate thrusts |
| --- | --- | --- | --- |
| Touch move + Poke + camera drag | 0, 25 | 0, 31 | 0, 31 |
| Keyboard move + F + captured mouse | 0, 25 | 0, 31 | 0, 31 |
| Controller left/right sticks + X | 0, 25 | 0, 31 | 0, 31 |
| Touch move/Poke, then controller camera at 27 | 0, 25 | 0 only | 0, 31 |
| Keyboard move/Poke, then touch activation at 27 | 0, 25 | 0 only | 0, 31 |
| Controller sticks/Poke, then movement key at 27 | 0, 25 | 0 only | 0, 31 |

Touch activation in the keyboard-to-touch case changes presentation but does not itself produce a camera delta; this is not mislabeled as a successful drag. Other touch and mixed controller-camera cases record actual look deltas. Each early press is observed as an input edge and `pokeQueued=true` at tick 25 before the handoff. At tick 27 the baseline mixed cases lose the queue; the candidate retains it.

Tick 25 is 416.7 ms after the first thrust; execution at tick 31 is 100 ms after that accepted press. The existing nominal 0.5 s cooldown resolves on tick 31 (516.7 ms) in these runs. This package does not retune that boundary. Each accepted pending action executes once, without hold repeat or stacking.

Seven additional final-browser checks: held touch, keyboard and controller each produce one thrust; repeated keyboard down while held does not repeat; tick-24 input outside the six-future-tick buffer is ignored; tick-30 input executes at 31; inputs at 25/28/30 coalesce to one pending thrust; pause/resume after acceptance cancels it. Thirteen final scenarios pass, zero page exceptions or HTTP requests.

[Baseline receipt](../qa/quay-input/before.json), [candidate receipt](../qa/quay-input/after.json), [compact comparison](../qa/quay-input/summary.json). Screenshots accompany each scenario in that directory. The initial touch-driver attempt incorrectly ended movement/look contacts when releasing Poke; its result was rejected as evidence. Corrected CDP per-contact release was checked against trusted pointer IDs and continuing movement before recording these receipts.

## Save, quay and retained features

Candidate progress uses `quay-input-parity-20261202.`. First use copies the current quay primary/backup if available, otherwise preserves the review/tributary/campaign fallback chain. Old profiles remain read-only sources; schema 1 and quest flags unchanged. Normal New Game and Continue use the new prefix.

[Route/save receipt](../qa/quay-input/route-save.json): water-first nursery, partial-progress Continue, crown return, quay growth, both-way root crossing, Receiving arrival, Counting Room trolley/lift, roof Continue and Wing exit passed through the app. Exactly two root-seating cues and no duplicate on repeat. Campaign source slots byte-identical.

[Import/navigation receipt](../qa/quay-input/navigation.json): imported the current quay profile with crown/forest flags, used the actual return prompt, verified west-facing arrival and ordinary keyboard forward down the quay approach, performed the original roof glide from debug launch setup, then Continue. Quay source primary/backup and campaign/forest sentinels byte-identical. No page exceptions or HTTP requests.

[Preservation/check receipt](../qa/quay-input/provenance.json): all earlier HTML files byte-identical. Input implementation, motor, save schema, quay simulation/rendering, camera, Counting Room and audio source remain unchanged. All five integrated features retained. Reuse prior feature and compact/wide composition evidence for those unchanged layers; no new claim of blind navigation acceptance.

Typecheck and 61-module build passed. Focused `npx vitest run tests/input.test.ts tests/combat.test.ts`: 2 files, 19 checks passed. These cover existing one-edge semantics, touch contacts, pad handling, six-tick buffer, knock/teleport cancellation and hit/occlusion rules. No full suite or automatic hook tests. No external interaction research was needed: the paired browser traces isolated the decision directly.

## Next executable action

Open the named playable in a disposable profile and try moving/looking while tapping Poke just before recovery completes. Then try a keyboard/controller or touch/controller handoff while POKE QUEUED is visible. The queue should execute once unless gameplay is interrupted. Check physical controller and Fold7 comfort/latency separately; neither was tested here. No background work remains after delivery.
