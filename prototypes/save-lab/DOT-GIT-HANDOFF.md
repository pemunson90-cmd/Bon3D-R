# Exact staging handoff for Dot

Worktree: `C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-save-lab-20261201`

Branch: `codex/bon3d-save-lab-20261201`. Base HEAD: `07f9a863bb56c8155aa5f7c257e669888c6e9634`.

Staging failed because Git could not create the worktree metadata `index.lock` in the existing shared repository. The metadata location is read-only for this lane. No files were staged and no commit is claimed. Source product work continued, and checkpoint archives preserve the milestones.

Current delivery is save-lab 0.2, with timeline, two cumulative 22-action cases and visible recovery. The pre-expansion working source/build is retained as M3, early integration as M4, and the verified expansion as M5. `STAGING-PATHS.txt` includes all new model/view/case source, exact evidence outputs and checkpoints. Prior 0.1 files and evidence remain present.

`STAGING-PATHS.txt` contains exact named source, documentation, evidence and archive paths. It intentionally excludes the standalone HTML because root `.gitignore` ignores `dist/`. Stage that one artifact explicitly with `-f`; this is an add of an ignored file, not a force push.

After checking the expected branch and clean index:

```powershell
git status --short
git branch --show-current
git diff --cached --name-only
git add --pathspec-from-file=prototypes/save-lab/STAGING-PATHS.txt
git add -f -- prototypes/save-lab/dist/Bon3D-Save-Lab.html
git diff --cached --name-only
git diff --cached --stat
git commit -m "Add isolated save lab with failure timeline and recovery journeys"
git log -1 --oneline
```

Review that every staged path is inside `prototypes/save-lab/` and that unrelated work is not staged. Run no hooks or broad tests automatically. Existing focused evidence is current. Do not merge main, push to a cloud remote, modify other checkouts or deploy: Pat's current request is candidate-only with no cloud. A later separately authorized publication can be handled by Dot.
