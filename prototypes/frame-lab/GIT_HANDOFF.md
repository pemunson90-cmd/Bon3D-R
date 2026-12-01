# Exact local staging handoff

The single staging attempt during the 0.3.0 delivery failed before creating the index lock.
The 0.4.0 expansion did not retry it or change permissions:

```text
fatal: Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-world-20261201/.git/worktrees/Bon3D-R-astra-frame-lab-20261201/index.lock': Permission denied
```

No metadata retry, privilege request, permission change or workaround was used.
Current HEAD remains `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9` on
`codex/bon3d-frame-lab-20261201`. No commit or push is claimed.

`evidence/staging-paths.txt` lists every exact lab file, including the ignored `dist` artifact
and preserved milestone snapshots. It contains no other worktree or runtime path.
An authorized local integrator with metadata access can inspect and stage that list:

```powershell
git branch --show-current
git status --short
git add -f --pathspec-from-file=prototypes/frame-lab/evidence/staging-paths.txt
git diff --cached --name-only
```

Proceed only on the named branch and only if the staged list contains the intended lab files.
Suggested local commit subject: `Prototype offline handheld frame pacing lab`.
Do not run automatic tests from hooks, alter permissions or push in this local-only task.
No main merge, deployment, network operation or another worktree write is authorized here.
