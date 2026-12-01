# Named local Git continuation

The local staging attempt failed with:

```text
Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-world-20261201/.git/worktrees/Bon3D-R-astra-transit-lab-20261201/index.lock': Permission denied
```

That is the metadata location for this linked transit worktree, not authorization to edit the world checkout. No permissions changed, no workaround, no retry, no commit and no push. Preserve the artifact and source in place. The stage list names every delivery file under prototypes/transit-lab/, including immutable milestone snapshots and evidence.

Only after an authorized local process has normal Git write access, from this exact transit worktree:

```powershell
if ((git branch --show-current) -ne 'codex/bon3d-transit-lab-20261201') { throw 'Wrong branch' }
git status --short
git --literal-pathspecs add --pathspec-from-file=prototypes/transit-lab/STAGING_PATHS.txt
git diff --cached --stat
```

Review only the listed transit files before any local commit. Do not include unrelated work. This task forbids network use, force push, deletion, main changes and deployment, so no push command is supplied. Do not run the game's build or test hooks for this standalone prototype.

Base HEAD: f3363cf62a7ff0a664c85c548f4fd48ac723d7b9. Offline build identity and bounded synthetic evidence are in HANDOFF.md and QA_REPORT.md.
