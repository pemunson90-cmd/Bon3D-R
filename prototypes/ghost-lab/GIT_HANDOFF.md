# Exact Git recovery handoff

Branch: `codex/bon3d-ghost-lab-20261201`.
Unchanged HEAD: `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`.
Authorized scope: only `prototypes/ghost-lab/`.

One staging attempt used `git add --pathspec-from-file=prototypes/ghost-lab/STAGING_PATHS.txt`. Git could not create the linked worktree's `index.lock` because metadata writes are denied. No permission change, alternate Git directory, index workaround or retry was attempted. No commit or network push occurred.

The complete exact named paths are in STAGING_PATHS.txt. The expanded 0.2.0 source/build/evidence is preserved in checkpoints/alternate-route-final-0.2.0-20261201.zip. The working 0.1.0 baseline is separately preserved before expansion. The packed offline artifact is ready independently of Git. Do not use the first milestone's HTML; its historical packing failure is preserved and documented. This follow-up made no additional Git metadata attempt after the earlier denial.

If a later authorized operator has normal metadata access, inspect current branch/status and existing hooks before staging that list and making a local commit. Do not run automatic tests from hooks. Suggested message: `Add offline ghost lab with alternate route, splits and prior-ghost retry`. Do not push, merge main, deploy, alter another checkout or include unrelated paths under this assignment.
