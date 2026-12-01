# Dot Git handoff

The worktree metadata is read only for this lane. The named `git add` attempt failed creating `index.lock` with Permission denied. No source was staged or committed, and no push or network request was attempted. Candidate work continues independently of this blocker.

Worktree: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-encounter-lab-20261201`

Branch: `codex/bon3d-encounter-lab-20261201`

Starting commit: `07f9a863bb56c8155aa5f7c257e669888c6e9634`

Review `DOT_STAGING_PATHS.txt`, which enumerates source, packaged artifact, checkpoint archives and focused evidence exactly. All paths start with `prototypes/encounter-lab/`. Generated intermediate bundles and machine-specific temporary TypeScript config are not on that list. Existing root preview, campaign and other checkouts were not changed. Do not stage them.

When local Git metadata access is available, after inspecting status and confirming this exact branch:

```powershell
$paths = Get-Content -LiteralPath prototypes/encounter-lab/DOT_STAGING_PATHS.txt
if ((git branch --show-current) -ne 'codex/bon3d-encounter-lab-20261201') { throw 'Wrong branch' }
if ($paths | Where-Object { -not $_.StartsWith('prototypes/encounter-lab/') }) { throw 'Unexpected staging path' }
git add -- $paths
git diff --cached --stat
git commit -m "Add isolated playable encounter lab candidate"
```

No automatic tests or hooks were installed. The no-cloud instruction means this handoff does not authorize a remote push. No force push, main merge or deployment is part of this candidate. The source archives and continuation records remain available if Git access stays blocked.
