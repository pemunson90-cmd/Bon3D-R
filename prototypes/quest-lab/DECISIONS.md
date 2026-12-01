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

## Continuity

No lore, dialogue or campaign continuity was created. Workshop, Parts rack, Gate works, Signal platform, Far landing and caretaker are disposable fixture labels. No additions to the authoritative continuity ledger are required.

## Integration boundary for a future owner

`QuestLab.step(state, action)` is the candidate transition owner. `QUESTS` declares local completion facts, prerequisites and visible rewards. `snapshot` exposes durable flags, location, tracking choices and travel counters. `npc`, `travel` and `status` are derived views. The production map/save owners would supply actual world-event adapters and durable storage only after separate authorization; this prototype does not register real world IDs or migrate any campaign data.
