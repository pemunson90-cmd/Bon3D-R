# Atlas35 independent candidate checkpoint

Date: 2026-12-01. Owner: Pat. Worktree: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-atlas35-20261201`. Branch: `codex/bon3d-atlas35-20261201`. Base and current HEAD: `07f9a863bb56c8155aa5f7c257e669888c6e9634`. This file is the unique active checkpoint for this lane; the older shared `docs/HANDOFF.md` describes a different assignment and is preserved.

## State

Assigned scope is PDD section 16 entries 3, 4 and 5 only. Created three compact 3D vignettes, integrated into an isolated comparison selector and packaged as one offline HTML. Source and scripted interaction are complete for this candidate. No existing preview, main runtime, package script, baseline, decision log or campaign save was changed. No work in another checkout. Prototype geography, skills and dialogue are reversible, not canon.

- Scareground: banked midway, torso Rib Rocket, physical pin strikes and ticket pickups, return prize counter, animated wheel and local ringmaster text.
- Dead Sea Resort: sloping beach and seabed, Heart On lens release plus buoyancy, surface contact collection, lighthouse return and restored sun, hermit hotelier text.
- Bone Chilling Heights: downhill ice route and grippy snow shoulders, torso skiing, upright aerial Heel Hammer to free bell ropes, ring three bells and return to the lodge.
- Shared: keyboard/touch/standard Xbox mappings, jump/form/brake/camera, pause/compare, restart, truthful progress and hints, minimap, optional procedural audio cues, isolated best-time records, WebGPU-first with WebGL2 fallback.

Open `prototypes/atlas35/build/Bon3D-R-Atlas35.html` directly in a suitable browser when access is permitted. Identity `atlas35.2`; 870,266 bytes; SHA256 `5f1450f73f7b390c9d734f934dc8ea407ed4b87f052090bfb30b5c63f3cccfeb`. All runtime assets and Three's license notice are inline. No deployment or server was started.

## Evidence and limits

Final typecheck and standalone build passed. One bounded route run completed all three from spawn through ordinary InputFrame controls with no teleport or recovery, including negative skill/goal checks and factory reset checks. One bounded input-event run verified keyboard edge/hold, simultaneous touch, pointer cancellation and blur recovery, standard Xbox mappings and selector callbacks. Exact evidence is in `prototypes/atlas35/QA.md` and `qa/`. The event test uses stand-ins, not browser dispatch or hardware.

Created: yes. Integrated into this isolated artifact: yes. Route-completable in simulation: yes. Browser-rendered and human-played: unobserved. Owner accepted: pending. Main integrated: no. Deployed: no. Committed/pushed: no.

The prior browser gate was respected without any bypass. GPU rendering, actual renderer backend, appearance, water transparency, audio listening, touch layout, real Fold7, physical Xbox, performance and feel remain open. The next acceptance action is to open the exact HTML after browser access is permitted and follow the scoped checklist in `QA.md`. Do not substitute historical main-game observations.

## Local recovery and Dot staging

Git reads succeeded. The `git add -- prototypes/atlas35` tool call was aborted before dispatch, with no Git error output. Git metadata is read-only in this session. No index write, commit, push or remote verification is claimed. Do not retry through another mechanism to bypass that boundary. Source, standalone HTML, first offline milestone and final source snapshot remain local.

Exact allowed staging paths:

```text
prototypes/atlas35/.gitignore
prototypes/atlas35/README.md
prototypes/atlas35/DECISIONS.md
prototypes/atlas35/CONTINUITY.md
prototypes/atlas35/QA.md
prototypes/atlas35/THREE-LICENSE.txt
prototypes/atlas35/index.html
prototypes/atlas35/tsconfig.json
prototypes/atlas35/build.mjs
prototypes/atlas35/verify.mjs
prototypes/atlas35/verify-input.mjs
prototypes/atlas35/src/
prototypes/atlas35/notes/
prototypes/atlas35/qa/
prototypes/atlas35/build/Bon3D-R-Atlas35.html
prototypes/atlas35/build/receipt.json
docs/HANDOFF_ATLAS35_20261201.md
```

`node_modules/`, `dist/` and `checkpoints/` are intentionally ignored. Do not stage other lanes, the old preview or any global configuration. Dot should inspect the branch and complete staged diff before committing. Only this named candidate branch is allowed:

```powershell
git branch --show-current
git status --short --branch
git add -- prototypes/atlas35 docs/HANDOFF_ATLAS35_20261201.md
git diff --cached --stat
git diff --cached --name-only
git commit -m "Prototype atlas 3 to 5 as isolated playable vignettes"
git push origin HEAD:refs/heads/codex/bon3d-atlas35-20261201
git rev-parse HEAD
git ls-remote origin refs/heads/codex/bon3d-atlas35-20261201
```

Proceed with those writes only in a context that permits them, on the named branch, after reviewing the candidate paths. Compare the two SHA values for remote verification. Never merge to main, deploy, force push, reset/clean, delete history or install Actions as part of this handoff.

## Continuation

After permitted browser observation, fix only actual visual/input defects inside this subtree, rebuild, and update the artifact hash/evidence together. Keep physics and visible goals coherent. Source notes in `notes/` document every route. The local `checkpoints/` directory holds the first playable HTML and final source archive. Existing configured turn-ended notification remains the notification mechanism; its delivery is not independently verified. No background work continues after this turn.
