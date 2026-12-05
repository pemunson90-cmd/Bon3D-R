# Connected Campaign04 | 5 December 2026

Marlow completed the recovery integration under Pat's instruction to finish the
existing branch consolidation and keep documentation current. Development target:
`design/master-layout-20261202`; receiving branch:
`integrate/campaign04-recovery-20261205`. The [master board](../MASTER_TEAM_BOARD.md)
owns the actual receiving state. This receipt identifies the combined artifact
and the work included in it; full-game acceptance remains separate.

## Exact source and artifact

| Item | Identity |
|---|---|
| Development master input | `95e007b547a4c085e637010f5f7025da31c86f88` |
| Independently recovered fresh SI source | `2a8444f9d9ebf3158aa3272e13b127a60c50796e` |
| Resumed integration input | `6314bb328268475076fa77ce18ec134f4702ace3` |
| Application and packaging source | `e032785b74c9a108077a4a8d9c3dde2be4ad6a7a` |
| Application tree | `f18c34e93351653db853120c0cf7fc82352ba5d4` |
| Visible build identity | `Connected campaign 04 \| 2026-12-05 \| integrated prototype` |
| Package version | `0.2.0-campaign.4` |
| Standalone | [Bon3D-R-Connected-Campaign-04-20261205.html](../../build/Bon3D-R-Connected-Campaign-04-20261205.html) |
| Bytes | `1469105` |
| SHA256 | `635831ab072fb0e2e31d5bec849b40be18ecc47f4dfc003c831fa8c73fc32c2d` |
| Save prefix | `connected-campaign-04-20261205.` |

`npm run single` completed with Vite 8.4.0, **96 transformed modules and two
inlined assets**. [Exact packaging output](../qa/connected-campaign-04-20261205/packaging-output.txt)
is retained. Node was v24.22.3 and npm 11.19.1. Locked dependencies were installed
with `npm ci --ignore-scripts --no-audit --no-fund`; no dependency version changed.
No test, type diagnostic, replay or game execution formed part of packaging.

The build ran on local preparation commit
`f22deffaaec5e43c62eefc53e4028237cfc8685e`. The authenticated GitHub connector recorded
the exact same tree as `e032785b74c9a108077a4a8d9c3dde2be4ad6a7a`; metadata differed,
source bytes did not. The local preparation branch is retained as
`archive/local-campaign04-preparation-20261205`. Shell Git had no write credentials;
the already authorized connector published the source with a guarded fast-forward.
The later package and documentation commits do not alter the application tree's
source files or require another build.

## Source received and retained

The five-file fresh recovery is documented in the [MetaWeave receipt](metaweave-local-recovery-20261205.md).
Its new simulation and renderer modules were selected into current production;
its older shared-file snapshots were reconciled with the existing Game, Level and
World contracts. The excluded C1 source and paired artifact were not inspected,
copied, hosted or used to derive this integration.

Campaign04 retains Campaign03's opening, city, Quay, forest inhabitants, Root Ward,
arms/Backhand, hotel and proofing cellar, Heights/De Nile, observatory, actual
ending, regional journal, collider repairs and access-menu improvements. The nine
recovered gameplay branches contain no further compatible feature delta awaiting
reception. Their actual source hunks are present or superseded by newer shared
implementations. The [recovery integration ledger](../BRANCH_RECOVERY_INTEGRATION_20261205.md)
records all dispositions and exact heads; the [detailed seven-branch comparison](../qa/connected-campaign-04-20261205/recovery-source-audit.md)
retains the additional source findings. Separate research, tools, movement benches
and archived artifacts remain preserved on their original recovery branches.

## Added connected content

- Financial Crypt has a public Scareground entrance. The park contains boarding,
  a covered fright route and exposed drop using the shared cart, a common unloading
  shelter, an ordinary foot return, and an optional torso baggage run.
- Ringmaster, living fright worker and press forewoman interactions describe and
  respond to the seat-dispatch problem. This is provisional present-day authored
  content, with its limits recorded in [continuity](../CONTINUITY.md).
- The original Industrial fitting floor and the park both connect to a new
  production floor. Acquired original arms haul the seat jig; torso form and the
  existing fitted clutch reach and release the inside drive catch.
- Restored dispatch turns the waiting seats, animates the drive and cargo, lowers
  a physical loading bridge, opens the two-way service corridor and enables an
  extraction draft. Wing reaches the inspection walk and earns the overhead
  return above the park entrance. Public exits remain available before repair.
- The journal registers the actual ride, baggage activity, dispatch and overhead
  return outcomes plus three finite fragments and one Funny Bone. Intermediate
  jig/catch flags and repeated door use are not extra completed quests.

## Integration corrections and source coherence

| Source issue | Receiving correction |
|---|---|
| Region collisions and classification | Dedicated `si_` Builder identities and SI zone detection before broader legacy guards; existing region geometry and IDs remain separate. |
| Shared belt ownership | One authored entry in `BELTS` supplies transport, floor and tread rendering. The new factory floor is split around its footprint. Level construction does not append repeated global belt entries. |
| Premature ride credit | `siArrive` awards completion only for actual arrival at `si_unload` from `si_entry`; station discovery or boarding at unloading does not count. |
| Rail merge could loop toward boarding | Both approach legs now face the unloading spur. The shared direction filter rejects the reversed alternate branch at the merge, while the return journey retains its branch choice. The fork UI identifies the default covered route. |
| Continue left the cart at another station | The existing station registry maps a saved station checkpoint to its visible parked cart, including both attraction stations. Boarding continues through the common `board()` path. |
| Coplanar floor inserts | Boarding, public walkway and baggage catch inserts sit 0.03 above the underlying surface, avoiding exact duplicate top planes. |
| Capability and state coherence | Pause objective explains the original-arms dependency. Shared grip/clutch/form actions govern the machinery; the same saved flags drive bridge collision, visuals, dialogue, shortcuts and journal. |
| Audio and presentation | SI zones use the existing attraction/works context tracks and fog/tint routing. The region renderer owns the people, jig, seats, machinery and moving bridge; existing camera and input paths remain. |

These findings come from source and Git inspection, including the rail selector's
direction calculation and renderer geometry ownership. They are not observed
gameplay or visual results. No new control action, save schema or alternate engine
was introduced. Scope remained the recovered feature and its shared connections.

## Save continuity and preserved artifacts

Campaign04 keeps its own valid primary/backup save first. Otherwise the existing
importer tries Campaign03, Campaign02, Campaign01 and the older connected profiles
in order. It imports valid slots from one source profile, never a union of separate
lane progress. Earlier profiles and damaged bytes remain under the existing
preservation rules. Import requires the earlier profile to be available in the
same browser storage origin; moving to another browser or file origin may isolate it.

| Preserved artifact | Bytes | SHA256 |
|---|---:|---|
| Campaign01 | 1,441,732 | `587da2dca8d30d44e62b55fa4408041a61915dcaeae2e94b1e38b539636978a7` |
| Campaign02 | 1,451,142 | `ad5759cad234f6473ba318d12b219ab5d179e2719930103ea543c43ae5869ea9` |
| Campaign03 | 1,452,013 | `f3eb3b2f9528431583e8f7e41bc4f4ad0c96a1a5ca342e755f13a6eea58a90ad` |

All three matched their recorded bytes after packaging. The [identity record](../qa/connected-campaign-04-20261205/artifact-identities.json)
also includes Campaign04. The packer continues to refuse overwriting a named
candidate with different bytes.

## Documentation and delivery boundaries

README, HANDOFF, baseline, QA, the single current board, route map, specification,
PDD follow-through, decisions and continuity are aligned with Campaign04. Previous
current documents are preserved verbatim under [Scrap/docs-20261205](../../Scrap/docs-20261205/README.md).
Older Campaign03 and recovery receipts keep their original claims and evidence
with dated links to this later reception. No test policy or inventory change was
needed; no new tests were added.

The approved delivery is the integration branch and development master. `main`
and `gh-pages` remain unchanged and no deployment was performed. Updating GitHub
does not update the Windows MetaWeave checkout; its last observed Campaign03 sync
remains historical recovery evidence. This delivery's local checkout is
`/workspace/scratch/5f65b651e885/Bon3D-R`.

## Evidence limits and remaining product work

**NOT RUN:** tests, type diagnostics, replays, browser/native gameplay or device
checks. Pat must approve any testing before it begins. The new evidence is source
reconciliation, successful production packaging, artifact identities and guarded
remote reception. Lack of new tests is not an integration blocker under P58.

Historical Campaign01 and Campaign02 route receipts remain tied to those exact
artifacts. They do not establish runtime acceptance of Campaign04. Broader
regional depth, companion, underwater movement, shared local gravity, native and
physical input/audio/feel acceptance, meaningful first-time 30+ hour completion
and Pat's full-game acceptance remain product work. Fresh SI recovery, source
integration and packaging are now delivered parts of this bounded assignment.


## Receiving result

Package/documentation checkpoint `bebac2f44b995f0861b00777c9b15fd143380d24` was
published on `integrate/campaign04-recovery-20261205` and received by guarded
fast-forward on `design/master-layout-20261202`. A fresh GitHub comparison
reported identical branches at that commit, with zero ahead/behind commits.
The received tree is `750bc1a4c0e38ae1cee90a3537e514884b99036b`, identical to local
package preparation `0a70bb9a6c3c30eb6d63dadae248bbb5c8142e6e`. The artifact's Git blob
is `5aab96fb3097dd6e58fa9abc9b2b344a8e3c6804`; its SHA256 remains as recorded above.
This final receiving note and board update are documentation-only follow-through.
The integration, package and documentation assignment is complete. Broader
full-game requirements remain as recorded on the board.
