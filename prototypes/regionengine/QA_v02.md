# Expanded candidate evidence

Build `regionengine 0.2.0 expanded / 2026-12-01`. Final HTML is 899292 bytes, SHA256
`294f11e2b65395059bd5a0f49b46064e33a82773067e09125c89b1939861a8df`.
Source digest: `67eeccef1d042d478d575126f353f73b1e9307882385e7353092c9224ccd29b4`.
The prior working v0.1 source/build was preserved before editing. M2 and final M3 checkpoints
record subsequent integrated milestones. This expansion is confined to the candidate subtree.

## Created and integrated

The graph now contains 12 regions, 508 chunks, 30 seals and 41 directed travel edges. Twelve
optional activities use 36 form-dependent stages and open 12 shortcuts. Cases include compact
archive/kitchen interiors, distant cross-region arrivals, a same-region Heights lift, and multiple
routes through the expanded atlas. Original IDs, save schema v3 and the isolated storage key remain.
New landmarks are original procedural wheel, ice spire, pyramid, chimneys, stockpot and orbit rings.
Activity targets have world/map markers, requested form and persistent stage/reward feedback.

F2 opens a live queue-pressure viewport with every region's cells, resident/queued/player state,
landing priority, job age, bounded history, lifecycle journal and CPU timing summaries. Service can
be responsive, constrained or stalled; destination failures can be injected and cancelled. A
600-tick preparation timeout retains the safe source. The guided survey uses ordinary inputs,
saves progress normally and yields to manual movement. Live JSON export records actual backend
and timings only when someone runs the app. No fabricated render observation is included here.

## Representative long run

The shared guide ran six complete cycles with boundary excursions: **233468 input frames,
64.8522 simulated minutes and 114 transitions**. It reached all 12 regions, 30 seals and 12
activity rewards. Eager and streamed policies ran separately in fresh Node processes. The input
sequence hashes, complete serialized tick-state sequence hashes, all 900-frame state windows and
final snapshots matched. This compares the same expanded candidate content under two allocation
policies. It does not benchmark the current game runtime.

| Actual quantity | Eager | Streamed |
|---|---:|---:|
| Peak resident chunks | 508 | 10 |
| Peak owned CPU geometry buffers, bytes | 5915968 | 145576 |
| Total chunks constructed | 508 | 6681 |
| Step CPU p50, ms | 0.0047 | 0.0045 |
| Step CPU p95, ms | 0.0082 | 0.0095 |
| Step CPU p99, ms | 0.0285 | 1.1236 |
| Step CPU maximum, ms | 131.9351 | 156.4710 |
| Instrumented startup, ms | 2176.8839 | 23.8493 |
| GC-sampled heap before shutdown, bytes | 51875608 | 16299536 |
| GC-sampled heap after worker scope exits, bytes | 15124440 | 15194608 |
| Process ArrayBuffer total after scope exits and GC, bytes | 30455 | 30455 |
| Owned geometry/material/mesh/chunk counts after disposal | 0 | 0 |

Owned geometry-buffer peak fell **97.54%**. These are actual ArrayBuffers, not GPU memory.
Process memory includes Node, Three, instrumentation and report objects. A fixed 4.8 MB timing
buffer is allocated before each process's baseline sample. Both policies return to the same
post-scope ArrayBuffer total, after the timing buffer and engine references are released. Heap
does not return exactly to startup because the report and harness remain alive. This supports
bounded Node-side ownership, not a claim about browser/GPU garbage collection.

Latency numbers are observational single-run CPU wall times. Simulation and scene construction
are measured; browser rendering is not. Explicit hashing, driver work and periodic GC occur
outside the measured step, but spontaneous GC and host scheduling can occur inside. The large
maxima and their variation between runs prohibit a stable FPS or smoothness claim. Streaming
has a materially higher p99 and builds far more chunks over time. Its memory reduction does not
remove that construction cost. Service controls expose the tradeoff for later device observation.

The long-run script ran **twice**. The first successful report is retained as
`evidence/longrun-initial-v02.json`. Its post-disposal sample still included the worker's own
references, so a second run added GC sampling after the worker function returned. No allocator
change was required. `evidence/longrun-v02.json` is the final comparison, with full distributions,
per-window memory observations and explicit limitations.

## Exact bounded verification performed

| Check | Actual outcome |
|---|---|
| Expanded region/geometry script, one run | 508 deterministic repeat hashes; 11232 seam vertices exact; 292608 terrain samples within 2.292e-7 m; 5076 scenery props clear protected approaches; portal/task ownership and graph constraints passed |
| Save script, one run | 11 cases passed, including original fixtures, prior v3 compatibility, new region bounds and persistent task flags |
| Queue-pressure script, one run | 9 cases passed: constrained landing priority/source save, stall timeout/retry, 100 supersessions, absent-ground guard/recovery, pause/dispose, injected failure/retry, locked and unlocked same-region lift via ordinary movement, cancellation and invalid requests/profiles |
| Long-run script, two runs | Both passed; second resolves post-scope memory retention; exact matching route and progression retained |
| Candidate strict typecheck | Final pass recorded; an intermediate HTMLElement.hidden union error was corrected before packaging |
| Production/offline build | Expanded M2 and final builds passed; final artifact/source hashes recorded in build/artifact.json |
| Final packaging script, one expanded run | Inline JS parses and matches the bundle, CSS matches, no external imports/assets, DOM IDs resolve, final SHA matches |

Evidence files: `regions-v02.json`, `save-v02.json`, `pressure-v02.json`, `longrun-v02.json`,
`artifact-check-v02.json`, `typecheck-v02.txt`, `build-v02-m2.txt` and `build-v02.txt` in `evidence/`.
Old evidence remains unchanged. The superseded six-region measurement script was moved verbatim
to `scripts/archive/measure-engine-v01.ts`; its runnable original is in the v0.1 source checkpoint.
No automatic hook or current-game test suite was run. No new service or paid API was used.

## Coherence and unobserved boundaries

Simulation stages, required form, world marker, map marker, HUD and saved flags refer to the same
task target. Loaded geometry is the simulation heightfield; ordinary movement cannot enter an
unloaded chunk. Transition saves retain the source until commit. Queue diagnostics are transient,
bounded and excluded from saves. Marker colors agree with the form prompt. Save/import/restart,
controller pause, manual guide takeover and listener/resource shutdown paths were inspected.
Cached queue reconciliation and reused camera scratch arrays avoid repeated bookkeeping work.

These checks establish packaged source and ordinary-input simulation playability. No browser was
opened and no denied gate was bypassed. WebGPU and forced WebGL2 code paths compile in the same
offline output, but neither backend was rendered in this session. Real touch/controller response,
camera appearance, audio, GPU allocation/disposal, Fold7 performance and owner acceptance remain
unverified. No public deployment or main integration occurred.

When approved, open the final HTML, run the guide with the viewport visible in both backend
modes, interrupt it with manual input, exercise constrained/stalled/cancel/failure cases, then
export a live report. Observe task stages and distant/lift arrivals, save and revisit. Record
real device/frame observations separately. The offline file supports WebGL2 with `?gl=1` when
WebGPU is unavailable; it requires no CDN, external asset or network fetch.

## Explicit reproduction commands

Run only the check needed for a new change or unresolved question:

```powershell
node --experimental-strip-types prototypes/regionengine/scripts/verify-regions.ts
node --experimental-strip-types prototypes/regionengine/scripts/verify-save.ts
node --experimental-transform-types prototypes/regionengine/scripts/verify-pressure.ts
node --experimental-transform-types --expose-gc prototypes/regionengine/scripts/measure-longrun.ts
node node_modules/typescript/bin/tsc -p prototypes/regionengine/tsconfig.json
node prototypes/regionengine/scripts/build.mjs
node --experimental-vm-modules prototypes/regionengine/scripts/verify-artifact.mjs --expanded
```
