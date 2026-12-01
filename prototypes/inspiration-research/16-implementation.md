# Implementation feasibility and provenance

Research baseline `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`, Preview 3. Each proposal is a reversible experiment. The order weights source evidence, player benefit and isolation from the three-boss route. Small means a localized presentation change or authored section using existing mechanics. Medium means coordinated state and presentation changes.

## The seams available in Preview 3

| Boundary | Current implementation and implication |
| --- | --- |
| Simulation and input | `src/main.ts` samples device input per frame, projects camera-relative motion into world-space `SimInput`, steps at 60 Hz with a five-step catch-up cap, then drains events. `Input.sim` consumes edge presses once and preserves held state for jump and charge. `railX` carries raw lateral intent. Place new game rules in `Game` or `Player`. Existing actions make these candidates available across all three devices without a format or binding change. |
| Camera and geometry | `CameraRig` reads `Game`. Camera obstacles combine relevant simulation colliders and authored prop bounds. Orbit, overhead, dialogue and rail follow distinct paths. World visuals interpolate with the same accumulator fraction as the camera, and cart/rider placement already shares a transform. Common terrain supplies both collision and rendered faces. A new obstruction needs explicit camera semantics and every apparent floor needs grounded collision. |
| HUD and audio | `UI.update` and `touchButtons` derive feedback from game state. `main.onEvent` delivers discrete cues to HUD, audio, effects, shake or rumble. Use authoritative state for persistent readiness and one-shot events for feedback. `audioCue` already selects by mode, boss and zone. `GainFade` and existing buses handle scene, user and duck gains on the audio clock. |
| Save and replay | `Game.save` serializes schema-1 IDs and flags. `writeSave` backs up a valid old main slot and reports failure. `tests/recorder.ts` records world-space inputs and scripted commands. `tests/replay-browser.ts` uses `stepRaw` for simulation/events, menu commands and reloads, then advances rendered frames. Its fingerprint samples position, mode, zone, health and collection sizes. It excludes exact reward IDs, flags, form, branch and audiovisual perception. A new persistent result needs an explicit milestone observation. |

The [assignment register](16-implementation-sources.csv) gives source loci. HANDOFF and QA were written during the historical integration. This research checkout has the committed Preview 3 source and same standalone bytes. Earlier affected checks and campaign evidence remain historical. Current rendering, physical inputs, listening, owner acceptance and public deployment are distinct outcomes.

## Ranked opportunities

### 1. One contextual verb for the prompt and action button | small

**Current.** `Game.updateInteract` couples a nearby prompt with the associated action. It distinguishes Try from Replay for an activity. `touchButtons` maps doors to ENTER and activities to TRY. The separate touch HUD map falls back to ACT for each. Keyboard and controller show the bound action. Preview 3 already has all-device controls help and menu focus.

**Candidate.** Resolve the displayed verb once, including Replay for a completed favor. Use it in the HUD and touch label. Start with the pub door and A Short Shift. A contextual action should show what a press commits and, when required, why a route is unavailable. The world synthesis also identifies the favor log's unconditional `open` for unfinished favors as a follow-up if device play confirms confusion. [Owner reference atlas §10.4 and §10.8](../../docs/Bon3D-R_PDD_v0.4.md), [World synthesis](12-world-structure.md)

**Acceptance.** Approach the pub, start a fresh attempt, then approach the same marker after completion and Continue. HUD and touch button agree on Enter, Try and Replay. Keyboard and Xbox show the same verbs with their own labels. Cancel a touch pointer during movement or look and resume without a stuck action or duplicate commitment. Reject if the display promises entry at a gate whose press only produces an explanation.

### 2. Teach the existing jump, collapse and landing roll | small

**Current.** A moving upright player can jump, change form in flight and carry momentum into a torso landing. Carry depends on movement and alignment, caps at ordinary torso speed and grants no ram damage. Bone Wing supplies a separate extra jump and upright glide. The movement and Mario 64 reports favor geometry that makes a chain's payoff visible.

**Candidate.** Add a low bar and broad runout on one optional side line off Last Orders Green. An upright approach sets up a jump, collapse and roll-through. Use the existing form input, collapse sound, body animation and one short practice cue. Only consider a soft landing cue if hands-on players cannot recognize actual carry. [Movement synthesis](11-movement.md), [Mario 64 mechanics](01-mario64.md)

**Acceptance.** With legs and before Wing, the aligned moving collapse feeds the low line. A stationary or late attempt ends on safe ground and can return through a wide path. Both camera modes show the bar and runout on normal touch, Xbox and keyboard inputs. Reject if the chain requires input precision unavailable on touch, adds ram damage, interferes with Wing's jump or shortcuts a progression gate.

### 3. Make torso speed and upright precision solve different approaches | small

**Current.** Rib Rally, a separate hill climb and Last Flight already exist at Last Orders Green. Last Bell Common has a low bowl, continuous ridge and separate town connections, with no favor or reward flag. The torso accelerates downhill from normals. Standing has more turn and brake authority.

**Candidate.** Compare two safe approaches to a single lookout at Last Bell Common. Torso benefits from a long bend into a shallow rise and braking apron. Standing benefits from two modest ledges and little runway. Start with one procedural route cue per branch and ordinary terrain. Keep the first pass free of timers and rewards.

**Acceptance.** At fresh torso access the player sees the runout and reaches it with normal steer and brake, plus Rev if unlocked. With legs a visibly shorter ledge line rewards precision. A miss leads back into the loop. Check both entrances for landmark, traversable seams and camera visibility. Reject if standing dominates both paths, the torso line needs invisible propulsion, or either route bypasses the station fence. [Design baseline](../../DESIGN_BASELINE.md)

### 4. Let the existing pub reward be read from its return route | small

**Current.** The pub and attic have playable favors, distinct exits, persisted flags and conditional resident dialogue. `travelDoor` checks availability and landing, clears transients, activates the destination checkpoint, and emits the transition that resets input and camera. Three favors already unlock the guest badge.

**Candidate.** Stage the pub loading hatch as one legible loop. A single original procedural loading silhouette or marking should be visible at the interior fork and recognizable from the alley. Derive its changed state and Tapster's response from `pub_shift_done`. Use the current flag, exit and audio zone.

**Acceptance.** With hints off, a player identifies the blocked side exit, completes the stock count, uses the one-way hatch and can find the ordinary pub entrance again from the alley. Death and Continue preserve completion, while a fresh interrupted attempt resets. Repeating gives the existing ribs outcome without a duplicate permanent reward. Reject a stale lock marker, confusing two-way signal or gate bypass. [Existing rooms and rewards](../../DESIGN_BASELINE.md), [Interior travel links](../../src/sim/interiors.ts)

### 5. Give a single Heart On receiver two ways to reach the plate | medium

**Current.** Heart On has a 1.2 s cooldown, starts timed pulls on nearby blocks, opens authored latches, attracts visible ordinary pickups and influences pests. Weighted plates already distinguish player pressure from a persistent block latch. `updateBlocks` clamps movement to the authored envelope. The cast checks line of sight for ordinary pickups. Blocks and latches use range checks, so wall-safe scope needs explicit local geometry. Continue restores the latch flag and rehomes blocks. Plate color and position currently reflect transient pressure.

**Candidate.** Prototype a post-Lilith alcove with one marked counterweight, one standard plate and a visible movement bypass. Pushing or casting Heart On from a lower ledge can park the same block. Keep the receiver isolated from required gates and unrelated pullable objects. Reuse block collision/mesh, plate and latch state, pulse, sound and optional shortcut. Let a visibly separate permanent detent express the latch when the momentary plate has reset. This is an inference from Sunshine's shared medium and TOTK's consistent device affordances. [Sunshine study](02-sunshine.md), [TOTK study](07-totk.md), [Systemic interaction synthesis](13-systemic-interaction.md)

**Acceptance.** A pre-Lilith Continue file still has its ordinary route and grants no early Heart On use. After acquisition, an ordinary push and a clearly marked pull both depress the same plate and expose the same optional opening. After Continue, the detent and gate collision agree with the saved latch, and the rehomed block and lifted plate read as unpressed. Out-of-range use cannot grant success. Reject if a wall crossing, unintended remote receiver or destination-specific exception is needed.

### 6. Connect the Franken Line choice to what the rider sees | small to medium

**Current.** The simulation computes two outbound segments relative to travel direction. The fork HUD displays their labels and selection. Simulation consumes lateral intent, selects direct by default and records the ridden segment ID. Preview 3 already aligns rider and cart and supports both station arrivals.

**Candidate.** Add original switchboard icons or pennants at the real turnout, driven by the same fork state as the HUD. Reuse the switch cue. Try one branch in both directions before considering camera work. Keep the existing selection timing and route topology.

**Acceptance.** From either direction the rider can tell which input selects a branch and what happens while idle. Lateral selection updates HUD and world together and commits the matching existing branch and saved route flag. Compare both headings, idle default, touch reach, Xbox input, and existing hop and quick travel. Reject if sign direction reverses incorrectly, selection appears after a useful decision time, or a marker hides the next hazard.

### 7. Stage one sightline in the common using shared geometry | small

**Current.** The renderer supports WebGPU and WebGL2 fallback, retro scale and per-material static chunks. Last Bell Common's collider triangles supply both floor appearance and contact. The camera selectively includes authored prop occluders.

**Candidate.** At one entry, make the existing copper bell and safe floor distinguishable by value and silhouette. Limit the first pass to the immediate value grouping and no more than one generated foreground prop. Use the existing materials and static batching. Include a physical obstruction in the camera obstacle representation. The scene has to communicate the route with music muted. [Art direction synthesis](15-art-direction.md), [Three.js renderer manual](https://threejs.org/manual/pages/webgpurenderer)

**Acceptance.** At Fold7 scale on native and forced fallback backends, torso, upright form, lip, safe floor and exit stay distinguishable through both cameras and retro scale. Compare actual frame pacing and visibility against the same approach with the prop omitted. Reject if it conceals safe ground, creates collider/render mismatch, or introduces a visible hitch.

## Technical references in use

- Glenn Fiedler describes fixed time steps separated from variable render intervals and presentation interpolation. The game already follows this structure. Keep route timing and momentum fixed-step. Replaying world-space steps misses raw input timing, live camera-relative conversion and player perception. [Fix Your Timestep](https://gafferongames.com/post/fix_your_timestep/)
- Pointer Events defines cancellation and capture release. Local controls listen for both. The Gamepad Working Draft describes canonical device mappings and per-frame polling. Local polling uses canonical indices without checking `gp.mapping`, so physical Xbox acceptance should record the reported mapping. [Pointer Events §4.2.7 and §9.5](https://www.w3.org/TR/2026/REC-pointerevents3-20260630/), [Gamepad §§14-15](https://www.w3.org/TR/gamepad/)
- Three.js documents the forced fallback and limitations of custom materials and old post-processing. Keep new cues in existing materials and procedural geometry, and observe the actual backend. [WebGPURenderer manual](https://threejs.org/manual/pages/webgpurenderer)
- Web Audio defines how scheduled automation is held on interruption. Local `GainFade` calculates the in-progress value and resumes the ramp from there. Existing muted, faded and resumed paths supply the candidate feedback boundary. [Web Audio API §1.6.2](https://www.w3.org/TR/webaudio/)
- Web Storage writes can fail. The standard also warns against assuming locking across windows. The two application keys provide recovery without a cross-tab transaction. Keep the existing save path and verify the specific durable outcome. [HTML Standard §12](https://html.spec.whatwg.org/multipage/webstorage.html)

## License evidence and the standalone

`package.json` declares the project private and `UNLICENSED`. `package-lock.json` pins the sole runtime dependency, Three.js 0.187.0, with MIT metadata. The installed dependency tree is absent in this checkout. The upstream `r187` license corroborates the exact revision's copyright and permission notice and requires both to accompany substantial bundled copies. The W3C references link a permissive document license. The standards and Fiedler article inform technical behavior. No source examples, decompilations, project media or title assets were imported. Candidate content uses original procedural assets and existing APIs. [Three.js r187 license](https://raw.githubusercontent.com/mrdoob/three.js/r187/LICENSE)

The tracked standalone is 1,213,076 bytes and matches Preview 3 QA SHA-256 `4BD2432EF74D5B4438DAAFDE3133379B4A9BAC3DC6F13435B11F38E6F2EDBB11`. A source text read found neither the upstream copyright wording nor the MIT permission and warranty text in the HTML. Its packer inlines JS and CSS. The repository's `LICENSES.md` provides a summary. For authorized standalone redistribution, carry the exact dependency notice with the independently shared HTML, for example as preserved text in the artifact. This is a finding about the tracked file, with archive contents and the older public deployment outside the inspection.

## Evidence for a later playable candidate

Use the normal entry point and record the exact build, setup, authoritative outcome and player-visible result. Choose an existing save before the affected beat and an appropriate fresh or reloaded state. Use the smallest authorized replay for the affected state and one unchanged progression boundary. Check physical input, camera, rendering and audible priorities for the touched paths. Feel, Fold7 ergonomics, Xbox mapping and sound still need actual play. The browser restriction remains in force for this research.

No runtime, test, package or build changes occurred. No playable proposal was created or integrated.
