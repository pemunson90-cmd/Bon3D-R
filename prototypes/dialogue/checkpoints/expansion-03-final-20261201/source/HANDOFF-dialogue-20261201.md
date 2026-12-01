# Active quest expansion checkpoint

- Direct follow-up: expand quests, exchanges and relationship consequences across all nine destinations.
- Branch remains `codex/bon3d-dialogue-20261201`. Actual baseline is now
  `6e5c3c1f7bbd4b76636700823fc123b56ccb7850`, a local preservation commit made since the first turn.
- Before edits, preserved working v0.3 HTML and source in `checkpoints/pre-expansion-20261201-v03/`.
  Original artifact SHA256 remains `845beb9af8205284383792530b2cc72c447ca84188bc482852b7e6e83d846820`.
- Delivered locally: 21 multi-resident quests, 63 additional exchanges, 42 outcomes and 84 added
  relationship-aware barks. Current totals: 119 exchanges, 682 nodes, 884 physical choices,
  199 barks, 28 residents and 31,470 words including responses. All nine destinations expanded;
  Industrial, Appetit and Great Beyond each receive three arcs, the other regions two each.
- Working standalone `fieldbook.html`: 424,077 bytes, SHA256
  `0bfe73e3994ebfb979e98c33cc938c77ca306160b3e05af8b9d16a1a0d20b5a9`.
  Open directly from disk; no server, service, account, installation or network required.
- Integrated in prototype: quest board, cross-resident facts, visible outcomes and relationship
  summaries, individual quest restart, conditional bark priority, separate v0.4 storage with v0.3
  migration, and a shared bank loader. The four original data files are unchanged.
- Evidence: complete quest proof passed all 21 arcs, 42 outcomes and 547 new choice edges through
  2,658 actual scene transactions from fresh facts. All outcome witnesses work with torso, alone,
  no Wing and no Heart. General graph/transaction checks passed all 884 choices. All 84 new remarks
  became eligible and were emitted after conversation-earned facts; 66 later choices changed
  availability under earned facts. Eleven UI interaction groups passed on the exact final HTML.
  Logs, route witnesses and exact invocations are in `QA-EXPANSION.md` and `evidence/`.
- Editor limitation: manually setting completed work without either method can create an
  impossible history. The scene audit reports six such combinations separately; normal quest
  routes never produce them. The UI explains leave/restart recovery, verified in simulation.
- Checkpoints: early four-quest build in `expansion-01-first-quests-20261201`; first full verified
  build in `expansion-02-quests-verified-20261201`; final source, HTML, docs and evidence in
  `checkpoints/expansion-03-final-20261201/`. Checkpoint manifests record file hashes and no old
  checkpoint was overwritten. `node prototypes/dialogue/checkpoint.mjs UNIQUE-NAME` preserves more.
- Git remains blocked: follow-up staging could not create `.git/index.lock`, Permission denied.
  Nothing staged, committed or pushed by this follow-up. Dot's guarded handoff now uses baseline
  `6e5c3c1` and only the existing dialogue candidate branch and subtree.
- Created, built and exercised through the actual runner/DOM simulation: yes. Rendered in browser,
  physically played, owner accepted or deployed: no. Browser denial remains respected; no cloud
  renderer, permissions change, Claude, paid APIs, Actions or new service was used.
- Next executable action: Dot preserves this candidate when Git permissions permit. When browser
  permission is available, open `fieldbook.html`, run the nine-destination reading/layout/touch
  acceptance in `QA-EXPANSION.md`, and review which draft consequences are worth further work.
  No game integration or canon promotion is authorized by this delivery.
- Resume from editable `data/quests-*.json` and `EXPANSION-CONTRACT.md`. Build with
  `node prototypes/dialogue/build.mjs`; reuse current checks unless content or behavior changes.
  Other workspaces, main, runtime and root docs remain untouched. Existing configured stop
  notification was left intact; delivery is unverified. No work continues asynchronously.

## Prior delivered v0.3 checkpoint, preserved as history

- Date: 2026-12-01. Candidate branch `codex/bon3d-dialogue-20261201`, HEAD
  `07f9a863bb56c8155aa5f7c257e669888c6e9634`. All candidate work is uncommitted in this subtree.
- Scope delivered: independent offline dialogue fieldbook across all nine PDD section 16
  destinations. 28 residents, 56 exchanges, 298 nodes, 337 physical choices, 115 barks and
  approximately 12,536 words including responses. All are original drafts, not canon.
- Usable artifact: `fieldbook.html`, 160,004 bytes, SHA256
  `845beb9af8205284383792530b2cc72c447ca84188bc482852b7e6e83d846820`.
  Open directly from disk in a browser. No server, installation or network is needed.
- Implemented: destination/resident navigation, body/ability/companion conditions, local favor
  facts and follow-ups, six dual-gated Legacy Jank scenes, repeat-safe barks, searchable branch
  desk, editorial rereads, notebook persistence/import/export and transcript download. Original
  SVG postcards and portraits; no 3D traversal, game physics, audio or controller implementation.
- Evidence: finite condition audit passed across 22,912 eligible scene states. All choices have
  actual runner witnesses, all reachable states retain an ending, and rollback, reread isolation,
  save/reload, bark memory and invalid import handling passed. Eight UI interaction groups passed
  using the final artifact's embedded scripts in Node with explicit document/storage doubles.
  See `QA.md` and `evidence/`. No root application suite was run.
- Created and integrated in this prototype only. Browser/device rendering, native downloads,
  touch feel and accessibility technology unverified; owner acceptance pending. The prior browser
  denial was respected without alternate browser or renderer workarounds. Not deployed.
- Milestones: early offline build retained as `evidence/milestone-01-fieldbook.html` (13 residents,
  26 exchanges, 52 barks). Final editable source recovery is `evidence/dialogue-source-20261201.zip`.
  Recovery artifact hashes are in `evidence/SHA256SUMS.txt`.
- Git blocker: `git add -- prototypes/dialogue` could not create `.git/index.lock`, Permission
  denied. Nothing staged, committed or pushed. Dot has exact subtree staging and guarded
  candidate-only push instructions in `DOT-GIT-dialogue-20261201.md`. No bypass was attempted.
- Isolation: worktree was clean at entry, with one listed worktree. Existing runtime, original
  preview, root package scripts, root current-state docs and other checkouts were left untouched.
  No Claude, installs, paid services, Actions, permanent deletion, main integration or deployment.
- Next executable action: Dot stages and preserves only this candidate when Git permissions
  permit. When browser permission is available, open `fieldbook.html` and perform the focused
  reading/layout/device acceptance in `QA.md`. This does not authorize game integration.
- Continuation: editable JSON and `AUTHORING.md` define new scenes; `node prototypes/dialogue/build.mjs`
  rebuilds the standalone. Reuse existing verification evidence unless content or behavior changes.
  Existing configured turn-ended notification was left in place; delivery is unverified.
  No work continues asynchronously after this handoff.
