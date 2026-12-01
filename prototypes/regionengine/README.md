# Region engine proving ground

Current version: **0.2.0 expanded**. Twelve regions, 508 chunks, 30 seals, twelve activities and
41 travel links. Current state and recovery are in `CONTINUATION.md`; current evidence is in
`QA_v02.md`. The v0.1 source and working build were preserved before this expansion in
`checkpoints/v01-before-scale-20261201/`.

An isolated Bon3D/R engine-overhaul candidate. It reuses the existing fixed-step simulation,
procedural geometry, shared terrain/collision data, save validation and Three WebGPURenderer
patterns. It does not import or alter the current game runtime. The regions are an engine
exercise inspired by PDD section 16, not canonical region designs or a replacement campaign.

Open `build/RegionEngine.html` directly in a browser for the self-contained offline candidate.
If local-file WebGPU is unavailable, append `?gl=1` or select forced WebGL2 in the engine bench.
No network assets, fonts or services are required. Browser rendering has not been observed by
this session because the existing approval gate was not bypassed.

Local commands from the repository root, using the existing installed dependency versions:

```powershell
node node_modules/vite/bin/vite.js --config prototypes/regionengine/vite.config.mjs
node node_modules/typescript/bin/tsc -p prototypes/regionengine/tsconfig.json
node prototypes/regionengine/scripts/build.mjs
```

The optional local server listens only at `http://127.0.0.1:5186`. No server is needed for the
single HTML artifact. The original package scripts and lockfile are unchanged.

Walk to the gold seals and colored arches. E, controller B or Travel enters a connected region.
WASD/arrows move, Space/A jumps, F/LB changes form, Shift/RT moves faster, mouse/touch drag or
right stick orbits, R/R3 recenters. Movement follows camera orientation. Touch movement and
actions support separate pointers. Escape or Pause freezes simulation. Find the seals and follow
the local activity marker in the requested form to open shortcuts. Activities persist each stage,
so leaving, unloading or reloading resumes the next unfinished stage. The guided survey walks
the same ordinary-input route used by the long-run measurement; manual movement takes over.

The engine bench switches WebGPU/automatic fallback or forced WebGL2 by saving and restarting
the page. It reports the actual initialized backend. Eager mode is a runnable baseline using
the same content, simulation and renderer adapter, allocating all 508 chunks at startup.
Streaming keeps at most 10: a 3 by 3 neighborhood plus one pending destination. It creates at
most two chunks each 60 Hz simulation tick. A destination commits only after its landing chunk
exists; saves taken during preparation keep the source location. Cancel or supersede invalidates
the pending request. Leaving the page disposes the session. Hidden tabs stop simulation time.

Press **F2** or **Engine viewport** for the live queue-pressure view. It shows each region's
resident and queued chunks, request priority and age, recent load history, lifecycle events,
and bounded CPU timing samples. Responsive service builds at most two chunks per tick;
Constrained service builds one every six ticks; Stalled service builds none. A pending arrival
that cannot be prepared within 600 ticks returns to its safe source. Restore Responsive service
to continue. Cancel and Fail next destination expose recovery cases without changing your save
format. Fault injection affects the next destination that actually needs construction; eager
mode already has every chunk. Export live report preserves observed browser diagnostics.

The wider graph includes the Scareground inspection circuit, frozen ridge transfer, De Nile
permit route, industrial relay, kitchen inventory and celestial observatory. The archive and
kitchen provide compact independent interiors. Same-region and distant arrivals share the same
safe commit mechanism as ordinary doors and rail links. This remains reversible candidate content.

Save data lives only at `bon3dr.regionengine.candidate.v3` with separate backup/quarantine keys.
Export before experimenting if you want multiple candidate runs. Import accepts candidate v1/v2/v3
or the original game's v1 JSON. Original game progress is retained in an opaque `legacy` record,
not translated into candidate rewards, and the original save key is never changed. Future save
versions are refused and preserved. Storage-denied browsers can use JSON export/import.

Scenery is decorative and the traversal surface is an analytic, triangulated heightfield. This
candidate does not port combat, quests, rail-riding simulation, streaming network files, audio
mixing or a whole ECS framework. Portal types express walk/interior/rail travel edges and share
the safe atomic transition mechanism. Sound cues are optional procedural tones, initially muted.

See `QA_v02.md` for measured results and unobserved device checks, `DECISIONS.md` for reversible
architecture choices, and `DOT_HANDOFF.md` for candidate-only Git recovery. The final build contains
the bundled Three.js MIT license, also preserved in `LICENSE.three.txt`. All scenery, character
geometry, UI and sound cues are generated by candidate code. No imported assets or paid tools.
