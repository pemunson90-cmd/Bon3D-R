# MetaWeave local recovery | 5 December 2026 ET

Historical checkpoint. The later [Campaign04 integration receipt](connected-campaign-04-20261205.md) records reception of the recovered source. The refs, artifact identities and evidence below retain their original date and scope. Current status belongs to the [master board](../MASTER_TEAM_BOARD.md).

## Current production source

- Start new work on `design/master-layout-20261202` or a scoped branch from its current GitHub head. Marlow's completed Campaign03 consolidation was not repeated. The pre-recovery remote and synchronized local source pin was `66a9afef7b742aa1956a7868465c6b15458b568d`; this delivery advances only current documentation.
- Production checkout: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Master-Layout-20261202`. The previous local master diverged by two documentation/evidence commits. It was retained as `backup/metaweave-master-before-campaign03-20261205` before switching the checkout. Its two untracked Campaign01/02 preview copies stayed in place and are byte-identical to the existing public artifacts. Nothing was stashed, moved, overwritten, or discarded.
- Launch locally: open `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Master-Layout-20261202/build/Bon3D-R-Connected-Campaign-03-20261204.html` in a browser. The file was not launched or rebuilt for this recovery.
- Package source `45c97c2ce4731d5160b1d82f126aad0cc88adb7d`; 1,452,013 bytes; SHA-256 `f3eb3b2f9528431583e8f7e41bc4f4ad0c96a1a5ca342e755f13a6eea58a90ad`. The local file matches the [Campaign03 receipt](connected-campaign-03-20261204.md).
- Recovery branches are preservation and selective-review references. They are not production branches, merge recommendations, runtime proof, or current acceptance.

## Fresh Scareground and Industrial Reanimation

Published the exact five-file local implementation on `codex/bon3d-scareground-industrial-fresh-20261202` at [`2a8444f9d9ebf3158aa3272e13b127a60c50796e`](https://github.com/pemunson90-cmd/Bon3D-R/commit/2a8444f9d9ebf3158aa3272e13b127a60c50796e), from original base `e2cbb305910c9b9573f5f013e1be9990092f877a`. Worktree: `C:/Users/Archi/.codex/worktrees/bon3d-scareground-industrial-fresh-20261202/Dot-Bon3D-Master-Layout-20261202`.

- New modules: `src/render/scareground-industrial.ts` and `src/sim/scareground-industrial.ts`.
- Existing integration points: `src/render/world.ts`, `src/sim/game.ts`, and `src/sim/level.ts`. All five are the actual recovered source, not a recreation.
- Source contains a ride with covered and exposed routes to a shared unloading shelter; Ringmaster, fright worker and forewoman interactions; an optional rolling chute; an arms-operated seat jig; a return belt and drive catch gated by torso form and the existing clutch; a retained service loop and Wing return. The source uses the shared rail, grip, save/flag, collider, factory and render contracts. That describes the code, not observed play.
- Status: source preserved; not integrated into Campaign03, built, tested, or played. Next scoped implementation should start from production master and port only the five-file delta where compatible. Do not import this branch wholesale or disturb existing factory routes.

## Other preserved branch heads

Exact original heads are retained on MetaWeave. Where the old commits identified a personal email, GitHub received a new commit with a no-reply author, the exact same Git tree, and an already public parent. That preserves the files and original tip reference without publishing private commit metadata. Other branches publish the exact original commit. Existing source or concepts already in Campaign03 are not being re-integrated.

| GitHub branch | Published commit | Original local tip | Contents and dependencies |
|---|---|---|---|
| `backup/metaweave-master-before-campaign03-20261205` | [`e9f9a288939ba6320c5b4eae45adffabc58ccd0c`](https://github.com/pemunson90-cmd/Bon3D-R/commit/e9f9a288939ba6320c5b4eae45adffabc58ccd0c) | `e9f9a288939ba6320c5b4eae45adffabc58ccd0c` | Two local-only evidence commits, with preserved-save Campaign01/02 observations, screenshots and dated worker-stop receipt. Historical documentation only. |
| `recovery/metaweave-bon3d-test-applicability-20261205` | [`f963c898ce40dec76b8f5f81974ab6cbdfa96fb5`](https://github.com/pemunson90-cmd/Bon3D-R/commit/f963c898ce40dec76b8f5f81974ab6cbdfa96fb5) | `de496cf8c31ef0e342f6c17833d4d1b8cc38ba7f` | Reviewed-test admission tooling, offline storage setup and dated evidence. Historical tool candidate; do not install or run it by default. |
| `recovery/metaweave-anatomy-wave-20261205` | [`3e2352f7df149b975dee81131d25eb1dfad7dbda`](https://github.com/pemunson90-cmd/Bon3D-R/commit/3e2352f7df149b975dee81131d25eb1dfad7dbda) | `3e2352f7df149b975dee81131d25eb1dfad7dbda` | Roll momentum through reassembly and Last Flight, bounded recovery Poke queue, playable and historical evidence. Compare with the shared Campaign03 player before selecting deltas. |
| `recovery/metaweave-console-research-20261205` | [`842b5a71ceb1084e4506bfc197ee16fabfe2b673`](https://github.com/pemunson90-cmd/Bon3D-R/commit/842b5a71ceb1084e4506bfc197ee16fabfe2b673) | `842b5a71ceb1084e4506bfc197ee16fabfe2b673` | Metroid transformation loops, Souls shortcuts, Banjo-Tooie rewards and N64 production notes, cited footage and routing handoff. Research, not gameplay. |
| `recovery/metaweave-feature-audio-20261205` | [`06ed80d43e61d248f42f1d141addef00a28aea3b`](https://github.com/pemunson90-cmd/Bon3D-R/commit/06ed80d43e61d248f42f1d141addef00a28aea3b) | `bea93cad48f3fae2d694e4598c8e1b99a15c1b44` | Root seating cue and isolated listening comparison. Compare the candidate timing/mix with the current root unlock sound. |
| `recovery/metaweave-feature-controls-20261205` | [`a7a1ddb331b2e16c23be8d093d9a4ecbcab889bc`](https://github.com/pemunson90-cmd/Bon3D-R/commit/a7a1ddb331b2e16c23be8d093d9a4ecbcab889bc) | `92e923a1531e5abc589398aba465f4deb07c8abb` | Airborne torso steering candidate and offline analog comparison. Compare shared player motor and control intent before any port. |
| `recovery/metaweave-feature-encounter-20261205` | [`ee4c02005e5b7352a5dcdf11dcf0a892b705ce51`](https://github.com/pemunson90-cmd/Bon3D-R/commit/ee4c02005e5b7352a5dcdf11dcf0a892b705ce51) | `9fd177e448897065446b051cb157776750f61345` | Francis charge commitment cues and isolated Yard candidate. Compare current boss states, telegraph and renderer. |
| `recovery/metaweave-feature-interior-20261205` | [`20f1858dd63fdfbc6642ea01ed14596bf1f4dfa5`](https://github.com/pemunson90-cmd/Bon3D-R/commit/20f1858dd63fdfbc6642ea01ed14596bf1f4dfa5) | `00986f2ea141422d44591cd981f8e817aa4679c7` | Counting Room trolley/scale and roof lift candidate. Campaign03 already has Counting Room functionality; keep the separate package as provenance or a selective comparison. |
| `recovery/metaweave-feature-wayfinding-20261205` | [`9cc503c94dbdb11067c060eab79697fa8c237a1a`](https://github.com/pemunson90-cmd/Bon3D-R/commit/9cc503c94dbdb11067c060eab79697fa8c237a1a) | `d0b2a384174ddf12002a0a1e140d5a5484c07546` | Timber Run boarding-ticket signage and compact readability. Reconcile the sprite/sign assets against current shared rail cues. |
| `recovery/metaweave-queue-bon3d-quay-20261205` | [`f8526c062856358ef893bbf4bbb58e176729234f`](https://github.com/pemunson90-cmd/Bon3D-R/commit/f8526c062856358ef893bbf4bbb58e176729234f) | `26faaa18fca9772f6b1eae2d9f41919068cff06b` | Quay stair, roof latch, parcel and exact route/Poke evidence. Shared Quay modules already exist in Campaign03. Reference only; do not restore older boot/input/UI. |
| `recovery/metaweave-queue-bon3d-region-20261205` | [`c7aff84cf56b6832d40acc06b236f936eed1cd7f`](https://github.com/pemunson90-cmd/Bon3D-R/commit/c7aff84cf56b6832d40acc06b236f936eed1cd7f) | `99772c5036c6a090be3c254dfa5585f66f541827` | Industrial fitting/clutch/airflow packages, viewport and storage hardening, graphics retry and Lilith cue variants. Campaign03 already retains delivered factory and system features. Select only a confirmed absent compatible delta. |
| `recovery/metaweave-revisits-wave-20261205` | [`df6cd83abb518987b74809546c3ef638fc639546`](https://github.com/pemunson90-cmd/Bon3D-R/commit/df6cd83abb518987b74809546c3ef638fc639546) | `df6cd83abb518987b74809546c3ef638fc639546` | Dead End and Civic Afterlife rail/return work, postal orders and well-roof route. Compare outcome IDs with the current civic/journal flow. |
| `recovery/metaweave-movement-20261205` | [`c409838fe4aeb3e8549e46039ac1e07688732eb7`](https://github.com/pemunson90-cmd/Bon3D-R/commit/c409838fe4aeb3e8549e46039ac1e07688732eb7) | `323541d26bf7e298dd6f137e23602ae32dbcc4cd` | Standalone roll route and Poke timing benches. Separate prototypes, not current controller settings. |

### Original local checkout paths

- `backup/metaweave-master-before-campaign03-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Master-Layout-20261202`.
- `recovery/metaweave-bon3d-test-applicability-20261205`: `C:/Users/Archi/.codex/worktrees/bon3d-test-applicability/Dot-Queue-Bon3D-Quay`.
- `recovery/metaweave-anatomy-wave-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-anatomy-wave-20261202`.
- `recovery/metaweave-console-research-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Console-Research-20261202`.
- `recovery/metaweave-feature-audio-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Feature-audio-20261202`.
- `recovery/metaweave-feature-controls-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Feature-controls-20261202`.
- `recovery/metaweave-feature-encounter-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Feature-encounter-20261202`.
- `recovery/metaweave-feature-interior-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Feature-interior-20261202`.
- `recovery/metaweave-feature-wayfinding-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Feature-wayfinding-20261202`.
- `recovery/metaweave-queue-bon3d-quay-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Queue-Bon3D-Quay`.
- `recovery/metaweave-queue-bon3d-region-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Queue-Bon3D-Region`.
- `recovery/metaweave-revisits-wave-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-revisits-wave-20261202`.
- `recovery/metaweave-movement-20261205`: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Movement-20261202`.

## Standalone artifacts and unpublished drafts

The isolated [artifact branch](https://github.com/pemunson90-cmd/Bon3D-R/tree/recovery/metaweave-local-artifacts-20261205) is `recovery/metaweave-local-artifacts-20261205` at [`aee8e6c659ceaaaeb35fb191ac17694d99ef358d`](https://github.com/pemunson90-cmd/Bon3D-R/commit/aee8e6c659ceaaaeb35fb191ac17694d99ef358d). It contains 179 unique files: 159 from the initial inventory, 14 ignored prototype outputs and 6 distinct research checkpoint files. Initial inventory: 236 file entries; 56 matched already-public blobs and 20 duplicate local entries matched another archived file. The original research ZIP stays local; 53 of its 60 members already matched GitHub, 6 project research files are archived individually, and one worker-admission record stays local. Both inventories preserve exact original paths, file sizes, Git blob identities and disposition:

- [Initial inventory](https://github.com/pemunson90-cmd/Bon3D-R/blob/aee8e6c659ceaaaeb35fb191ac17694d99ef358d/recovery/metaweave-20261205/artifact-inventory.json)
- [Supplemental inventory](https://github.com/pemunson90-cmd/Bon3D-R/blob/aee8e6c659ceaaaeb35fb191ac17694d99ef358d/recovery/metaweave-20261205/supplemental-inventory.json)

The inventory compared 59 accessible Bon3D/R working directories in 18 Git stores, their local heads, relevant ignored standalone outputs, and the prior 49-branch remote ledger. It also checked the three project bundles outside worktrees; their referenced tips are already public or recovered above. Backup data is not evidence that old functions are present in Campaign03.

## Boundaries and carry-forward

- The previously excluded C1 pair and its exact paired artifact were not opened, copied, pushed, or used to derive the fresh SI source. Its worktree remains in place.
- Raw local worker logs, preflight receipts and admission metadata are not public deliverables. They remain where they were. No historical worker session was restarted. Historical stop evidence remains in the old master backup and the dated board.
- No recoverable CK6, traveling companion, underwater movement, or shared local-gravity implementation was identified in the inspected worktrees and branches. They remain development gaps, not restoration tasks or proof of absence on another machine.
- No tests, diagnostics, gameplay, replays, rebuild, force push, permanent deletion, main merge, or deployment.
