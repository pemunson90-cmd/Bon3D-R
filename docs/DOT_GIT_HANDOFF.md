# Dot publication handoff: v0.2B preview 2

Base is the exact candidate you committed: `07f9a863bb56c8155aa5f7c257e669888c6e9634`.
Integration remains in `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-world-20261201`.
Only `codex/bon3d-expanded-world-20261201` is authorized. Codex made no Git publication attempt in
this pass; previous sandbox denials are preserved in `checkpoints/dot-git-preview1-20261201.md`.
No permission changes, Git metadata relocation, other checkout writes, force push, reset, clean,
permanent deletion, main/gh-pages merge or public deployment are authorized.

The exact relative file list is `docs/qa/v02b-preview2-paths.txt`. It includes retained local preview-1
recovery/evidence that was still untracked at resume, current source/docs and the preview-2 recovery
artifact. It contains no dependencies, secrets or global configuration. Current ignored tapes are
also packed in the recovery ZIP. Review every named path before staging.

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-world-20261201'
$implementationBranch = 'codex/bon3d-expanded-world-20261201'
if ((git branch --show-current).Trim() -ne $implementationBranch) { throw 'Wrong branch. Stop without switching.' }
if ((git rev-parse HEAD).Trim() -ne '07f9a863bb56c8155aa5f7c257e669888c6e9634') { throw 'HEAD changed. Review before staging.' }
git status --short
git diff --check
$preview2Paths = Get-Content -LiteralPath 'docs/qa/v02b-preview2-paths.txt'
$preview2Paths
if ($preview2Paths | Where-Object { -not (Test-Path -LiteralPath $_) }) { throw 'A named delivery file is missing.' }
git add -- $preview2Paths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed. Keep all files and stop Git operations.' }
git diff --cached --check
git diff --cached --stat
```

After reviewing the staged result:

```powershell
git commit -m 'Integrate terrain, interior details and rendering efficiencies'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed. Preserve index and working files.' }
git push origin HEAD:refs/heads/codex/bon3d-expanded-world-20261201
if ($LASTEXITCODE -ne 0) { throw 'Push failed. Keep the commit; do not force.' }
$preview2Head = (git rev-parse HEAD).Trim()
$preview2Remote = git ls-remote origin refs/heads/codex/bon3d-expanded-world-20261201
if ($LASTEXITCODE -ne 0 -or -not $preview2Remote -or ($preview2Remote -split '\s+')[0] -ne $preview2Head) {
  throw 'Remote SHA not verified. Report it as unverified.'
}
git status --short
```

Record the observed commit and matching remote SHA in the active checkpoint, then commit/push that
docs update if needed. Reuse the recorded 34 checks and passing build for unchanged source; docs-only
updates need no build or tests. Browser, device and owner acceptance remain separate from publication.
