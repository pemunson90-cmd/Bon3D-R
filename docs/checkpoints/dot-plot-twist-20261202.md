# Plot Twist local continuation

Branch `codex/dot-plot-twist-20261202` starts at `d95153388ea208e069e4b921556df55d2f8aa141`.

1. Correct the locked draft hint and exercise the draft before and after a saved Plot Inspection.
2. Compare the placed calipers and nearby survey props with their collision geometry. Correct material alignment issues within the existing design.
3. Label and pack a distinct local Plot Twist HTML. Preserve the SHA-256 of Preview 4 at its current path.
4. Open the standalone with isolated game storage, record observed behavior and remaining play checks, and link this checkpoint from the handoff.

Checkpoint each working component by named paths. The separate checkpoint-placement decision belongs to its own branch.

## Geometry review

Measured the meshes passed by `buildProp` to the batcher at the level's actual placement and scale. Before the mounting fix, the calipers were centred at (89, ground + 7, 23). Their original width, height and depth were 1.900, 2.070 and 0.353 m. Every body vertex fits inside the retained cylinder (radius 1.2 m, height 2.8 m). Its underside is 5.6 m above the centre ground sample. The solid extends roughly 1 m beyond the front and rear metal faces and fills the gap between the jaws. It can stop an elevated player or camera in visible air. The open ground route runs below it. The front view revealed a 0.78 m gap below the crossbeam and a separate 0.045 m gap above the right jaw tip. The final render adds a short iron hanger and extends the right stem. The hanger overlaps the beam by 0.04 m and the stem overlaps the tip by 0.07 m. The mounted mesh is 2.89 m tall. The body still fits the original cylinder. Only the hanger rises outside it to meet the beam. The elevated collision approximation remains for owner review.

The inspector's 0.55 m radius body leaves the clipboard and arms decorative (maximum radius 1.083 m). The hat reaches 0.42 m above the body. The mast shaft fits its 0.5 m radius, 7.6 m high solid. The crossarm, vane and finial extend beyond it overhead. The low plot markers are decorative and passable. The four garden checks include both travel forms and camera clearance near the inspector and lookout.

## Delivery and verification

The local playable is [Bon3D-R-Plot-Twist.html](../../build/Bon3D-R-Plot-Twist.html) at `04538dd`. Open it from disk. Its title screen and Options identify it as `v0.2B Plot Twist | 2026-12-02`. Build with `npm run single`.

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| Plot Twist | 1,222,245 | `028ee9428a771ce676b0ccb1c0a554b3ae5db3023bc82e7cd9944e4863f440a2` |
| Preview 4 at `build/Bon3D-R.html` | 1,221,890 | `a0219708c98d2fb234842ffccd18edb5e6ee386619b3def889da1c36acf852b3` |

- TypeScript passed. Vite built 55 modules. Both production assets matched the inline JS and CSS in the final HTML.
- The four garden and five terrain checks passed. The garden route test now interacts with the locked door and checks its toast and position before completing the existing reward, reload and return sequence.
- On MetaWeave, headless Chrome opened the final file with networking offline and a new profile. Clicking New Game entered the opening cutscene. A synthetic post-Francis checkpoint supplied the starting state for Continue. The game's external input driver walked the route and changed forms.
- WebGPU (NVIDIA Turing) showed the locked toast at the mast. Completing the course earned one favor, finished at 4/4 ribs and saved `bell_garden_round_done`. After a page reload, Continue restored the completed save and Interact at the mast landed at `cp_town`, (32.4, 0) in Dead End. No page exceptions or HTTP(S) requests were observed.
- With WebGL2 forced, the same file opened from disk, displayed the locked hint and rendered the caliper frame from the high road. The [mast screenshot](../qa/screens/plot-twist-locked-draft.jpg) uses the game camera. The [caliper screenshot](../qa/screens/plot-twist-calipers.jpg) uses a fixed inspection view.

Ready for Pat's local creative playtest. Check the silhouette and camera while approaching the high road, then the mast prompt and return on the intended device. Human feel, Fold7 touch, controller and audible playback remain unverified. The separate checkpoint-placement decision stays open.
