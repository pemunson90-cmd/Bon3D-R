# Master campaign owner decisions | 2026-12-02

The current owner requirements and operating directions are in the front amendment of
[the PDD](docs/Bon3D-R_PDD_v0.4.md). Candidate routes, numbers other than the 30-hour
floor, finale and equipment choices are not rulings. See the
[master world map](docs/MASTER_WORLD_MAP_20261202.md) for the open decisions.

---

## 5 December 2026: Recovery-only boundary, before integration

Pat directed recovery and synchronization from the consolidated development branch. Preserved candidate code is not approved for production integration by this action. The [MetaWeave recovery receipt](docs/checkpoints/metaweave-local-recovery-20261205.md) records the exact branches and limits. No design ruling or test authorization changed. Pat later directed completion of the existing integration; FG18 below and the [Campaign04 receipt](docs/checkpoints/connected-campaign-04-20261205.md) record that subsequent reception.

# Bon3D/R: decision log

Every default taken while building the slice, with the reason and how to undo it. IDs are stable.
Source labels follow the PDD: **P** = Pat's binding decision, **D** = default taken here under the
creative delegation in P29. Nothing below is canon just because it shipped; say the word and it changes.

## Decisions

| ID | Decision | Why | To change it |
|---|---|---|---|
| X01 | Full three-boss opening act, not a shorter slice. | PDD §1.3 and §9.3 make it the proposed baseline; P12 asks for a memorable starting place rather than a duration. | Scope is data: remove zones or encounters in `src/sim/level.ts` and `game.ts`. |
| X02 | three.js pinned at exactly 0.187.0, `WebGPURenderer` from `three/webgpu`, automatic WebGL2 fallback, `?gl=1` to force the fallback. | P13/P24. The renderer options and backend flags were read from the installed package before use, not assumed. | `package.json`, `src/render/renderer.ts`. |
| X03 | TypeScript, Vite, vitest. One runtime dependency (three). | Reproducible build, static output, no backend. | — |
| X04 | Simulation has no rendering or browser code and steps at a fixed 60 Hz. | Lets the whole game be played by a script in tests; movement never depends on frame rate. | — |
| X05 | Own kinematic collision: spheres against boxes, pitched boxes (ramps) and cylinders. No physics library. The same shapes are drawn as the level's floors, walls and platforms. | Deterministic, small, and the solid parts of the level cannot disagree with their collision (PDD §4.3 asks for a non-tumbling motor). Dressing added on top (X34) has none. | `src/sim/colliders.ts`, `player.ts`. |
| X06 | Bone order: Lumbar Support (tutorial) → sword (causeway) → legs (from Francis) → Bone Wing (from Nose Fur Alpha 2) → Kiss Mark (from Lilith). No skull, no arms. | P14 puts the skull last and makes reconfiguration core. Legs are needed for the configuration contract in §4.1.1, so they arrive early enough to matter. | `BONES` in `src/data/defs.ts`; grant points in `game.ts`. |
| X07 | Two shapes: rolling torso and standing. Switched on LB / C / FORM. Heart On is on Y / Q. | A dedicated, always-available button for the core mechanic (PDD §4.2 asks for a configuration selector on every scheme). | `DEFAULT_BINDINGS`, `PAD` in `src/input/input.ts`. |
| X08 | The wing gives one extra jump in either shape, but glides only when standing. It is drawn as a pair; the item stays "Bone Wing", singular. | Keeps both shapes useful after the wing and gives the shapes exclusive traversal (P14). Pair vs single was left open in the PDD. | `player.ts` (glide condition), `characters.ts` (`wingGeo`). |
| X09 | Legs that are "set down" are carried as a crossed-bone bundle on the back. Bones can never be dropped in the world or lost. | PDD §4.1.1: never lose a permanently acquired bone. | `PlayerView` in `characters.ts`. |
| X10 | Damage does not knock pieces off. | P26 left this open; forced shape changes mid-fight would fight the controls. Not built rather than half-built. | Would be a hook in `Game.hurtPlayer`. |
| X11 | Lilith's reward is **Heart On**, delivered as a kiss mark on the sternum. | Pat said "Fable picks". It is the PDD's own fallback, and with this level it has clear puzzle use (heart locks, dragging a caged block onto a button, pulling pickups, opening a cage in town) and combat use (yanks and stuns pests). The other nine candidates stay in the PDD pool. | `doHeart` in `game.ts`; text in `defs.ts`. |
| X12 | The slice completes when you stand at the world marker beyond the heart gate, not at the moment of reconciliation. | Acceptance item A20 wants the reward to open a physical threshold; ending there makes the player use it once. | `updateTriggers` in `game.ts`. |
| X13 | Franken Line: two branches that rejoin; no choice means the Belfry Express; options that would double back are never offered; the cart can hop; barriers cost a rib; running out rolls you back to the station you left; quick travel appears once both stations are known. | PDD §5.3. The "no doubling back" rule exists because a test found a rider who made no choice looping between the junction and the merge forever. | `stepRail`, `onward`, `forkFor` in `game.ts`; track shapes in `rail.ts`. |
| X14 | Four ribs; a fall costs only position; checkpoints heal fully and save. | PDD §4.5 defaults; forgiving retries. | `game.ts`. |
| X15 | Rev and brake share a button: it brakes first, and the wind-up only begins once nearly stopped. Jump cancels a wind-up. | Without this, braking near a hazard and letting go fired the torso into it (found by the test bot in the steam corridor). | `player.ts`. |
| X16 | While walking or rolling, lips up to about a quarter of a metre are stepped over. In the air the strict slope limit applies, so ledges still need a real jump. | A 6 cm seam at the top of Lilith's ramp blocked walking back up (found by the completionist test). | `walkNy` in `player.ts`. |
| X17 | A puzzle gate latches open for good once a block is parked on its button. Standing on the button yourself only holds it while you stand there. | Otherwise Heart On could later drag the block off and shut a gate behind the player. | `updatePlates` in `game.ts`. |
| X18 | Collecting: 40 fragments (counter only), 3 Funny Bones (two open the pub cellar for a fifth rib), 2 mementos (lore). No currency, shop or badge system. | P21/P22/P28: collectathon first, major pickups with gameplay consequences, no grind gate. | `level.ts`, `collect` in `game.ts`. |
| X19 | Names written for the slice: The Big Finish, Sore Loser's Causeway, Dead End, Belfry Works, The Belfry, Wingding Terraces, The Old Flame, World's Edge; The Custodian, Mortimer, Barb, Gourdon, Count Overdraft; ankle biters and rivet rats; Rev Roll, Stand-Up Routine, Fall to Pieces, Wing It; The Heirloom, Lumbar Support, the Spare Spare Rib. From the PDD's candidate list: Dead End, Stiff Upper Lip, Grave Mistakes, Marrow Tomorrow, Pelvic Thrust, Spare Ribs, Funny Bones, Heart On. | P29 delegation. Only the title, Franken Line, Nose Fur Alpha 2, Bone Wing and Muscle Memory were approved names. | Strings in `src/data/defs.ts` and `src/sim/level.ts`. |
| X20 | The villain appears only as a cloaked silhouette with red eyes in the opening, and he walks off west carrying a skull. Lilith's last line says he "has your skull". | PDD §2.3 asks for an obscured figure and no name or origin. **That he personally holds the skull is something I added** to give the ending a direction to point; it is not established by Pat. | Opening staging in `main.ts`; the `ending` lines in `defs.ts`. |
| X21 | Tone: innuendo, puns and mild swearing ("prick", "pissed", and the PDD's own "Christ"). No graphic sexual or violent imagery. Lilith is drawn clothed. | P05, PDD §2.4 and §7.2. | `defs.ts`. |
| X22 | One graphics joke: the single high-resolution "ray-traced" puddle that bankrupted Count Overdraft. | PDD §2.4 says use one, not a running gag. | `buildPuddle` in `world.ts`. |
| X23 | All dialogue is text with per-character synthesised blips. There is no separate subtitles switch because text is the only channel. | PDD §7.4. | — |
| X24 | Saves go to `localStorage` with a backup slot; a damaged save is kept aside and reported, never overwritten silently. Saved at checkpoints, rewards and pickups. | PDD §8.3. | `src/sim/save.ts`. |
| X25 | Lighting on the world is **baked into vertex colours when the game loads**: moonlight with traced shadows, coloured pools round every lamp and window, darker corners. Nothing in the world is lit at run time. Characters and moving objects are lit by three lights fed from the same bake at the hero's position, and get a blob shadow. No real-time shadow maps. | PDD §7.1 asks for a "vertex-color/baked-look" N64 style; this is how those games looked, and it costs nothing per frame on a phone. The bake took 0.8 to 1.4 s on the development PC. PDD §8.1 mentions testing shadows: there are no shadow maps to test. | `src/render/bake.ts`, `batch.ts`. |
| X26 | UI is a DOM overlay using system fonts. No font files are shipped. | Crisp text at any resolution; nothing to license. | `src/ui/`. |
| X27 | Solid props (trees, lamps, benches, townsfolk, checkpoint posts) have invisible colliders; signposts do not. | Nobody should walk through furniture, but a signpost in a narrow path should not block it. | `Builder.prop` in `level.ts`. |
| X28 | Lock-on only steers the camera. | PDD §4.5: optional, not required for ordinary play. | `camera.ts`. |
| X29 | Not built: boss rematches, damage-induced disassembly, a Windows executable, badge points, companions as active partners. | All marked optional, open or later in the PDD. | — |
| X30 | The PDD's suggested `Interactable / Damageable / WeightReceiver / AbilityGate` interfaces are realised as typed data lists handled by `Game`, not as classes. | Less code for the same behaviour at this size. | — |
| X31 | Published to GitHub Pages from a `gh-pages` branch by `npm run deploy`, using ordinary commits and pushes. | Pat approved Pages if free. GitHub's documentation states Pages "is available in public repositories with GitHub Free"; the repository is public. | Delete the branch or turn Pages off in repository settings. |
| X32 | `window.__bon3dr` is left in the build. | Used for the browser checks and the in-app replay in the QA report; harmless. | Last lines of `src/main.ts`. |
| X34 | The look (after Pat asked for "as good as Banjo-Tooie / Ocarina of Time"): unlit world geometry tessellated to about one metre so baked light has somewhere to live; 128-pixel painted, embossed textures with soft filtering; floating islands with rock undersides; timber houses, arches, wall trim and foliage billboards as dressing; a painted sky, mist sea and cloud deck. | PDD §7.1. | `src/render/paint.ts`, `scenery.ts`, `world.ts`. |
| X35 | Characters are built in code from lathed and swept shapes with one painted texture sheet each, and **face plates that swap** for expressions and for talking. The dialogue box shows a painted portrait of the speaker whose mouth moves with the text, and the camera turns to whoever is speaking. | PDD §7.2, §7.3 ("simple facial movement"), §6.1 (portrait). | `src/render/characters.ts`, `model.ts`, `src/ui/portraits.ts`, `face2d.ts`. |
| X36 | Nose Fur Alpha 2 is always called by his name, and is drawn to sell it: a mechanical bat with Nosferatu's bald dome, tall ears, two long front fangs, a high collar, wings worn like a coat when he lands, a stencilled "NF α2" on his boiler, and a tuft of wire nose fur. | Pat: "The bat is Nose Fur Alpha 2". The design details are mine. | `BatView` in `characters.ts`; strings in `defs.ts`. |
| X50 | **Default camera when cornered is the usual modern one:** it keeps the angle the player chose, comes closer as a wall gets in the way, and the hero is hidden once it is nearly on top of them (within 1.15 m). X37's overhead camera is kept as an Options switch, "Overhead camera when cornered", off by default. | Pat asked what the industry standard is and to settle it that way. The standard as I know it (not looked up for this decision) is a level camera that slides in, with the character fading out up close. Not done: a gradual fade. The hero disappears at once. | `overhead` in `CamOpts` (`camera.ts`), `overheadCam` in `settings.ts`, the hide rule in `world.ts`. |
| X37 | (Now the optional overhead style, see X50.) Camera when cornered: with a wall or a shut fight gate right behind the hero, the camera swings up and looks down over them instead of zooming into their ribcage; when they are touching it, the boom stands up from a point a little in front of them. From above it aims ahead of the hero, so they sit low in the picture with the ground in front in view. In a boss fight it also stays inside the arena ring. Hiding the hero remains only as a last resort (a low ceiling as well as a wall). | Found in the bug sweep, twice: first the camera sat 0.9 m from the hero's chest; after the first fix the hero vanished for as long as they leaned on a wall or the arena edge. The cost: near an arena's edge, facing the middle, the view is from above and the boss can be off the top of the screen. PDD §4.4. | `src/render/camera.ts`, `tests/camera.test.ts`. |
| X38 | A replay tool for testing: `npm run tape` records the two scripted playthroughs; `tests/replay-browser.ts` replays them step for step inside the real app, checking the state against the headless run every 300 steps. Dev server only; nothing in the game imports it. | The headless tests cannot see event handlers, HUD, menus, audio or rendering. | `tests/recorder.ts`, `tests/replay-browser.ts`, `scripts/tape.mjs`. |
| X39 | Every New Game and every Continue starts from a clean slate: all mid-play state on the hero, the random sequence, the hazard clock, hint timers and the cart are reset. A second session on the same page plays exactly like a first. | A review found that dying, quitting to the title before the respawn and coming back left the hero frozen for good; the replay tool then showed sessions differing in smaller ways. | `resetRuntime` in `game.ts`, `resetTransient` in `player.ts`. |
| X40 | Leaving a boss arena in the middle of a fight ends the fight: after half a second outside, the boss goes back to waiting with its hits restored. A boss's body can push the hero, but never through anything solid. | Before, a fight stayed "on" for good once the hero was outside (no checkpoints, levers, signs or stations anywhere), and Lilith's dash could carry the hero through the balustrade. | `checkFled`, `shove` in `game.ts`. |
| X41 | The active checkpoint is a safe spot: pests leave alone anyone standing within 2.6 m of it, and a loaded game starts with the same 1.5 s of grace as a respawn. Pests stay on solid ground and only bite what they can see. | A loaded game could begin inside an ankle biter's bite; pests walked through walls and off edges. | `pestCanBe`, `clearLine` in `game.ts`. |
| X42 | Heart On only pulls what it has a clear line to. | It pulled the Spare Spare Rib out through the cellar's shut turnstile. | `doHeart`, `clearLine` in `game.ts`. |
| X43 | The act ends at the world marker only if both of Heart On's gates were really opened; standing there any other way gets a hint instead. The walls beside the heart gate, the tower ramp and the cellar are closed off so those gates cannot be hopped or walked round. | A review found five ways round three gates. X12 says the ending should make the player use the reward. | `updateTriggers` in `game.ts`; geometry in `level.ts`. |
| X44 | Menu rows act on a click (which a tap also produces), not on the press. A tap on the game itself never switches the prompts to keyboard. | On touch, scrolling the Options list changed whatever row the finger landed on, and a stray tap hid the touch controls. | `src/ui/ui.ts`, `src/input/input.ts`. |
| X45 | Ctrl is no longer a second key for changing shape; it is C only. An older saved binding is migrated. | Ctrl+W closes the browser tab. | `DEFAULT_BINDINGS` in `input.ts`, `settings.ts`. |
| X46 | The touch rev button is always there once it does anything, and its label says what it will do: REV for a torso that can rev, BRAKE otherwise. | The motor brakes in either shape, but the button was hidden while standing. | `src/input/touch-layout.ts`. |
| X47 | A small notice says "Sound is waiting for one tap, click or key press" whenever sound has not started, and a controller press tries to start it. | Browsers only start sound on a user gesture, and not all of them count a controller press. Starting with a controller alone used to be silent with no explanation. | `main.ts`, `audio.ts`. |
| X48 | Everything that moves (bosses, pests, the cart, the camera's target, blob shadows) is drawn between simulation steps, like the hero. | On displays faster than 60 Hz they stepped while the hero was smooth. Not yet seen by a person. | `between` in `characters.ts`; `world.ts`, `camera.ts`. |
| X49 | The Franken Line's fork signs hang from a gantry over the track. | The post they were on stood on the rails. | `world.ts`. |
| X33 | This repository's commits use the account's GitHub no-reply address. | GitHub rejected the first push with "GH007: Your push would publish a private email address". The setting is local to this clone. One unpushed local commit was re-authored; nothing on GitHub was rewritten. | `git config --local user.email`. |

## Deviations from the PDD, in one place

| PDD says | Built | Decision |
|---|---|---|
| §4.1 table: after Francis the body is unchanged by default | Francis returns the legs | X06 |
| §4.2: Y = equipped ability, LB = optional defensive action, D-pad = equipment | Y = Heart On, LB = change shape, D-pad = movement and menus | X07 |
| §8.4: SliceComplete follows LilithReconciled | Completion is at the world marker after using her reward | X12 |
| §8.1: test shadows | Lighting baked at load plus blob shadows; no shadow maps | X25 |
| §8.5: `dist/` as the playable output | `dist/` is built on demand and published to `gh-pages`; the committed artifact is `build/Bon3D-R.html` | — |
| §6.2: subtitles setting | Not a setting; all speech is text | X23 |

## Open questions for Pat

1. Names in X19: keep, change, or leave as placeholders?
2. X20: is "the villain has the skull" acceptable, or should the ending not say where it is?
3. Heart On as Lilith's gift (X11): keep, or try another from the pool?
4. Should damage knock pieces off (X10)?
5. One wing or two (X08)?
6. Legs from Francis (X06): right moment, or too early?
7. Swearing level (X21): about right?
8. Difficulty and length: the test bot beats each boss in under 30 seconds of game time and the critical path in about 3 minutes without reading anything. Human numbers need a human.
9. Cornered camera: settled by the industry standard (X50, level camera, hero hidden up close). The overhead style (X37) is a switch in Options if you want to compare. Still open: should the hero fade out gradually instead of disappearing at once?

## Preview implementation decisions, 2026-12-01

These implement the owner-authorized v0.2A and bounded v0.2B scope from the v0.4 amendment. They are
reversible implementation defaults, not additional owner acceptance. Historical entries above stay
as written. In particular, X51 resolves the gradual-fade question above; X58 extends X18's older
no-badge default without changing its collectible economy.

| ID | Implemented default | Reason and scope | Source |
|---|---|---|---|
| X51 | Preserve the level-angle and overhead camera choices; sweep near-plane samples against shared opaque architecture and collision geometry, choose clear dialogue views, and fade the close hero gradually. | Four baseline camera diagnostics reproduced corner, station-roof, tower-wall and Lilith framing failures. Camera-only obstacles avoid altering player traversal. Actual rendered comfort remains unverified. | `render/camera.ts`, `camera-obstacles.ts`, `architecture.ts`, `characters.ts` |
| X52 | Align cart wheels with the 0.48 m rail gauge, tilt rider and cart together, and join rail slices without internal overlap. | The previous 0.70 m wheel offsets and lowered model disagreed with rail geometry. Parked-cart walk-through and branch-turnout polish remain separate limitations. | `render/characters.ts`, `world.ts` |
| X53 | Activate grounded checkpoints within 2.5 m only across a traversable path and near their floor; keep the active post sticky in overlaps; exclude pests before the first arrival can be bitten. | The causeway/town activators overlap; the suspected Belfry pair is about 23 m apart. Move unsafe station/threshold landings, retain all old IDs, reset transient states and use 1.5 s recovery grace. Old pre-latch World's Edge saves fall back to The Old Flame after Bat or Dead End earlier. | `sim/game.ts`, `level.ts`; `tests/checkpoints.test.ts`, `expansion-state.test.ts` |
| X54 | Separate torso and standing acceleration, reversal, steering, drag and braking; retain speeds, gravity, jumps, rev and Wing limits. Add a moving jump/collapse/landing-roll chain. | Increase responsiveness without broadly changing traversal distances or Lilith's double-wave challenge. No new control or automatic ram reward; landing roll caps at normal torso speed. | `sim/player.ts`, `data/defs.ts` |
| X55 | Gentle Poke aim help defaults on, corrects at most 12 degrees at attack start, considers targets within 3.5 m and a 35-degree forward cone, and respects occlusion and vulnerability. Add a ready/cooldown cue, short trail, hit feedback and optional touch haptics. | Helps explicit attacks without persistent lock or through-wall hits. The 82 px POKE target and 6 px hit halo preserve separate touch pointer ownership. Existing boss lock remains camera framing. | `sim/combat.ts`, `game.ts`, `input/input.ts`, `ui/ui.ts`, `style.css`, `main.ts` |
| X56 | Legacy Jank has a default-off master and independent close-hero-pop and loose-wheel toggles, with effect-dependent NPC lines. | Preserve recognizable visual history as bounded cosmetic approximations. Registry records symptom, source commit, modern fix and limitations. Saves, collision, progression and camera movement remain modern. | `data/legacy-jank.ts`, `ui/settings.ts`, `render/characters.ts` |
| X57 | Add Last Orders Green off Dead End's south road: Bone Dial landmark, low rolling circuit, hillside climb/descent loop and a separate Wing perch. | Optional early and post-Wing exploration extends the starter region while keeping Francis, rail and later gates meaningful. Shared cylinder and ramp geometry provides both collision and rendering. | `sim/commons.ts`; `tests/commons.test.ts` |
| X58 | Add Stiff Upper Lip and residence attic interiors; four replayable local favors grant shortcuts, with a guest badge after any three. | Two rooms each offer a challenge, return exit, saved reward and shortcut. Favor flags extend schema 1; original 40/3/2 collectible totals and cellar reward remain. The badge only travels during ordinary play and reports failure if its landing is blocked. | `sim/interiors.ts`, `expansion-types.ts`, `game.ts`; `ui/ui.ts` |
| X59 | Interior travel is explicit Interact with a brief fade, safe landing, camera snap and checkpoint save. Construct rooms and activity visuals once, switch fog/ambient presentation by zone, and reuse existing music. | Avoid invisible transitions, duplicate room data and empty reward state. New markers, HUD instructions and sound events follow activity progress. Flight completion requires actually landing. | `render/activities.ts`, `world.ts`, `bake.ts`, `main.ts`; `tests/interiors.test.ts`, `expansion-state.test.ts` |

No Necropolis, Mourning Wood, companion, new Heart On quest or public release is included in this
preview. Those remain future work subject to the existing product scope and owner priorities.

## Selected sibling integration, preview 2

| ID | Implemented decision | Reason and compatibility | Source |
|---|---|---|---|
| X60 | Adopt `509d943` surface indexing and stable particle-record recycling. | Reduce storage/allocation without changing geometry attributes, particle order, content or settings. Compare the current world against frozen pre-optimization algorithms, not a stale whole-level hash from another branch. | `render/batch.ts`, `effects.ts`; `tests/performance.test.ts` |
| X61 | Append `e71fc67` Last Bell Common southeast of town; keep Last Orders Green. | The footprints are disjoint. The added continuous bowl/ridge ground, two town seams and quiet path improve spatial variety without replacing the preview's activity routes. One shared terrain mesh drives collision and drawing. Keep the locked station boundary; reuse normal saves and boot. | `sim/terrain.ts`, `last-bell-common.ts`, `colliders.ts`, `level.ts`; `tests/terrain.test.ts` |
| X62 | Select `301ee02` furnishings and guides, retaining the current interior mechanics. | Keep `cp_pub`, `cp_attic`, all doorway/activity IDs and schema-1 flags. Adapt Tapster and The Lodger to the existing stock count and shelf inventory. No parallel interior engine, duplicate favor or candidate save namespace. | `sim/interiors.ts`, `render/interior-furnishings.ts`, `data/defs.ts`, `Game.npcDialogueId` |
| X63 | Defer `30e0491` atmosphere/comparison integration while activities and navigation UI remain owned elsewhere. | The portable module is preserved, but accessible opt-in and comparison menus require the active UI surface. No disconnected toggle or temporary debug-only feature is added to the game. This is an ownership boundary, not rejection of the candidate. | `docs/NATIVE_LANES.md` |

## Selected candidate integration, preview 3

| ID | Implemented decision | Reason and compatibility | Source |
|---|---|---|---|
| X64 | Port `c411f8a` cart placement and parked collision through the exported rail-polish patch. | Share the visible tub dimensions and interpolated rider/cart transform, clear boarding motion, and place arrivals on the station floor. Keep current track topology, fork controls, authored pickup envelope and save IDs. Branch-turnout mesh polish remains separate; no camera rewrite. | `sim/cart.ts`, `game.ts`, `render/characters.ts`, `world.ts`; `tests/rail-placement.test.ts` |
| X65 | Port `b8ddac2` controls help, real menu focus and explicit rebinding feedback. | Owner authorized this completed controls candidate. Let any device help be chosen; preserve all existing actions and saved bindings. Menu Tab navigation cannot leak into gameplay. Supply the missing screen-reader-only and help/status styles locally. Existing activities, travel choices and settings defaults stay intact. | `input/input.ts`, `ui/controls.ts`, `ui.ts`, `style.css`; input/menu checks |
| X66 | Port `450c803` audio gain and lifecycle handling. | Preserve compositions and cue priorities. Independent user/scene/duck envelopes prevent stale volume restoration; music mute includes echo, rail tails cancel, and suspension fades before stopping. Mock audio-clock checks establish scheduling behavior, not listening quality. No atmosphere engine or new setting. | `audio/audio.ts`, `mix.ts`, `main.ts`; `tests/audio-mix.test.ts` |

## Lead expansion, preview 4

| ID | Implemented decision | Reason and compatibility | Source |
|---|---|---|---|
| X67 | Extend Last Bell Common east into Bell Gardens, retaining its town connections, copper bell and Quiet Corner. | Pat directly requested a larger playable route. Shared terrain grows from 1,502.5 to 3,770.5 square metres, with a long ridge, shorter meadow connection and crosswalk. The Francis yard and locked station boundary stay outside the addition. No atlas or new boot mode. | `sim/last-bell-common.ts`, `bell-gardens.ts`, `level.ts` |
| X68 | Add Bell Tender's Round using the existing activity/favor system, plus local art and a route-card encounter. | Reconfigure through torso and standing stages after Francis. Completion restores health, saves `bell_garden_round_done` and unlocks the existing-style return draft. Add `cp_bell_gardens`; retain all old save and collectible identities. HUD prioritizes required shape over generic landing text. The keeper is a mechanical prop with a readable card; no separate authored NPC dialogue work. | `sim/bell-gardens.ts`, `game.ts`, `render/garden-props.ts`, `ui/ui.ts`; `tests/bell-gardens.test.ts` |
| X69 | Join the original fork/merge roots with compact swept steel throats. | Independently oriented endpoints differed by 0.378 m and 0.135 m. A broad deck prototype intersected the lower branch grade, so the final 0.45 m connectors preserve separate grades beyond their mouths. Union clipped top surfaces avoid stacked branch faces inside the connector; actual mesh probes bound support and grade difference. Rail simulation/graph/controls remain unchanged. | `render/rail-turnouts.ts`, `world.ts`; `tests/rail-turnouts.test.ts` |

## Plot Twist source revision (2026-12-01)

| ID | Decision | Why | To change it |
|---|---|---|---|
| X70 | Replace bell-themed southeast common dressing with Plot Twist and Repossession Grounds on an isolated revision branch. | Owner authorized the first anti-generic creative revision case. Municipal burial allotments and a plot inspector give the existing routes a local social purpose. Exact labels and art remain candidate choices. | `src/sim/last-bell-common.ts`, `src/sim/bell-gardens.ts`, `src/render/props.ts`, `src/render/garden-props.ts`. |
| X71 | Preserve existing terrain, route/stage topology, rewards and legacy save/prop IDs. | Retain working mechanics; creative revision is not a mandate to replace underlying progression. Existing collider envelopes require review against new visual geometry. | Same source paths; affected tests retain legacy IDs. No revision build or test has run. |

On 2026-12-02 the local branch packaged X70 and X71. The [continuation note](docs/checkpoints/dot-plot-twist-20261202.md) records the geometry check and both draft states.

See P39-P42 in the PDD and `docs/CREATIVE_REVISION_01.md` for authority, actual changes and outstanding acceptance. X61/X67/X68 remain historical Preview 4 facts, not current creative requirements. No new gameplay mechanics or owner acceptance are claimed.

## Local campaign candidate | 2 December 2026

Keep one dedicated campaign standalone. Existing torso speed can carry into standing and glide when the player keeps moving forward. Last Flight accepts both launch forms. Add the optional postal departure beside the original Dead End service after Francis, with an early canal order and a later Wing return. The parcel permit changes routes in both towns. Face the player and camera toward the office on arrival. These defaults are for private play review. [Campaign review](docs/CAMPAIGN_REVIEW.md)

### Mourning Wood expedition candidate
Keep the 21eed39 campaign HTML and receipts pinned. Reuse the original forest study's crown seed for a walkable city shortcut. Use separate forest save slots and a standalone with its own name. Region layout and reward remain provisional. [Decision and playable evidence](docs/checkpoints/mourning-wood-20261202.md)

## Independent feature review, 2 December 2026

Retain all five requested feature heads in an isolated review candidate. Compose private storage using feature-review-20261202. with copied forest/campaign import. Preserve original artifacts and branch refs. Recommend a quay composition follow-up; do not change geography or prompt priority from scripted navigation evidence alone. [Exact heads, causes and verdicts](docs/checkpoints/feature-review-20261202.md). No shared integration or release authorized.

## Connected playtest integration, 2 December 2026

Select domain source from Quay 48a9c8f, Industrial 937cac2, storage 33f8da1 and the subsequently verified Region jump checkpoint d7b0b54. Keep one private connected profile, import one validated source pair in explicit precedence and never merge independent lane saves. Lower the factory fitting label after observing overlap with readable Poke status. Only the two exact owner-authorized historical refs were pushed; connected candidate remains local. [Decision provenance](docs/checkpoints/connected-review-20261202.md).

## Master coordination authority, 2 December 2026

Pat approved the local master coordinator item and the reporting route teams -> coordinator -> Lilith Dot -> Pat. Use one [shared team board](docs/MASTER_TEAM_BOARD.md) and existing committed checkpoint receipts. Every additional assignment needs Pat's explicit owner/scope/deliverable/done approval before setup, start, queue, restart, fork or expansion. This item authorizes documentation and a local noreply commit only; no new worker, gameplay change, push, merge, deployment, account change, browser-policy workaround or deletion. Clerical resolutions and current lane states live in the board. No artistic ruling or new lore is introduced.

### Coordinator continuation, 2 December 2026, 8:14 PM ET

Pat explicitly extended this same item to a fresh harmless private interactive
sample, local screenshot proof and repeatable instructions, followed immediately
by component reconciliation and a proposed next playable package. The instruction
cites item-1 approval in `Sentinel_02b376bca9308191a4bbb3d498118462` and project
confirmation in `Sentinel_376a9023200081918ac3e7eedaaa8115`. The [sample receipt](docs/qa/private-preview-20261202/README.md)
records the observed input/render result. The [master board](docs/MASTER_TEAM_BOARD.md)
owns the single current owner report and separately reviewable integration choices.
No production change, new assignment, worker restart, push, merge, deletion or
deployment is authorized by this continuation. The prior exact-artifact denial
remains in force; the sample does not override it. No artistic choice is settled.

## Full-game production authority and reversible defaults, 2 December 2026

P50/P51 record Pat's explicit full assignment approval, cited as
`Sentinel_08b422480fc0819193d98661a09559f2`, including supported parallel local
workers, reversible defaults and asynchronous creative questions. This supersedes
the earlier coordinator-only/no-new-workers limit for this exact assignment.
The complete [working spec](docs/FULL_GAME_SPEC_20261202.md) is a first checkpoint;
the stopping condition remains a coherent offline full game and meaningful
normal 100% content of at least 30 hours, with honest playable/device evidence.

| ID | Reversible production decision | Provenance and change boundary |
|---|---|---|
| FG01 | C owns the approved WP-NR1 Q1 and Q2 integration; no duplicate worker. | Pat/Lilith dispatch, observed active turn `01a23987-3a2f-7373-9b43-75ae67c164dc` in existing chat `01a2388a-ccd1-72a1-9e6e-baeb3437d464`. |
| FG02 | First additional lanes: CK Resort/Appetit, HN Heights/De Nile, AC shared arms/grip with separable forest acquisition. | P50 within the full map and common contracts. Isolated local branches, distinct domain ownership; exact starts and seams in board. |
| FG03 | M owns final assembly and common contract arbitration; C owns its current Quay package, region workers own source modules, AC owns shared anatomy. | One final assembly owner. Small additive Game/Level/render hooks allowed with declared ownership, no parallel engine or registry project. |
| FG04 | Arms source defaults to deeper Mourning Wood; bone `arms`, capability and Muscle Memory `ac_grip`, existing Interact action. | Root sent the forest-versus-Industrial choice asynchronously for Lilith/Pat. Placement stays separate from shared capability; no mandatory unavailable grip gate. Grounded haul is first, swing unpromised. |
| FG05 | Finale defaults to Great Beyond confrontation and Big Finish epilogue; skull remains the final core bone. | Root sent alternative Big Finish finale asynchronously. Existing antagonist remains unnamed; no new motive or predecessor canon asserted by the spec. |
| FG06 | Full folded-touch progression is the provisional acceptance target; existing default input/save contracts remain. | PDD prefers unfolded Fold7, exact folded expectation is open. No physical device claim is inferred from desktop input. |
| FG07 | Keep 31.25-hour map allocation as an unmeasured content budget and register unique meaningful work once. | P45/P50 require at least 30 hours; no timers, repeats, grind or acreage are evidence of fulfilling it. |

The denied exact Scareground artifact stays unused and unrerouted. New independent
region source must declare its provenance; no renamed/rebuilt copy is permitted.
No cloud, public push, main merge, deployment, account change or deletion is
authorized. These production decisions are logged defaults, not silent PDD
drift or final owner acceptance of art, region detail or story choices.

### FG08: first shared foundation assembled

M selected completed Q1/Q2 source and R1-R5 into separate recoverable local
commits under P50. Preserve viewport input release, stale-session save feedback,
graphics recovery, authored double-wave cues and legible footer while new
regions enter the shared runtime. [Exact foundation receipt](docs/checkpoints/full-game-foundation-20261202.md)
maps each source to its receiving commit and preserves each original candidate.
The new `full-game-foundation-20261202.` profile imports one validated WP-NR1
pair first, then C0 and its existing fallback order, without merging saves.
Typecheck, focused common-boundary checks and a unique package passed; new
assembly visual/hardware/owner acceptance remains pending. This is an ongoing
production milestone, not the finished full game or a duration claim.

## AC anatomy candidate, 2 December 2026

AC01: Under P50, use the reversible deeper-forest recovery source for original
arms. Restore `ac_grip` via the existing bone transaction; grounded two-hand hauling
is the first concrete use. Keep source placement in `arms-grove.ts` separate from
`grip.ts` so Pat can move recovery to Industrial. Preserve existing skills, pelvis
sword, torso, Wing, Heart and skull-last order. See the
[AC checkpoint](docs/checkpoints/anatomy-core-20261202.md) for ordinary route,
input/save contracts, alternatives, evidence and exact integration limits.
## Heights and De Nile first paired section | 2 December 2026

FG09: The later explicit owner relay reply confirms continued use of forest
arms and Great Beyond finale/Big Finish epilogue as reversible defaults, not
final design signoff. Lilith is dispatching separate regional progress journal,
existing Dead End/Mourning Wood dialogue and read-only worker-code audit sessions.
M reserves their scopes, informs CK/HN/AC and continues independent production.

FG10 / P52: Pat requires an upfront manual exact-candidate, dependency and
expectation check before each relevant test. Master mistakenly executed an old
HN fragment-count assertion during the Regions01 run. Its failure was a stale
expectation, not a gameplay failure; history stays visible. The affected count
was corrected and only that check rerun successfully. Do not retroactively mark
the executed check NOT RUN or hide the mistake. Going forward stale/missing/
unreviewed checks are NOT RUN with a reason until scoped correction. No broad
suite, automatic hook, duplicate audit or de496cf tooling adoption follows.

FG11 / P53: Pat explicitly raises breadth/depth/polish to full console-release
quality for the private game. Sparse regions and missing native inhabitants
are gaps to build, not scope reductions. AC owns a native Mourning Wood cast
with real geographical jobs, puzzles/rewards, changed responses and later-tool
returns after its combat checkpoint. Existing Dead End dialogue stays with N;
no separate Dot lane expansion/restart is requested. CK and GB/HN apply the same
content bar to their places. Exact existing reference documentation and prior
witnessed footage samples are pinned in the master board; their historical
small-experiment recommendations and rejected bell dressing are not current
scope authority. Specific new characters/tasks remain reversible defaults.

FG12 / P54: The board now compares actual connected content, prototypes and
missing work by region/system with the reference mechanics. It names owners
or explicit unassigned dependencies, and evidence required to close each gap.
Only Pat accepts the full game. A beta region, full-route prototype, passing
checks, estimated time or an ending alone cannot meet the full offline,
coherent progression, post-ending and measured meaningful 30-hour contract.

HN-01 chooses a thaw-sled route and a burial-store drain from three reversible physical directions: seasonal body storage with connected runoff; a funeral ski procession; or a drying-room equipment route. The first directly connects the owner-proposed Heights channel and De Nile return. Local names, occupations and dialogue remain provisional. No predecessor history is invented.

Snow is an authored surface with the existing movement rules. Its packed blue chute communicates the descent but adds no ice friction claim. The high first-visit Wing route and low torso linen slot reach the same drain; Heart changes a real upper bridge and preserves both exits. A separate tray return unlocks a tow without counting as a Dead End favor. Exact flags, surfaces, import policy and source inclusion are in the [HN checkpoint](docs/checkpoints/heights-nile-20261202.md). Master M approved the three small Game domain delegates; shared anatomy remains AC's lane.

## HN resident delivery follow-through | 2 December 2026

HN-02 uses the existing Heart to tuck a dry wrapping roll against the ribs. One
upstairs guest receives it after a physical torso passage and a broad rack ascent;
the guest opens the drying draft to a visible loft and a mid-chute return. This is
one resident outcome, not a second drain or another key course. The carried flag
is not completion credit. The room and dry guest wrapping are provisional local
scenes. Existing arms, inputs, save schema and movement rules are unchanged.
The observed HN-01 cave camera issue is resolved through its authored arrival and
terrain clearance, not a global camera change. [Current HN checkpoint](docs/checkpoints/heights-nile-HN02-20261202.md).

## Optional NPC memory dialogue, 2 December 2026

Under Pat's item 2 approval in Sentinel_828076ca2ac48191b9ffa72db6bc0940,
prepend one optional line to five existing Dead End residents' talk actions.
Use existing rail, shift, attic and civic flags; never record a conversation or
invent a visit milestone. Original conversations and skip remain intact. These
are pre/post local-outcome lines, not once-only greetings. No new canon or
player speech. The pinned forest has no NPC; placement remains a scoped blocker.
[Lane checkpoint](docs/checkpoints/npc-return-dialogue-20261202.md).

Receiving clarification: that source-lane forest blocker is historical. P53 assigns new native forest cast to AC; no placement approval or N restart is pending. M selected the bounded Dead End source independently.

## Great Beyond first observatory source, 2 December 2026

The first route chooses a working night-transport observatory rather than a new
cosmic mythology: real counterweight haul, telescope eyecup, launch/draft and an
earned return above receiving. Other considered physical purposes were an
obituary-photo studio and a planetarium performance; neither is canon. The
optional cook's chimney changes a working resident service and a return route.
Role labels and scene facts are provisional; no antagonist identity or predecessor
plot is introduced. Real gravity remains AC-owned, while current pads/drafts make
this source usable. [GB checkpoint](docs/checkpoints/great-beyond-20261202.md).

## FG13 | Current assembly and forest reference | 2 December 2026

M keeps each source independently selectable and records dependency bundles in
the Regions02 receipt. Regional progress reads actual saved outcomes; marker
discovery is remembered in existing flags but is not completion credit. Recovery
navigation must work without a live renderer or gameplay poll. No save-schema,
currency, story or input-action expansion follows from these assembly fixes.

User supplied Forest Study02 `4c6e7f0` as a reference for the already active AC
forest lane. AC judges the fit of a reversible character-driven terrain choice,
with actual walking and flight alternatives, against current PDD and shipped
tributary `33ed6a8`. This does not adopt prototype canon/runtime or revive its
bell theme/gauntlet. The local adaptation remains a reversible default.

## GB phased ending implementation default

M confirmed shared bone ID `skull` as the common anatomy exception to region IDs.
The implemented encounter recombines torso momentum, arms hauling, Wing, Heart
and Poke with physical changing geometry and aimed strikes. Defeat, explicit skull
claim, first speech/reconciliation and credits are distinct persisted outcomes.
The protagonist remains silent before skull acquisition. The existing unnamed
figure is overcome, without inventing its identity or predecessor history.
Great Beyond confrontation and Big Finish epilogue remain reversible defaults.
The late arena return has no opening-act prompt. [GB checkpoint](docs/checkpoints/great-beyond-20261202.md).

## FG14 | Rapid connected campaign and reset-ready checkpoint | 2 December 2026

P55 prioritizes one real offline New Game-to-finale/epilogue milestone while current owners expand content in parallel. P56 requires reversible source/WIP and exact evidence receipts now at the reported usage boundary, followed by continued work. No scope reduction, polish wait, broad retest, new session or release acceptance follows. The master board is the single resume source. AC retains the distinct root-district reservation x340..510,z-480..-320; exact first/return seams must accompany source. Forest arms, Great Beyond finale and Big Finish epilogue remain reversible defaults.

## FG15 | Dec3 restart and regional comparison bar

P57 authorizes this coordinator restart and the first connected-play checkpoint, with ready CK5 reception inside the existing Resort/Appetit scope. A single successful path is evidence for a seam or mechanic, not major-region completion. Compare inhabited choices, practical return loops, secrets and later ability uses against pinned research; do not expand empty acreage or reduce residents. Worker usage stops are real stops. New/separately restarted items need a concrete scoped packet for Pat through Lilith. Browser access failure does not block source assembly and does not authorize circumventing denied artifacts or controls.

## FG16 | Resort/Appetit receiving-loop legibility

Within P57 CK5 reception, expose the receiving destination on the kitchen side before it opens. Retain the ordinary cellar exit and two body-scale approaches; actual reported clearance raises the rack, changes the inhabitant and opens the two-way service connection. Journal counts one outcome and one physical reward. Specific layout/design/footage comparisons and their limits are in docs/checkpoints/connected-coast-cellar-20261203.md. This functional legibility choice is reversible; it does not ratify new canon or declare the two major regions complete.

## FG17 | Branch consolidation and current documentation | 4 December 2026

Pat assigned Marlow to lead reconciliation of the disparate branches and keep the
standard documentation current as work proceeds (P59). Merge 8ad8c04 combines
master 794d574 and Campaign02 backup 2c17e38 without losing the collider repair or
testing controls. Source 45c97c2 receives only compatible missing access CSS,
retains the shared input/save/renderer/journal contracts and identifies Campaign03.
The complete 49-input-branch disposition is in docs/BRANCH_CONSOLIDATION_20261204.md.
Selectively received components are not treated as missing merely because their
original commits are not ancestors. Standalone labs and deferred activity,
orientation and atmosphere candidates remain references, with their differences
explicit. No wholesale alternate boot/save/UI engine merge and no branch deletion.

Campaign03 gets a new immutable filename and profile, importing Campaign02 before
the existing earlier-profile chain. A named packer output may not be replaced with
different bytes. Package identity and lockfile root metadata agree; dependency
versions are unchanged. Source review and successful production packaging are
reported separately from gameplay evidence. No tests or type diagnostics ran.
The earlier owner testing restriction remains exact and controlling (P58).

The master board is the sole mutable current status record. README, HANDOFF,
DESIGN_BASELINE, QA, PDD, spec/map and test inventory point to the same assembly;
old repeated current-state documents are preserved verbatim under
Scrap/docs-20261204. Two missing Dec1 review documents were recovered verbatim
from design/expanded-world-20261201. Historical commands and worker states do not
become new authorization or live work. Fresh SI remains local uncommitted work
that must be recovered before integration; no denied C1 source was inspected or used.

Authorization follow-through: automatic review rejected the initial public GitHub
branch push. Pat then explicitly approved the described development-branch update.
No alternate write route was used during the block. This approval does not cover
testing, main integration or deployment; the board records actual receiving state.


## FG18 | Recovered source integration and Campaign04 | 5 December 2026

Pat directed completion of the existing integration after the MetaWeave recovery.
The receiving branch starts from development master `95e007b547a4c085e637010f5f7025da31c86f88`.
Fresh Scareground/Industrial source is selected from the independently recovered
five-file commit `2a8444f9d9ebf3158aa3272e13b127a60c50796e`. The excluded C1 source and
artifact remain outside this work. The nine other recovered gameplay deliveries
are already present or superseded by newer shared implementations, as recorded
in [the recovery ledger](docs/BRANCH_RECOVERY_INTEGRATION_20261205.md). Historical
prototype engines and evidence remain separately preserved.

The attraction uses the shared cart graph, fork input, stations and saved outcomes.
Ride completion follows actual boarding-to-unloading arrival, not discovery.
Converging branch headings make unloading the forward continuation instead of
looping onto the other route. Continue uses station checkpoint data to restore
the visible car at its platform. Seat dispatch reuses original arms/grip, the
existing fitting-line clutch, conveyors and Wing. Public exits stay open; dispatch
restores the physical loading bridge, service corridor and extraction draft.

A dedicated SI collider identity prefix avoids collisions with other region
builders. The shared belt owns its floor and tread rendering; the new factory
slabs leave its footprint clear. Three other floor inserts are offset 0.03 from
the underlying surfaces. Source, renderer, dialogue, journal and saved state use
the same outcomes; intermediate machine flags do not inflate quest progress.
These are reversible implementation corrections, not new creative-canon rulings.

Campaign04 receives an immutable filename, visible identity, package version and
save profile. One valid earlier profile imports in order, Campaign03 first; lane
progress is never unioned. Earlier artifacts and recovery branches remain intact.
The [receipt](docs/checkpoints/connected-campaign-04-20261205.md) records exact source,
artifact and packaging evidence. Source inspection and packaging are separate
from gameplay observation. No tests, type diagnostics or replay ran. P58 still
requires Pat's approval before any testing. No main merge or deployment.

Current status remains on the one master board. Current docs and route layers
are updated together, with exact prior snapshots under Scrap/docs-20261205.
Historical receipts retain their original dates and limits. GitHub reception
does not imply that the Windows MetaWeave checkout was synchronized again.


## FG19 | Lane A, B and C merge | 9 December 2026

Pat approved merging the three 8 December lanes into `design/master-layout-20261202`
(head `f272cbf`). No main merge, deployment, build or test run.

Pat's ruling (8 December): the Crypt platform resumes in place when the player owns
the Wing, because a walk back to Central by the canal shelf steps and towpath exists
(`CHECKPOINT_KEPT_WITH` in `src/sim/game.ts`). Without the Wing and the permit it
resumes at Central.

Lane implementation choices, reversible and not creative-canon rulings:
- An unearned saved post resumes at its area's outside post (fixed table in
  `game.ts`), else Dead End. A fixed table, not the nearest post, avoids resuming
  past a locked gate.
- A save from a newer build is kept aside and reported, not treated as damaged.
- Grounded contacts steeper than 48 degrees are walls unless a walkable top lies
  within 0.3 m. The haul prompt shows only where taking hold works.
- Controller remapping keeps menu A and B fixed, and a remap swaps rather than
  unbinds. Touch riding shows only working buttons. High-contrast text is an
  option, not the default.

## Scareground upper passage | paired portals

Pat approved matching powered portals at the two existing Wing return endpoints and one Forewoman line explaining the crew's shortcut back to the ride. The approval covers art and dialogue on the review branch. The [branch receipt](docs/checkpoints/scareground-wing-return-art-pilot.md) records the scope and comparison criteria.
