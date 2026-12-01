# B3 candidate checkpoint

2026-12-01. Owner: Pat. Lane: native local Codex.

- Branch: `codex/bon3d-activities-20261201`.
- Base and current Git HEAD: `28221a29f24beb0fadc31a29c8286bee94a17c3d`.
- Scope: three isolated optional activities on the baseline world, using the existing motor and inputs.
- State: source implemented and integrated in this checkout; standalone artifact built; scripted play passed. Browser-rendered observation, physical input/audio/feel acceptance, owner acceptance and integration by the separate owner remain open. Nothing deployed.
- Git blocker: `.git` is read-only in this lane. `git fetch origin` failed with `cannot open '.git/FETCH_HEAD': Permission denied`. No commit or push was attempted after that failure. No other checkout was edited.
- Browser blocker: automatic approval review rejected `Start-Process` of Chrome with a disposable profile, reporting `blocked by policy`. The available connected browser was the regular profile and was not used for play.
- A loopback HTTP read was also denied with `An attempt was made to access a socket in a way forbidden by its access permissions`. Vite reported ready, but HTTP delivery and rendering are not claimed as observed.
- Next executable action for Dot: review this checkout's diff and run the three sampler entries in an approved disposable browser, then commit and push this candidate branch only.

## Play the candidate

`build/Bon3D-R-B3-candidate.html` is self-contained and forces B3 mode without a query parameter.
It keeps all storage under `bon3dr.b3.prototype.*`, including game, backup, corrupt-save and settings keys.
The original `build/Bon3D-R.html` is unchanged.

For a local server, after checking port 5313 is free:

```powershell
npm run dev -- --host 127.0.0.1 --port 5313 --strictPort
```

Open `http://127.0.0.1:5313/?activities=1` or
`http://127.0.0.1:5313/build/Bon3D-R-B3-candidate.html` in a disposable profile.
Use `?activities=1&gl=1` for the fallback renderer. Do not use any other lane's server or save.
The local verification server reported ready on the explicitly probed free port. Start a new local
server for review; no continuing background work is promised.

The title's **B3 activity sampler** offers early torso, after Francis, and after Wing setups. Each explicitly
replaces only the prototype save. **New Game** instead follows the existing complete route and discovers
the same optional trials in the world. A pennant's normal Interact action opens readable instructions
and Start/Never mind choices. Keyboard E, Xbox B and touch TRIAL use the existing action layer.

| Trial | Start, in baseline coordinates | What the player does | Provisional reward |
|---|---|---|---|
| Loose Rib Circuit | `(3, 0, 3)`, Big Finish floor | Torso rolls through three ordered markers, then stops inside STOP for 0.35 seconds. No upgrade required. 45-second limit. | Careful Cargo badge |
| A Leg Up | `(-13, 0, -1)`, foot of the Finale Spire | With Francis's legs, jump and land on the five existing stumps in order, then the spire ledge. 75-second limit. | Standing Ovation badge |
| Return to Sender | `(0, 14, -38)`, Works overlook | With the Wing, glide through two rings, land on the existing north ledge, then land at HOME on the arena floor. 40-second limit. | Air Mail badge |

First completion restores current ribs and saves one badge. Replays give no additional reward.
Pause offers the badge log and Cancel optional trial. Death, damage, rail boarding, incompatible form
and timeout end a trial; pause, dialogue and cards do not consume its clock. Continue, New Game and
quit-to-title clear the attempt. Earned badges survive reload and death; New Game clears them.
Partial progress is never saved. Existing 40 fragments, 3 Funny Bones, 2 mementos, friendships, route
gates and opening-act completion logic remain separate. Names, badges and flavor are provisional.

## Integration seam

- `src/activities/defs.ts`: authored data, positions and requirements. Remap positions here when B1 is integrated.
- `src/activities/session.ts`: ordered targets, clock, cancellation, namespaced badge flags and rewards.
- `src/activities/prototype.ts`: namespaced KV adapter and explicit preview fixtures. Do not promote fixtures into progression.
- `src/activities/view.ts` and `style.css`: removable world/HUD overlay with `dispose()`; no colliders.
- `Game(kv, { activities: true })`: opt-in runner, shared interaction arbitration, lifecycle reset and one update after each simulation step. Default construction has no activity runner.
- `main.ts`: query/artifact opt-in, storage wrapper, view wiring, preview callback and title identity.
- `ui.ts`: optional sampler, badge log, cancellation and choice description. Existing menus are unchanged when the option is absent.
- `touch-layout.ts`: one additional TRIAL label for the existing interact action.
- `single-file.mjs`: `--activities` writes a separate artifact and enables isolation in its HTML.

The overlay does not change terrain, interiors, audio synthesis, camera logic, movement tuning,
routes, NPC dialogue, original collectibles or save schema. It reuses existing `ui_ok`, `acquire`,
spark particles and rumble feedback. No dependencies were added. Matching node_modules were copied
from `C:/Users/Archi/Documents/Claude Cowork Homebase C/repos/Bon3D-R/node_modules` into this checkout.
Both package-lock files had SHA-256 `815DFA846F0082CFB8365E58BC5D14F5E4FA35269056CC565B24819DFEB5C141`.
All caches/builds ran here; the dependency source was read-only to this work.

## Evidence and limits

See [QA_REPORT.md](../../QA_REPORT.md#b3-candidate-evidence-2026-12-01) for the bounded checks and Coherence Pass.
The final focused activity suite has 11 passes. The unchanged critical route has 15 passes with B3 off
and 15 with B3 on through reloads. Typecheck and the single-file build passed.
These are scripted simulation results, not observed human play or renderer acceptance.

Artifact identity: `v0.2B B3 candidate 1`; 1,171,223 bytes;
SHA-256 `7A8D0A1E66B151D069D69D3A536AFA1B2B36F88A000F0BEB0035C4521B02EA63`.
Original standalone SHA-256: `D0AF404459BCDF81C8A7530D02C4FB4EA34A25B6BFC76C611E348337F2E33FF8`.

Browser checks still needed: trial instructions at phone dimensions, camera and ring visibility during
all three trials, badge feedback, reload, keyboard/touch/controller starts and cancels, and actual
WebGPU/WebGL2 rendering. Fold7 feel, physical controller and audible feedback require real-device use.
The timers have generous scripted margins but have no human difficulty acceptance.

## Recovery and Dot handoff

Recovery files are local and ignored by Git:

- `docs/b3/recovery/checkpoint-01-prototype.zip`: first wired source checkpoint before play-script fixes.
- `docs/b3/recovery/checkpoint-02-candidate.zip`: final changed/new files with repository-relative paths, including the standalone artifact.
- `docs/b3/recovery/candidate-tracked.patch`: tracked-file diff against the base commit. New files are in the ZIP and working tree.
- `docs/b3/recovery/files-sha256.json`: per-file hash manifest for the final recovery ZIP payload.

No `.git`, dependencies, browser profile or external checkout is in the recovery bundle. Use the live
working tree first; the bundle is an independent recoverable checkpoint. Do not extract over unrelated
work without reviewing the paths.

From this exact checkout, Dot should inspect `git status --short --branch`, `git diff --check`,
`git diff`, and the new `src/activities`, `tests/activities*`, `docs/b3/CANDIDATE.md` and artifact.
Do not copy over another lane's main/UI/Game files wholesale; apply the small opt-in hooks to the
integration owner's final versions. Review local hooks before committing so no test suite runs from a hook.

After the review and approved disposable-browser check:

```powershell
git add .gitignore src/main.ts src/sim/game.ts src/ui/ui.ts src/input/touch-layout.ts src/activities scripts/single-file.mjs tests/activities-driver.ts tests/activities.test.ts tests/activities-route.test.ts build/Bon3D-R-B3-candidate.html README.md DESIGN_BASELINE.md DECISIONS.md QA_REPORT.md LICENSES.md docs/HANDOFF.md docs/CONTINUITY.md docs/b3/CANDIDATE.md
git commit -m "feat: prototype three isolated B3 optional activities"
git push -u origin HEAD:refs/heads/codex/bon3d-activities-20261201
git rev-parse HEAD
git ls-remote origin refs/heads/codex/bon3d-activities-20261201
```

Verify the two commit IDs match. Do not merge main, write gh-pages, force push or deploy.
Only if source changes require new evidence, the bounded commands are:

```powershell
npm test -- tests/activities.test.ts tests/activities-route.test.ts tests/route.test.ts
npm run typecheck
npm run single -- --activities
```
