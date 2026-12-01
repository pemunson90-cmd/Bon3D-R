# Prototype gallery implementation decisions

These are reversible defaults for the owner's explicit gallery assignment.
They do not amend the game's design authority or authorize runtime integration.

| ID | Decision | Reason |
|---|---|---|
| PG01 | Single self-contained HTML with no package dependencies or server. | Open a private offline session from one local artifact. |
| PG02 | File selection, inert review, add, then explicit separate launch. | Never auto-run picked HTML or put it in the gallery document. |
| PG03 | One fresh opaque-origin sandbox per explicit candidate launch, in its own trusted window. | Keep gallery notes, prototype state and game saves separate. |
| PG04 | Inline bundle JSON with strict version/schema, bounded payloads and optional expected digest. | Portable producer handoff without ZIP extraction or path execution. |
| PG05 | Full SHA-256 of UTF-8 HTML is candidate identity. Claimed build/source labels are distinguished. | Stable feedback attribution and duplicate detection without trusting filenames. |
| PG06 | Keep state in memory; explicit notes and candidate exports, fingerprint-based restore. | No writes to user/game saves and no invisible persistence. |
| PG07 | Four hand-authored SVG fixtures demonstrate world/system selection and a complete playtest loop. | No inspection or copying of active sibling worktrees. No claims of game integration. |
| PG08 | Resource CSP plus sandbox, with inline/data/blob support and delegated fullscreen/gamepad. | Permit self-contained exports while constraining ordinary external loads. No network-firewall claim. |
| PG09 | Synthetic event and fixture checks only; browser remains untouched. | Owner reports browser permission denied. No alternate surface or permission bypass. |
| PG10 | Restore session attribution together; refuse cross-session merge over existing activity. | Preserve who tested which device while keeping same-session notes recoverable. |
| PG11 | Snapshots and checkpoint docs inside this directory; exact named Git paths if staging denied. | Maintain recovery without changing root docs, common runtime or another worktree. |

Continuity: no actual Bon3D/R lore added. Fixture places and interactions are
representative labels grounded in approved world concepts, explicitly non-canon.
