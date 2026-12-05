# Bon3D/R current handoff

Updated 5 December 2026, Eastern time. The [master board](MASTER_TEAM_BOARD.md) owns current status and next actions. Read its checkpoint, the PDD front amendment, and the source relevant to your task. Marlow completed Campaign03 consolidation; the MetaWeave recovery did not repeat it.

## Recoverable integration

- Development destination: `design/master-layout-20261202`.
- Reversible integration branch: `integrate/campaign-02-cohesion-20261204`.
- Merge `8ad8c041cd389849b6559259c5396706ca98da9e` combines master `794d574f1ad67687bfbb8667475d7cfed96442e0` with Campaign02 backup `2c17e384e3f4c579b4d1a493b709dcae52af63a8`.
- Application/package source: `45c97c2ce4731d5160b1d82f126aad0cc88adb7d`, including the compatible access CSS, Campaign03 identity and one-prior-profile save import.
- [Campaign03 receipt](checkpoints/connected-campaign-03-20261204.md): actual packaged artifact, exact source/hash, included behavior and evidence limits.
- [Complete branch ledger](BRANCH_CONSOLIDATION_20261204.md): all 49 input branches and their dispositions. Remote ancestry is not a substitute for comparing selectively received source.

The production checkout on MetaWeave now tracks origin/design/master-layout-20261202. Its Campaign03 HTML matches the [original package receipt](checkpoints/connected-campaign-03-20261204.md). Fresh Scareground source and other local-only work are on separate recovery branches. See [exact refs, local launch path and exclusions](checkpoints/metaweave-local-recovery-20261205.md). Historical worker IDs are not current assignments. No new runtime acceptance is established.

The package/documentation checkpoint was received and verified on both GitHub
development branches at `790ef36ec85c0d43864f9c888a435d5dd8747e3d`. The board records
the completed consolidation and the next actual dependency; no remote publication
approval remains pending for this delivery.

## Working rules for the next action

Preserve existing worktrees and dirty files before writing. Continue from the unified development source or an isolated branch based on it, and bring back a bounded feature delta with its affected documentation. Do not merge an old lane's entire boot, input, UI or save implementation over the combined game. Current tests require Pat's explicit approval and scope before execution; source changes and packaging do not create that approval. [Testing inventory](TEST_INVENTORY.md).

The next executable action and actual blockers belong to the board. Update that checkpoint, relevant design decisions, continuity, QA and artifact identity in the same delivery. Preserve previous artifacts, branches and history. No main merge, deployment, force push or permanent deletion.

## Historical handoffs

The [exact previous handoff](../Scrap/docs-20261204/HANDOFF-before-consolidation.md) preserves Dec1-Dec3 instructions and receipts. Its repeated “current” and “active” labels describe their original dates. They are not present assignments, testing permission or live worker state. Older build and test receipts apply only to their recorded candidates.
