# Candidate decisions

All entries are reversible prototype defaults, 2026-12-01. The owner authorized independent quest/favor prototypes only. None is a campaign design ruling.

| ID | Decision | Reason / existing source |
|---|---|---|
| QL01 | A standalone HTML interaction fixture, with abstract connected stops and neutral caretaker labels. | Own state transitions and feedback without authoring campaign dialogue, geometry, world identifiers or content. Fixture keys have no production mapping. |
| QL02 | Durable completion flags in an in-memory `Set`, serialized as sorted string arrays. | Reuse `src/sim/game.ts` durable flags and `src/sim/save.ts` array serialization conventions. No production source imports, edits or save key access. |
| QL03 | Completion grants a shortcut immediately; completion flags count once. Three flags derive the guest badge. | `game.ts` `localFavors`, `updateActivity` and `returnToTown` use completion flags, first-completion feedback and a three-favor threshold. Lab rewards are reversible fixtures, not new production rewards. |
| QL04 | Request tracking is optional and separate from world facts. Completed status takes precedence over active/skipped/available. | Demonstrates world-first and skipped paths without false rewards or dialogue gates. A skipped favor can still finish through world action. |
| QL05 | Strict physical prerequisites remain: gear before fitting, supply before signal alignment, parcel before delivery, correct stop for each action. | Skipping a request is allowed; skipping an actual prerequisite produces a visible denial and no state mutation. All favors can be bypassed using the outside route. |
| QL06 | Caretaker position and service, travel availability, inventory, journal and feedback derive from the same flags. | Prevents ghost rewards, stale NPC position or shortcuts advertised before usable. Static schematic camera has no occlusion or authored world dependency. |
| QL07 | Replay reconstructs a fresh state from bounded deterministic actions, including denials. Preview never writes live saves. Branching keeps an in-memory undo. | Enables side-by-side mental comparison, rewind and continuation without duplicate rewards. This is interaction replay, not campaign motion recording. |
| QL08 | Reuse local main/previous-valid backup semantics only in a lab namespace. Keep damaged bytes; degrade to export when storage fails. | Follows `save.ts` error/recovery conventions without implementing or modifying the production save backend. JSON tapes are portable and capped at 2,000 actions / 500 KB input. |
| QL09 | Native buttons, responsive text, live feedback, optional local sound and optional focus-based controller adapter. | Inputs share the same action entry point. Rendering, sound, touch, controller and feel remain human acceptance items. No movement/controller mechanics are proposed for the campaign. |
| QL10 | Keep handoff, decisions, QA, source archives and exact staging paths in this subtree. | Latest owner scope overrides root-ledger write defaults. No cloud operation, root build, campaign test suite or browser bypass. |
| QL11 | Add three favors while retaining all original ones. A single regulator powers either the landing pump or workshop bench. | Pat explicitly requested more quests, intersecting favors and branching consequences. Allocation is visible before acting, durable and exclusive. Completion method remains visible afterward. |
| QL12 | Give both branches a reachable manual recovery. Rope descent reaches the flooded spillway; drained water exposes tools for the bench. | Recovery is player action and traversal, not a reset or silently granted state. Manual-first is allowed without regulator allocation or tracked requests. The outside route remains unchanged. |
| QL13 | Runner work requires an axle from the repaired bench and a drained passage. Delivery moves the runner to Parts rack and opens the cargo hoist. | Joins both intersecting favors into a player-visible consequence. Premature delivery leaves all state unchanged and names the missing condition. |
| QL14 | Derive progress, next instructions, inventory, persistent outcomes, geometry and NPC position from the same flags. Count any three of six for the existing badge. | Keeps old rewards available, allows out-of-order completion and makes the alternative repair methods legible. The travel counter now says unlocked links because some links add access rather than shorten a walk. |
| QL15 | Accept validated legacy lab 0.1/0.2 tapes with their original action vocabulary and snapshot fields, then initialize only new request defaults. | Preserves old lab runs without changing production save backend or importing campaign saves. Mismatched legacy facts and invented old actions are rejected. Exact old v0.2 fixtures are retained. |
| QL16 | Preserve pre-edit, first-integration and final-verification source/build checkpoints separately. | Pat requested continuous recoverable milestones. No archive overwrite, outside-subtree edit or new lore/canon promotion. |

## Continuity

No lore, dialogue or campaign continuity was created. Workshop, Parts rack, Gate works, Signal platform, Far landing, Lower passage, caretaker and runner are disposable fixture labels. No additions to the authoritative continuity ledger are required.

## Integration boundary for a future owner

`QuestLab.step(state, action)` is the candidate transition owner. `QUESTS` declares local completion facts, prerequisites and visible rewards. `snapshot` exposes durable flags, location, tracking choices and travel counters. `npc`, `travel` and `status` are derived views. The production map/save owners would supply actual world-event adapters and durable storage only after separate authorization; this prototype does not register real world IDs or migrate any campaign data.
