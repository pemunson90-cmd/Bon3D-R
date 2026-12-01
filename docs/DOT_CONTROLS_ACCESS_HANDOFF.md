# Dot: controls accessibility candidate

Workspace: `C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-access-20261201`.
Only authorized branch: `codex/bon3d-access-20261201`.
Exact base: `07f9a863bb56c8155aa5f7c257e669888c6e9634`.

Native staging failed because `.git/index.lock` could not be created: Permission denied. Nothing
was staged, committed or pushed; HEAD remains the exact base. The read-only Git boundary was not
bypassed. Current state is authoritative in `HANDOFF.md`. Source is integrated and
bounded local checks passed; browser/device acceptance is outstanding. The named artifact is
`build/Bon3D-R-controls-access-20261201.html`; its hash is in `qa/controls-access-artifact.txt`.
Original `build/Bon3D-R.html` is unchanged. No cloud, deployment or browser work is requested here.

Recovery copy: `build/checkpoints/controls-access-source-20261201.zip`, including all application
source, tests, local build scripts, pinned manifests and this lane's docs/evidence. No dependencies
or `.git` directory. Hashes: `build/checkpoints/controls-access-SHA256SUMS.txt`.

## Review and stage only this lane

Do not stage another worker's paths, use a blanket add, switch branches, merge main or force push.
The path list includes only this lane's source, tests, docs, evidence and named artifact. Preserve
all unrelated local changes. Read the diff before commit; no automatic application tests from hooks.

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-access-20261201'
$accessBranch = (git branch --show-current).Trim()
if ($accessBranch -ne 'codex/bon3d-access-20261201') { throw 'Wrong branch; stop.' }
$accessBase = '07f9a863bb56c8155aa5f7c257e669888c6e9634'
if ((git rev-parse HEAD).Trim() -ne $accessBase) { throw 'Candidate HEAD changed; review before staging.' }
git status --short
git diff --check
if ($LASTEXITCODE -ne 0) { throw 'Diff check failed; stop.' }
$accessPaths = @(Get-Content -LiteralPath docs/controls-access-staging.txt)
git add -- $accessPaths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed; preserve source and stop.' }
$accessUnexpected = @(git diff --cached --name-only | Where-Object { $_ -notin $accessPaths })
if ($accessUnexpected.Count) { throw 'Index contains unrelated work; stop without changing it.' }
git diff --cached --stat
git diff --cached -- src/input/input.ts src/ui/controls.ts src/ui/ui.ts src/ui/style.css
```

Commit and push only the reviewed candidate, then verify the remote:

```powershell
if ((git branch --show-current).Trim() -ne 'codex/bon3d-access-20261201') { throw 'Wrong branch; stop.' }
git commit -m 'Polish controls help, menu focus and remap feedback'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed; stop.' }
git push -u origin HEAD:refs/heads/codex/bon3d-access-20261201
if ($LASTEXITCODE -ne 0) { throw 'Push failed; preserve local commit.' }
$accessHead = (git rev-parse HEAD).Trim()
$accessRemote = git ls-remote origin refs/heads/codex/bon3d-access-20261201
if ($LASTEXITCODE -ne 0 -or -not $accessRemote -or ($accessRemote -split '\s+')[0] -ne $accessHead) {
  throw 'Remote SHA was not verified.'
}
$accessHead
```

Integration notes: default keyboard/pad/touch mappings and remap swap semantics are unchanged.
`src/input/input.ts` adds a menu context and capture-repeat handling. `src/ui/ui.ts` and `style.css`
are shared integration surfaces, so merge their menu/Controls edits by function and preserve other
lanes. `src/build.ts` describes this independent candidate, not the next aggregate preview number.
Do not replace the combined build identity with this lane's suffix during later integration.

No further test sweep is needed for these exact files unless source changes. Bounded commands used:
`npm run typecheck`, `npm test -- tests/input.test.ts tests/ui-controls.test.ts`, `npm run build`,
then `node scripts/single-file.mjs`. Packaging saved the candidate under its named file and restored
the original preview artifact byte-for-byte. Browser and device checks remain as listed in QA.
