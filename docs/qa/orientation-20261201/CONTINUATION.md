# Orientation candidate continuation procedure

Use the branch and immutable artifact identity in [the active checkpoint](../../ORIENTATION_CHECKPOINT.md).

## Next executable action for Dot

From this checkout, use an approved disposable browser profile to exercise the already built file.
First verify that loopback port 5189 is free. The prior dev session was stopped.

```powershell
Get-NetTCPConnection -LocalPort 5189 -State Listen -ErrorAction SilentlyContinue
npm run dev -- --host 127.0.0.1 --port 5189 --strictPort
```

Open `http://127.0.0.1:5189/build/Bon3D-R-orientation.html?gl=1` in that disposable profile.
Then repeat without `?gl=1` if WebGPU is available. Record actual backend, viewport and screenshots.
Do not use the regular entry or regular save for this playtest.

1. New Game, skip or watch the opening, land, pause. Choose **Field guide (optional)** and start recording.
2. Keyboard: Esc/P, Up/Down, Enter, Esc. Controller: Menu, D-pad/left stick, A, B. Touch: II, tap rows, swipe to read, Back.
3. Confirm only reached places appear. Move from the crater toward the spire on ordinary controls;
   revisit the guide and recover orientation using a note's closer sketch. Verify pause freezes gameplay and back/resume leaves no held action.
4. Stop recording, keep reading existing notes, re-enable, reload/Continue, die/restart, then New Game.
   Confirm persistence and fresh-run reset. Check portrait and short landscape layouts, device switching, and a rail pause.
5. On actual Fold7/controller if available, assess touch targets, scroll comfort, timing and the usefulness of the sketch.
   These observations cannot be replaced by the synthetic receipts.

Browser attempts here: local disposable-profile driver failed with `connect EACCES 127.0.0.1:9349`;
the approved CUA tool returned `Computer Use was not approved to use Google Chrome`.
Do not work around that approval block; continue only in an approved lane.

## Integration boundary and recovery

`src/orientation/{guide,landmarks,view,storage,style.css}` hold the feature. `src/orientation/main.ts`
is a copy of the bootstrap at the base, with only imports, namespaced storage, guide construction,
optional pause/build labels, active-frame observation and a debug handle added. Do not copy that
snapshot over the lead's current main loop. Wire those small hooks into the integration owner's chosen entry.
The shared `src/ui/ui.ts` additions are optional `App.pausePages`, `App.buildLabel`, `UI.showPage`,
and dynamic menu footnotes; default behavior remains unchanged. Candidate CSS is imported only by the candidate.

Landmarks resolve existing checkpoint/prop IDs. The spire's drawn position and walkable arrival spot
are distinct. Expanded sibling geometry has not been read or integrated. Supply new explicit landmarks
through `FieldGuide(game, extraLandmarks)` and check their actual floors/arrival spots when integrating.

Dependencies were copied from the matching local world-lane node_modules: three/@types 0.187.0,
TypeScript 7.0.2, Vite 8.4.0, Vitest 5.1.2. No install or source-checkout mutation.
If rebuilding is necessary, use one build path:

```powershell
$env:BON3DR_ENTRY = 'orientation'
npm run single
Remove-Item Env:BON3DR_ENTRY
```

Once Git writes are available, remain on the candidate branch, inspect status/remote ancestry and
commit these exact deliverables. Do not add node_modules, browser profiles, dist directories or delivery archives.

```powershell
git branch --show-current
git status --short
git diff --check
git add -- .gitignore README.md DESIGN_BASELINE.md DECISIONS.md QA_REPORT.md docs/HANDOFF.md docs/CONTINUITY.md docs/ORIENTATION_CHECKPOINT.md docs/qa/orientation-20261201 orientation.html src/orientation src/ui/ui.ts vite.config.ts scripts/single-file.mjs tests/orientation.test.ts tests/orientation-input.test.ts build/Bon3D-R-orientation.html Scrap/orientation-20261201
git commit -m "feat: add opt-in orientation candidate"
git push -u origin HEAD:refs/heads/codex/bon3d-orientation-20261201
git ls-remote --heads origin refs/heads/codex/bon3d-orientation-20261201
```

Compare the remote SHA with the new local commit. No force push, main merge or deployment.
The patch is for recovery in a clean checkout at the stated base, not for reapplying over these working files.
The dev session was stopped; no task work continues after delivery. The existing Codex turn-ended notification is configured;
no notification delivery receipt was observed and no new mechanism was installed.
