# v0.2B performance candidate

2026-12-01. Owner: Pat. Independent native local lane for the integration owner.

## Active checkpoint

- Branch: `codex/bon3d-performance-20261201`; starting commit: `28221a2`.
- Source ancestry check: starting source is identical to accepted baseline `d8f894b`; preceding
  changes on this branch are documentation only.
- Scope: static geometry storage and particle record allocation. No topology, audio, controls,
  renderer settings, feature-branch changes or deployment.
- Implemented: grid vertices shared within each surface, keeping original triangle and bake order;
  particle records recycled with stable expiry compaction and oldest-first overflow.
- Evidence: two focused CPU checks pass. Ordered position, normal, UV and baked colour data match
  the baseline hash exactly; particle instance matrices/colours match over 360 simulated frames.
- Measured subset: all authored colliders, skirts and wall dressing, 84 meshes, 47,446 triangles.
  Stored vertex data plus indices: 6,262,872 to 2,862,680 bytes. Unique stored vertices:
  142,338 to 58,591. Particle records: 2,267 to 447 for the same 2,267 spawns.
- Typecheck and `npm run single` pass. Standalone candidate: `build/Bon3D-R.html`, 1,158,778 bytes.
  SHA-256: `d1d27376cd58e5528d3d0ce0ac975af90139c9303b53fc31b226f7dd3118fed9`.
  Its one inline JavaScript module passes Node syntax checking and has no external built-asset
  references. The final two focused checks and whitespace check also pass.
- Browser limit: Computer Use returned `Computer Use was not approved to use Google Chrome`.
  Stopped without trying another browser interface. No browser profile or preview server was
  launched, and no game save was accessed. Neither backend was live-verified in this lane.
- Git limit: staging returned `Unable to create .git/index.lock: Permission denied`. No commit,
  push or remote verification was possible. HEAD remains `28221a2`; changed files are the candidate.
- State: implemented and locally built; CPU data equivalence observed; human play, renderer
  acceptance, integration and deployment have not occurred.
- Next executable action: Dot stages and commits the named candidate files below from this exact
  checkout, then pushes only this candidate branch and verifies the remote SHA. The integration
  owner performs permitted browser checks before accepting it.
- Recovery copy: `tapes/performance-candidate-20261201.zip` contains all 14 candidate files with
  their relative paths. Its adjacent JSON manifest records source/build SHA-256 values.

## Reproduction and limits

Dependencies copied into this checkout from the locally installed
`Bon3D-R-astra-world-20261201/node_modules`; package-lock SHA-256 matches exactly:
`815dfa846f0082cfb8365e58bc5d14f5e4fa35269056cc565b24819dfeb5c141`.
Source checkout and dependency versions were not modified. Node 24.14.1, npm 11.11.0.

Run `node node_modules/vitest/vitest.mjs run tests/performance.test.ts` for the focused comparison.
Baseline capture was made before either production edit, from `28221a2`, with
`BON3DR_PERF_CAPTURE=docs/qa/performance-baseline-20261201.json`.
The texture factory is stubbed for the particle CPU check; no canvas pixels or GPU rendering are
verified by that test. Reports live in `docs/qa/performance-*-20261201.json`. Tests normally only read
the baseline. Set `BON3DR_PERF_REPORT` to a new named JSON path to save another measurement.
Raw timings include test instrumentation and are single samples on a shared PC. In these samples,
geometry measured 780.0 ms before and 923.6 ms after, particles 54.9 ms before and 89.8 ms after.
Those samples do not establish a runtime speedup. The delivery claims only the deterministic
54.3% storage reduction and 80.3% particle-record allocation reduction in the measured workload.

Only tessellated grid nodes within one face are shared. UV seams, hard normals, separate faces,
props, materials, chunk boundaries and triangle order remain separate. Indexing is consumed by the
existing Three.js renderer on either backend. Lazy particle pools grow to each layer's high-water
mark, bounded by its existing instance capacity; spawn descriptor objects are still allocated.
The current game constructs one WorldView per page. A general interior scene-disposal framework
belongs to the integration lane and is not introduced here.

## Scoped Coherence Pass

- Owner intent: prepare for larger sculpted surfaces and more effects without a visual downgrade.
- Simulation, level geometry, controls, camera, audio, HUD, settings and saves: their source is
  unchanged. Render geometry preserves triangle order, coordinates, UVs, normals and baked colours.
- Animation and feedback: identical active particle instance counts, matrices and colours across
  mixed bursts, expiry, draining, refilling and capacity overflow. Transparency keeps spawn order.
- Both WebGPU and WebGL2 use the same indexed geometry and instance buffers; renderer bootstrap,
  shaders, render-scale and retro settings are unchanged. No backend is claimed to have been seen.
- Continuity: no story, dialogue or lore changed, so `docs/CONTINUITY.md` remains untouched.

## Dot recovery

Do not switch checkouts or integrate elsewhere as part of this lane. Review the changed files in
`C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-performance-20261201`.
The standalone is a candidate artifact, not a published game build.

```powershell
git status --short --branch
git add src/render/batch.ts src/render/effects.ts tests/performance.test.ts scripts/performance-io.mjs scripts/performance-io.d.mts build/Bon3D-R.html docs/HANDOFF.md docs/PERFORMANCE_LANE.md docs/qa/performance-baseline-20261201.json docs/qa/performance-candidate-20261201.json README.md DESIGN_BASELINE.md DECISIONS.md QA_REPORT.md
git commit -m "perf: reuse terrain vertices and particle records"
git push -u origin HEAD:refs/heads/codex/bon3d-performance-20261201
git rev-parse HEAD
git ls-remote --exit-code origin refs/heads/codex/bon3d-performance-20261201
```

The two SHAs must match. There is no authorization here to merge main, publish gh-pages or deploy.
When browser permission is available, check a free loopback port before using this candidate's
standalone with `npm run dev -- --host 127.0.0.1 --port 5197 --strictPort` and
`http://127.0.0.1:5197/build/Bon3D-R.html` in a disposable profile. Repeat with `?gl=1`, compare
appearance in the arena and town and particle bursts, then render-scale and retro settings. Do not
use the regular profile or save. No preview process is currently being left running by this lane.
