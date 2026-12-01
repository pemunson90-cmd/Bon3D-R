# Quest lab active checkpoint

- Owner scope: offline quest state and feedback sandbox. Candidate only; all work stays in `prototypes/quest-lab/`.
- Branch: `codex/bon3d-quest-lab-20261201`. Parent commit: `07f9a863bb56c8155aa5f7c257e669888c6e9634`.
- Current milestone 2, 2026-12-01: `quest-lab 0.2.0`, standalone 45,904 bytes, SHA256 `a3ac4744afd900c09979fe2fbafe1868c575f7872a5dfd391fcdc9a0d91cccdb`. Three favors, world-first completion, reversible skipping, moving caretaker, three usable shortcuts, guest badge, event history, preview replay, branching/undo and JSON continuation are integrated in this candidate.
- Launch: open `output/Quest-Lab.html` directly. No server or installation needed. `index.html` also opens with its adjacent source files.
- Evidence: standalone packager and 10 bounded simulation/artifact checks passed; six Node fake-DOM adapter checks passed. Ordered 3/3 with zero blocked actions; world-first 1/3 with a used shortcut; skip-return 3/3 with one expected unpowered-signal denial. Reports and replayable JSON tapes are in `evidence/`. See `QA.md` for precise limits.
- Observed: simulation routes and generated artifact. Browser rendering, file-origin storage, audio, real touch and controller are unobserved. Browser permission denied in other lanes is respected; no browser launch or automation was attempted.
- Delivery state: created and integrated within the standalone candidate; simulation and adapter execution observed; browser play and owner acceptance pending. No campaign integration, deployment, Git commit or push claimed.
- Git blocker: `git add` failed because shared worktree metadata could not create `index.lock` (Permission denied). No staging succeeded. Exact paths are in `staging-paths.txt`; `DOT_HANDOFF.md` describes local candidate-only recovery. No further Git writes or cloud operations attempted.
- Recovery: `checkpoints/01-playable-source.zip` and `checkpoints/02-verified-candidate-source.zip`; hashes in `checkpoints/SHA256SUMS.txt`. These are filesystem checkpoints, not commits. No asynchronous work continues after delivery.
- Remaining: local browser/device acceptance when the owner chooses to open the HTML, and Dot staging/commit if desired. Existing stop notification configuration was left untouched; notification delivery is unconfirmed.
- Next executable action: manually open `output/Quest-Lab.html`, choose path 03 and step through the blocked signal action and recovery; return to live play and export/import a run. Browser automation remains blocked, with no bypass attempted. No repeat campaign suite is needed.

## Milestone record

1. `quest-lab 0.1.0`: initial artifact 44,179 bytes; SHA256 `29e07637b4022b681168f321c7f59e3510536c9465c6faf33401ac35f506e907`. Source archive: `checkpoints/01-playable-source.zip`. This record is historical; current output identity will be recorded below after final build.
2. `quest-lab 0.2.0`: final artifact identity above. Added focused evidence, import type validation, corruption retention when storage is full, controller API failure isolation, readable action descriptions and feedback states. Source archive: `checkpoints/02-verified-candidate-source.zip`.

Root handoff and ledgers are intentionally untouched because the owner restricted writes to this subtree.
