# Dot sound-mix handoff, 2026-12-01

Pat authorized this independent candidate on exact first preview commit
`07f9a863bb56c8155aa5f7c257e669888c6e9634`. Work is implemented, graph-checked and packaged in
`C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-soundmix-20261201`.
Only destination: `refs/heads/codex/bon3d-soundmix-20261201` on the existing origin.

Guarded staging failed to create `.git/index.lock` with Permission denied. Nothing is staged,
committed or pushed. Git metadata was not moved and no permissions or alternate write routes were
used. The inherited `DOT_GIT_HANDOFF.md` belongs to the earlier world candidate; do not run its
branch or file list for this task.

Review `QA_REPORT.md` for the current evidence and limits. Eleven recorded-graph checks, typecheck,
production packaging and packed-script syntax passed. Motifs, instrument/effect/voice recipes,
geometry, rendering, controls, settings and dependencies are preserved. There was no listening or
browser run. No whole-game suite needs repeating solely to perform these Git operations.

Recovery artifacts:

- `build/Bon3D-R.html`: labeled sound-mix candidate, 1,196,653 bytes, SHA256
  `65B0CF78D63A8B0CE9093E90CEDBE8D5B9398A88AA244452C336B8AF1BF3585C`.
- `build/checkpoints/soundmix-source-20261201.zip`: full source, tests and build scripts plus the
  named candidate documentation and evidence, excluding dependencies and generated output.
- `build/checkpoints/soundmix-SHA256SUMS.txt`: artifact hashes. The working tree is the primary
  source; the archive is an additional recovery copy, not a commit.

Review and stage only this named scope in the ordinary local Git context. Stop on any failed guard;
do not switch branches, overwrite another worker's files, reset, clean, force push, merge main,
deploy, install hooks or change permissions.

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-soundmix-20261201'
$audioBranch = 'codex/bon3d-soundmix-20261201'
$audioBase = '07f9a863bb56c8155aa5f7c257e669888c6e9634'
if ((git branch --show-current).Trim() -ne $audioBranch) { throw 'Wrong branch. Stop without switching.' }
if ((git rev-parse HEAD).Trim() -ne $audioBase) { throw 'HEAD changed. Review before staging.' }
if ((git remote get-url origin).Trim() -ne 'https://github.com/pemunson90-cmd/Bon3D-R.git') { throw 'Unexpected origin.' }
if (@(git diff --cached --name-only).Count -ne 0) { throw 'Existing staged work. Review without altering it.' }

git status --short
git diff --check
if ($LASTEXITCODE -ne 0) { throw 'Whitespace check failed.' }
git diff --stat
$audioPaths = @(
  'README.md', 'DESIGN_BASELINE.md', 'DECISIONS.md', 'QA_REPORT.md',
  'docs/HANDOFF.md', 'docs/DOT_SOUNDMIX_HANDOFF.md',
  'src/audio/audio.ts', 'src/audio/mix.ts', 'src/main.ts', 'src/build.ts',
  'tests/audio-mix.test.ts',
  'docs/qa/soundmix-test-output.txt', 'docs/qa/soundmix-typecheck-output.txt',
  'docs/qa/soundmix-build-output.txt', 'docs/qa/soundmix-source-output.txt',
  'docs/qa/soundmix-artifact-output.txt', 'docs/qa/soundmix-git-output.txt',
  'build/Bon3D-R.html', 'build/checkpoints/soundmix-source-20261201.zip',
  'build/checkpoints/soundmix-SHA256SUMS.txt'
)
git add -- $audioPaths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed. Preserve files and stop Git operations.' }
$audioUnexpected = @(git diff --cached --name-only | Where-Object { $_ -notin $audioPaths })
if ($audioUnexpected.Count -gt 0) { throw 'Unexpected staged paths. Review without resetting.' }
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Staged whitespace check failed.' }
git diff --cached --stat
git commit -m 'Refine preview audio transitions and gain staging'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed. Preserve staged work.' }
$audioCommit = (git rev-parse HEAD).Trim()
if ((git rev-parse 'HEAD^').Trim() -ne $audioBase) { throw 'Unexpected parent. Do not push.' }
git push origin 'HEAD:refs/heads/codex/bon3d-soundmix-20261201'
if ($LASTEXITCODE -ne 0) { throw 'Push failed. Preserve the local commit.' }
$audioRemote = git ls-remote --exit-code origin 'refs/heads/codex/bon3d-soundmix-20261201'
if ($LASTEXITCODE -ne 0 -or -not $audioRemote) { throw 'Remote verification failed.' }
if (($audioRemote -split '\s+')[0] -ne $audioCommit) { throw 'Remote SHA does not match.' }
"Verified candidate branch: $audioCommit"
```

Report the resulting commit and remote SHA to the integration lead. A later checkpoint can record
that receipt without rewriting this session's evidence. Integration should retain the audio-only
`src/main.ts` changes and resolve the displayed build identity for the combined candidate. No
other worker branch was edited here. Browser/listening acceptance still requires owner-enabled
access; the earlier denial is not permission to use another browser or automation path.
