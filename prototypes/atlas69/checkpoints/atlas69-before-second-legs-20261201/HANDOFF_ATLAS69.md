# Atlas 6 to 9 candidate checkpoint

Owner: Pat. Date: 2026-12-01. Scope is exclusively PDD section 16 entries 6 through 9.

- Branch: `codex/bon3d-atlas69-20261201`. Starting HEAD: `07f9a86`. Only `prototypes/atlas69/` and this unique handoff are authorized staging paths.
- Isolation: existing runtime, preview, package scripts, PDD and global mutable docs untouched. No other checkout changed. No main integration, deployment, Actions, downloads or paid services.
- Milestone 1: four authored 3D destination courses, shared independent simulation and procedural renderer, comparison picker, keyboard/touch/controller input, local sound cues, physical return and reset. First offline HTML packaged at 21:58 UTC, 905744 bytes, preserved as `prototypes/atlas69/checkpoints/Atlas69-milestone1.html`.
- Final usable implementation: `prototypes/atlas69/Atlas69.html`, `atlas69-candidate.1`, built 2026-12-01 at 22:04 UTC, 908789 bytes, SHA256 `cc730e2e29ab4d0332fef51f2de268ecb63410798c214a2168b2abceb0c80799`. Open the file locally; no server or package installation is needed. De Nile skims sand and relocates tomb stairs; Industrial clamps to conveyors and builds stairs; Appetit chains butter/dough/steam; Beyond budgets low-gravity flight and opens a charge-free return gallery. Each includes three required objects, one optional object, local dialogue, return and reset.
- Input simulation: all four required completion routes and all four optional pickups pass. Goal times: De Nile 15.83s, Industrial 18.98s, Appetit 23.13s, Beyond 24.18s simulated time, not human estimates. Kitchen physical return at 24.50s, Beyond at 39.42s. Recovery retains pickups; fresh runs clear progression. Idle sand recovery and magnetic resistance are observed in simulation. Final first-goal dialogue and synthetic keyboard/touch/pad checks pass. Evidence is in the lane's `evidence/` files; `QA.md` separates evidence from unobserved behavior.
- Observed separately: source integrated within this prototype and offline packaging succeeded. Browser gate remains denied; no browser was launched or bypass attempted. Actual GPU render, audio, Fold7, physical controller, comfort and owner acceptance are unverified. No delivery/deployment claimed.
- Provisional choices: all new powers, geography, society, dialogue and optional collectibles are independent experiments, not canon or campaign upgrades. Existing decisions remain intact.
- Recovery: `prototypes/atlas69/checkpoints/atlas69-source-candidate1-20261201.zip` preserves source, dependency license and evidence. `evidence/delivery.json` records artifact/archive hashes and the exact staging paths. No source was permanently deleted.
- Git blocker: `git add -- prototypes/atlas69 docs/HANDOFF_ATLAS69.md` failed because `.git/index.lock` could not be created (Permission denied). Nothing staged; no commit/push attempted after this failure. Current HEAD remains `07f9a86`. Only sample hooks were present; no custom core.hooksPath was configured. No hooks installed or tests run from hooks.
- Next executable action: Dot reviews the two named staging paths and uses the guarded candidate-only steps below. Separately, after the owner enables browser access, run the render/device acceptance steps in `prototypes/atlas69/QA.md`. No further simulation suite is needed unless relevant source changes. No async work remains after this turn.

This lane-specific handoff supersedes the unrelated active branch details in the inherited `docs/HANDOFF.md` for this assignment only. Historical handoffs remain unchanged.

## Exact Dot recovery and candidate-only Git steps

Working directory must be this checkout:
`C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-atlas69-20261201`.

Review `git status --short` and the staging diff first. Do not import unrelated paths or write to another checkout. These steps are supplied for Dot because this session's Git directory is read-only; they have not been executed successfully here.

```powershell
$atlasBranch = 'codex/bon3d-atlas69-20261201'
if ((git branch --show-current).Trim() -ne $atlasBranch) { throw 'Wrong candidate branch' }
git status --short
git add -- prototypes/atlas69 docs/HANDOFF_ATLAS69.md
if ($LASTEXITCODE -ne 0) { throw 'Staging failed; preserve files and stop' }
$atlasUnexpected = @(git diff --cached --name-only) | Where-Object { $_ -notlike 'prototypes/atlas69/*' -and $_ -ne 'docs/HANDOFF_ATLAS69.md' }
if ($atlasUnexpected.Count -gt 0) { throw 'Unrelated staged paths; inspect before continuing' }
git diff --cached --stat
git commit -m 'Prototype atlas destinations 6 through 9'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed; do not push' }
git push origin 'HEAD:refs/heads/codex/bon3d-atlas69-20261201'
if ($LASTEXITCODE -ne 0) { throw 'Push failed; do not force' }
$atlasLocal = (git rev-parse HEAD).Trim()
$atlasRemote = git ls-remote --heads origin 'refs/heads/codex/bon3d-atlas69-20261201'
if ($LASTEXITCODE -ne 0 -or -not $atlasRemote -or $atlasRemote.Split()[0] -ne $atlasLocal) { throw 'Remote SHA not verified' }
```

The inherited local-operations notes report a configured turn-ended notifier. This lane did not alter it or verify notification delivery. No browser, main merge or deployment is authorized by these recovery steps.
