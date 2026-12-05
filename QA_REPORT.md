# Bon3D/R evidence report

## Current integration, 5 December 2026

The [Campaign04 receipt](docs/checkpoints/connected-campaign-04-20261205.md) is the exact source/artifact record. The [master board](docs/MASTER_TEAM_BOARD.md) owns current receiving state and remaining work. The [recovery integration ledger](docs/BRANCH_RECOVERY_INTEGRATION_20261205.md) records the recovered branches and their source dispositions; the original 49-branch consolidation remains dated history.

| Evidence category | Actual result |
|---|---|
| Source reconciliation | Fresh Scareground/Industrial source selected from recovery commit `2a8444f9d9ebf3158aa3272e13b127a60c50796e` onto the combined campaign. Nine other recovered gameplay branches already had their delivered features in the campaign. Existing shared systems and earlier regional content were retained. |
| Scoped source coherence | Traced level, render, interaction, rail, grip, conveyor, journal, audio and save connections. Corrected ride merge headings, completion on actual entry-to-unload arrival, station cart restoration after Continue, unique SI collider IDs, shared-belt floor ownership and three coplanar floor inserts. This is source evidence, not observed gameplay. |
| Packaged source | GitHub application source `e032785b74c9a108077a4a8d9c3dde2be4ad6a7a`, tree `f18c34e93351653db853120c0cf7fc82352ba5d4`. Packaging ran on local preparation commit `f22deffaaec5e43c62eefc53e4028237cfc8685e`, which has the identical tree. |
| Packaging | `npm run single` completed with Vite 8.4.0, 96 transformed modules and two inlined assets, using Node 24.22.3 and npm 11.19.1. Locked dependency versions were unchanged. [Exact output](docs/qa/connected-campaign-04-20261205/packaging-output.txt). |
| Artifact identity | `build/Bon3D-R-Connected-Campaign-04-20261205.html`, 1,469,105 bytes, SHA256 `635831ab072fb0e2e31d5bec849b40be18ecc47f4dfc003c831fa8c73fc32c2d`. Preserved Campaign01, Campaign02 and Campaign03 bytes still match their original hashes. |
| New tests, type diagnostics, replay, browser or device play | **NOT RUN.** Pat's explicit testing-approval rule remains in effect. Successful packaging does not establish runtime acceptance. |
| Full-game acceptance | Open: regional depth, missing systems, native/device/feel evidence, meaningful 30-hour duration and Pat's final acceptance. |

The independently recovered fresh SI source is the integration input. Denied C1 source and artifacts were not inspected, used or substituted. The changes preserve public exits, the original fitting line, shared action bindings and save schema 1. Campaign04's new profile imports one valid prior profile, Campaign03 first, without combining independent lane progress.

## Reused historical evidence

- [Campaign03](docs/checkpoints/connected-campaign-03-20261204.md) records the earlier history-preserving merge, collider repair, access-menu follow-through and successful 94-module package. Its source inspection and packaging provide no new Campaign04 runtime evidence.
- [Campaign01](docs/checkpoints/connected-campaign-01-20261202.md) records a prior ordinary-input simulation route from New Game through the real ending and Continue. Its later Root Ward addition has separately recorded evidence.
- [Campaign02 / cellar](docs/checkpoints/connected-coast-cellar-20261203.md) records the December 3 package and one conditional route using prior sword/legs progress, actual cellar clearance/reporting, both hatch directions, one reward and Continue. It is not a whole-campaign New Game route.
- Collider repair `c73ec54` was integrated through PR #2 at `e34f80d` with owner approval for source-only acceptance. The preserved identity check was simplified by the December 4 policy to the actual uniqueness property; fixed-coordinate assertions are archived. It was not executed in this integration.
- Isolated native region, renderer, input and audio receipts remain tied to their exact older candidates. The [MetaWeave recovery receipt](docs/checkpoints/metaweave-local-recovery-20261205.md) records the Windows checkout at Campaign03; the current GitHub update does not establish a later Windows synchronization.

## Testing policy and history

Pat: "I do not want random tests and I must approve any testing before it begins". The [delivery test inventory](docs/TEST_INVENTORY.md) lists the preserved opt-in checks. Their presence does not require execution, and this integration adds no tests.

The [previous QA report](Scrap/docs-20261205/QA_REPORT-before-campaign04.md) preserves the Campaign03 checkpoint. The [earlier full QA record](Scrap/docs-20261204/QA_REPORT-before-consolidation.md) retains older outputs, failures, corrections, permission boundaries and acceptance limits. Historical commands and next-action instructions are not present authorization. Production packaging and source changes do not grant test approval.
