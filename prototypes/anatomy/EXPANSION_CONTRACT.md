# Trial park expansion contract

2026-12-01. Start preserved as `checkpoints/pre-expansion-20261201-01/`, base commit `be6fe01f0d756cb1d14bf36738387cdd3531966c`. All edits stay in this subtree. Browser permission denial still applies. No core tuning, new services, packages or canonical lore.

## Shared extension

Root owns model.mjs, app.mjs, shell.html, style.css, build identity, documentation and integration. Renderer worker owns render.mjs. Long-course worker owns expansion-runs.mjs and verify-expansion-runs.mjs. Puzzle worker owns expansion-puzzles.mjs and verify-expansion-puzzles.mjs. Keep all existing courses and mechanics. Root appends new arrays to COURSES in courses.mjs without moving old data.

- `expansion-runs.mjs` exports `EXPANSION_RUNS`, three longer linked combination courses, ids 12-14. At least 60m traversal each, several distinct segments and meaningful body combinations. Reuse tested geometries through local translation helpers if useful. Do not merely extend flat distance.
- `expansion-puzzles.mjs` exports `EXPANSION_PUZZLES`, two cross-kit puzzles, ids 15-16. Genuine kit changes at physical stations preserve world state, rings and timer. One nursery-style Heart -> arms -> Wing route; one freight-style arms -> torso -> Heart route. Variants acceptable if both are genuinely different.
- All previous course schema applies. New optional fields below. No stations on old courses.
- `stations: [{id,x,y,z,r:2,kits:['heart','arms'],label,requires?}]`. Active only on ground within radius and |footY-y|<0.6. An ordinary GRAB edge at a station cycles kits in the listed order. UI kit selector also calls the same validated function. No remote kit changes. A carrying/attached player must release their load/grip before changing. Place stations away from crates/holds to avoid contextual ambiguity.
- Model exports `stationAt(lab)` and `switchKit(lab,kitId)`. Kit IDs resolve through lab.kits (set by createLab using optional third argument, default KITS imported independently if needed; root chooses). Tests can pass KITS. `input.kit` requests same function for UI simulation; ordinary GRAB at station is preferred for route evidence. Event `kit:<id>` plus `kit-switch`; lab.metrics.kitSwitches. Existing object/socket/ring state persists, transient Wing/rope/charge reset. Physical headroom checked before an upright switch. Progress cannot be fabricated by changing a dropdown.
- `ring.kit` optionally requires a particular kit (in addition to form). Render/UI labels should disclose this requirement. Existing ring requirements unchanged.
- `checkpoints: [{id,x,y,z,r:2,label,requiresRings?:string[],requires?}]`. Grounded contact activates after required rings/state. Falling returns there with the current kit and keeps puzzle progress; Retry resets to original kit and course spawn. lab.checkpoint is the object, lab.checkpointId string; starts null/empty. Do not put a checkpoint inside low ceiling or on a disappearing platform.
- `stages: [{id,label,hint,rings:string[],events?:string[]}]`. Stage completion means all named rings collected and events seen. Model exports `stageStatus(lab)` returning `{index,stage,complete,total}`. HUD shows next stage and dynamic hint. Renderer may show stage signs using course `signs` below.
- `signs: [{x,y,z,title,detail?}]` optional freestanding procedural route signage, cosmetic only. No collision implied. Prefer short readable titles.
- `requirements` includes existing action IDs plus `kit:arms`, `kit:wing`, `kit:torso`, `kit:heart` as needed. Every new route still needs grounded finish and all rings.

## Verification and evidence

Use actual createLab/stepLab and ordinary inputs from authored spawn. Never assign player coordinates, collected rings, sockets or events in successful-route evidence. Up to 180 seconds sim per run. Default FIXED_DT 1/120. Pass KITS to createLab if model requires it. Record stages, time, events, checkpoint IDs, kit switches and final state to new evidence filenames. Keep earlier evidence. No browser, GL, screenshot, native input or device claims.

Root will verify current invariants and old routes at final integration boundary, build early expansion artifact and named continuation checkpoints. Fix failures within module ownership or report model issues immediately. No em dashes.
