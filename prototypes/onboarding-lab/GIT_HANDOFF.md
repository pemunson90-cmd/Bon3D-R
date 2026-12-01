# Exact local staging handoff

Branch: `codex/bon3d-onboarding-lab-20261201`. Base: `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`.

One named-path staging attempt failed because Git could not create the worktree's `index.lock`. Its Git metadata lives under the sibling world checkout's common repository, outside the writable prototype scope. No permission change, alternate index, retry, commit, push, main change, or deployment was attempted. The failure is recorded in [git-staging.txt](evidence/git-staging.txt).

[STAGING_PATHS.txt](STAGING_PATHS.txt) lists every intended source, artifact, evidence, checkpoint, and documentation file individually. It excludes ignored intermediate `dist/` bundles. Source is also preserved in the incremental ZIP checkpoints and the final complete source archive. No broad `git add .` is needed.

If an authorized owner later has metadata access, review the named paths from this worktree and stage only those files. Confirm the branch before committing. This handoff does not authorize a push, merge, permission change, or deployment.

```powershell
if ((git branch --show-current) -ne 'codex/bon3d-onboarding-lab-20261201') { throw 'Wrong branch' }
$onboardingPaths = Get-Content -LiteralPath prototypes/onboarding-lab/STAGING_PATHS.txt
if ($onboardingPaths | Where-Object { -not $_.StartsWith('prototypes/onboarding-lab/') }) { throw 'Out-of-scope path' }
git add -- $onboardingPaths
git diff --cached --stat
```

## Expansion follow-up

The v0.3 follow-up made no further Git write attempt. The named manifest now includes the longer loop, both route traces, route map and m4-m6 checkpoints. The authorized branch and prior index.lock denial are unchanged. All local work remains uncommitted and available for review.
