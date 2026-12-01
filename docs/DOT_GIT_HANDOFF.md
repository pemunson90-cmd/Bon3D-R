# Dot publication handoff: v0.2B preview 3

Verified base: `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9` (Preview 2).
Integration checkout: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-world-20261201`.
Only `codex/bon3d-expanded-world-20261201` is authorized. Codex made worktree edits only; Git
metadata is read-only in its sandbox and Dot owns publication. No new Git write attempt was needed.
Prior guide/checkpoint are archived under `docs/checkpoints/`.

The exact relative staging list is `docs/qa/v02b-preview3-paths.txt`. It names the integrated
source/tests, current documentation and evidence, preserved Preview 2 HTML and Preview 3 recovery.
It excludes all `build/checkpoints/preview3-input-*.patch`, including the superseded rail input.
Inputs were read only; their three selected SHA256 values are recorded separately. Do not use
`git add .`, add the checkpoint directory wholesale, or import a sibling candidate build identity.
Older untracked recovery artifacts remain where they were and are outside this delivery list.

Review the named changes, then run in this checkout only:

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-world-20261201'
$implementationBranch = 'codex/bon3d-expanded-world-20261201'
if ((git branch --show-current).Trim() -ne $implementationBranch) { throw 'Wrong branch. Stop without switching.' }
if ((git rev-parse HEAD).Trim() -ne 'f3363cf62a7ff0a664c85c548f4fd48ac723d7b9') { throw 'HEAD changed. Review before staging.' }
if (git diff --cached --name-only) { throw 'Index already contains changes. Review before proceeding.' }
git status --short
git diff --check
if ($LASTEXITCODE -ne 0) { throw 'Whitespace check failed.' }
$preview3Paths = Get-Content -LiteralPath 'docs/qa/v02b-preview3-paths.txt'
if ($preview3Paths | Where-Object { $_ -match 'preview3-input-' -or -not (Test-Path -LiteralPath $_) }) { throw 'Unsafe or missing named path.' }
$preview3Paths
Get-Content -LiteralPath 'build/checkpoints/SHA256SUMS-preview3.txt'
git add -- $preview3Paths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed. Preserve all files and stop Git operations.' }
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Staged whitespace check failed.' }
$stagedPreview3 = @(git diff --cached --name-only)
if ($stagedPreview3 | Where-Object { $_ -notin $preview3Paths }) { throw 'Unexpected staged path. Review without resetting.' }
git diff --cached --stat
```

After reviewing the staged result:

```powershell
git commit -m 'Integrate cart placement, accessible controls and audio lifecycle'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed. Preserve index and working files.' }
git push origin HEAD:refs/heads/codex/bon3d-expanded-world-20261201
if ($LASTEXITCODE -ne 0) { throw 'Push failed. Keep the commit; do not force.' }
$preview3Head = (git rev-parse HEAD).Trim()
$preview3Remote = git ls-remote origin refs/heads/codex/bon3d-expanded-world-20261201
if ($LASTEXITCODE -ne 0 -or -not $preview3Remote -or ($preview3Remote -split '\s+')[0] -ne $preview3Head) {
  throw 'Remote SHA not verified. Report it as unverified.'
}
git status --short
```

Record the observed commit and matching remote SHA in `docs/HANDOFF.md`, then commit/push that
docs update if needed. Reuse the passing typecheck, early 52-module build, 45 affected checks and
8 completionist checks for unchanged source. Docs-only updates need no application test or rebuild.
No force, reset, clean, deletion, branch switch, other checkout writes, main/gh-pages changes or
public deployment. Browser approval remains denied; publication is separate from browser/device,
listening and owner acceptance. No global hooks, services, recorder or security changes are needed.
