# Local Git handoff

Branch: `codex/bon3d-prototype-gallery-20261201`.
Baseline HEAD: `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`.
All authored files stay inside `prototypes/prototype-gallery/`.

Local staging failed: Git could not create this checkout's `index.lock` because
permission was denied. The explicit single-path confirmation returned exit 128.
The index remains unchanged; no commit was created. No permission escalation or
bypass was attempted. Source, artifacts and checkpoints remain in the workspace.
No network push,
merge, deployment, reset, force operation or permission change is authorized here.
No Git action is directed at another worktree.

The exact named staging paths are in `docs/STAGING_PATHS.txt`, relative to the
repository root. The scoped `.gitignore` makes the intentional offline artifacts
visible without changing the repository's ignore rules elsewhere.

For a future authorized local Git writer, from this checkout only:

```powershell
git branch --show-current
git status --short
$galleryPaths = Get-Content -LiteralPath prototypes/prototype-gallery/docs/STAGING_PATHS.txt
git add -- $galleryPaths
git diff --cached --stat
```

Verify the exact branch and named path boundary before committing. Suggested local
commit message: `Add private offline prototype playtest gallery`.
Do not push during a no-network assignment. The artifact and source checkpoints
remain usable without Git metadata writes.
