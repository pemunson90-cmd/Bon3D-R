# Worldkit prototype decisions

These are reversible authoring-tool defaults under Pat's 2026-12-01 independent-prototype authorization. They do not amend the PDD or game design.

| ID | Decision | Reason |
| --- | --- | --- |
| WK01 | Keep all source, output, samples, evidence and continuation inside `prototypes/worldkit/`. | Exact lane boundary; leave atlas sources, loader, campaign, preview and sibling checkouts alone. |
| WK02 | Package one dependency-free HTML file with embedded samples and no network access. | Works offline without fetching dependencies or running the game server. |
| WK03 | Use a versioned candidate graph with nodes, directed/bidirectional routes, ordered bends and positive permanent capability gates. | Makes assumptions inspectable and exports deterministic without pretending to reproduce full simulation semantics. |
| WK04 | Track capability inventories per feasible walk, with dominance only at the same node. | A one-way branch must not share its reward with a disconnected walk. A 50,000-state ceiling yields explicit inconclusive status. |
| WK05 | Reject malformed/unsupported data while allowing shape-valid invalid references for repair. | An authoring instrument needs to open broken candidates and show actionable findings. Canonical export remains candidate-only even when errors exist. |
| WK06 | Provide plan/elevation views, pointer and keyboard movement, numeric edits, reversible changes and explicit draft save. | Keep core authoring available without requiring precise map dragging or local storage. |
| WK07 | Preserve source milestones with local ZIP and hash manifests when Git metadata writes are denied. | The shared worktree `index.lock` was denied. No permission bypass, staging claim or cloud push follows. The first PowerShell archive attempt failed; the Node-only recovery writer preserves relative paths. |
| WK08 | Validate through bounded Node model/package/action evidence; retain browser acceptance as unobserved. | Prior browser denial is binding. A DOM stub is wiring evidence only and does not establish visuals, touch, download delivery or human usability. |

Continuity impact: none. Sample names and documented source references describe existing local material. Synthetic repair exercises add no lore or claimed game defect.

## Expansion defaults, 2026-12-01

| ID | Decision | Reason |
| --- | --- | --- |
| WK09 | Add three built-in route templates and capture/import/export of single-route prefabs. Prefix every instance's node, route and capability IDs. | Reuse useful progression shapes without cross-instance grant leaks, implicit game integration or silent overwrites. Placement and optional anchor link form one atomic undoable edit. |
| WK10 | Keep candidate schema 1. Prefab schema and comparison reports are separate versioned documents. | Existing candidates retain deterministic compatibility and exported candidate data stays free of session/editor state. |
| WK11 | Compare the current document with a named pinned baseline or retained undo state; report semantic before/after fields plus graph evidence. | Review geometry, gates and reachability changes while ignoring entity/set ordering. Reject ambiguous duplicate IDs instead of guessing matches. |
| WK12 | Add the synthetic 80-node Survey Yard with five localized faults, issue numbers, coordinates, filters and frame-to-location controls. | Exercise materially larger authoring paths and repair workflows without promoting sample geometry or activity abstractions to canon. |
| WK13 | Preserve 0.1.0 before editing as milestone 3, then checkpoint integrated and completed expansion source/build. | Keep named local recovery through the requested expansion. Existing browser denial and Git metadata boundaries remain binding. |

No new game continuity is established by this expansion. Sample districts are authoring exercises.
