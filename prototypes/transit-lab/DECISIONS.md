# Transit prototype decisions

2026-12-01. These apply only to this isolated lab. They do not amend the game design baseline.

| ID | Decision and reason |
| --- | --- |
| TL01 | Build a discrete playable network interface with station identity, map, signs and decisions. The owner requested network/player wayfinding, excluding vehicle mechanics and region loading. |
| TL02 | Preserve all nine approved atlas destinations plus the existing Dead End departure. PDD section 16 gives the atlas and Dead End to Necropolis to Mourning Wood relationship. No additional destinations invented. |
| TL03 | Prototype four bidirectional main services and three inter-region branches. Topology is a proposal rather than canon. All destinations remain reachable without branches. |
| TL04 | Read a station board to discover all services stopping there, including their stop chains. Destination names remain visible in the atlas before discovery, while unknown lines show question marks. |
| TL05 | Separate platform selection, boarding, arrival, alighting and continuation. Only alighting stamps a station. Same-service continuation preserves direction and cannot silently reverse at a terminus. |
| TL06 | Letter, service name, terminal direction and next stop jointly identify each leg. The route card shows transfer locations; the boarding preview warns when the selected service differs. Color alone never carries route identity. |
| TL07 | Mistakes cost actual extra journey legs, without stamp loss or forced reset. Alight at the next stop and replan toward the retained destination. Walking or teleporting between disconnected stations is not represented. |
| TL08 | Branch opening requires stamps from both ends, reading a local board and an explicit Open action. It opens both directions and changes route planning immediately. K1, K2 and K3 shorten main-line endpoint trips. |
| TL09 | Seven dispatches teach first boarding, transfer, shortcut return, long-distance travel and return home. Destination selection remains available for free exploration. Only the coastal dispatch requires an intermediate Dead Sea Resort stamp; other dispatch instructions encourage board inspections without enforcing them. |
| TL10 | Keep state in session memory. Optional JSON export is a journey record, not a game save. No production save reads, writes, migration or persistence. |
| TL11 | Use local Node built-ins only. Bundle to offline HTML early, then preserve source/artifact milestones. Respect denied browser permission, with synthetic interaction evidence explicitly separated from real rendering and device acceptance. |
| TL12 | Static SVG landmark silhouettes and a headless torso marker convey destination identity and travel state without becoming new playable regions. Reduced-motion CSS stops the decorative travel animation. Text supplies all feedback; no audio implementation or controller mapping is claimed. |

Sources inspected: repository AGENTS.md; docs/HANDOFF.md active checkpoint; front amendment and sections 16, 17 and 5.3 of docs/Bon3D-R_PDD_v0.4.md; relevant DESIGN_BASELINE, DECISIONS X13/X19/X49/X52 and docs/CONTINUITY C06; QA_REPORT rail/browser limits; src/sim/rail.ts and src/sim/expansion-types.ts. Existing spline rail behavior was inspected, not modified or imported.
