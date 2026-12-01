# Quest expansion delivery evidence

Date: 2026-12-01. Branch: `codex/bon3d-dialogue-20261201`. Observed baseline:
`6e5c3c1f7bbd4b76636700823fc123b56ccb7850`. Identity: `dialogue-fieldbook-0.4.0`.

Working standalone: `fieldbook.html`, **424,077 bytes**, SHA256
`0bfe73e3994ebfb979e98c33cc938c77ca306160b3e05af8b9d16a1a0d20b5a9`.

## Added and preserved

| Measure | Preserved v0.3 | Current v0.4 | Added |
|---|---:|---:|---:|
| Residents | 28 | 28 | Deeper relationships among existing residents |
| Exchanges | 56 | 119 | 63 |
| Text nodes | 298 | 682 | 384 |
| Physical choices | 337 | 884 | 547 |
| Barks | 115 | 199 | 84 relationship-aware remarks |
| Words, including responses | 12,536 | 31,470 | 18,934 |
| Multi-resident quests | 0 | 21 | 21 |
| Declared quest outcomes | 0 | 42 | 42 |

The four original JSON files are unchanged. Verification compared every original scene and bark
with the preserved v0.3 artifact. Existing runtime, original game build, root docs, package files,
other previews and other workspaces are untouched. No canon promotion, main change or deployment.

Two new arcs each deepen Mourning Wood, Necropolis, Scareground, Dead Sea, Heights and De Nile.
Three each deepen the shorter Industrial, Appetit and Great Beyond atlas concepts. Each arc has
an offer, work with another resident, and a return with persistent practical and relational results.

Examples include Lilith negotiating a late dance for the night sorters, a mechanical bat deciding
whether an empty racing coat is a competitor, a date nursery sharing water with a waiting room,
Francis negotiating clothing changes near a magnet, a baker choosing how to take a morning off,
and celestial neighbours finding room for both observatory darkness and an inhabited square.
Both outcomes have a fresh-state route using the unaccompanied torso without abilities.

## Exact checks run

| Invocation | Actual result and retained evidence |
|---|---|
| `node --check prototypes/dialogue/ui.js` and `node --check prototypes/dialogue/engine.js` | Passed at the first expanded-interface build. Subsequent embedded scripts executed in the final UI simulation. |
| `node prototypes/dialogue/build.mjs` | Built the early interface, first four-quest milestone, complete bank, recovery-message revisions and final portable-line-ending artifact. Receipt: `evidence/build.json`. |
| `node prototypes/dialogue/verify.mjs`, first expansion run | Failed on `pelican-moult-return:wait` because the scene-local checker invented a completed-work state with neither method selected. Log retained in `evidence/expansion-graph-run1.txt`. |
| `node prototypes/dialogue/verify-quests.mjs` | Passed on first complete-bank run. Proved all 21 arcs, 63 stages, 42 outcomes and 547 new choice edges through 2,658 actual scene transactions from fresh facts. Preserved originals, ordinary Talk/board agreement, completion guards, quest reset and v0.3 import also passed. `evidence/quest-verification.json`, `quest-outcome-paths.json`, `quest-branch-witnesses.json`, `expansion-quests-run1.txt`. |
| `node prototypes/dialogue/verify.mjs`, corrected scope | Passed. Schema, all 884 edge witnesses, original scene conditions, transactions, saves, barks and Jank gates verified. Conditions irrelevant to a scene are no longer multiplied into the audit. Six impossible manual quest combinations are explicitly reported, not claimed as playable routes. `evidence/verification.json`, `branch-witnesses.json`, `expansion-graph-run2.txt`. |
| `node prototypes/dialogue/verify-relationships.mjs` | Passed. All 84 added remarks were hidden before required facts and emitted after conversation-earned outcomes. All 42 outcomes have distinct spoken acknowledgements; 66 later choices change availability under earned facts. 132 witness routes, 183 rotation probes, 999 selector calls with no immediate repetition. Report records bank, engine and witness hashes. `evidence/relationship-verification.json`. |
| `node prototypes/dialogue/simulate-ui.mjs` | Initial expanded run passed ten groups. Added a manual-fact recovery case and passed eleven. Final run after line-ending normalization again passed all eleven against the exact current artifact hash. Logs: `expansion-ui-run1.txt`, `expansion-ui-run2.txt`, `expansion-ui-run3-final.txt`; current report `evidence/ui-simulation.json`. |
| Read-only baseline comparison | `git diff --exit-code` for runtime, build, root docs/package files and all four original data files returned no differences. |

The quest proof never sets a quest progress flag directly. It supplies only supported body,
ability and companion situations, then executes authored choices and Finish through the real
runner. All 42 saved outcome witnesses use torso/no Wing/no Heart/alone. The UI check follows
one complete board route in each of the nine destinations, restores outcomes and restarts an
individual quest. It also verifies copying old storage forward without overwriting the old key.

Relationship bark tests deliberately suppress ordinary scene offers during selector probes so
the bark layer can be inspected. This is isolated selector evidence, not a claim that an unread
quest offer would be skipped during normal Talk. No duplicate full-game suite or automatic hook
was run. The content authoring agents parsed their own JSON but did not claim gameplay tests.

## Scoped Coherence Pass

- **Intent and consequences:** tasks now involve multiple people, material choices and remembered
  outcomes. Original voices and drafts remain. All writing is visibly draft-only.
- **State and inputs:** the quest board derives tasks from flags and starts actual conversations.
  It does not grant progress. Declined offers remain available; completed steps retire. Conditions
  hold during an exchange; leaving rolls back uncommitted effects.
- **Feedback:** current task, named participant, settled outcome and relationship facts are visible.
  Relationship-aware barks receive priority within their eligible pool without immediate repeats.
- **Writer controls:** manual flags can create impossible histories. If they leave a node with no
  response, the UI explains how to leave/restart. This is separate from the verified normal paths.
- **Persistence:** v0.4 uses a separate browser key, copies v0.3 progress forward, preserves old
  exports, and supports isolated quest restart. Import allowance increased to 12 MB for expanded
  transcripts. Actual native browser storage/download dialogs remain unobserved.
- **Geometry, camera and audio:** original SVG postcard/portrait approach retained. No 3D traversal,
  camera or audio implementation is implied by textual quest events. Existing game systems untouched.
- **Player outcome:** accept or defer, visit another resident, choose a practical approach, return,
  receive an outcome, and hear later reactions. Compare alternatives without resetting other quests.

## Preservation and remaining acceptance

Before any source edit, the exact original HTML and source were preserved under
`checkpoints/pre-expansion-20261201-v03/`. Early expanded output and source are in
`checkpoints/expansion-01-first-quests-20261201/`. The first fully verified quest build is in
`checkpoints/expansion-02-quests-verified-20261201/`. Final source, artifact and evidence are in
`checkpoints/expansion-03-final-20261201/`; manifests identify every copied file. Checkpoint
creation refuses an existing name. No checkpoint or original file was permanently deleted.

Created and integrated in this prototype: yes. Executed through the runner and document simulation:
yes. Browser rendered, physically played, owner accepted or deployed: no. Prior browser denial
was respected; no alternate browser, cloud renderer or permission change was attempted.

When browser access is available, open the standalone locally and check layout, focus, touch
scrolling, native export/import and the pacing of complete quests on desktop and Fold7. Review
whether their consequences feel distinct enough and whether the later-region voices remain clear.
These checks cannot be replaced by the retained simulations.

Git staging was attempted once in this follow-up and again failed to create `.git/index.lock`
with Permission denied. No new commit or push is claimed. Named candidate-only recovery is in
`DOT-GIT-dialogue-20261201.md`. All work remains local and no services were added.
