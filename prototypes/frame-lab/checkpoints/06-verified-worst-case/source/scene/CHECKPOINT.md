# Scene adapter checkpoint

Milestone 1, 2026-12-01: read AGENTS, PDD amendment, authored level and renderer source. Read-only extraction created `representative.json` with 239 visible exterior surfaces, 154 props, 48 collectibles, 15 checkpoint landmarks and 3,132 pre-existing terrain faces. Eight source SHA256 receipts are embedded. No game runtime, save, input, geometry packing or streaming code changed.

Milestone 2: `stress-scene.mjs` supplies an async Three WebGPURenderer scene with explicit WebGPU / WebGL2 fallback backend reporting, local labels, five authored camera views, deterministic decorative stress and bounded resolution policy hooks. `render({time,alpha,stress,view})` interpolates time by alpha / 60. It consumes a frozen data snapshot only. GPU duration is explicitly unavailable. Root owns UI, scheduler, build and verification.

Evidence: extractor ran successfully with the existing local rolldown dependency and wrote only inside this folder. No browser calls were made. Rendering, fallback behavior, GPU output and real handheld pacing have not been observed. Next action: root bundle this module with local three, verify its integration synthetically, then record unobserved browser/device acceptance.

Milestone 3: scene resolution now delegates to the shared `backingSize` policy, accepts `maxDpr` and `pixelBudget`, and reports actual dimensions from `getDrawingBufferSize`. Initialization failure disposes the renderer; scene disposal awaits renderer cleanup. Local Three source confirms `info.render.drawCalls`, `info.render.triangles`, `info.memory.geometries`, and `info.memory.total` are the correct counters. Scene code is frozen for root integration.

Milestone 4, owner-authorized expansion: all 239 source surfaces and source snapshot remain. Added region palettes, local gradient skies, focal lighting and region depth fog; distinct copper bell, spire rings, workshop coils, roof trims, chimney and belfry accents; mint landmark rings; two decorative stress families sharing the original 12,000-instance ceiling. Existing quality pixel budgets remain authoritative. These are lab visualization choices, not adopted production art.

Milestone 5: `render` accepts optional `response: {sequence, value}`. A camera-space LAB INPUT RESPONSE beacon changes position, color, sequence label and pulse at the submitted scene render. Values clamp to [-1, 1]; equal sequence IDs retain the previous latch. Stats add `responsiveSequence`, `responseValue`, `responseStage`, decorative family counts and lighting profile. Submission acknowledgement is not GPU presentation or input-to-photon timing. No controller, player, progression, save, or touch system was added. Visual output is still unobserved because browser permission remains denied.

Root integration correction: sequence 0 now displays Awaiting pulse and emits no pulse ring.
Shards reserve 9,000 instance slots and motes 3,000, keeping allocated slots as well as active
draws within the original 12,000 ceiling. No performance gain is inferred from that capacity.
`node prototypes/frame-lab/verification/live-input.mjs` passed two Node state/latch groups,
including duplicate sequence retention, reset to 0 and pause/hide behavior. Artifact bundling
parses the scene code. Actual materials, label placement and GPU resources remain unobserved.
