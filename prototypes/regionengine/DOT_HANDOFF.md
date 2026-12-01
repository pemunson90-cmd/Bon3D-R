# Dot recovery and candidate-only Git handoff

Work is complete locally on `codex/bon3d-regionengine-20261201` over
`07f9a863bb56c8155aa5f7c257e669888c6e9634`. Git staging was attempted once and failed:

```text
fatal: Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-regionengine-20261201/.git/index.lock': Permission denied
```

No index change, commit or push is claimed. Do not bypass the denied boundary from this session.
Use Dot's authorized local environment to preserve this candidate. Do not modify another checkout,
merge main, deploy, force push, enable Actions or alter hooks.

Exact staging paths:

```text
prototypes/regionengine/
docs/HANDOFF_REGIONENGINE_20261201.md
```

The subtree contains source, offline HTML, fixtures, bounded verification scripts, evidence,
licenses, candidate decisions and recovery checkpoints. `dist/` and repository `node_modules/`
are already ignored. No existing package, runtime or preview file needs staging.

From this checkout, inspect current work and ensure no unrelated staged paths before committing:

```powershell
Set-Location -LiteralPath 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-regionengine-20261201'
git status --short
git branch --show-current
git rev-parse HEAD
git diff --cached --name-only
```

Proceed only on `codex/bon3d-regionengine-20261201`. If unrelated work or commits appeared,
reconcile with their owner without discarding anything. Do not use a reset/clean or broad staging.

```powershell
git add -- prototypes/regionengine docs/HANDOFF_REGIONENGINE_20261201.md
git diff --cached --stat
git diff --cached --check
git diff --cached --name-only
git commit -m "Prototype bounded region engine and offline proving ground"
git push origin HEAD:refs/heads/codex/bon3d-regionengine-20261201
git rev-parse HEAD
git ls-remote --exit-code origin refs/heads/codex/bon3d-regionengine-20261201
```

Compare local and remote SHAs explicitly. Never force a rejected push. The final source archive
and standalone HTML remain recoverable even if Git is still unavailable. The current build is
not owner accepted or deployed. Browser rendering remains a separate approved continuation step.
