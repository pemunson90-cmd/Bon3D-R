# Necropolis: The City That Never Wakes

An independent browser-playable study of Bon3D/R PDD atlas entry 2, now spanning Civic Afterlife and Widow's Quay. Current build: `necro-0.2.0-quays`. The candidate is contained in this directory. It does not alter or integrate the opening campaign.

## Play offline

Open `playable/Necropolis.html` in a WebGL2 or WebGPU capable browser. The HTML contains the code, graphics library, styles, procedural geometry and oscillator audio. No network assets, account, installation or build step are required to play.

For a localhost origin with WebGPU support, run this from the repository root:

```powershell
node prototypes/necro/serve.mjs
```

Then open `http://127.0.0.1:5182/`. Add `?gl=1` to request WebGL2 explicitly. The local helper binds only to 127.0.0.1 and serves this candidate alone. No server is left running by the implementation session. A standalone file opened under `file:` may use WebGL2, depending on browser support. Packaging does not establish successful GPU rendering.

## What to do

Find the Dead Letter Office in the square and talk to Mabel. Recover the missing bridge order on the roofs and signal order beside the canal, in either order. Return both to the interior counter to open the Financial Crypt crossing and Franken Line stop.

Central and Undertaking trains operate immediately. The west ramp, roof crosswalks, optional jump perch, lower canal duct and north canal ramp provide routes at different heights. Release the rooftop lift for a permanent return shortcut. The office has an upstairs postage exhibit, and an optional commuter token waits across a rooftop gap.

Cross the southern pedestrian bridge to Widow's Quay, or enter its dry canal culvert beneath the old railway. Ask Ada for the night parcel. Carry it directly to Hester on the eight-metre Lantern Terraces, or take the lower route to Rusk's ferry relay. Either handover clears the lower pressure valve. Restoring it visibly drains a blocked connection, opens a two-way towpath shortcut and enables the fourth Franken Line stop. The favor works before or after Mabel's errand. Its first delivery choice persists and changes conversations; no second delivery is required.

Explore the roof loop and its southern descent, the moored ferry, Iona's lantern shop and the higher copper-token detour. Ada, Hester, Rusk and Iona have separate moments and follow-up dialogue; residents in the old ward also notice the restored route.

Use the POSTAL and QUAYS buttons to choose your tracked task, or choose it in the notebook with keyboard/controller. The minimap now follows your neighborhood; the notebook retains the full city survey. Gold marks the tracked lead, violet the alternate delivery recipient. Explicit prompts distinguish delivering a parcel from returning for conversation.

| Input | Keyboard | Touch | Standard controller |
|---|---|---|---|
| Move | WASD / arrows | Left stick | Left stick |
| Look | Drag view | Drag open view | Right stick |
| Jump, extra Wing jump | Space | JUMP | A |
| Glide while falling | Hold Space | Hold JUMP | Hold A |
| Interact | E | USE | B |
| Fold / stand | F | FOLD | LB |
| Brake | Shift | Hold BRAKE | RT |
| Map / notebook | M | Map button | Y |
| Pause | Esc | Pause button | Start |
| Recenter camera | R | Drag view | R3 |
| Menu selection | Tab / Enter | Tap | D-pad / A |

Sound starts off. Use SOUND OFF to enable the original synthesized score and feedback. No spoken hero dialogue is included. Legs and Bone Wing are already recovered in this visit fixture; the prototype adds no canonical power-up reward.

## Saves and recovery

The separate local slot is `bon3dr.necro.prototype.v1`. Letters, discoveries, permits, shortcuts, both keepsakes and the chosen Quay delivery persist. Existing 0.1.0 city passes keep their rewards and begin the new favor with false defaults. Loading resumes at a safe checkpoint and clears active rides/dialogue. Falls preserve durable progress. The pause menu can return you to safe ground. Notebook export/import provides a portable city pass when browser storage is unavailable. The opening campaign save is never read or written.

## Source and evidence

- `src/world.mjs`: shared surfaces, solids, district bounds, doors, interaction positions and rail loop.
- `src/quays-world.mjs`: appended neighborhood geometry and route waypoints.
- `src/sim.mjs`: ordinary-input movement, postal objective, gated travel and save schema.
- `src/world-view.mjs`: original procedural city/interior meshes and animated markers/train.
- `src/main.mjs`: shipping UI, controls, map, renderer bootstrap and persistence.
- `src/navigation.mjs`: independent task tracking, local map and whole-city survey; `identity.mjs` supplies build identity.
- `src/camera.mjs`, `avatar.mjs`, `audio.mjs`: camera clearance, headless skeleton and procedural sound.
- `DESIGN.md`: reversible design decisions and tentative scene continuity.
- `QA.md`: executed evidence and current limits.
- `CONTINUATION.md`: active expansion checkpoint, exact artifact/evidence and Dot continuation instructions. The earlier unique handoff records 0.1.0.
- `checkpoints/`: retained milestone HTML and source archives.

Rebuild only this candidate with `node prototypes/necro/build.mjs`. It uses the locally available pinned Three 0.187.0 and Vite 8.4.0 toolchain. Dependencies were copied read-only from the existing local world checkout into ignored `prototypes/necro/node_modules`; no packages were downloaded. The production output is intentionally one large JavaScript bundle for offline use.

Verification is explicit and bounded. No hooks, Actions, automatic suites or paid services are configured. See QA before repeating a check. Browser gates were not bypassed; actual pixels, audio audition, Fold7, physical controller and owner feel acceptance remain unobserved.

Preserved checkpoints include `pre-quays-expansion-20261201` (working 0.1.0 source and build, captured before edits), `quays-m1-connected-20261201` (early expanded playable) and `quays-m2-verified-20261201` (final expanded source and artifact). They are local recovery checkpoints, not Git commits.
