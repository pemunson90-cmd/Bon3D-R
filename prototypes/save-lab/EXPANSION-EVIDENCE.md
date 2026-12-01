# Save lab expansion evidence checkpoint

Scope: side-by-side retained failure timeline, cumulative multi-slot save journeys, realistic interruptions after atomic writes, visible repair guidance, and unchanged storage isolation. Only the expansion-specific Node evidence file will be executed in this lane. Browser use, DOM emulation, full campaign runs and remote services are excluded.

Source scaffolding is preserved in `expansion.test.mjs`. The journey and timeline modules are being implemented independently. No test result is claimed until those modules are ready and the focused command has actually run.

Planned command at the initial checkpoint: `node --test --test-reporter=tap prototypes/save-lab/expansion.test.mjs`. The completed run below supersedes that pending state.

## Completed focused run

Actually executed with installed Node:

```powershell
node --test --test-reporter=tap prototypes/save-lab/expansion.test.mjs | Tee-Object -LiteralPath prototypes/save-lab/expansion-evidence.tap
```

Result: 6 tests passed, 0 failed, 0 skipped, 196.0899 ms reported by Node. This was the first execution of the expansion evidence; no failed pass or broad repeat suite is omitted. The command output is preserved in `expansion-evidence.tap`.

The two cases each contain 22 actions: 16 writes, 4 restarts and 2 rollbacks. Both were executed for the baseline and candidate sequentially, using the same existing slots throughout each lane. That produced 88 lane operations, with 22 aligned timeline rows per case. No step reseeded its main or backup from outside the chain.

- `checkpoint-suspend`: the process stops after backup write 1. The new arrival main never lands. The prior main remains byte-equivalent as normal data, and backup holds that same prior progression. Explicit restart reads the surviving checkpoint; the next visible retry commits the arrival.
- `boss-close`: the process stops after main write 2. Main contains the Bat defeat but lacks Wing. Actual Game Continue restores the Wing bone, skill and glide capability from the recorded defeat. The saved bytes remain unchanged during that read. The recovery guide identifies the reconstructed state as requiring a separate save, and the later chain step persists it.
- Both completed chains restore `cp_pub` after rollback and reversal with all three friends, four favors, 40 fragments, 3 Funny Bones, 2 memorabilia and ordinary payload schema 1 intact. The authored write snapshots use normal checkpoint identifiers and retain cumulative collected/defeated/flag state.
- The timeline aligns operations by shared ID, retains earlier snapshots across arm/restart, records exact before/after bytes for each write, and distinguishes a rejected before-main write from a durable backup write. Later operations do not change earlier recorded evidence.
- Recovery guidance reflects power loss, valid-backup recovery, explicit repair and unsupported formats. An explicit restore produces a visible result row and a retained corruption journal.
- A throwing prior observer does not change storage results and is restored after capture. Backend spying confirms every read/write remains under the lane's unique namespace; no original key access, enumeration or deletion occurs.

```json
{"tests":6,"passed":6,"failed":0,"skipped":0,"journeyCases":2,"actionsPerCase":22,"laneOperations":88,"browserObserved":false,"productionIntegrated":false}
```

| Input or retained evidence | SHA256 |
| --- | --- |
| `timeline.mjs` | `A57F2775103F54B9F5C2ED651E5AC7DD15E787517C09ED43F5B9ED68B7429FBB` |
| `journey.mjs` | `268771CF4FE443E2CD9F38537E5E7BC1237DE7D66154E4792D31CAC019D0DDED` |
| `storage.mjs` | `63ECD7701AEDB029F331B9C10B0F0DE23C351A43E8E9AD8473EB8CA0B72CDB62` |
| `engine.mjs` | `0F34753ED4DDF2A30236F1F39E4E898687DB011D164B5502F4E6BAC97171762D` |
| `runtime.mjs` | `0621CC1B1DAA002145C62E61B048240374E917934115CD0A972E1CAF4883D9F8` |
| `expansion.test.mjs` | `A953CDF3F67F4C659B2283A36DB43A686C8DDA18DEA44BC73E3228D4334B860B` |
| `expansion-evidence.tap` | `79028412243175F9AC7931D7C8BCAA85997567A0B785411E7EE91AFC17BACB7E` |

These outcomes establish the scoped model and simulation behavior. The test uses synthetic arranged snapshots, not a campaign playthrough. It does not execute a DOM or browser, observe drawing or input feel, confirm physical-device storage, or claim owner acceptance. Root integration owns the final offline artifact and its separate packaging evidence. No further rerun is needed unless relevant source changes or a new unresolved issue warrants it.
