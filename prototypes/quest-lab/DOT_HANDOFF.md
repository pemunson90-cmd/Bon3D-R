# Dot candidate staging handoff

Workspace: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-quest-lab-20261201`.
Branch must remain `codex/bon3d-quest-lab-20261201`; base HEAD is `07f9a863bb56c8155aa5f7c257e669888c6e9634`.

Staging was attempted once with exact candidate paths. Git returned:

```text
Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-world-20261201/.git/worktrees/Bon3D-R-astra-quest-lab-20261201/index.lock': Permission denied
```

No file was staged and no commit was created. The `.git` file points into shared worktree metadata; the agent did not change its permissions or write via another checkout. Work is preserved in source and both milestone archives.

Exact final named paths are in `staging-paths.txt`. From this workspace, Dot can review and make a local candidate commit:

```powershell
git branch --show-current
git status --short
$questLabPaths = Get-Content -LiteralPath prototypes/quest-lab/staging-paths.txt
git add -- $questLabPaths
git diff --cached --stat
git diff --cached --name-only
git commit -m "Add isolated offline quest and favor sandbox candidate"
git status --short
```

Stop if the branch differs or staged files extend outside `prototypes/quest-lab/`. Preserve any existing staged work. Inspect local hooks before committing; the owner prohibits automatic test hooks. The implementation session found no configured `core.hooksPath`.

No push, remote call, main merge or deployment is authorized in this lane. A local commit is recovery only, not owner acceptance. Do not build or change the existing preview. No repeat application checks are necessary for staging these unchanged candidate files; current focused evidence and artifact hashes are retained.
