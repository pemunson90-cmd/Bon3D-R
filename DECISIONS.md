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

## Independent performance candidate, 2026-12-01

- PERF01: share grid vertices within each generated surface in `src/render/batch.ts`. Preserve
  first triangle-use order for the baker's quantized cache, plus UV seams, hard normals, materials
  and chunk boundaries. The current look is required by Pat; this changes storage, not topology.
  Ordered rendered attribute hashes match the starting source. Evidence: `docs/PERFORMANCE_LANE.md`.
- PERF02: reuse particle records within each layer's existing capacity and compact expired records
  without allocating splice-result arrays. Preserve oldest-first eviction and transparent draw
  order. Instance data matches the baseline over the bounded mixed-burst workload. No renderer,
  controls, audio or gameplay behavior changes. These decisions remain candidate implementation
  choices for the separate integration owner; browser verification is unavailable in this lane.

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
