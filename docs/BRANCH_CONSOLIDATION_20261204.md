# Branch consolidation ledger | 4 December 2026

## Scope and result

This is the source disposition of **all 49 remote branches present before this integration**, resolved from a fresh clone. The full 40-character identities are preserved in [branch-inventory.json](qa/connected-campaign-03-20261204/branch-inventory.json). The additional local receiving branch is `integrate/campaign-02-cohesion-20261204`. The [master board](MASTER_TEAM_BOARD.md) owns current work and remote status.

Master input `794d574f1ad67687bfbb8667475d7cfed96442e0` and Campaign02 backup `2c17e384e3f4c579b4d1a493b709dcae52af63a8` shared base `b2a86c82fa7f2a6376cae5dd5d937c9f8d88abb7`. Backup had four unique commits; master had seven. Merge `8ad8c041cd389849b6559259c5396706ca98da9e` retains both histories. Source `45c97c2ce4731d5160b1d82f126aad0cc88adb7d` receives compatible access CSS and identifies the combined Campaign03 artifact.

The nine Dec2 production branches have no additional delivered gameplay patch awaiting reception after that merge. Ancestry alone did not determine this: dedicated modules, shared-file hunks and recorded receiving commits were compared. Separate lab content is explicitly retained as candidate/reference work rather than declared incorporated. No branches were deleted or force-updated.

Automatic approval review rejected the initial GitHub push because this repository is public and earlier project instructions restrict public pushes. No alternate write route was attempted. Pat then explicitly approved the described GitHub development-branch update. The package and documentation were received and verified on both development branches at `790ef36ec85c0d43864f9c888a435d5dd8747e3d`; the current board records the completed receiving result. Testing, main integration and deployment are not part of that approval.

## December 2 production branches

| Branch | Inspected head | Disposition in Campaign03 | Evidence / receiving decision |
|---|---|---|---|
| `codex/bon3d-anatomy-core-20261202` | [af9206843855](https://github.com/pemunson90-cmd/Bon3D-R/commit/af9206843855545a461194725691846ddd1cd749) | Delivered gameplay incorporated | Arms/grip 3d297fd +23d4bc6, corrected arms UI bad77a3, Backhand 94df0ca, Forest Society f506a42, Root Ward 0689ff8. Dedicated modules match; shared files contain the combined extensions. |
| `codex/bon3d-coast-kitchen-20261202` | [2e03df8bc4cd](https://github.com/pemunson90-cmd/Bon3D-R/commit/2e03df8bc4cdbd476fb90836e22bc36ab7eaa6a8) | CK1 through CK5 incorporated | CK1 13dc1a5; CK2 d0671db; CK3 ef40dfa; guidance c5ca17b+d81af91; corrected CK4 e8c5562; CK5 3bff2d1 plus 5d7396d receiving/journal follow-through. Combined galley adds receiving guidance. |
| `codex/bon3d-great-beyond-20261202` | [1ea9b7cea610](https://github.com/pemunson90-cmd/Bon3D-R/commit/1ea9b7cea6105100db454731f987f42813dee339) | Observatory/finale incorporated | 61ffffd observatory, 449004a finale, e2cbb30 Poke discriminator. Shared source intentionally requires strikeKind === poke for Backhand compatibility. |
| `codex/bon3d-heights-nile-20261202` | [41c19e9f8cb4](https://github.com/pemunson90-cmd/Bon3D-R/commit/41c19e9f8cb4220f5a7b6f31bb625b3147ef972f) | HN1/HN2/facing correction incorporated | 912b779, df5ac72, 63aa502, a1728c9. Region render/linen modules match; remaining heights-nile.ts difference is a blank line. |
| `codex/bon3d-npc-return-dialogue-20261202` | [17c1d8a08c4b](https://github.com/pemunson90-cmd/Bon3D-R/commit/17c1d8a08c4bc7ba7b5363e2f1782aabb23fe421) | Delivered component incorporated | ab449b5 received as bb89a2f. NPC data and Quay modules match; shared Game retains greetings alongside forest delegates. Completed original lane. |
| `codex/bon3d-regional-journal-20261202` | [540b82ca5196](https://github.com/pemunson90-cmd/Bon3D-R/commit/540b82ca5196e4847de6a0ed6ee13a1c742616b8) | Incorporated and extended | bbe0e30 received as 0b9c04a; dba007f and later assemblies reconcile actual region IDs. UI matches; current data adds real regional outcomes/discovery. |
| `codex/dot-campaign-wave-20261202` | [21eed393d7d0](https://github.com/pemunson90-cmd/Bon3D-R/commit/21eed393d7d0fe25ba6dbb431f1467c4ac63e978) | Fully ancestral | Tip is contained in master; no unique branch source remains. |
| `codex/dot-mourning-wood-20261202` | [33ed6a8e350e](https://github.com/pemunson90-cmd/Bon3D-R/commit/33ed6a8e350e15b696607d4f57b45a5e574c39d2) | Fully ancestral | Tip is contained in master; no unique branch source remains. |
| `codex/dot-polish-wave-20261202` | [02a8716a5bd1](https://github.com/pemunson90-cmd/Bon3D-R/commit/02a8716a5bd1485c9c5a7cbfbd4ceee2c6ddd931) | Selectively incorporated; old queue superseded | 391d09c -> a289037; fd19524 ->0078b5e; 7f0fbc3 ->a545198. Common player Poke queue supersedes its touch-only queue. Preserve later Quay camera/Poke UI. |

AC `af92068`, CK `2e03df8` and GB `1ea9b7c` are newer testing-policy tips after their earlier gameplay/package receipts. They introduce no additional gameplay. The lane tips are not live worker identities.

## December 1 branches

Each lane below expands exactly to `codex/bon3d-<lane>-20261201`. All 32 are accounted for. The original [head inventory](CODEX_BRANCH_INVENTORY_20261201.md) and [native lane record](NATIVE_LANES.md) remain dated evidence.

| Lane | Inspected head | Disposition | Evidence / receiving decision |
|---|---|---|---|
| `access` | [9520703b8983](https://github.com/pemunson90-cmd/Bon3D-R/commit/9520703b89832601f5d716944b2a4439090dfd30) | Selectively incorporated, including final compatible CSS | Core controls already received; 9520703 menu, focus, scrolling and touch-size follow-through received in 45c97c2. Later phone/Poke UI retained. |
| `activities` | [a5d94b469bc5](https://github.com/pemunson90-cmd/Bon3D-R/commit/a5d94b469bc5d86cf2f75bdd5cec516671a9bb4c) | Retained distinct candidate | Three trials use src/activities and a separate controller, preview storage and b3:badge flags. Not all trial content is in the campaign; a future adaptation must use existing activities/favors. |
| `adversarial-audit` | [8e81626c630a](https://github.com/pemunson90-cmd/Bon3D-R/commit/8e81626c630ac0974c9f0dfe1880fe2360333160) | Historical research | prototypes/adversarial-audit only, pinned to Preview3. Individual findings require current-source evaluation; old absence claims are not current defects. |
| `anatomy` | [7eeee8a4170d](https://github.com/pemunson90-cmd/Bon3D-R/commit/7eeee8a4170dda8260dbe40e6760f540bf3a2831) | Standalone reference | prototypes/anatomy only; separate from delivered Dec2 anatomy-core. |
| `atlas35` | [0166a470a368](https://github.com/pemunson90-cmd/Bon3D-R/commit/0166a470a3687510c7cc9a1fd693fdc8ae41dd92) | Standalone world-concept reference | prototypes/atlas35 only; does not supply integrated regions. |
| `atlas69` | [adf9767fb7af](https://github.com/pemunson90-cmd/Bon3D-R/commit/adf9767fb7afd9363eeff0e01b1b5f80065858d0) | Standalone world-concept reference | prototypes/atlas69 only; does not supply integrated regions. |
| `atmosphere` | [30e049131dde](https://github.com/pemunson90-cmd/Bon3D-R/commit/30e049131dde8b3394db1fde453d1082182f52d3) | Deferred subsystem candidate | Own atmosphere layer and comparison-tour boot overlap shared audio/UI. Preserve candidate; do not replace current main/UI/settings with the old snapshot. |
| `camera-lab` | [55a1ef0ef527](https://github.com/pemunson90-cmd/Bon3D-R/commit/55a1ef0ef5279dada2fa81e11cd879d35cd8b617) | Standalone reference | prototypes/camera-lab only; future sightline/grace adaptations need bounded current-camera changes. |
| `dialogue` | [a188994ced0b](https://github.com/pemunson90-cmd/Bon3D-R/commit/a188994ced0b81ca10143310eb9c08c8d0dad247) | Standalone reference | prototypes/dialogue only; distinct from selected Dec2 NPC dialogue. |
| `encounter-lab` | [5479f0af916f](https://github.com/pemunson90-cmd/Bon3D-R/commit/5479f0af916f390995d60247c2c16ac21c2daf17) | Standalone reference | prototypes/encounter-lab only; attack/telegraph ideas remain selectable. |
| `expanded-world` | [d83027c3d342](https://github.com/pemunson90-cmd/Bon3D-R/commit/d83027c3d342318d09081139b2348131b826f7cc) | Fully ancestral | Preview4 d83027c is already in master history. Its artifact and creative labels remain historical. |
| `footage-review` | [8bd0b0edf523](https://github.com/pemunson90-cmd/Bon3D-R/commit/8bd0b0edf5237bee5ef9bac11ab14989cc7faf8e) | Preferred member of historical research pair | Strict descendant of inspiration-research by two commits; includes 31 additional FOOTAGE_REVIEW.md lines. No new viewing in this consolidation. |
| `forest` | [4c6e7f0a90f8](https://github.com/pemunson90-cmd/Bon3D-R/commit/4c6e7f0a90f87f9429690987af88bd41a35c9d84) | Standalone reference | prototypes/forest only. Tributary, native Forest Society and Root Ward are separately delivered implementations. |
| `frame-lab` | [c911157274c9](https://github.com/pemunson90-cmd/Bon3D-R/commit/c911157274c9375fdc36cbac917d56ff299952cc) | Standalone reference | prototypes/frame-lab only; historical scheduling experiments are not current device FPS evidence. |
| `ghost-lab` | [c3aecae949dd](https://github.com/pemunson90-cmd/Bon3D-R/commit/c3aecae949dd59dcf2877f12ad04e28a91f20611) | Standalone reference | prototypes/ghost-lab only; course ghosts are not implicitly campaign features. |
| `inspiration-research` | [74ee67b02fea](https://github.com/pemunson90-cmd/Bon3D-R/commit/74ee67b02feaa1920484052341b134e984865b69) | Preserved research ancestor | Fully contained in footage-review 8bd0b0e; preserved as the older cited research pin. |
| `interiors` | [301ee02f2dd7](https://github.com/pemunson90-cmd/Bon3D-R/commit/301ee02f2dd7fd5321d78f851f139a482c8152fb) | Selected content incorporated; alternate engine retained | Furnishings and guides received. Separate interior-game/interior-save, duplicate activities and house-tab refill were intentionally omitted. |
| `necro` | [42e7e067a45e](https://github.com/pemunson90-cmd/Bon3D-R/commit/42e7e067a45e9fcd47f4dade04ff4620436ae254) | Standalone reference | prototypes/necro only; current civic/financial/quay production does not imply full adoption of the city lab. |
| `onboarding-lab` | [e5eb6caf4d54](https://github.com/pemunson90-cmd/Bon3D-R/commit/e5eb6caf4d542d68ab374ee0900a1cd651e2bba3) | Standalone reference | prototypes/onboarding-lab only; lesson candidates must preserve earned acquisition if adapted. |
| `orientation` | [c363f7371aa9](https://github.com/pemunson90-cmd/Bon3D-R/commit/c363f7371aa908a5818292f08fb61ec22674dbd0) | Retained optional guide candidate | Own entry, storage and pause-page extension; landmark registry covers the opening geography. Useful content needs reconciliation with current journal/UI. |
| `performance` | [509d94301335](https://github.com/pemunson90-cmd/Bon3D-R/commit/509d9430133575cd0d3054a0d92ff4dcc60fcfde) | Selected implementation incorporated | effects.ts matches; batch.ts retains indexed batching/pooling with later terrain support. No missing ready port identified. |
| `prototype-gallery` | [4959a133a7dd](https://github.com/pemunson90-cmd/Bon3D-R/commit/4959a133a7dd475000266b2ac75c24462f643d98) | Retained curation tool | prototypes/prototype-gallery only. Gallery membership is not gameplay acceptance. |
| `quest-lab` | [b8df3038d1ac](https://github.com/pemunson90-cmd/Bon3D-R/commit/b8df3038d1acd09f4babcb6bd46b37aba6fd6b26) | Standalone reference | prototypes/quest-lab only; quest/resident structures remain candidate material. |
| `railpolish` | [c411f8aef221](https://github.com/pemunson90-cmd/Bon3D-R/commit/c411f8aef2212f4cb75d44ccf6043e8f7f6c72f3) | Selected implementation incorporated | cart.ts matches; Preview3 port and Preview4 turnouts account for later render differences. |
| `regionengine` | [b2ffffb5f0fc](https://github.com/pemunson90-cmd/Bon3D-R/commit/b2ffffb5f0fc6829c3fba0fee7263a38d84ac2d3) | Standalone reference | prototypes/regionengine only; alternate region/save contracts do not replace the shared engine. |
| `save-lab` | [054a29de9dd1](https://github.com/pemunson90-cmd/Bon3D-R/commit/054a29de9dd168eed3530167210ab39863a46078) | Standalone reference | prototypes/save-lab only. Current SaveSession and stale-writer warning already supersede the old claim that protection is absent; ownership remains optimistic. |
| `score-lab` | [291acd96917e](https://github.com/pemunson90-cmd/Bon3D-R/commit/291acd96917e169daf394d02946080e6dd3c8b20) | Standalone reference | prototypes/score-lab only; no new score selection or listening acceptance. |
| `soundmix` | [450c803ee76c](https://github.com/pemunson90-cmd/Bon3D-R/commit/450c803ee76c9a6ca3fde95b9030398fdcaf3ad3) | Selected implementation incorporated | Current audio retains the mix/lifecycle port and later anatomy/root sounds and regional cue routing. |
| `terrain` | [e71fc67b1cd0](https://github.com/pemunson90-cmd/Bon3D-R/commit/e71fc67b1cd06e0cd16085e79e148b6dc9551597) | Selected implementation incorporated | Shared terrain/collision/mesh batching received with later allocation/type adjustments; separate B1 boot/profile remains omitted. |
| `transit-lab` | [f248a0a6859a](https://github.com/pemunson90-cmd/Bon3D-R/commit/f248a0a6859a8e93c518d51c866c6e5a72d4f4ff) | Standalone reference | prototypes/transit-lab only; alternate route/service model is not the campaign rail implementation. |
| `vfx-lab` | [2c74087cceb1](https://github.com/pemunson90-cmd/Bon3D-R/commit/2c74087cceb1fcafcae412a0574e9b0e43d9274d) | Standalone reference | prototypes/vfx-lab only; readability/reduced-motion candidates remain available for a bounded adaptation. |
| `worldkit` | [347c56a35bda](https://github.com/pemunson90-cmd/Bon3D-R/commit/347c56a35bda14be5ae5d30ce7f40947da1fad4c) | Standalone planning reference | prototypes/worldkit only; capability witnesses do not establish current campaign geography/progression. |

## Development, policy, recovery and deployment branches

| Branch | Inspected head | Disposition | Evidence / receiving decision |
|---|---|---|---|
| `design/master-layout-20261202` | [794d574f1ad6](https://github.com/pemunson90-cmd/Bon3D-R/commit/794d574f1ad67687bfbb8667475d7cfed96442e0) | Approved development destination | Input master includes collider fix and delivery-only testing policy; remote input at audit 794d574. Pat explicitly approved the consolidation GitHub update after the initial automatic review rejection; the board records the receiving state. |
| `backup/dot-campaign-02-20261203` | [2c17e384e3f4](https://github.com/pemunson90-cmd/Bon3D-R/commit/2c17e384e3f4c579b4d1a493b709dcae52af63a8) | Fully received by merge 8ad8c04 | Four source/receipt/package commits preserved as merge ancestry. Immutable Campaign02 bytes remain; Campaign03 also contains the master-only repair/policy. |
| `design/expanded-world-20261201` | [c3af5a2a1fc7](https://github.com/pemunson90-cmd/Bon3D-R/commit/c3af5a2a1fc73324e48cb0cf4488dc374e68284b) | Historical design, selected documents recovered | Four useful design files were already identical. Two missing dated reviews recovered verbatim. Older AGENTS/HANDOFF/PDD are not merged over current rules. |
| `dev/plot-twist-20261201` | [d95153388ea2](https://github.com/pemunson90-cmd/Bon3D-R/commit/d95153388ea208e069e4b921556df55d2f8aa141) | Fully ancestral | Plot Twist creative revision already exists in master history. |
| `fix/issue-1-collider-identities-20261203` | [e88a23a616a1](https://github.com/pemunson90-cmd/Bon3D-R/commit/e88a23a616a1348200ea4fb6ec0fe1e49612aca5) | Repair incorporated; latest policy residue superseded | Source repair already merged via e34f80d. Current tip has one unique policy commit; remaining wording/attribution and blank-line differences do not justify another gameplay merge. |
| `policy/delivery-only-testing-20261204` | [794d574f1ad6](https://github.com/pemunson90-cmd/Bon3D-R/commit/794d574f1ad67687bfbb8667475d7cfed96442e0) | Identical to input master | Same head 794d574 at audit. Testing controls retained unchanged through integration. |
| `main` | [0dfd8ddd5d95](https://github.com/pemunson90-cmd/Bon3D-R/commit/0dfd8ddd5d950ecb693a34ae32a9ee27dd1eee2e) | Preserved older opening line | Separate policy adoption, no new gameplay to import. Not the current campaign destination; no main merge performed. |
| `gh-pages` | [c428d7069138](https://github.com/pemunson90-cmd/Bon3D-R/commit/c428d70691380b5b91f4ed8193332de322fbde96) | Preserved deployment history | Independent history, no merge base; latest source caption d8f894b. No deployment or branch modification performed. |

## Deliberate integration choices

- Retain the shared player Poke queue and interruption handling. The old touch-only queue would duplicate it.
- Retain the finale's explicit Poke discriminator after Backhand integration.
- Retain shared Game/Level/World region delegates, graphics recovery and SaveSession. Old isolated boot profiles and UI snapshots are not replacements for the combined path.
- Retain the combined regional journal and the renderer ownership filter for root walks; restoring old branch files would drop current outcomes or duplicate decks.
- Recover only compatible access-lane CSS from `9520703`: safe-area menus, target/text floors, scrolling, wrapping, focus and control-table presentation. The scale-aware CAM position removes the source-derived 8px CAM/Pause overlap at touch scale 1.5 while retaining later phone/Poke controls. No rendered/device observation is claimed.
- Preserve Campaign01 and Campaign02 bytes. Campaign03 has a new name, visible identity, package version and profile; one valid earlier profile imports in order without unioning lane progress.
- Recover [Claude branch review](reviews/2026-12-01-claude-look-at-codex-branches.md) and [GPT branch review](reviews/2026-12-01-gpt-review-of-64de332.md) verbatim as historical provenance. Their recommendations are not automatic current product requirements.

## Work this ledger cannot recover or establish

Fresh SI is the five-file uncommitted Windows worktree recorded in the board, absent from the remote branch inventory. No denied C1 source or artifact was inspected, used or substituted. CK6, companion, underwater and gravity foundations are undelivered; more merging does not create them.

Review covered all branch identities and changed-path inventories, applicable integration receipts, and meaningful campaign source differences. It did not provide a line-by-line design critique of every standalone prototype or decide that every candidate feature should enter the game. No tests, type diagnostics, replay or browser/device play were performed. Production packaging succeeded and is recorded in the [Campaign03 receipt](checkpoints/connected-campaign-03-20261204.md).

Future contributions should be bounded deltas from the unified development source, with affected docs updated in the same delivery. Old branches stay recoverable references. A genuinely unresolved delivery behavior may justify a proposed narrow test only after Pat explicitly approves it.

## Subsequent recovery, 5 December 2026

This is the dated consolidation ledger. The [MetaWeave recovery receipt](checkpoints/metaweave-local-recovery-20261205.md) supersedes only the old local availability status. It records the preserved fresh SI worktree, other local-only branch snapshots and artifacts, and synchronized production checkout. The Campaign03 integration was not reopened.


## Campaign04 follow-through, 5 December 2026

The [recovery integration ledger](BRANCH_RECOVERY_INTEGRATION_20261205.md) accounts
for the 17 additional refs and updated development master, bringing the observed
inventory to 66 branches. The original 49 rows above retain their Dec4 scope.
The independently recovered fresh SI source is now assembled in Campaign04;
the nine other recovered gameplay deliveries are already present or superseded
by newer shared handling. Exact package and source evidence is in the
[Campaign04 receipt](checkpoints/connected-campaign-04-20261205.md). Current receiving
state belongs to the master board. No prior test or worker instruction is revived.
