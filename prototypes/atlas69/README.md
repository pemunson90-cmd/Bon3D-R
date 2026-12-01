# Bon3D/R atlas 06 to 09

Open `Atlas69.html` in a browser. It is one offline file: no server, install, account, external assets or network requests are required by the application. The picker offers exactly four destinations. The existing campaign is untouched.

Build identity: `atlas69-candidate.2`, 2026-12-01. Each first errand now opens a second connected district and local favor. Independent, reversible experiments under PDD v0.4 section 16. No new canon, campaign progression, owner acceptance or deployment is asserted. The current delivery checkpoint is `CONTINUATION.md`.

## Four playable studies

| Destination | Distinct traversal | Goal and return |
|---|---|---|
| 06 De Nile | Moving torso skims quicksand; standing sinks. Sand kick supplies a short burst. | Collect three stamps, relocate the tomb stair, file arrival. A dry strip and two departure windows support return. |
| 07 The Industrial Reanimation | Conveyors add actual lateral velocity. Magnetic clamping cancels drift and charges metal pads when stationary. | Recover two relays, assemble a staircase, deliver the backbone. An orange maintenance loop and departure rings remain usable. |
| 08 Bone Appetit | Butter retains momentum, torso rebounds on dough, burner heat launches the player on steam. | Collect three ingredients and return to the plating desk. The lower counter catches ordinary missed launches. |
| 09 The Great Beyond | Toggle low gravity for higher, longer jumps. Six airborne seconds recharge on safe ground with normal gravity. | Gather three charts, file them, clear the observatory desk. Filing opens a descending return gallery requiring no gravity charge. |

Each destination retains one optional collectible, local society dialogue, a silent headless skeleton with two forms, safe recovery and route notes. The checklist follows the active leg, while the comparison table records each leg's clear count and best in-game time. In-progress runs stay in memory until the page closes; returning through the picker resumes that run. Reset is in Pause. Storage failure falls back to memory without blocking play.

## Connected second legs

| Existing destination | New district and reason to explore | Consequence and physical return |
|---|---|---|
| De Nile | Accept the Irrigation Appeal beside the archive. Cross two longer sand channels to retrieve a ceramic axle and reed gasket from the Dry Reedworks. | Restore the village pump. The waterwheel begins turning and turquoise dry levees reconnect to the original archive. |
| Industrial Reanimation | Take the Night Shift request at quality control. Two perpendicular annex conveyors lead to elevated safety-coil relays. | Release the stranded night crew by restoring their catwalk. Amber modules connect back to quality control and dispatch. |
| Bone Appetit | After plating supper, open Midnight Patisserie from the east service counter. Chain a dough launch, butter transit and stronger steam lift for starter and citrus glaze. | Restore night service. Lavender shelves form a descending route back to the original kitchen. |
| Great Beyond | After boundary clearance, accept the Far-Side Relay repair. Reach two higher violet moons for damaged lens pieces. | Repair the beacon and unlock a descending magenta gallery joining the original return route. |

The original errands still clear with their original three objects. Each local favor has two separate quest objects and its own completion flag, dialogue and shortcut. The four-way picker records both legs separately. Current records use `bon3dr.atlas69.candidate2.records`; candidate 1 records are left intact. Favor time starts at the first errand's completion, so it includes acceptance and travel. Reset clears both legs of the current run and retains result records.

World bounds and walkable courses are larger, with the original gameplay descriptors preserved exactly. Twenty placed procedural motifs add faience/papyrus/waterwheel silhouettes, factory coils/cranes/gears, pastry/citrus/utensils, and telescopes/orreries/comets. Map mode now includes a schematic of the actual platforms, items, interactions and player. Dashed routes indicate geometry still gated by a quest.

## Controls

| Action | Keyboard/mouse | Xbox-style controller | Touch |
|---|---|---|---|
| Move | WASD / arrows, north is W/up | Left stick / D-pad | Left joystick |
| Jump | Space | A | JUMP |
| Stand / collapse | C | LB | FORM |
| Local traversal rule | Q | Y | RULE |
| Interact | E | B | USE |
| Brake | Hold Shift | Hold RT | Hold BRAKE |
| Recover safely, keep items | R or Recover button | X | Recover button |
| Camera | Drag view; wheel zoom; V reset | Right stick; R3 reset | Drag view |
| Overview | M or Map button | View | Map button |
| Pause, reset, return | Esc / Pause; buttons | Menu; move focus; A | Pause; buttons |

Movement is world-aligned while the camera orbits. Recenter returns to the north-up view. Touch buttons own independent pointer captures. Sound starts muted; a tap/click on Sound enables synthesized event cues. A browser may require a real tap or key gesture to unlock sound.

Optional pepper route: approach the vent with heat off, collapse, build a northwest run across it, turn heat on near its western edge, and keep steering northwest toward the pepper cap. The optional comet is reached from the second observation island; refill in normal gravity before each jump.

## Local rebuild

The copied Three.js 0.187.0 modules and MIT license live in `vendor/`. They came from the already-installed local world lane and were read without modifying that checkout. The build uses an already installed Rolldown 1.3.4 entry point; it never installs packages.

From this checkout on the current PC:

```powershell
node prototypes/atlas69/build.mjs 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-world-20261201/node_modules/rolldown/dist/index.mjs'
```

On another setup, pass the absolute path of an existing `rolldown/dist/index.mjs`, or set `ATLAS69_ROLLDOWN`. With Rolldown already in this repository's node_modules, no argument is needed. The generated HTML includes the dependency license. The build receipt contains file size, SHA256 and source hashes.

## Evidence and continuation

See `CONTINUATION.md`, `QA.md`, `DECISIONS.md`, `CONTINUITY.md` and `evidence/`. Four fresh-spawn original-errand -> second-quest -> physical-return routes passed with zero unplanned recovery. All original optional pickups still pass. Original surfaces, objects, interactions and spawn points were compared against commit `4fc8e82`; all remain. Procedural motif construction and final offline packaging passed CPU/source checks. This is code and simulation evidence. No browser was launched because the browser gate was denied in the earlier lanes. GPU rendering, actual sound, real Fold7/controller input, frame rate, comfort and owner acceptance are pending. Do not use the simulation times as human playtime estimates.

WebGPU is selected when available, with Three.js WebGL2 fallback and an actual backend label. `?gl=1` forces WebGL2. No screenshots or rendering claims are supplied. The named candidate is the only Git target. Candidate 1 was committed by Dot between turns; follow-up status and recovery paths are in `CONTINUATION.md`. Immutable baseline, intermediate and final checkpoints stay under `checkpoints/`.
