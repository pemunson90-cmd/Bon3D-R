# Dot candidate staging handoff

Workspace: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-quest-lab-20261201`.
Branch must remain `codex/bon3d-quest-lab-20261201`; current base HEAD is `00bf2be36f14dfcc7da19fee1969440b343eb030`, which preserved the initial v0.2 candidate externally. The expansion is local and uncommitted.

During the original delivery, staging was attempted once with exact candidate paths. Git returned:

```text
Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-world-20261201/.git/worktrees/Bon3D-R-astra-quest-lab-20261201/index.lock': Permission denied
```

That attempt staged nothing. The `.git` file points into shared worktree metadata; the agent did not change its permissions or write via another checkout. The later existing commit above was observed at expansion start. The expansion did not retry blocked metadata writes or use an alternate path. Its source/build/evidence are preserved in checkpoints 03, 04 and 05; earlier archives remain.

Exact final named paths are in `staging-paths.txt`. From this workspace, Dot can review and make a local candidate commit:

```powershell
git branch --show-current
git status --short
$questLabPaths = Get-Content -LiteralPath prototypes/quest-lab/staging-paths.txt
git add -- $questLabPaths
git diff --cached --stat
git diff --cached --name-only
git commit -m "Expand quest lab with intersecting favors and recovery paths"
git status --short
```

Stop if the branch differs or staged files extend outside `prototypes/quest-lab/`. Preserve any existing staged work. Inspect local hooks before committing; the owner prohibits automatic test hooks. The implementation session found no configured `core.hooksPath`.

No push, remote call, main merge or deployment is authorized in this lane. A local commit is recovery only, not owner acceptance. Do not build or change the existing preview. No repeat application checks are necessary for staging these unchanged candidate files; current focused evidence and artifact hashes are retained.
