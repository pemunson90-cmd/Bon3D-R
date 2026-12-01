# Onboarding lab provenance

The lab vendors six frozen simulation modules from Bon3D/R commit `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`. The `math`, `terrain`, `colliders`, `combat`, `player`, and `rail` TypeScript files in `vendor/sim/` match the corresponding `src/sim/` files at that commit. The [build script](scripts/build.mjs) derives the runnable `.mjs` copies by stripping TypeScript syntax and using explicit local module extensions.

The authored practice layout assembles examples from the Big Finish, Dead End, and Belfry Works as a noncanonical space. The lab uses the existing movement, form, Poke, and transit vocabulary. It adds no campaign integration, lore, NPC dialogue, powers, or worlds.

Three.js 0.187.0 is vendored locally with its [MIT license](vendor/three/LICENSE). The build reads an existing local Vite 8.4.0 installation from the sibling world checkout's `node_modules` by default and makes no writes there. Build outputs, generated modules, and the build receipt stay in this prototype directory. The build packs the run-time dependencies into one HTML file for offline use.

The [interaction results](evidence/interaction-results.json) and [route trace](evidence/route-trace.json) record synthetic input through the lab simulation. Browser visuals, audio, physical controls, human acceptance, and the roughly ten-minute pacing target remain unverified.

## v0.3 expansion

The lab-specific layout and route logic extend the original practice route in the standalone, noncanonical space. The six frozen TypeScript simulation files remain unchanged. The immutable [m4 checkpoint](checkpoints/m4-pre-expansion-v02-20261201/checkpoint.json) preserves v0.2 before expansion. The immutable [m5 checkpoint](checkpoints/m5-expanded-routes-20261201/checkpoint.json) preserves the expanded artifact and source.

The renderer uses three instanced breadcrumb batches. Dynamic signs redraw their text only when it changes. Frame rate was unmeasured.

Fresh scripted traces closed the outer loop in 103.42 simulated seconds and the inner loop in 99.85 simulated seconds. Human wayfinding and pacing remain unverified. [Expanded traces](evidence/expanded-traces.json)
