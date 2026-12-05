# Recovered-branch integration ledger | 5 December 2026

## Scope and result

The original [49-branch ledger](BRANCH_CONSOLIDATION_20261204.md) remains the
Campaign03 source account. The fresh remote inventory now has **66 branches**:
48 of the original 49 refs are unchanged, the development master advanced through
Campaign03 and the recovery receipt, and 17 refs were added. The [exact snapshot](qa/connected-campaign-04-20261205/branch-inventory.json)
records every branch head after Campaign04 application-source publication and
before package reception. No branch was deleted or force-updated.

Production input was `95e007b547a4c085e637010f5f7025da31c86f88`. The resumed
Campaign04 integration was `6314bb328268475076fa77ce18ec134f4702ace3`. The final
application source is `e032785b74c9a108077a4a8d9c3dde2be4ad6a7a`; exact artifact and
source-tree evidence is in the [Campaign04 receipt](checkpoints/connected-campaign-04-20261205.md).
The [master board](MASTER_TEAM_BOARD.md) alone owns current receiving state.

The independently recovered fresh SI component is now received. Actual source
comparison found all nine other recovered gameplay deliveries already present or
superseded by compatible newer shared implementations. Ancestry alone was not
used to declare a selectively received feature missing. Separate prototypes,
research, evidence and test tooling keep explicit preserved dispositions below.
This does not adopt every historical experiment as a game requirement.

## The 17 additional refs

| Branch | Inspected head | Disposition | Source basis |
|---|---|---|---|
| `codex/bon3d-scareground-industrial-fresh-20261202` | [2a8444f9d9eb](https://github.com/pemunson90-cmd/Bon3D-R/commit/2a8444f9d9ebf3158aa3272e13b127a60c50796e) | Selected into Campaign04 | Independent five-file recovery; two region modules and compatible shared hooks received. Corrected collider IDs, shared belt/floor ownership, zone order, actual ride completion, junction headings, saved platform cart and coplanar inserts. |
| `recovery/metaweave-feature-audio-20261205` | [06ed80d43e61](https://github.com/pemunson90-cmd/Bon3D-R/commit/06ed80d43e61d248f42f1d141addef00a28aea3b) | Already incorporated | Root-seat audio module matches. Its root unlock cue and event hook are present alongside later arm sounds. |
| `recovery/metaweave-feature-controls-20261205` | [a7a1ddb331b2](https://github.com/pemunson90-cmd/Bon3D-R/commit/a7a1ddb331b2e16c23be8d093d9a4ecbcab889bc) | Already incorporated | Airborne torso steering and proportional analog motor changes are present. Keep later shared jump, grip and Backhand handling. |
| `recovery/metaweave-feature-encounter-20261205` | [ee4c02005e5b](https://github.com/pemunson90-cmd/Bon3D-R/commit/ee4c02005e5b7352a5dcdf11dcf0a892b705ce51) | Already incorporated | Francis charge aim commitment, simulation preview, body cue and rendered lane are present. Later shared Lilith timing remains. |
| `recovery/metaweave-feature-interior-20261205` | [20f1858dd63f](https://github.com/pemunson90-cmd/Bon3D-R/commit/20f1858dd63fdfbc6642ea01ed14596bf1f4dfa5) | Already incorporated | Counting Room trolley, scale, roof lift and shared hooks are present; the current module also contains the Quay stair. |
| `recovery/metaweave-feature-wayfinding-20261205` | [9cc503c94dbd](https://github.com/pemunson90-cmd/Bon3D-R/commit/9cc503c94dbdb11067c060eab79697fa8c237a1a) | Already incorporated | Timber Run freight silhouettes, destination signs and stepped colliders are present. |
| `recovery/metaweave-anatomy-wave-20261205` | [3e2352f7df14](https://github.com/pemunson90-cmd/Bon3D-R/commit/3e2352f7df149b975dee81131d25eb1dfad7dbda) | Incorporated with newer shared handling | Roll momentum through reassembly/glide, clearance and assembly pose, Last Flight and queued Poke are present. Keep later attack cancellation, grip and Backhand contracts. |
| `recovery/metaweave-queue-bon3d-quay-20261205` | [f8526c062856](https://github.com/pemunson90-cmd/Bon3D-R/commit/f8526c062856358ef893bbf4bbb58e176729234f) | Already incorporated | Eight complete game/render modules match; stair, parcel, receiving, wayfinding and camera changes are present. Old boot/profile/UI snapshots remain historical. |
| `recovery/metaweave-queue-bon3d-region-20261205` | [c7aff84cf56b](https://github.com/pemunson90-cmd/Bon3D-R/commit/c7aff84cf56b6832d40acc06b236f936eed1cd7f) | Incorporated with later follow-through | Industrial fitting, clutch, maintenance and airflow; input/storage hardening and Lilith cues are present. Keep later sign height, discovery-gated UI, ordered save import and keyboard/controller graphics recovery. |
| `recovery/metaweave-revisits-wave-20261205` | [df6cd83abb51](https://github.com/pemunson90-cmd/Bon3D-R/commit/df6cd83abb518987b74809546c3ef638fc639546) | Incorporated with later follow-through | Civic rail, postal orders, well-roof route and earned returns are present. Keep corrected platform coordinates, arrival facing and discovery logic. |
| `backup/metaweave-master-before-campaign03-20261205` | [e9f9a288939b](https://github.com/pemunson90-cmd/Bon3D-R/commit/e9f9a288939ba6320c5b4eae45adffabc58ccd0c) | Preserved historical evidence | Two unique commits change documentation/evidence only, with no src/ paths. Campaign01/02 observations do not establish Campaign04 play. |
| `recovery/metaweave-bon3d-test-applicability-20261205` | [f963c898ce40](https://github.com/pemunson90-cmd/Bon3D-R/commit/f963c898ce40dec76b8f5f81974ab6cbdfa96fb5) | Preserved tooling candidate | No src/ changes. Historical admission tooling, profiles and review evidence are separate from the current owner testing policy. Not installed, run or imported. |
| `recovery/metaweave-console-research-20261205` | [842b5a71ceb1](https://github.com/pemunson90-cmd/Bon3D-R/commit/842b5a71ceb1084e4506bfc197ee16fabfe2b673) | Preserved research | Five documentation files; no gameplay source. Existing Metroid, Souls, Banjo-Tooie and N64 comparisons remain dated research, not new viewing. |
| `recovery/metaweave-local-artifacts-20261205` | [aee8e6c659ce](https://github.com/pemunson90-cmd/Bon3D-R/commit/aee8e6c659ceaaaeb35fb191ac17694d99ef358d) | Preserved artifact archive | 183 paths under recovery/, including 179 unique recovered files and their inventories/receipts. Kept separate; no old package is relabeled as Campaign04. |
| `recovery/metaweave-movement-20261205` | [c409838fe4ae](https://github.com/pemunson90-cmd/Bon3D-R/commit/c409838fe4aeb3e8549e46039ac1e07688732eb7) | Preserved standalone prototypes | Movement and anatomy benches under prototypes/ plus a documentation entry. No current src/ change; standalone controller tuning is not merged into the combined motor. |
| `integrate/campaign-02-cohesion-20261204` | [66a9afef7b74](https://github.com/pemunson90-cmd/Bon3D-R/commit/66a9afef7b742aa1956a7868465c6b15458b568d) | Completed Campaign03 history | The prior completed integration remains preserved at its original receiving head. |
| `integrate/campaign04-recovery-20261205` | [e032785b74c9](https://github.com/pemunson90-cmd/Bon3D-R/commit/e032785b74c9a108077a4a8d9c3dde2be4ad6a7a) | Current Campaign04 receiving line | Application source at this inventory. Package and documentation reception advance this branch and the approved development master; current receiving state belongs to the board. |

## Detailed comparison and receiving choices

The [seven-branch audit](qa/connected-campaign-04-20261205/recovery-source-audit.md)
records exact common bases, matched modules, shared-file hunks and later receiving
commits for encounter, interior, wayfinding, anatomy, Quay, region and revisits.
The earlier audio/controls comparison found the root-seat module identical and
its shared event/audio additions present; all six new airborne steering lines
were present in the newer player motor. No duplicate port was made.

The four non-gameplay recovery branches and old-master backup were also compared
by changed-path inventories: the backup has only documentation/evidence changes;
test-applicability has tooling, tests, profiles and old policy/docs; console
research has five docs; local-artifacts has only recovery/; movement has only
prototypes/ and one doc. Their original provenance and local paths remain in the
[MetaWeave recovery receipt](checkpoints/metaweave-local-recovery-20261205.md).
Historical tooling is not current testing authorization.

Fresh SI was selectively ported from `2a8444f9d9ebf3158aa3272e13b127a60c50796e`.
The separate source branch remains recoverable; its older shared files were not
copied over current input, saves, renderer, journal, arm combat or regional hooks.
The new content uses those existing contracts. The excluded C1 source/artifact
was not inspected or used. The Campaign04 receipt explains the source-visible
junction, floor and Continue corrections made during reception.

The original Dec1 activity, orientation and atmosphere candidates and standalone
labs retain their Campaign03 dispositions. They are not newly unmerged delivered
campaign features. Existing native forest, finale, CK5, HN2, journal and NPC
components remain included. Broader missing systems and regional depth are
product development work, not a branch-recovery task.

## Evidence and preservation

This ledger records Git/source inspection. No tests, type diagnostics, replay,
browser or device play were performed. The new standalone was packaged once from
the identified source. Campaign01, Campaign02 and Campaign03 still match their
recorded hashes. Neither source inclusion nor packaging claims runtime or owner
acceptance. Pat must approve any testing before it begins.

Development-branch updates and master reception are authorized; `main` and
`gh-pages` are outside this integration and remain unchanged. No deployment or
Windows checkout synchronization is inferred from the GitHub update. Use the
current board rather than restarting a historical worker or replay instruction.
