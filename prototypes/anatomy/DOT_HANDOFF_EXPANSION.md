# Expanded anatomy candidate recovery

Workspace: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-anatomy-20261201`.
Only branch: `codex/bon3d-anatomy-20261201`.
Expansion base: `be6fe01f0d756cb1d14bf36738387cdd3531966c`, which preserved the earlier lab in a separate operation.

This expansion's guarded staging attempt failed with `Unable to create .git/index.lock: Permission denied`. No new staging, commit or push occurred. The final offline artifact and source are preserved in `checkpoints/expansion-final-20261201-01/`; permission settings were not changed.

Exact staging path for this follow-up:

```text
prototypes/anatomy/
```

No files outside the anatomy subtree were edited in the expansion. Earlier untracked milestone HTML and ZIP files remain and are intentional history. Three new named checkpoint directories preserve the before state, first expansion build and final expanded state. Do not stage other lanes or touch main.

When Git writing is permitted, review this candidate from this checkout only:

```powershell
$candidateBranch = git branch --show-current
if ($candidateBranch -ne 'codex/bon3d-anatomy-20261201') { throw 'Wrong candidate branch' }
git status --short
git diff --name-only
git add -- prototypes/anatomy
if ($LASTEXITCODE -ne 0) { throw 'Staging failed; preserve source and checkpoints' }
git diff --cached --stat
git diff --cached --check
```

After reviewing the named staged paths:

```powershell
git commit -m "Expand anatomy trial park with combination runs and kit puzzles"
if ($LASTEXITCODE -ne 0) { throw 'Commit failed; do not push' }
git push origin HEAD:refs/heads/codex/bon3d-anatomy-20261201
if ($LASTEXITCODE -ne 0) { throw 'Push failed; retain local commit' }
$candidateLocal = git rev-parse HEAD
$candidateRemote = (git ls-remote origin refs/heads/codex/bon3d-anatomy-20261201).Split()[0]
if ($candidateLocal -ne $candidateRemote) { throw 'Remote SHA did not match candidate' }
```

No force, permission changes, main merge, Actions, deployment or tests from hooks are authorized. Already completed verification is listed precisely in [QA.md](QA.md); do not repeat it without a new relevant failure or change. Browser and device acceptance remain pending under the existing denial. See [HANDOFF_EXPANSION.md](HANDOFF_EXPANSION.md) for current artifact hash, actual Git outcome and next action.
