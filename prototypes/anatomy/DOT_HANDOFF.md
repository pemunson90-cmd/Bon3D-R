# Dot recovery and candidate staging

Workspace: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-anatomy-20261201`

Named candidate branch only: `codex/bon3d-anatomy-20261201`. Starting and final local HEAD remains `07f9a863bb56c8155aa5f7c257e669888c6e9634`. The workspace started clean and no tracked baseline file was changed.

The authorized staging attempt failed:

```text
fatal: Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-anatomy-20261201/.git/index.lock': Permission denied
```

No bypass, permission escalation, force, commit, push, main integration or deployment was attempted afterward. All source and playable output remain in the workspace. The exact staging paths are:

```text
prototypes/anatomy/
docs/HANDOFF_ANATOMY_LAB_20261201.md
```

The subtree includes the final offline HTML, source, local vendor license, bounded evidence, and historical checkpoint artifacts. Do not stage another lane, the core preview, root runtime, or unrelated local changes.

When Git writes are available, in this checkout only:

```powershell
$candidateBranch = git branch --show-current
if ($candidateBranch -ne 'codex/bon3d-anatomy-20261201') { throw 'Wrong candidate branch' }
git status --short
git diff --name-only
git add -- prototypes/anatomy docs/HANDOFF_ANATOMY_LAB_20261201.md
if ($LASTEXITCODE -ne 0) { throw 'Staging failed; preserve the files' }
git diff --cached --stat
git diff --cached --check
```

Review the staged paths and exact content before committing. The intended commit is:

```powershell
git commit -m "Build isolated anatomy power-up lab and comparison course"
if ($LASTEXITCODE -ne 0) { throw 'Commit failed; do not push' }
git push origin HEAD:refs/heads/codex/bon3d-anatomy-20261201
if ($LASTEXITCODE -ne 0) { throw 'Push failed; retain the local commit' }
$candidateLocal = git rev-parse HEAD
$candidateRemote = (git ls-remote origin refs/heads/codex/bon3d-anatomy-20261201).Split()[0]
if ($candidateLocal -ne $candidateRemote) { throw 'Remote SHA did not match candidate' }
```

No automatic tests from hooks are authorized. Existing inspection found only sample hooks and no configured `core.hooksPath`; recheck if configuration changed. Do not merge to main, create Actions, deploy or force-push. A successful push is candidate preservation, not rendered/device/owner acceptance.

Current acceptance gap and evidence: [QA.md](QA.md). Full build identity and continuation: [unique handoff](../../docs/HANDOFF_ANATOMY_LAB_20261201.md). No work continues asynchronously after the producing turn.
