# Dot: preserve only the dialogue candidate

The authoring session attempted `git add -- prototypes/dialogue` in this checkout. It failed:

```text
fatal: Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-dialogue-20261201/.git/index.lock': Permission denied
```

Nothing was staged, committed or pushed by this session. No alternate Git directory, connector
write, permission bypass or other-checkout modification was attempted.

Authorized candidate: `codex/bon3d-dialogue-20261201`, initial HEAD `07f9a86`.
Exact staging scope: **`prototypes/dialogue/` only**, including this unique handoff and evidence.
The whole subtree is new. No root package scripts, runtime, existing standalone or shared handoff
belongs in this candidate. Inspect any later work before staging; preserve unrelated changes.

From this same checkout, when Git permissions permit, use the following guarded sequence:

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-dialogue-20261201'
$dialogueBranch = git branch --show-current
if ($dialogueBranch -ne 'codex/bon3d-dialogue-20261201') { throw 'Wrong candidate branch' }
git status --short
git log -1 --oneline
$dialogueBase = git rev-parse HEAD
if ($dialogueBase -ne '07f9a863bb56c8155aa5f7c257e669888c6e9634') { throw 'HEAD changed; inspect the new work before staging' }
$dialogueAlreadyStaged = @(git diff --cached --name-only)
if ($dialogueAlreadyStaged.Count -gt 0) { throw 'Existing staged work; inspect before proceeding' }
git add -- prototypes/dialogue/
if ($LASTEXITCODE -ne 0) { throw 'Staging failed; retain local files' }
$dialogueStaged = @(git diff --cached --name-only)
if ($dialogueStaged.Count -eq 0) { throw 'Nothing staged' }
if (@($dialogueStaged | Where-Object { -not $_.StartsWith('prototypes/dialogue/') }).Count -gt 0) { throw 'Unrelated staged paths; stop for review' }
git diff --cached --stat
git commit -m 'prototype: add offline nine-region dialogue fieldbook'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed; retain local files' }
git push origin HEAD:refs/heads/codex/bon3d-dialogue-20261201
if ($LASTEXITCODE -ne 0) { throw 'Push failed; retain the local commit' }
$dialogueLocal = git rev-parse HEAD
$dialogueRemote = (git ls-remote origin refs/heads/codex/bon3d-dialogue-20261201).Split()[0]
if ($dialogueLocal -ne $dialogueRemote) { throw 'Remote SHA mismatch' }
```

Only the named candidate branch may be pushed. No main merge, force option, deployment or Actions
invocation is authorized. There were only sample local Git hooks and no configured hooksPath at
session entry. If that changes, inspect the hooks before committing; do not run automatic tests.

Current offline artifact identity is recorded in `evidence/build.json`; simulation output is in
`evidence/verification.json` and `evidence/ui-simulation.json`. The final source recovery archive
is `evidence/dialogue-source-20261201.zip`. Its content is the candidate's editable source and docs;
the playable HTML remains separately available. See `evidence/SHA256SUMS.txt` for recovery hashes.
