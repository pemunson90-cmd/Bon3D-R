# Movement and Poke comparison

Branch `codex/dot-movement-20261202` starts at `7eeee8a4170dda8260dbe40e6760f540bf3a2831`.

1. Add a paired roll trial to the anatomy lab. Keep the route, leg kit and controls constant. Compare entry speed, downhill travel, runout and the standing route.
2. Trace Poke from an input edge to cooldown admission, attack start and contact. Compare a single bounded pending press against current behavior around the ready tick.
3. Build and open the local playable, exercise its controls and save focused traces. Checkpoint each working component on this branch.

Implementation and evidence belong under `prototypes/anatomy/`. The Poke fixture imports the campaign input, player and combat code and gives each lane a fresh in-memory game.

## Local delivery

- `40d76cd` added the [paired roll course](Bon3D-R-Anatomy-Lab.html) and fixed-step traces.
- `d28441a` added the [Poke bench](Bon3D-R-Poke-Bench.html) and cooldown boundary traces.
- `57b29eb` added the side-by-side finish readout, a level-ground control and browser entry checks.

Start in roll A. Hold W, fold with C near the crest, hold Shift, then release. Use the experiment selector to repeat in B. The low orange hatch fits a folded torso. Upright legs can reach the same finish by going around either side. Controls links to the Poke bench. Tap F, X or POKE twice to try a recovery-window press in both lanes.

### Roll evidence

Identical forward input, 6 m/s at fold, 1.10 s holding REV, same leg kit. The level control removes the 5 m descent while preserving the course length and hatch clearance. Standing uses the outside lane.

| Run | Speed before releasing REV | Speed at x = 24 m | Finish |
| --- | ---: | ---: | ---: |
| Brake-first, descent | 0.00 m/s | 20.90 m/s | 4.65 s |
| Momentum-preserving, descent | 12.09 m/s | 15.30 m/s | 4.40 s |
| Momentum-preserving, level | 8.03 m/s | 8.00 m/s | 6.08 s |
| Upright, descent | n/a | 6.00 m/s | 8.16 s |

Brake-first produced the fastest burst. The moving tuck reached the foot earlier and carried 13.86 m/s to the finish. These times describe this route and input tape. [Matched traces](evidence/roll-comparison.json)

### Poke evidence

The early sword kit has the torso and sword, a 0.50 s nominal cooldown and a 0.28 s active window. The bench uses the real input edge consumer, fixed 60 Hz game step, thrust event and target hit event. Both lanes face a stationary practice enemy with aim assist disabled. Lane B adds a one-slot buffer and uses the original game for the resulting start and hit.

With the first press at tick 0, both lanes started at tick 0 and hit at tick 3. The first legal second start was tick 31. A tick-24 press registered and expired unserved in both. At ticks 25 or 30, only B started again, at tick 31. Both started on a fresh press at tick 31 or 32. A burst inside the window produced one second start. The off-axis touch case registered both taps and produced zero hits in either lane. [Poke traces](evidence/poke-comparison.json)

### Verification and replay

Headless Edge 158 opened both HTML files directly in a fresh browser profile. Keyboard movement completed both WebGL2 roll modes, displayed the comparison results and retried successfully. The Controls link opened Poke and F produced a hit in both lanes in real-time playback. Poke boundary runs used keyboard events and an emulated touch tap, advancing the same bench loop one simulation tick at a time. [Browser receipt](evidence/roll-browser.json)

From the checkout root on MetaWeave:

```powershell
node prototypes/anatomy/build.mjs
node prototypes/anatomy/build-poke.mjs
node prototypes/anatomy/verify-roll.mjs
node prototypes/anatomy/verify-roll-browser.mjs
node prototypes/anatomy/verify-poke-browser.mjs
```

Both build dependencies and the browser driver came from the local npm cache. The browser runners use the isolated Playwright Core under `node_modules/.lab-browser` or an installed driver supplied through `LAB_PLAYWRIGHT`. The HTML files run directly without these tools.

The remaining decision is a human play comparison on these final files. Physical Fold7 touch, hardware controller, audio and subjective steering or attack feel remain unverified. All implementation and checkpoints are local to the movement branch.
