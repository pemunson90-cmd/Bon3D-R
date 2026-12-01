# Ghost lab decisions

2026-12-01. Local prototype choices under Pat's explicit ghost-lab assignment. These do not change production design authority.

| ID | Choice | Reason |
| --- | --- | --- |
| GL01 | Reuse the current Player and collision implementation by read-only imports. | Exercise Bon3D rolling, braking, charging, jumping, form and Wing vocabulary with the actual motor. |
| GL02 | Own a synthetic eight-ring route, independent Trial state, UI, controls and procedural view. | Keep campaign world, encounters, global telemetry and saves untouched. |
| GL03 | Integer 60 Hz ticks; three-second countdown excluded; final gate's completed tick included. | Score, input tape and ghost cursor share an explicit endpoint convention. There is one initial pose plus one pose per input tick. |
| GL04 | Swept horizontal capture within a 2.5 m ground circle and bounded height, in numbered order. | A rev cannot skip a ring between ticks, and high flight cannot claim an unseen low ring. Ground circles show capture footprints. |
| GL05 | Freeze active time during pause; auto-pause on focus loss or a frame stall above 0.5 s. | Preserve ordinary fixed ticks, avoid silently dropping time and prevent an unattended run. |
| GL06 | Session PB plus six recent attempts; ghost selection locked for a live attempt. | A previous attempt remains the reference for the full lap and split comparisons. Resets retain a partial attempt without scoring it. |
| GL07 | Noncolliding pose ghost from recorded motor trajectory; input-based import reconstructs every pose and split. | Player-facing playback can seek instantly while deterministic verification retains the actual movement inputs. |
| GL08 | Manual local tape export/import, no storage API or campaign save access. | Keep an attempt beyond the tab only through an explicit player action. |
| GL09 | Standard pad A/RT/LB retain jump, rev/brake and form vocabulary; B confirms start/repeat in this lab. | Preserve movement conventions while exposing the trial loop without production interaction/attack systems. |
| GL10 | WebGPU renderer with WebGL2 fallback, same obstacle dimensions as collision, fixed north-up view. | Keep route and movement readable and retain the existing renderer vocabulary. Actual rendering awaits authorized human use. |
| GL11 | Build and verification consume an already installed local toolchain by absolute path. | This checkout starts without node_modules; offline work must not install dependencies or modify a sibling checkout. |
| GL12 | Continuation, QA and decisions stay under prototypes/ghost-lab/. | The explicit assignment overrides the general repo instruction to edit top-level current-state docs. |

Continuity: Marrow Circuit and the ring captions are lab labels, not production geography or predecessor history. No character dialogue or new lore is introduced.

## Authorized expansion, 2026-12-01

| ID | Choice | Reason |
| --- | --- | --- |
| GL13 | Preserve 0.1.0 before edits as pre-alternate-route-0.1.0-20261201.zip, then preserve integrated and final 0.2.0 checkpoints under distinct names. | The owner's follow-up explicitly requires non-overwritten working recovery points before expansion. |
| GL14 | Add a nineteen-ring, 394.37 m alternate course on a larger synthetic island, with two low tunnels and three hop bars. Keep the original 136.16 m, eight-ring course exact. | A materially longer playable route with different corner and momentum demands; no production geography change. |
| GL15 | Separate course data from Trial and build/dispose the selected course's view using the same colliders and gates. | Simulation, footprint cues, route arrows, overview bounds and ghost compatibility must agree. |
| GL16 | Keep PB, last attempt and six recent records per course; reject cross-course rivals and switch to the matching course on a valid import. | Times and ghosts from different routes cannot be meaningfully compared. |
| GL17 | Retry T/X immediately carries the current attempt or watched replay; Reset returns to ready and selects the last attempt. | A partial practice run remains a useful rival without becoming a scored lap. Existing Enter/B start and R/View reset remain available. |
| GL18 | Report exact cumulative and sector differences only at common gates, in words and signed numbers, with a named partial-ghost end state. Snapshot comparison metadata in local attempts. | Avoid ambiguous signs, stale reference claims and misleading split values after a partial ghost ends or when watching another attempt. Input export intentionally omits reference metadata. |
| GL19 | Move the long return gate to (0,-28) after a direct-input route found an awkward post approach. Version the final course as long-way-home-2. | The visible guide now clears the post; the measured sector fell from 826 to 224 ticks. The earlier draft's tapes are rejected instead of replaying against changed geometry. |

The Long Way Home and new ring captions are provisional lab labels only. No additional franchise continuity is established.
