# Atlas35.3 expanded routes: current evidence

Date: 2026-12-01. Starting HEAD `1e965dfd8418a8456f81d2cc0fc33009affe19c7`, branch `codex/bon3d-atlas35-20261201`. All follow-up changes are confined to `prototypes/atlas35/`. Current source is uncommitted; no new push, deployment or main integration is claimed.

Final artifact: `build/Bon3D-R-Atlas35.html`, **892,759 bytes**, SHA256 `e56fe8dbb3ce93cf20ef738816c85fba1085bc404bb774800e26f2153d669b27`. Machine-readable identity is in `build/receipt.json`. The preceding atlas35.2 artifact was exclusively checkpointed before editing and remains intact.

## Expansion delivered

| World | Old bounds | New bounds | Playable addition |
|---|---|---|---|
| Scareground | 38 x 40 | 66 x 57 | West ascent, northern service ridge and eastern return; two physical directional gong cues, ghost review, return to Milly and quiet/loud show choice |
| Dead Sea Resort | 34 x 34 | 52 x 48 | Clifftop promenade, shell-arch cove and seabed return; buoyant lease salvage with physical hotelier/clerk return branches |
| Bone Chilling Heights | 34 x 46 | 60 x 55 | Western thermal shelf, crystal grotto, reusable steam lifts and lower return; airborne kettle pickup and porter delivery |

These bounds are terrain dimensions, not a human estimate of enjoyment or playtime. New scenery includes the backstage office, haunted facade, artificial mountain, ghost audience, coastal lookout, sea stacks, drowned postbox, fan coral, thermal crystals, camp sled and route lights. All are authored procedural assets. Reward state drives visible props, marker text, local dialogue and optional progress. Graphics remain unobserved.

Main completion no longer freezes the visit. Keep exploring resumes play with a fixed main finish time, while optional completion is recorded separately. Selector, restart, touch buttons and controller continuation all lead to the same world state. No campaign save is touched.

## Exact verification performed in this follow-up

1. `node prototypes/atlas35/build.mjs`: run at first integration and after the marker fix; both passed, 15 modules and one offline artifact. Existing deprecation warning about `inlineDynamicImports` remains. No dependency upgrade was needed.
2. `node node_modules/typescript/bin/tsc -p prototypes/atlas35/tsconfig.json`: run at those same two boundaries; both passed without diagnostics.
3. `node prototypes/atlas35/verify-expanded.mjs`: one run, all six ordinary-input scenarios passed. Full evidence and tapes: `qa/atlas35.3/2026-12-01T22-20-01-792Z/`. No teleport, position fixture or recovery was used. It covers all three original main goals, all new outbound and return paths, both Scareground show choices, both resort lease recipients, alpine forward/reverse travel and post-main optional play.
4. `node prototypes/atlas35/verify-shell.mjs`: one run passed. `qa/atlas35.3/shell.txt` records actual main-module state transitions using mocked rendering and DOM/input/storage stand-ins. Explicit completion fixtures test the shell, not gameplay reachability. Keep exploring, paused timing, frozen main time, optional record deduplication, restart, destination switching and controller A/B/Start are covered.
5. `node prototypes/atlas35/verify-scene.mjs`: initial CPU scene probe found a duplicate Heights label; the same bounded probe was rerun once after the fix and passed. Initial output is `qa/atlas35.3/scene-before-marker-fix.txt`; final output is `qa/atlas35.3/scene.txt`. No renderer initialization or draw was performed.

The original input module is unchanged, so its prior bounded event evidence was reused. Neither the main game's suite nor the old atlas35.2 route runner was rerun. No test hooks, browser origin, server listener or cloud service was introduced.

| Scenario | Simulated seconds | Traversed world units | Result |
|---|---:|---:|---|
| Main Scareground then quiet backstage show | 47.62 | 316.9 | Passed |
| Optional loud show plus refusal encounters | 58.67 | 392.7 | Passed |
| Main Resort then hotel lease via low return | 57.03 | 184.9 | Passed |
| Optional guest co-op via uphill return | 24.68 | 112.7 | Passed |
| Main Heights then reverse thermal approach | 39.12 | 151.5 | Passed |
| Optional forward thermal route and reverse return | 35.32 | 161.9 | Passed |

These are optimized scripted routes, not real-time human play measurements. Refusal cases include unaccepted rehearsal, incomplete ghost review, missing lease and remote release, unlifted crate contact, grounded hammer, one-vent kettle access and empty-handed delivery. Repeat recipients cannot change settled outcomes. Fresh factory checks clear main and optional progression.

## Fix and evidence correspondence

The CPU scene probe found `refuge-label` used by both the Refuge bell and lodge. The lodge now uses `lodge-label`, preserving both independent labels. This is the sole world-source change after the successful expanded path run; it changes presentation identity only. Route logic and physics did not change, so the route run was reused rather than repeated. The final scene probe and final build include the corrected identifier.

CPU scene counts: Scareground 480 props/12 labels, Resort 301 props/8 labels, Heights 318 props/11 labels. Each scene uses five shared prop-shape geometries plus terrain and skirt. Scene switching disposes old geometry exactly once and retains no old root children. These observations verify CPU resource construction, not GPU memory usage, FPS or latency.

## Acceptance still open

No browser, GPU render, screenshot, listening, Fold7, physical controller, frame-rate or human feel observation was made. Prior browser denials were respected. Next permitted acceptance should inspect the enlarged route sightlines, under-water crate readability, steam/ice transparency, elevated kettle label, both reward appearances, HUD size on touch screens, and actual Keep exploring/controller behavior. Build and simulation evidence cannot settle those questions.

Named recovery checkpoints and exact candidate-only staging instructions are in `EXPANSION_CHECKPOINT.md`. Prior evidence below is preserved as history and refers to atlas35.2, not the current artifact.

---

# Atlas35.2 local evidence (historical)

Identity: `atlas35.2`, 2026-12-01. Candidate branch: `codex/bon3d-atlas35-20261201`. Base HEAD: `07f9a863bb56c8155aa5f7c257e669888c6e9634`. Source is uncommitted in this checkout. No commit, push, main integration, deployment or owner acceptance is claimed.

Final standalone: `build/Bon3D-R-Atlas35.html`, 870,266 bytes. SHA256: `5f1450f73f7b390c9d734f934dc8ea407ed4b87f052090bfb30b5c63f3cccfeb`. The machine-readable receipt is `build/receipt.json`. Assets and Three's MIT notice are embedded. There are no external runtime asset references.

## Questions answered

| Delivery question | Evidence | Result |
|---|---|---|
| Does the isolated source compile? | `tsc -p prototypes/atlas35/tsconfig.json` after final source changes | Passed, no diagnostics |
| Can it ship as one offline file without changing the main build? | Local Vite build and inliner, 15 modules, `build/receipt.json` | Passed; 3 worlds bundled; main output untouched |
| Can ordinary input finish Scareground without teleporting? | `qa/route-3.json`, `qa/simulation.txt` | Three physical strikes, ticket contacts and return redemption; 18.05 simulated seconds |
| Can ordinary input finish Dead Sea Resort? | `qa/route-4.json`, `qa/simulation.txt` | Three seabed releases, surface contacts and lighthouse return; 27.88 simulated seconds |
| Can ordinary input finish Heights? | `qa/route-5.json`, `qa/simulation.txt` | Three aerial hammer landings, grounded rings and lodge return; 10.58 simulated seconds |
| Are the skill gates meaningful? | Same bounded simulation run | Walking cannot strike a pin; empty counter and sun console cannot complete; grounded hammer and frozen-rope use cannot ring a bell |
| Does restart clear progression? | New factory per world in the same run | Goal counts, completion and timer reset; routes require no recovery |
| Do input sources have the intended event semantics? | `qa/input.txt`, matching input source SHA | Held movement plus skill edges, multitouch, pointer cancellation, blur recovery, Xbox mappings and selector callbacks passed in EventTarget stand-ins |
| Do authored props maintain finite state? | Same route run | Unique IDs and finite final transforms in all three worlds |

The scripted durations are optimized simulation routes, not human play times. They do not establish a one-minute or three-minute human experience. Route JSON records frame inputs and positions; it is not a browser video or a GPU replay. No main-game test suite was run and no hooks were installed.

## Scoped Coherence Pass

Intent, simulation and outcome are joined in each world: actual burst contact changes pin geometry and drops a ticket; buoyancy raises a lens that must be touched at surface height; airborne hammer landings remove ice and expose a usable bell. The HUD reads the same local world state. Each finish requires a physical return interaction. NPC text keeps the protagonist silent and headless.

The shared rendered terrain samples the same `ground()` function used by the motor. Explicit building blockers protect the main landmark volumes. Props such as palms, coral, snow trees, fallen pins and bunting are scenery, not a complete collision world. No mandatory objective is inside those decorative volumes. Camera follows the player from above; the alpine initial camera faces downhill. Keyboard, touch and Xbox controls feed the same InputFrame. Changing form alters speed/traction and hero geometry. The skill ring and changed markers read real skill/goal state; glow intensity updates when lenses and bells activate.

Compare pauses the current visit; selecting any destination reconstructs its world. Restart also reconstructs the world. Only isolated optional visit/completion/best-time records persist; no mid-run save/load, campaign save migration or production replay integration is claimed. Sound is default-off synthesized feedback wired to messages/goal cues. No listening evidence exists.

Integration found two TypeScript issues (DOM hidden union and inferred marker union) and corrected them before the final successful check. Event inspection found joystick ownership could survive a clear/blur and reject a new pointer. Moving ownership into the resettable input object fixed the bounded reproduction. Horizontal torus scales and the alpine initial camera were corrected during source inspection. None of these fixes is claimed as visually observed.

## Evidence limits and next acceptance

No browser was opened. Prior origin approval denial was not retried through another port, browser, screenshot tool or headless browser. No render, screenshot, WebGPU/WebGL2 execution, FPS, sound listening, touch layout, real Fold7, physical controller or human feel check is claimed. These are the material remaining checks; code and simulation do not replace them.

When browser access is permitted, open the exact final HTML and inspect: all three spawn views and marker legibility; moving torso silhouette; camera at map edges and lodge; lens visibility under translucent water; ice-shell disappearance and pulse shape; pin knockdown and ticket pickup. Play each finish and restart. Check simultaneous touch movement/jump/skill at portrait and unfolded Fold7 dimensions, physical Xbox selector/skills/brake, optional sound, both actual renderer backends, performance and reload of comparison records. Source may require visual tuning after those observations.

Vite's installed build tool reports that `inlineDynamicImports` is deprecated; it still produced the verified single bundle. This local warning is retained in build evidence and does not require a dependency upgrade for this prototype.

## Recovery

First offline milestone is preserved at ignored `checkpoints/atlas35-first-playable.html`. Final source snapshot and a manifest are also in `checkpoints/`; they supplement the working tree, not Git. A staging tool call for `prototypes/atlas35` was aborted before dispatch; there was no Git error output, staged commit or remote receipt. The session exposes Git metadata read-only. Exact candidate-only recovery paths are in `../../docs/HANDOFF_ATLAS35_20261201.md`.
