# Forest prototype decisions

All entries are reversible implementation choices under Pat's explicit independent atlas prototype authorization. PDD section 16 supplies the place direction; none of these entries selects campaign canon.

| ID | Decision and reason |
|---|---|
| F01 | Isolate source, packed browser output, saves and documentation under `prototypes/forest/`; preserve the existing runtime and preview. Use the already named forest candidate only. |
| F02 | Build a compact 76 m wide basin with analytic sculpted terrain, a western depressed root route, an 11 m high canopy walk and a roughly 30 m central tree silhouette. Shared layout functions drive collision and visible surfaces. |
| F03 | Start with provisional upright/torso and glide capabilities so this study can be played independently. Headless protagonist stays silent. This does not award new campaign bones or redefine their acquisition. |
| F04 | A low hollow root passage rewards torso form while overland travel remains possible. The objective loop uses persistent growth to make the upper route reachable. Roots and canopy are spatially distinct, not separate scenes. |
| F05 | Body pressure demonstrates the root scale. A movable seedstone holds it while the player leaves to redirect wind and wake growth. The vane, shutter, moving wind cues, prompts and save state reflect the same variables. |
| F06 | Growth latches after a valid activation and stays permanently for this walk. Removing the stone or changing the vane afterward does not remove the route. This avoids stranding the player and allows later stream-draft experiments. |
| F07 | The crown seed opens an east descending bough. Planting at the original trailhead completes the loop while leaving free exploration available. Six optional spores give a reason to revisit both elevations and the stream. |
| F08 | A stone is set on a real supporting surface while grounded. At an edge it is placed on the player's footing. Airborne placement waits for landing. Elevated placement is validated against geometry on save restore. This is bounded object manipulation, not a general rigid-body system. |
| F09 | Use a WebGPURenderer with WebGL2 fallback, a packed offline HTML artifact, original procedural assets and optional oscillator/noise audio. No new dependencies are fetched. |
| F10 | Keyboard, multitouch and standard gamepads produce the same simulation actions. Guide, recovery, pause and sound are accessible from menus. Saves use a lane-specific key and safe checkpoints. |
| F11 | Respect denied browser gates. Use bounded ordinary-input simulation, focused state fixtures, input-handler mocks and Three scene/raycast probes for evidence. None substitutes for GPU presentation, Fold7, physical controller, audio or feel acceptance. |
| F12 | Decorative mushroom homes and logging stumps supply place context. They are scenery, not enterable interiors. Authored character lines are field-note candidates, not a complete NPC/dialogue system. |

The first artifact and source snapshot were checkpointed before refinement. Git staging was attempted normally and denied at `.git/index.lock`; no alternate index, Git-directory copy, remote API workaround or permission bypass was used.

## Study 02 expansion

Pat directly authorized another grove/canopy branch, distinct traversal challenge and lore encounter. The unchanged study 01 source and artifact were checkpointed before editing. The new scene remains provisional and isolated.

| ID | Decision and reason |
|---|---|
| F13 | Expand the terrain envelope to 108 m square and add Bellweather Grove beyond the old northeast boundary. Localized terrain changes preserve the old root, stream, growth and return routes. Move former horizon trees outside the enlarged traversable area. |
| F14 | Make the springcap a deliberate upright Jump, followed by three ordered airborne echoes and a required landing on the listening nest. A failed flight clears only the attempt. Retry is available in conversation and through another ordinary launch. |
| F15 | Put Widow Wicker physically in the scene, with a brief optional request and silent protagonist gesture choices. Rowan and the logging-survey history are authored only for this prototype. |
| F16 | Return the echo for either a walkable bough to the central canopy or a memorial bloom with a 27 m ceiling updraft. Both choices are mechanically useful and reversible. Reconsidering is transient and does not retract the current reward until a replacement is selected. |
| F17 | Allow the grove first as a legitimate alternate path. New saves distinguish alternate canopy access from completing the original growth puzzle. Legacy saves retain their existing safe prerequisite repair. |
| F18 | Keep bridge support, visible geometry, carried-stone placement and reward replacement coherent. If the removed bridge held a stone without another support, return it safely to the nursery with explicit feedback. |
| F19 | Cache static terrain-map painting, reuse camera/marker vectors and the ray-hit array, and update textual HUD at 10 Hz while movement/camera remain real time. Rate-limit failed storage retries too. These reduce repeated CPU/DOM work; no device latency or FPS improvement is claimed without measurement. |
| F20 | Separate grove rendering and dialogue into their own modules, centralize build identity and refuse duplicate checkpoint names. Preserve every milestone and record scoped route, dialogue, geometry and persistence evidence. |
