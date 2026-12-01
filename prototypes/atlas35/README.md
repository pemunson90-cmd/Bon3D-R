# Bon3D/R atlas 3 to 5 candidate

Current expansion: **atlas35.3**. Each original world now has a larger alternate loop and an optional quest with a physical return. Main completion offers **Keep exploring**; main time stays fixed while the visit continues. The live optional panel shows the current stage, and the comparison selector remembers optional completion separately from the main goal. Start a fresh visit to try the other outcome.

| Expanded route | Optional encounter and outcome |
|---|---|
| Scareground backstage ridge, western ascent and eastern return | Rehearse two directional gongs for Milly, obtain the ghost audience's review, choose a quiet show in legs or a loud show in torso form |
| Resort western clifftop promenade, shell-arch cove and seabed return | Raise a drowned lease crate; physically return to the hotelier for fixed rent or the lookout clerk for guest ownership |
| Heights western thermal shelf, crystal grotto and lower return | Break two vent caps, ride steam to catch Rime's kettle in the air, carry it back for the Thermal Service pin |

The original bowling, sun and bell goals remain. Optional goals work before or after them. Exact expanded routes are in `notes/`; the active follow-up checkpoint is `EXPANSION_CHECKPOINT.md`. The atlas35.2 source/build was preserved before any expansion in the exclusive `checkpoints/atlas35.2-before-route-expansion-20261201/` directory.

Open `build/Bon3D-R-Atlas35.html` in a current WebGPU or WebGL2 capable browser. It is one offline file containing the three worlds, renderer, original procedural geometry, UI and optional synthesized sound. No server, account, network asset or installation is needed for that artifact. Browser presentation has not been observed in this lane because the existing browser denial was respected.

Choose a destination in the comparison selector. Each visit starts a fresh small challenge. Return to Compare to pause and try another. Completion counts and best times are stored under the isolated `bon3d-atlas35-candidate-v1` browser key when storage is available. Active runs are session-only. No campaign save is read or written.

| Destination | Traversal and skill | Miniature goal |
|---|---|---|
| 3. Scareground | Banked midway and torso Rib Rocket bursts | Hit three physical pins, touch their tickets, redeem at the prize counter |
| 4. Dead Sea Resort | Seabed rolling, shore slope and Heart On buoyancy | Raise three sun lenses, touch them at the surface, install at the lighthouse |
| 5. Bone Chilling Heights | Downhill torso skiing, icy steering and Heel Hammer | Jump then stamp to free three frozen bell ropes, ring them, return to the lodge |

These are reversible prototype choices based on PDD section 16, not adopted canon or campaign additions. The selector contains only entries 3, 4 and 5. Scareground is a compact bowling attraction, not a claim of a functioning full theme park. Heights is a short rescue route, not an avalanche or ski-racing system.

## Controls

| Action | Keyboard | Xbox standard gamepad | Touch |
|---|---|---|---|
| Move | WASD / arrows | Left stick | Left joystick |
| Jump | Space | A | JUMP |
| Region skill | E | X | SKILL |
| Use / talk | F | B | USE |
| Change torso / legs | Tab | LB | FORM |
| Brake | Hold Shift | Hold RT | Hold BRAKE |
| Camera | Q / C; right drag; wheel zoom | Right stick horizontal | Drag on world |
| Compare / pause | Escape; Compare button | Start | Compare |
| Select destination | Tab then Enter or click | D-pad or left stick, then A | Tap card |
| Resume | Resume button / Escape | B from selector | Resume |
| Restart current run | R; Restart button | Select destination again | Restart |

Movement is camera-relative. The minimap stays north-up. The alpine camera initially faces downhill. A skill press is one-shot; hold movement separately. Simultaneous touch movement plus skill and pointer cancellation are part of the event-wiring check, not a physical-device claim. Sound starts off and is enabled by the Sound button. It uses short region-specific synthesized cues, not voice or a composed soundtrack.

Scareground: face a pin from a pink disc and press E. Rib Rocket commits to the chosen direction for 0.8 seconds; brake cancels it. Collect each dropped ticket before returning south. Resort: roll to a gold seabed ring, press E, stay near the lens during ascent, and let yourself sink before releasing the next lens. No oxygen meter. Heights: remain upright, jump, wait a moment, then press E over a blue collar. Press F after landing to ring the exposed bell.

## Local development and evidence

From this checkout root, using the already installed pinned local dependencies:

```powershell
node prototypes/atlas35/build.mjs
node node_modules/typescript/bin/tsc -p prototypes/atlas35/tsconfig.json
node prototypes/atlas35/verify.mjs
node prototypes/atlas35/verify-input.mjs
```

The first command writes only this subtree's `dist/` and `build/`. No main build script is changed. Verification is opt-in, never hooks. `verify.mjs` now forwards to `verify-expanded.mjs`; the superseded atlas35.2 runner is preserved verbatim in `verification-history/`, with its original output retained. Expanded verification covers the original goals plus all new routes and reward branches and saves each run under a new `qa/atlas35.3/` timestamp. It never teleports to prove completion. `verify-input.mjs` drives event stand-ins with no browser or device. Do not repeat checks without a source change or unresolved delivery question.

`python prototypes/atlas35/checkpoint.py UNIQUE-NAME milestone-note` preserves a source/evidence archive, offline artifact and hash manifest exclusively under a new name. It refuses to overwrite any existing checkpoint.

Current evidence and limits are in `QA.md`. Candidate decisions and scene continuity are in `DECISIONS.md` and `CONTINUITY.md`. Source-specific notes are in `notes/`. The current expansion checkpoint is `EXPANSION_CHECKPOINT.md`; `../../docs/HANDOFF_ATLAS35_20261201.md` records the earlier delivery. Existing preview/runtime files and global current-state documents remain untouched.

All art, geometry, dialogue, SVG card illustrations and cue synthesis in this subtree are authored in code for this candidate. Three.js 0.187.0 is the existing pinned renderer; its MIT notice is in `THREE-LICENSE.txt` and embedded into the offline HTML. No cloud service or paid API was used.
