# Dot recovery and candidate-only Git handoff

The expanded follow-up is complete locally on `codex/bon3d-regionengine-20261201` over
`8c5d30272728e67acaedb9bddf4e2173c83bed41`, which already preserves the earlier delivery.
Git staging for this follow-up was attempted once and failed:

```text
fatal: Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-regionengine-20261201/.git/index.lock': Permission denied
```

No index change, commit or push is claimed. Do not bypass the denied boundary from this session.
Use Dot's authorized local environment to preserve this candidate. Do not modify another checkout,
merge main, deploy, force push, enable Actions or alter hooks.

Exact staging paths:

```text
prototypes/regionengine/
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
git add -- prototypes/regionengine
git diff --cached --stat
git diff --cached --check
git diff --cached --name-only
git commit -m "Expand region engine with queue viewport and long-run evidence"
git push origin HEAD:refs/heads/codex/bon3d-regionengine-20261201
git rev-parse HEAD
git ls-remote --exit-code origin refs/heads/codex/bon3d-regionengine-20261201
```

Compare local and remote SHAs explicitly. Never force a rejected push. The final source archive
and standalone HTML remain recoverable even if Git is still unavailable. The current build is
not owner accepted or deployed. Browser rendering remains a separate approved continuation step.

The current checkpoint is `prototypes/regionengine/CONTINUATION.md`. The earlier root handoff is
left as historical v0.1 state because this follow-up was explicitly confined to the subtree.
The removed old measurement path has a verbatim replacement under `scripts/archive/`; it was
archived, not permanently deleted. Review the named checkpoint directories and their hashes.
