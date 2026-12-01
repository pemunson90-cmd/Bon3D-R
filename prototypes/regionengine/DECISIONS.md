# Reversible candidate decisions

These choices apply only to this independent prototype. Pat approved independent engine work;
PDD v0.4 section 16 supplies the regional hybrid direction. No production design ruling is made.

| ID | Choice and reason |
|---|---|
| RE01 | Keep the candidate entirely in its own subtree, with one unique handoff. No current runtime imports, package-script edits, baseline replacement or main integration. |
| RE02 | Reuse fixed 60 Hz simulation, plain typed data, deterministic procedural generation, Three WebGPURenderer, stable IDs and validated saves. A larger framework would not answer the lifecycle question better. |
| RE03 | Split region definitions, chunk construction, simulation, rendering and persistence at explicit ownership boundaries. Chunk handles own scene resources; the shell owns input, animation frame, audio and storage. |
| RE04 | A 24 m chunk has 12 by 12 terrain cells. Collision heights interpolate the same triangles as rendering. The region coordinate space resets at portals, avoiding distant-world precision and giant global scene bounds. |
| RE05 | Use six small connected regions with reciprocal exits, one independent interior and a canopy loop. Other atlas worlds remain future content, not implied implementation. Twelve persistent survey seals provide an observable revisit task. |
| RE06 | Stream a 3 by 3 neighborhood, at most two procedural builds per simulation tick and ten resident chunks including one pending landing. Keep only durable IDs outside loaded chunks. No network assets or hidden unbounded cache. |
| RE07 | Hold the source world until the destination landing is prepared, then commit region/player/visibility together. Cancel, supersede or construction failure retains the source. Save during preparation serializes the committed source. |
| RE08 | Eager mode constructs the same 134 chunks through the same adapter. It is a runnable candidate baseline, not an alleged measurement of the current game. Deterministic state and CPU ownership counts are the primary comparison. |
| RE09 | Candidate v1/v2 fixtures model migration contracts, not previously shipped versions. Original-game v1 imports preserve their full payload in a legacy envelope. No attempt is made to fabricate a mapping from campaign rewards to survey seals. |
| RE10 | CPU-only scene probes measure actual geometry ArrayBuffers, material/mesh counts and disposal. They establish neither GPU memory release nor draw performance. Physical renderer/device acceptance remains an explicit continuation gate. |
| RE11 | Preserve failed milestone HTML and source archives. A packer bug expanded dollar replacement tokens in bundled JavaScript; replacement callbacks fix it. Final artifact verification parses the module and compares exact bundled bytes. |

## Continuity boundary

The prototype's subtitles, landmarks, archive shortcut and survey seals are disposable test content.
They introduce no accepted lore, predecessor history, character speech or progression changes.
The headless hero stays silent. Existing `docs/CONTINUITY.md`, campaign saves and progression are
unchanged. Reusing region names does not make this geometry canon.

## Follow-on choices requiring actual observation

The two-build budget bounds work count, not milliseconds. A phone may need smaller jobs, merged
meshes, shared shader/material families or a worker for terrain generation. Those changes should
follow renderer timings, rather than assuming smaller CPU ownership proves smoother play.
Streaming rebuilt 996 chunks on the measured route versus eager mode's 134 initial builds;
bounded memory trades repeated construction for retained resources. Pooling is intentionally
absent until a bounded pool shows a measured benefit. Current terrain props are decorative;
solid prop collision, scene-specific services and vertical multi-floor cells remain extensions.
