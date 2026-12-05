# Bon3D/R evidence report

## Current consolidation, 4 December 2026

The [Campaign03 receipt](docs/checkpoints/connected-campaign-03-20261204.md) is the exact source/artifact record. The [master board](docs/MASTER_TEAM_BOARD.md) owns current status. The [branch ledger](docs/BRANCH_CONSOLIDATION_20261204.md) records the source disposition of all 49 input branches.

| Evidence category | Actual result |
|---|---|
| Source reconciliation | Campaign02 and master histories combined; collider repair and testing controls retained. Dec2 delivered components compared against the combined source. Meaningful Dec1 campaign differences reviewed; compatible access CSS received. |
| Scoped source coherence | Traced CK5 level/render/interaction delegates, available actions, completion/reward flags, physical rack/hatches, journal registration and saved-state restoration. No new gameplay seam defect was identified by that inspection. |
| Interface source inspection | Recovered safe-area menus, scrollable panels, key wrapping, visible focus, touch target floors and scale-aware camera/pause spacing while preserving later Poke and phone layouts. This is not a visual or physical-device observation. |
| Packaging | `npm run single` succeeded from application source `45c97c2ce4731d5160b1d82f126aad0cc88adb7d`; Vite 8.4.0 transformed 94 modules and the packer inlined two assets. [Exact output](docs/qa/connected-campaign-03-20261204/packaging-output.txt). |
| Artifact identity | Campaign03 is 1,452,013 bytes, SHA256 `f3eb3b2f9528431583e8f7e41bc4f4ad0c96a1a5ca342e755f13a6eea58a90ad`. Campaign01 and Campaign02 still match their recorded bytes and hashes. |
| New tests, type diagnostics, replay, browser or device play | **NOT RUN.** Pat's explicit testing-approval rule remains in effect. Packaging is not runtime evidence. |
| Full-game acceptance | Open: regional depth, missing systems, native/device/feel evidence, meaningful 30-hour duration and Pat's final acceptance. |

## Reused historical evidence

- [Campaign01](docs/checkpoints/connected-campaign-01-20261202.md) records a prior ordinary-input simulation route from New Game through the real ending and Continue. Its later Root Ward addition has separately recorded evidence. This is not new Campaign03 play proof.
- [Campaign02 / cellar](docs/checkpoints/connected-coast-cellar-20261203.md) records the Dec3 build and one conditional route using prior sword/legs progress, actual cellar clearance/reporting, both hatch directions, one reward and Continue. It is not a whole-campaign New Game route.
- Collider repair `c73ec54` was integrated through PR #2 at `e34f80d` with owner approval for source-only acceptance. The current preserved identity check was simplified by the Dec4 policy to the actual uniqueness property; fixed-coordinate assertions are archived. It was not executed in this consolidation.
- Isolated native region, renderer, input and audio receipts remain tied to their exact old candidates. They do not establish observation of the combined Campaign03 artifact.

## Testing policy and history

Pat: “I do not want random tests and I must approve any testing before it begins”. The [delivery test inventory](docs/TEST_INVENTORY.md) lists 37 preserved opt-in Vitest files after receiving the existing CK5 file. Their presence does not require their execution.

The [previous full QA record](Scrap/docs-20261204/QA_REPORT-before-consolidation.md) preserves the older outputs, failures, corrections, permission boundaries and acceptance limits. Historical commands and “next” instructions are not present authorization. No test count is used as a substitute for a usable feature or owner acceptance.
