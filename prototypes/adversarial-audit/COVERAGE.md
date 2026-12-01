# Requirements coverage index

276 independently authored evidence rows across 16 lenses. These are overlapping observations, not 276 unique product requirements and not a completion percentage. Read REPORT.md for reconciled priorities and CANDIDATES.md for the artifact cutoff. P01-P38 each have explicit scope rows; A01-A24 are all crosswalked in lens 14.

[Prioritized CSV](requirements-coverage.csv) | [Designer report](REPORT.md) | [Complete PDD map](CONTRACT_MAP.md) | [Candidates](CANDIDATES.md)

| Status | Rows |
|---|---:|
| integrated in mainline candidate | 116 |
| standalone with evidence | 30 |
| partial | 96 |
| absent | 0 |
| intentionally deferred | 20 |
| contradictory | 14 |

No row is classified absent: confirmed gaps occur within implemented features (partial), contradict existing behavior/claims, or belong to explicit future scope. Unavailable evidence is not absence. Integration is never a synonym for rendered, owner-accepted or deployed.

| Lens report | Rows | Integrated | Standalone | Partial | Deferred | Contradictory |
|---|---:|---:|---:|---:|---:|---:|
| [01-premise](lenses/01-premise.md) | 15 | 8 | 1 | 3 | 1 | 2 |
| [02-opening](lenses/02-opening.md) | 14 | 7 | 2 | 3 | 1 | 1 |
| [03-terrain](lenses/03-terrain.md) | 16 | 7 | 1 | 5 | 3 | 0 |
| [04-movement](lenses/04-movement.md) | 16 | 7 | 2 | 5 | 1 | 1 |
| [05-combat](lenses/05-combat.md) | 16 | 9 | 2 | 2 | 1 | 2 |
| [06-quests](lenses/06-quests.md) | 12 | 5 | 1 | 4 | 1 | 1 |
| [07-dialogue](lenses/07-dialogue.md) | 19 | 8 | 1 | 9 | 1 | 0 |
| [08-visual](lenses/08-visual.md) | 14 | 6 | 3 | 4 | 1 | 0 |
| [09-sound](lenses/09-sound.md) | 17 | 5 | 3 | 8 | 1 | 0 |
| [10-rail](lenses/10-rail.md) | 14 | 7 | 1 | 4 | 1 | 1 |
| [11-saves](lenses/11-saves.md) | 14 | 8 | 1 | 4 | 0 | 1 |
| [12-accessibility](lenses/12-accessibility.md) | 17 | 4 | 1 | 11 | 0 | 1 |
| [13-performance](lenses/13-performance.md) | 14 | 7 | 1 | 5 | 1 | 0 |
| [14-scope](lenses/14-scope.md) | 48 | 24 | 2 | 15 | 5 | 2 |
| [15-provenance](lenses/15-provenance.md) | 17 | 1 | 4 | 11 | 0 | 1 |
| [16-integration](lenses/16-integration.md) | 13 | 3 | 4 | 3 | 2 | 1 |

Raw priority counts: P0 5, P1 125, P2 118, P3 28. Priority expresses the importance of preserving or resolving a requirement. Four P0 rows describe integrated save/checkpoint safeguards; one describes the stale-writer loss path. These counts are not a defect tally. The root report separately prioritizes the provisional Preview 4 package failure for promotion.

Evidence levels remain separate: source/static deduction; inspected existing simulation or synthetic result; handoff-only report; historical screenshot/render observation; current actual device/listening/owner acceptance. Confidence applies to the stated claim, not to unseen gameplay quality. No new application verification was performed.

Independent reports may cite different snapshots of active lanes. Root reconciliation governs the summary: final CSS is present in Preview 3, Quest v0.2 byte variation is a newline change, later Encounter results supersede early route failures, Ghost moved to a new matching 0.2.0 receipt, and the latest Onboarding artifact lacks a matching route receipt in the bounded refreshed records. Original reports are retained in milestone 03; current files include staffing metadata corrections and the bounded opening-lens update.
