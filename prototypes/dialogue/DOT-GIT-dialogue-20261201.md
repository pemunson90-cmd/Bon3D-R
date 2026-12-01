# Dot: preserve only the dialogue candidate

The authoring session attempted `git add -- prototypes/dialogue` in this checkout. It failed:

```text
fatal: Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-dialogue-20261201/.git/index.lock': Permission denied
```

Nothing was staged, committed or pushed by this session. No alternate Git directory, connector
write, permission bypass or other-checkout modification was attempted.

Authorized candidate: `codex/bon3d-dialogue-20261201`. The follow-up began at
`6e5c3c1f7bbd4b76636700823fc123b56ccb7850`, which preserves the first dialogue delivery.
Exact staging scope: **`prototypes/dialogue/` only**, including this unique handoff and evidence.
The expansion modifies this subtree and adds quest data, checks and immutable checkpoints. The
four original data files are unchanged. No root package scripts, runtime, original game standalone
or shared handoff belongs in this candidate. Inspect later work before staging; preserve it.

From this same checkout, when Git permissions permit, use the following guarded sequence:

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-dialogue-20261201'
$dialogueBranch = git branch --show-current
if ($dialogueBranch -ne 'codex/bon3d-dialogue-20261201') { throw 'Wrong candidate branch' }
git status --short
git log -1 --oneline
$dialogueBase = git rev-parse HEAD
if ($dialogueBase -ne '6e5c3c1f7bbd4b76636700823fc123b56ccb7850') { throw 'HEAD changed; inspect the new work before staging' }
$dialogueAlreadyStaged = @(git diff --cached --name-only)
if ($dialogueAlreadyStaged.Count -gt 0) { throw 'Existing staged work; inspect before proceeding' }
git add -- prototypes/dialogue/
if ($LASTEXITCODE -ne 0) { throw 'Staging failed; retain local files' }
$dialogueStaged = @(git diff --cached --name-only)
if ($dialogueStaged.Count -eq 0) { throw 'Nothing staged' }
if (@($dialogueStaged | Where-Object { -not $_.StartsWith('prototypes/dialogue/') }).Count -gt 0) { throw 'Unrelated staged paths; stop for review' }
git diff --cached --stat
git commit -m 'prototype: expand dialogue quests and relationship consequences'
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

Current offline artifact identity is recorded in `evidence/build.json`. Final expansion source,
HTML, docs and simulation evidence are in `checkpoints/expansion-03-final-20261201/`, whose manifest
hashes every copied source file. `QA-EXPANSION.md` identifies exact checks and limitations. The
earlier v0.3 ZIPs and build remain as history; do not mistake them for the expanded candidate.
