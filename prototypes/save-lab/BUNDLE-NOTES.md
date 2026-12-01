# Offline runtime checkpoint

The build reads the actual simulation dependency graph and writes generated JavaScript only inside this prototype subtree. It does not import the campaign browser entry point, renderer, settings or browser storage. The baseline save module preserves the existing save logic; the lab supplies its own isolated KV adapter.

Run `node prototypes/save-lab/build.mjs` from the repository root. Installed Node 24 supplies TypeScript stripping, filesystem access and SHA256. No packages, downloads, server or cloud build are required.

Generated `runtime.mjs` exports the actual Game, Player, emptyInput, TUNE, authored definitions, level builder, station table and save APIs. `baseline.mjs` is the stripped actual save module. `SOURCE-MANIFEST.json` records source file hashes.

When index.html and app.mjs exist, the same build bundles all their relative named imports into `dist/Bon3D-Save-Lab.html`. The index template must include `<script type="module" src="./app.mjs"></script>`. The bundler fails closed on unsupported import/export syntax or external dependencies.

The registry bundler supports the present dependency graph, which has no runtime import cycles. Type-only symbol names retained in historical imports become unused undefined destructured values, matching TypeScript erasure because the generated executable code never uses them.

Observed local smoke evidence on 2026-12-01: generation succeeded from 13 actual source modules. Importing the generated runtime, constructing Game with MemoryKV and calling newGame returned checkpoint `cp_spawn`, bones `ribcage` and `pelvis`, and 17 authored checkpoints. The actual emptyInput object was available. This exercises module loading and fresh-state creation, not rendered gameplay or a campaign playthrough.

Pending: parent integrates the interactive UI and supplies the focused resilience evidence. Browser rendering has not been observed.
