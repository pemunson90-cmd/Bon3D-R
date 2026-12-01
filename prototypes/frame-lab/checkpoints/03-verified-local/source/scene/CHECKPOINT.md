# Scene adapter checkpoint

Milestone 1, 2026-12-01: read AGENTS, PDD amendment, authored level and renderer source. Read-only extraction created `representative.json` with 239 visible exterior surfaces, 154 props, 48 collectibles, 15 checkpoint landmarks and 3,132 pre-existing terrain faces. Eight source SHA256 receipts are embedded. No game runtime, save, input, geometry packing or streaming code changed.

Milestone 2: `stress-scene.mjs` supplies an async Three WebGPURenderer scene with explicit WebGPU / WebGL2 fallback backend reporting, local labels, five authored camera views, deterministic decorative stress and bounded resolution policy hooks. `render({time,alpha,stress,view})` interpolates time by alpha / 60. It consumes a frozen data snapshot only. GPU duration is explicitly unavailable. Root owns UI, scheduler, build and verification.

Evidence: extractor ran successfully with the existing local rolldown dependency and wrote only inside this folder. No browser calls were made. Rendering, fallback behavior, GPU output and real handheld pacing have not been observed. Next action: root bundle this module with local three, verify its integration synthetically, then record unobserved browser/device acceptance.

Milestone 3: scene resolution now delegates to the shared `backingSize` policy, accepts `maxDpr` and `pixelBudget`, and reports actual dimensions from `getDrawingBufferSize`. Initialization failure disposes the renderer; scene disposal awaits renderer cleanup. Local Three source confirms `info.render.drawCalls`, `info.render.triangles`, `info.memory.geometries`, and `info.memory.total` are the correct counters. Scene code is frozen for root integration.
