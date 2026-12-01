# Dot Git handoff, 2026-12-01

The owner authorized committing and pushing this implementation branch. Codex could not write
`.git/FETCH_HEAD` or `.git/index.lock` (Permission denied). Nothing was staged, committed or pushed.
Perform these approved Git operations in the same checkout with the ordinary local Git context;
do not change permissions, relocate Git metadata or create another worktree to bypass Codex's sandbox.

Prepared HEAD: `28221a29f24beb0fadc31a29c8286bee94a17c3d`.
Only authorized destination: `refs/heads/codex/bon3d-expanded-world-20261201` on origin.
No main/gh-pages merge, force push, reset, clean, deletion or deployment is authorized here.

## Review and stage

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-world-20261201'
$implementationBranch = 'codex/bon3d-expanded-world-20261201'
if ((git branch --show-current).Trim() -ne $implementationBranch) { throw 'Wrong branch. Stop without switching.' }
if ((git rev-parse HEAD).Trim() -ne '28221a29f24beb0fadc31a29c8286bee94a17c3d') { throw 'HEAD changed. Review before staging.' }
git status --short
git diff --check
git diff --stat
$previewPaths = @(
  'README.md', 'DESIGN_BASELINE.md', 'DECISIONS.md', 'QA_REPORT.md',
  'package.json', 'package-lock.json',
  'docs/HANDOFF.md', 'docs/CONTINUITY.md', 'docs/LOCAL_AGENT_OPERATIONS.md', 'docs/DOT_GIT_HANDOFF.md',
  'docs/qa/v02b-test-output.txt', 'docs/qa/v02b-checkpoint-output.txt',
  'docs/qa/v02b-final-test-output.txt', 'docs/qa/v02b-typecheck-output.txt', 'docs/qa/v02b-build-output.txt',
  'src/build.ts', 'src/data/defs.ts', 'src/data/legacy-jank.ts',
  'src/input/input.ts', 'src/input/touch-layout.ts', 'src/main.ts',
  'src/render/activities.ts', 'src/render/architecture.ts', 'src/render/bake.ts',
  'src/render/camera.ts', 'src/render/camera-obstacles.ts', 'src/render/characters.ts',
  'src/render/props.ts', 'src/render/world.ts',
  'src/sim/combat.ts', 'src/sim/commons.ts', 'src/sim/expansion-types.ts',
  'src/sim/game.ts', 'src/sim/interiors.ts', 'src/sim/level.ts', 'src/sim/player.ts',
  'src/ui/settings.ts', 'src/ui/style.css', 'src/ui/ui.ts',
  'tests/camera.test.ts', 'tests/checkpoints.test.ts', 'tests/combat.test.ts',
  'tests/commons.test.ts', 'tests/expansion-state.test.ts', 'tests/input.test.ts',
  'tests/interiors.test.ts', 'tests/legacy-jank.test.ts', 'tests/movement.test.ts', 'tests/route.test.ts',
  'build/Bon3D-R.html', 'build/Bon3D-R-v0.2A.html',
  'build/checkpoints/v0.2A-source-20261201.zip', 'build/checkpoints/v0.2B-source-20261201.zip',
  'build/checkpoints/SHA256SUMS.txt'
)
git add -- $previewPaths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed. Keep all files and stop Git operations.' }
git diff --cached --check
git diff --cached --stat
```

Review the staged diff, including new files. All paths above belong to this delivery; fresh tapes,
`dist/` and recovered `node_modules/` are intentionally ignored. The A source snapshot preserves the
earlier milestone; shared source changes are integrated in B, so one coherent preview commit avoids
manufacturing a historical A commit from the final tree. Tests already passed on this source. Docs
only edits do not require another game build or test run.

## Commit, push and verify

```powershell
git commit -m 'Implement v0.2A refinements and v0.2B Dead End preview'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed. Preserve the index and working files.' }
git push origin HEAD:refs/heads/codex/bon3d-expanded-world-20261201
if ($LASTEXITCODE -ne 0) { throw 'Push failed. Keep the local commit; do not force.' }
$previewHead = (git rev-parse HEAD).Trim()
$previewRemote = git ls-remote origin refs/heads/codex/bon3d-expanded-world-20261201
if ($LASTEXITCODE -ne 0 -or -not $previewRemote -or ($previewRemote -split '\s+')[0] -ne $previewHead) {
  throw 'Remote SHA is not verified. Report it as unverified.'
}
git status --short
```

After success, replace the active Git blocker in `docs/HANDOFF.md` with the observed commit and remote
SHA, preserving this historical blocker record. Commit/push that documentation update on the same
branch if needed. Do not claim the working tree is clean or the remote matches without checking.
Browser acceptance remains pending independently of Git success; see `QA_REPORT.md`.
