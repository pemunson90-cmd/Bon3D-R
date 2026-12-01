# Atlas35 local evidence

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
