Current testing directive, 4 December 2026: see [delivery test inventory](TEST_INVENTORY.md). All earlier check/build receipts below remain historical evidence. They do not require reruns or override actual owner approval. Local owners should adopt the scoped policy commit on their own branch while preserving ongoing product work.

# Dot publication handoff: v0.2B preview 4

Wait for terminal completion, then review this exact lead checkout:
`C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-world-20261201`.
Base is verified Preview 3 `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`.
Only `codex/bon3d-expanded-world-20261201` is authorized. Codex edited the worktree only; Git
metadata is read-only in its sandbox. Do not change permissions or publish from another lane.

The exact staging list is `docs/qa/v02b-preview4-paths.txt`. It includes source/tests, current docs,
actual check receipts, the preserved Preview 3 HTML, historical expansion milestone, final artifact
and recovery ZIP. The early expansion HTML is explicitly pre-fix development history, not the build
to play or deploy. Use `build/Bon3D-R.html` for Preview 4. Do not stage any prior
`build/checkpoints/preview3-input-*.patch`, dependencies, unrelated archives or global settings.

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-world-20261201'
$implementationBranch = 'codex/bon3d-expanded-world-20261201'
if ((git branch --show-current).Trim() -ne $implementationBranch) { throw 'Wrong branch. Stop without switching.' }
if ((git rev-parse HEAD).Trim() -ne '64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20') { throw 'HEAD changed. Review before staging.' }
if (git diff --cached --name-only) { throw 'Index already contains changes. Review before proceeding.' }
git status --short
git diff --check
if ($LASTEXITCODE -ne 0) { throw 'Whitespace check failed.' }
$preview4Paths = Get-Content -LiteralPath 'docs/qa/v02b-preview4-paths.txt'
if ($preview4Paths | Where-Object { $_ -match 'preview3-input-' -or -not (Test-Path -LiteralPath $_) }) { throw 'Unsafe or missing delivery path.' }
$preview4Paths
Get-Content -LiteralPath 'build/checkpoints/SHA256SUMS-preview4.txt'
git add -- $preview4Paths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed. Preserve all files and stop Git operations.' }
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Staged whitespace check failed.' }
if (git diff --cached --name-only | Where-Object { $_ -notin $preview4Paths }) { throw 'Unexpected staged path. Review without resetting.' }
git diff --cached --stat
```

After reviewing the staged result:

```powershell
git commit -m 'Expand Bell Gardens and join existing rail turnout roots'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed. Preserve index and working files.' }
git push origin HEAD:refs/heads/codex/bon3d-expanded-world-20261201
if ($LASTEXITCODE -ne 0) { throw 'Push failed. Keep the commit; never force.' }
$preview4Head = (git rev-parse HEAD).Trim()
$preview4Remote = git ls-remote origin refs/heads/codex/bon3d-expanded-world-20261201
if ($LASTEXITCODE -ne 0 -or -not $preview4Remote -or ($preview4Remote -split '\s+')[0] -ne $preview4Head) {
  throw 'Remote SHA not verified. Report it as unverified.'
}
git status --short
```

Record the observed local/remote SHA in `docs/HANDOFF.md` and publish that docs update if needed.
Reuse the current 18 passing checks, typecheck and 55-module build for unchanged source. Earlier
prototype failure logs are preserved and explained in QA; the accepted addition receipt is
`docs/qa/v02b-preview4-additions-output.txt`. Docs-only changes need no application test or build.
No branch switch, reset, clean, file deletion, force push, other-lane write, main/gh-pages changes,
external service or deployment. No browser gate bypass. Candidate publication does not imply
rendered play, device/listening/performance acceptance or owner acceptance.
