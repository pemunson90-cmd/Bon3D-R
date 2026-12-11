# Bon3D/R current handoff

The [Wing return receipt](checkpoints/scareground-wing-return-art-pilot.md) records the paired-portal refinement on `codex/scareground-workbook-wing-return-20261211`. The earlier comparison covers the single housing at `c785fc5`. The refined pair awaits visual review and a separate decision on publishing its exact commit.

Updated 9 December 2026, Eastern time (lane merge section below). The 5 December text that follows is otherwise unchanged. Marlow leads the requested integration and documentation maintenance. The [master board](MASTER_TEAM_BOARD.md) is the single current record of receiving state, ownership, remaining work and next actions. Read its checkpoint, the PDD front amendment and the source relevant to your task.

## Current packaged candidate

- Development destination: `design/master-layout-20261202`.
- Reversible integration branch: `integrate/campaign04-recovery-20261205`.
- Application/package source: `e032785b74c9a108077a4a8d9c3dde2be4ad6a7a`.
- [Campaign04 receipt](checkpoints/connected-campaign-04-20261205.md): source/tree identity, standalone artifact, save profile, provenance, packaging output and evidence limits.
- [Recovery integration ledger](BRANCH_RECOVERY_INTEGRATION_20261205.md): the fresh SI selection and the nine recovered gameplay branches whose delivered features were already present. The [original 49-branch ledger](BRANCH_CONSOLIDATION_20261204.md) remains the Campaign03 consolidation record.

Campaign04 packages the recovered Scareground attraction and Industrial seat-dispatch floor with the earlier connected campaign. The shared rail, arms/grip, clutch, Wing, journal and saves serve the new component. The source corrections address attraction routing and completion, cart restoration at station checkpoints and overlapping floor surfaces. The board records the actual development-master receiving result; later documentation commits do not change the packaged source.

Source inspection and packaging are complete. No tests, type diagnostics, replay, browser or device play were run for this integration. Prior play receipts keep their original scope. The broader regional depth, missing systems, meaningful 30-hour content and Pat's full-game acceptance remain open.

## Lane merge, 9 December 2026

On Pat's go-ahead (9 December), the three 8 December lanes were merged with `--no-ff` into `design/master-layout-20261202`: lane A `claude/bon3dr-laneA-20261208` (`6f01c24`, core gameplay fixes), lane B `claude/bon3dr-laneB-20261208` (`706a38e`, input, touch, controller, settings, readability), lane C `claude/bon3dr-laneC-20261208` (`16f489e`, saves and checkpoints). All three started from `db7251e`. The merges had no conflicts; merge head `f272cbf`. `integrate/campaign04-recovery-20261205` stays at `db7251e`. `main` and the lane branches are unchanged.

The development head now holds unpackaged source past the Campaign04 package source `e032785`. No build, package, test, browser or device run was made for the merge. Each lane's record is its `HANDOFF_lane{A,B,C}_20261208.md` at the repository root; the [master board](MASTER_TEAM_BOARD.md) lists what each lane changed and left open.

## Resume rules

Preserve existing worktrees and dirty files before writing. Continue from the current development source or a bounded branch based on it. Use the two ledgers before reopening an old lane; selectively received features do not become missing merely because their original commit is outside the current ancestry. Older boot, input, UI and save snapshots must not replace the combined systems. The denied C1 source and artifact remain excluded.

Pat must approve any testing before it begins. Source changes, packaging and the approved development-branch GitHub update do not provide that approval. [Testing inventory](TEST_INVENTORY.md). Keep the board, affected design documents, decisions, continuity, QA and artifact identity aligned with each delivery. Preserve older artifacts and branches. No main merge, deployment, force push or permanent deletion is authorized here.

The [MetaWeave recovery receipt](checkpoints/metaweave-local-recovery-20261205.md) preserves exact recovered refs, original local paths and exclusions. It last observed the Windows production checkout and local standalone at Campaign03. This integration's workspace and GitHub receiving state are recorded separately in the board; a remote branch update does not establish a Windows checkout update. Historical workers are not current sessions.

## Historical handoffs

The [previous handoff](../Scrap/docs-20261205/HANDOFF-before-campaign04.md) preserves the Campaign03 and recovery checkpoint. The [earlier handoff](../Scrap/docs-20261204/HANDOFF-before-consolidation.md) retains December 1-3 instructions and receipts. Their current-state labels and commands belong to those dates and provide no new testing permission.
