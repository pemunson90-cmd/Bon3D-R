# Local Git handoff

Intended branch: `codex/bon3d-vfx-lab-20261201`.
Observed base HEAD: `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`.

Only this lab is in scope. `staging-paths.txt` is the exact repository-relative path list for local staging. It includes source, standalone artifact, snapshots, continuation records and evidence. No directory-wide add, root doc change, force command, push or deployment is authorized here.

One bounded `git add --pathspec-from-file=prototypes/vfx-lab/staging-paths.txt` attempt failed: index.lock Permission denied. The metadata location resolved to the private VFX worktree index under the parent checkout's Git administration directory. No permissions were changed, and the attempt was not retried. No commit or push occurred. Exact output is recorded in `evidence/git-staging.txt`.

Files remain recoverable on disk, the final source ZIP is preserved, and a user-authorized local session with existing Git access can inspect the list and stage exactly these files. The manifest was refreshed for the final checkpoint after the denied attempt. Suggested commit message: `Add offline Bon3D visual feedback comparison lab`.

Pat's relay follow-up leaves the same branch/HEAD and respects the existing metadata denial without retry. The staging manifest now also names the preserved v0.2.1 baseline, relay checkpoints, extended source and verified v0.3.0 artifact/evidence. Suggested combined commit message: `Add offline feedback lab with ten-step timing relay`. No public promotion or network operation is part of this handoff.

After any permitted staging, inspect `git diff --cached --name-only` and verify every path begins with `prototypes/vfx-lab/`. No other lane's files belong in this commit. No network publication was attempted.
