# Rail/cart candidate checkpoint, 2026-12-01

- Branch: `codex/bon3d-railpolish-20261201`.
- Exact base and current HEAD: `07f9a863bb56c8155aa5f7c257e669888c6e9634`.
- Assigned scope: cart/body placement on boarding, riding, parking and dismounting. All source work
  is local to this checkout. No other worker branch or checkout was modified.
- Created and integrated: shared cart/rider transforms, supported dismounts, cleared boarding
  motion and parking history, stable rider pose, and collision for the parked tub and wheels.
- Artifact built: `v0.2B preview 1 + rail polish | 2026-12-01`, package still `0.2.0-preview.1`.
  This is an independent candidate over preview 1, not a new integration release.
- Playable evidence: original critical and 100% routes complete in deterministic simulation.
  Rendered observation, owner acceptance, real-time feel and deployment are not established.
- Git blocker: the normal named-path `git add` failed with exit 128 because `.git/index.lock`
  could not be created: Permission denied. Nothing is staged, committed or pushed. HEAD is still
  the exact requested base. No permission changes, metadata relocation or alternate checkout
  was attempted. Do not use the historical expanded-world branch's staging list for this candidate.
- Next executable action: Dot reviews and stages the exact paths below in the ordinary authorized
  local Git context, commits this candidate branch, pushes only that branch and verifies its SHA.
- Remaining: that Git delivery, then owner-authorized rendered acceptance by Dot/the lead.
  No work continues asynchronously after this turn.

## Verified defects and fixes

| Boundary | Exact preview evidence | Candidate behavior |
|---|---|---|
| Board | Simulated body remains 2.8 m from the cart on the boarding frame, although the view seats it immediately | Both anchors move to the same pitched cart position and previous positions snap with them |
| Board after movement | Jump buffer, coyote time, air time, active thrust and landing squash survive boarding | On-foot carry is cleared, while body form, health, capabilities and progression remain |
| Ride | Rider mesh sweeps below the tub floor at local Y 0.48: sampled minima 0.451861 torso and 0.454492 upright | Stable riding pose and form-specific anchor heights leave 0.031861 m torso and 0.035 m upright floor clearance; sampled meshes also fit between the tub walls |
| Parking | Previous position/hop survive arrival, including arrival while airborne | Parking snaps position, hop, yaw and pitch history together; the rendered cart no longer reuses a riding hop after stopping |
| Dismount | Fixed offset leaves torso 0.3 m and upright 0.4 m above the station floor | Arrival, derail recovery and quick travel place the current body's feet on the existing support surface |
| Parked cart | Both forms walk through the cart at Belfry | Existing tub dimensions supply floor/wall/rim collision; tight wheel and axle bounds stop low torsos. The tub remains open above |
| Checkpoint recovery during a ride | Newly added parked solids would otherwise retain the old station while the visible cart stayed on the line | A mid-ride respawn parks both at the departure station and clears interpolation |

The before logs are measurements of the base source with directly seeded state, not human play:
[state failures](qa/railpolish-before.txt), [mesh failures](qa/railpolish-before-mesh.txt).
The mesh sweep was extended after the first run because the first boarding frame alone did not
capture the later penetration. No GPU, browser, canvas or image was created for these measurements.

## Scoped Coherence Pass

- Intent/state: board, ride, hop, arrive, quick travel, derail and checkpoint recovery use consistent
  placement. The parked colliders are disabled while locked or riding and reappear with the cart.
- Geometry/animation: cart tub dimensions and original colors are retained. The same local tub
  boxes drive its mesh and collision. Wheel collision uses tight box bounds, not curved wheel
  contact. The body and cart share pitched transforms with yaw/pitch interpolation between steps.
- Input: board/menu choices, hop, fork direction and all keyboard/touch/controller mappings remain
  unchanged. No mounted form change, new input action or additional progression requirement.
- Camera: camera source and default model are unchanged. Corrected player state supplies the
  proper boarding/dismount subject. Parked solids have `noCam` and do not change the default orbit
  obstruction set; existing scripted-shot rules may include solid props.
- HUD/audio: board, fork, hop, damage, arrival, toast and checkpoint events remain in their existing
  paths. Clearing a stale thrust prevents an on-foot thrust effect persisting during a ride.
- Saves/replay: no schema, reward or checkpoint ID changes. Existing save/reload campaign runs pass.
  Both fresh original route tapes are packaged for later renderer replay.
- Route preservation: `src/sim/rail.ts`, `src/sim/level.ts`, camera, input, save, package and lockfile
  are byte-identical to the requested base under Git comparison. Track build geometry in world.ts
  is unchanged. Pickup comparisons deliberately retain the original cart-centred envelope so a
  corrected rider height/pitch does not change collectible reach. Speeds, forks and barriers remain.
- Continuity: no dialogue, lore, places or quests were added, so CONTINUITY has no new entry.

## Bounded verification

- [Typecheck](qa/railpolish-typecheck.txt): passed with locally pinned dependencies.
- [Integrated placement and route run](qa/railpolish-integration.txt): 39 passed, comprising
  16 focused placement cases plus the existing critical-path and 100% routes. The full collection
  route reaches 40/40 fragments, 3/3 Funny Bones, 2/2 memorabilia, 5 health and zero deaths.
- [Existing rail cases](qa/railpolish-existing-rail.txt): 5 passed, covering locked/default fork,
  return trip, quick travel, derail and input priority. Unrelated cases were skipped.
- [Pause/results regression](qa/railpolish-pause.txt): the existing ride-resume case passes.
- [Production build](qa/railpolish-build.txt): passed, 47 modules. This was one build at the
  integration boundary, not a blanket test run. No hooks, Actions or paid services were used.
- Final review: `git diff --check` passes; the named archives were inspected against the current
  source and replay files. Sample hooks only, no configured `core.hooksPath`; no new automatic
  tests or notification mechanisms. The existing runtime stop notification remains responsible
  for any owner alert; delivery is not claimed.
- Pure pose sweep covers both branch choices in both directions, pitch up to 0.359516 radians and
  hop height 1.172222 m. Independent Three transform vs simulation anchor error stays below
  `7.2e-15` m. Interpolated body/cart transforms agree at alpha 0, 0.5 and 1.
- Parked body triangle checks against all tub boxes find zero intersections at the measured
  stopped Belfry approach for both forms. These are sampled geometric facts, not a visual claim.
- Dependencies were copied into this checkout from the existing local pinned directory, after
  matching both lockfile hashes:
  `199D9A0034B7D525112BD72265379782519EE3C69266742FD379F2495A4279C0`.
  Node 24.14.1 / npm 11.11.0. No install or network dependency fetch.

## Local artifacts

The original tracked `build/Bon3D-R.html` is untouched.

| Artifact | SHA256 |
|---|---|
| `build/Bon3D-R-railpolish-20261201.html` (1,194,621 bytes) | `C16E993DD36FA1208B14AD724CA7035820803FC0213FC46286EE1809ABE7018D` |
| `build/Bon3D-R-railpolish-source-20261201.zip` (full local source/config/tests/scripts) | `6A001A1693A2D3387321FC13696066EFDB2C23225324AD907E08946658B802FB` |
| `build/Bon3D-R-railpolish-replays-20261201.zip` (`route.json`, `hundred.json`) | `91499DA474D1154C61E23F842DC0D3BFF344C1A6CE96842B64B87D5185223105` |

Rebuild with `npm run build`, then `node scripts/rail-candidate.mjs`.
The packer checks the candidate identity and inlines local JavaScript/CSS into the named HTML.
To serve later: `npm run dev -- --port 5178 --strictPort`, then
`http://127.0.0.1:5178/build/Bon3D-R-railpolish-20261201.html`.
No server was started and no browser origin was requested in this lane. The earlier browser
denial remains in force. Direct file loading is not verified.

## Rendered acceptance still needed

After browser access is explicitly restored, use the named candidate and replay the saved tapes.
Check both forms at both stations: board while moving, arrive while hopping, immediately board
again, quick travel, and recover from a scenic derail or pause-menu checkpoint return. Inspect
feet/pelvis/sword against the floor and rim, cart hops on slopes, turn direction, interpolation at
60/120 Hz, and collision around the parked tub. Check both render backends, real touch/controller,
sound and frame rate. Existing branch-turnout seams remain outside this geometry-preserving lane;
boarding and dismounting still use instant transfers, whose presentation needs human acceptance.

## Exact Dot staging and push scope

Use this checkout and branch only. Stop on unexpected staged work or changed HEAD; do not switch
branches, relocate Git metadata, change permissions or use a sibling checkout to bypass a denial.
The documentation pointers below supplement the historical integration files rather than replacing
the other lane's work.

```powershell
Set-Location -LiteralPath 'C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-railpolish-20261201'
$railBranch = 'codex/bon3d-railpolish-20261201'
if ((git branch --show-current).Trim() -ne $railBranch) { throw 'Wrong branch. Stop.' }
if ((git rev-parse HEAD).Trim() -ne '07f9a863bb56c8155aa5f7c257e669888c6e9634') { throw 'HEAD changed. Review first.' }
if (git diff --cached --name-only) { throw 'Unexpected staged work. Review first.' }
git status --short
git diff --check
$railPaths = @(
  'src/sim/cart.ts', 'src/sim/game.ts', 'src/render/characters.ts', 'src/render/world.ts',
  'src/build.ts', 'tests/rail-placement.test.ts', 'scripts/rail-candidate.mjs',
  'docs/HANDOFF.md', 'docs/RAIL_POLISH_HANDOFF.md', 'DECISIONS.md', 'DESIGN_BASELINE.md', 'QA_REPORT.md',
  'docs/qa/railpolish-before.txt', 'docs/qa/railpolish-before-mesh.txt',
  'docs/qa/railpolish-placement.txt', 'docs/qa/railpolish-existing-rail.txt',
  'docs/qa/railpolish-integration.txt', 'docs/qa/railpolish-pause.txt',
  'docs/qa/railpolish-typecheck.txt', 'docs/qa/railpolish-build.txt', 'docs/qa/railpolish-artifact.txt',
  'build/Bon3D-R-railpolish-20261201.html', 'build/Bon3D-R-railpolish-source-20261201.zip',
  'build/Bon3D-R-railpolish-replays-20261201.zip'
)
git add -- $railPaths
if ($LASTEXITCODE -ne 0) { throw 'Staging failed. Preserve source and stop.' }
git diff --cached --stat
git diff --cached --check
git commit -m 'Polish cart boarding placement and station re-entry'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed. Stop.' }
git push origin "HEAD:refs/heads/$railBranch"
if ($LASTEXITCODE -ne 0) { throw 'Push failed. Preserve the local commit.' }
$railHead = (git rev-parse HEAD).Trim()
$railRemote = git ls-remote origin "refs/heads/$railBranch"
if ($LASTEXITCODE -ne 0 -or -not $railRemote -or ($railRemote -split '\s+')[0] -ne $railHead) {
  throw 'Remote SHA is not verified.'
}
```

No main merge, deployment, force push or deletion is authorized. For integration, the lead should
apply this lane's source changes and reconcile its small build identity/documentation pointers
with the final combined candidate. No other independent lane is included here.
