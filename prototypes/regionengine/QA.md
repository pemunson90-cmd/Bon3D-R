# Historical v0.1 candidate evidence and limits

This report records the prior six-region build. Current expanded evidence is in `QA_v02.md`.
The prior source, scripts and working artifact are preserved in the named v0.1 checkpoint.

The candidate is implemented and packaged offline. Scripted ordinary-control traversal reaches
all six regions and twelve seals. The current game remains unchanged. No browser session was
opened, no approval gate was retried, and no render, physical device, audio or owner acceptance
is claimed. No deployment occurred.

## Actual before and after

Both modes used the same generated content, Three scene construction code and 35,939 identical
input frames. The route ran three loops and 21 physical portal transitions. State hashes matched
after every tick, including player motion, pending travel, durable progression and prompts.

| Measured quantity | Eager baseline | Bounded streaming |
|---|---:|---:|
| Peak resident chunks | 134 | 10 |
| Peak active chunks at completed ticks | 25 | 9 |
| Peak CPU geometry attribute bytes | 1,535,768 | 138,424 |
| Peak geometry objects | 651 | 59 |
| Peak material objects | 522 | 49 |
| Peak mesh objects | 3,517 | 412 |
| Total chunks constructed during the route | 134 | 996 |
| Maximum chunks built per tick, excluding startup | 0 | 2 |
| Movement steps blocked by absent ground | 0 | 0 |
| Owned resources remaining after shutdown | 0 | 0 |

The measured geometry-buffer reduction is 90.99%. Terrain payload bytes are already included in
geometry bytes and must not be added again. These are real owned CPU ArrayBuffers, not browser
heap, process memory, GPU memory or FPS. Eager mode was constructed by this candidate; no claim
is made about a before/after improvement to the untouched game runtime. Recorded wall times are
instrumented single-run observations, not speed acceptance or deterministic results. Streaming
does more lifetime construction, an explicit tradeoff rather than an unqualified performance win.

## Bounded checks actually performed

- Strict candidate TypeScript check and Vite production/single-file packaging passed using local
  Node 24.14.1, Three 0.187.0, TypeScript 7.0.2 and Vite 8.4.0. No dependency download was needed.
- Region verification matched 2,756 shared vertices exactly and 77,184 rendered-triangle height
  samples within 2.02e-7 m. All 134 repeat chunk hashes matched; every portal/pickup belongs to
  exactly one chunk; the graph is mutually reachable and protected approaches clear scenery.
- Nine save cases passed: candidate v1/v2 migration, full original-game payload preservation,
  backup/corruption handling, future versions, invalid values/bounds, full quarantine and denied
  storage/partial quota failure. Original game storage was not changed.
- Six lifecycle probes passed: prepared cancellation/source save, superseded destination,
  pause/dispose while pending, construction failure retry, activation failure cleanup/retry,
  and partial renderer construction rollback. Both allocation modes resumed identical save data.
- A scoped source Coherence Pass found five shell defects, all corrected: controller resume,
  failed-save restart, misleading pause message, failed import recovery and unknown IDs falsely
  completing the survey. This is source verification, not physical interaction evidence.
- Final source inspection aligned the authored hero's local forward direction with simulation
  yaw. This view-only correction does not affect the measured chunk allocator or simulation.
- Final packaging verification parses JavaScript without executing it, compares inline JS/CSS
  with the dist bytes, rejects external imports/assets, checks DOM IDs, and verifies artifact hash.

Evidence is in `evidence/engine.json`, `regions.json`, `save.json`, `coherence-review.md`,
`artifact-check.json`, and build/typecheck logs. `build/artifact.json` binds the HTML to its source
file hashes. No original game test suite or automatic hook was run.

## Historical failure retained

`checkpoints/RegionEngine-m1.html` was an early packaging milestone. Its script does not parse
because the first inliner expanded JavaScript dollar replacement tokens. It is unusable and
superseded, retained unchanged for provenance. Use `build/RegionEngine.html`. The M1 source archive
was taken after the packer correction and therefore is not an exact source reconstruction of
that failed HTML. The final source archive and artifact manifest are the delivery recovery pair.

## Continuation when browser access is approved

Open the final artifact offline, or serve this subtree with its supplied Vite config. Exercise
the six-region loop in automatic WebGPU mode and again with `?gl=1`. Record actual backend, GPU
memory behavior, frame timings, camera occlusion and scene transitions. Confirm that source
resources disappear after travel, seals stay collected on revisits/reloads, Cancel retains the
source, and visibility changes freeze time. Use real multitouch, Xbox Start pause/resume, sound
cues and Fold7 landscape/portrait. Verify context/device loss recovery and denied-storage export
manually. These observations are still outstanding; source/simulation cannot replace them.

## Reproduce only when needed

```powershell
node --experimental-strip-types prototypes/regionengine/scripts/verify-regions.ts
node --experimental-strip-types prototypes/regionengine/scripts/verify-save.ts
node --experimental-transform-types prototypes/regionengine/scripts/measure-engine.ts
node node_modules/typescript/bin/tsc -p prototypes/regionengine/tsconfig.json
node prototypes/regionengine/scripts/build.mjs
node --experimental-vm-modules prototypes/regionengine/scripts/verify-artifact.mjs
```

These explicit scripts are not registered as hooks or automatic test suites. Repeat only the
check affected by a change or a new unresolved delivery question.
