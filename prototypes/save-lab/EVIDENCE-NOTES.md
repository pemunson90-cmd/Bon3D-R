# Focused save lab evidence

Final focused evidence, 2026-12-01: 16 tests passed, 0 failed. Machine-readable TAP and JSON matrix diagnostics are preserved in `evidence.tap`. Tests run only from `prototypes/save-lab/evidence.test.mjs` with installed Node v24.14.1. No browser automation, cloud, dependency installation, renderer assertion, or full campaign route run.

## Evidence scope

The suite asks bounded questions about invalid payload rejection, inaccessible storage, unsupported-version protection, checksums, explicit migration, write interruptions, quarantine retention, restore/rollback, actual Game restore behavior, and prototype key isolation. Fixtures are synthetic arranged states using the real serializer. They are not playthrough claims.

Write-cut matrices count each operation's actual successful write calls, then repeat only that operation at each before, after, quota, and torn cut. After a simulated power cut the test explicitly restarts storage before inspecting the result. Torn writes are an extra corruption stress case; atomic browser writes are not claimed to tear in practice.

## Milestone 1

Command: `node --test prototypes/save-lab/evidence.test.mjs`

Initial result: 10 passed, 3 failed. Two failures exposed candidate defects: an interrupted journal overwrite lost a previous damaged snapshot, and retry after a torn rollback main restored the current save rather than the intended rollback target. Both exact failures were reported to the candidate engine worker. The third failure was an evidence assertion referencing a nonexistent `boss.friend` field; corrected to the actual `boss.state === 'friend'` contract.

Command after the assertion correction: `node --test --test-name-pattern='Real Game|Actual interrupted' prototypes/save-lab/evidence.test.mjs`

Result: both focused Game tests passed. Five real Game Continue/serialize fixture roundtrips preserved all saved fields exactly. Normal checkpoints were reached, collected items stayed hidden, defeated bosses became friends, capabilities returned, and the completed fixtures retained 40 fragments, 3 Funny Bones, 2 lore entries, and five ribs. The interior fixture restored all four favor flags and could use the actual guest badge return to Dead End. An arranged interrupted boss victory restored Legs, Wing and Heart abilities plus station A, and an ungated old World's Edge checkpoint fell back to The Old Flame with respawn grace.

Candidate engine correction and final bounded rerun remain pending at this checkpoint. This document will append the final result without deleting the initial failures.

## Final corrected candidate

The candidate worker added a redundant checksummed recovery journal at the additive logical key `bon3dr.save.corrupt.bak`, still behind the unique prototype namespace, and restored interrupted rollback intent from the journal when the main or backup write is torn. The three original logical identifiers remain unchanged.

An intermediate run after these fixes passed all 14 then-current tests. The final bounded pass added only the parent's requested both-corrupt-slots and unknown-ID boundary cases, and exercised rollback again with the journals left by two completed toggles.

Final command: `node --test --test-reporter=tap prototypes/save-lab/evidence.test.mjs`

Output was preserved to `prototypes/save-lab/evidence.tap`. Result: 16 passed, 0 failed, 0 skipped. The suite duration reported by Node was 487.5063 ms.

The matrices exercised 60 deterministic fault cuts: 16 baseline/candidate saves, 4 first saves, 12 explicit restores with previous quarantine, and 28 rollbacks covering first rollback and rollback after two completed toggles. Each matrix covers before-write, after-write, simulated quota, and torn-write faults at every write the clean probe performed. Restore preserved both the damaged main and earlier quarantine, retries recovered the exact intended payload, and rollback retained the exact former main for reversal. Two additional per-lane cases verified a thrown error after a readable durable main commit: the candidate reports success only after exact readback, while baseline reports failure despite the saved new state.

Both corrupt slots remain unchanged on read, and an impossible restore writes nothing. Compatible unknown IDs and extension fields survive the candidate storage boundary. The actual Game still owns its pre-existing reward and skill repair rules, including discarding a skill with no known supporting bone. Backend spying verified only approved namespaced physical keys, no unprefixed save access, no storage enumeration, and no deletion.

```json
{"tests":16,"passed":16,"failed":0,"skipped":0,"matrixFaultCuts":60,"gameFixtures":5,"browserObserved":false,"ownerAccepted":false,"productionIntegrated":false}
```

Hashes for the corrected-engine run above are retained here. The later harness correction below supersedes the three changed file hashes.

| Evidence input | SHA256 |
| --- | --- |
| `engine.mjs` | `0F34753ED4DDF2A30236F1F39E4E898687DB011D164B5502F4E6BAC97171762D` |
| `runtime.mjs` | `0621CC1B1DAA002145C62E61B048240374E917934115CD0A972E1CAF4883D9F8` |
| `storage.mjs` | `43171042BF95B3E6E60036324DB6BAEBE073B0B03EBF0A026C46AC22C4AC65E7` |
| `evidence.test.mjs` | `4182C6CD0E201A8C0C3330C48F549C12A70F34A91B94F8F1CFDA779A9CACC673` |
| `evidence.tap` | `E0371C1306A3A5608F3F9673157A6AEBE7E4983E0618DDDB08CEE42D1ACB89E7` |

These results establish the scoped storage and simulation outcomes. They do not establish browser persistence on Pat's device, rendered interaction quality, controller/touch feel, audio, owner acceptance, production integration, or deployment. No additional test run is needed unless relevant source changes or a new unresolved issue warrants it.

## Harness power-state correction

The integration owner found that selecting another fault through `LabKV.arm()` also cleared a denied-read state or restored simulated power. Only explicit `restart()` should do that. The owner corrected the adapter and UI, and the existing read-denial and first-save tests now assert that rearming leaves read denial and power-off state intact until restart.

The same focused command passed all 16 tests after that change, with the same 60 matrix fault cuts. The final TAP was refreshed and reports 198.3263 ms. Engine and runtime hashes above remain unchanged. These are the current changed-file hashes:

| Final evidence input | SHA256 |
| --- | --- |
| `storage.mjs` | `D50A52AA2230D4DE286810C6F2D9B88E9658D8438F405BC7F040A9E248312D5A` |
| `evidence.test.mjs` | `260BE8D020EF6CD3F91D57D10C3115C8AF0774AD865AC9A88F949C5F95CA2F25` |
| `evidence.tap` | `1945F352377F6FBFD24DD57A3C07AE4E3910E289D0707249A5F4B2266BFB4168` |
