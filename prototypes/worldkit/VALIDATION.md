# Worldkit focused validation

## Expansion 0.2.0, 2026-12-01

Final offline artifact: `Worldkit.html`, **118,853 bytes**, SHA256
`e50b97e64705395077a8ae6b2381ef4f3a56749c4a9e621b8497111b580cf2bb`.
It contains five samples and four inline scripts. Source baseline for this expansion is local
commit `ea49be3446bfddb4f4d32bb6621283ccca6d7951` on `codex/bon3d-worldkit-20261201`.

| Actual command | Result | Console record |
| --- | --- | --- |
| `node --check prototypes/worldkit/app.js` | Passed, exit 0 | No diagnostic output |
| `node prototypes/worldkit/build.mjs` | Passed, five embedded samples | Artifact size/hash above |
| `node prototypes/worldkit/verify.mjs --artifact` | 18/18 passed | `expansion-model-evidence.txt` |
| `node prototypes/worldkit/verify-authoring.mjs` | 10/10 passed | `expansion-authoring-evidence.txt` |
| `node prototypes/worldkit/verify-ui.mjs` | 25/25 passed | `expansion-ui-evidence.txt` |

The model checks preserve all original coverage and validate Survey Yard's intended defects, then
apply its five documented repairs in memory. The original sample remains 80 nodes/125 routes,
75 reachable, 8 errors and 2 warnings, with 447 admitted search states. The repaired candidate is
80 nodes/126 routes, 80 reachable and zero graph findings. Canonical roundtrip remains byte-stable.

Authoring checks cover all three built-ins, anchor connection, instance ID/capability isolation,
rotation/translation of nodes and ordered bends, failed insertion atomicity, capture/import/export,
external prerequisite preservation, malformed prefab rejection, before/after entity fields,
order-insensitive comparison and duplicate-ID ambiguity rejection.

Action checks execute actual handlers in the Node DOM stub. In addition to the 16 original paths,
they cover prefab insertion/undo/redo, collisions, captured gated route reuse, local prefab file
imports and malformed imports, library persistence, numbered issue filters, missing-endpoint
location focus, label/pin view-only changes, named pinned comparison, exact exported candidates,
Locate and redo invalidation after a new edit. These are **not** rendered browser observations.

The evidence worker initially encountered a VM cross-realm array assertion mismatch while adding
the larger-sample check; the test comparison was corrected to compare host arrays. It then passed.
No production model fix was attributed to that test-only mismatch. No application test suite,
game build, browser engine, cloud access or paid service was used.

Scoped coherence: prefab operations update candidate nodes/routes/grants and rendered selection as
one undoable edit; exported candidates remain schema 1 with no prefab/history metadata. History
records applied document edits and compares semantic fields; camera/selection/export operations do
not alter it. Issue list numbers match map pins and filters, missing endpoints use known geometry,
and selected issues frame coordinates. Synthetic sample districts and faults add no game lore.
Physical path acceptance, visual legibility, real pointer/touch behavior and native download
delivery remain unobserved under the prior browser denial.

The pre-expansion source/build was preserved first as milestone 3, the integrated expansion as
milestone 4, and final source/docs/evidence as milestone 5. Independent ZIP CRC, path and SHA256
verification is recorded in `expansion-checkpoint-evidence.txt`. Historical evidence below applies
only to version 0.1.0.

## Preserved 0.1.0 evidence

This instrument authors candidate route graphs. It does not load into the game or establish that
terrain, jumps, checkpoint landings, collision, camera clearance or encounters are playable.

## Evidence command

Run from this checkout with installed Node:

```powershell
node prototypes/worldkit/verify.mjs
# After building the standalone output, include static packaging evidence:
node prototypes/worldkit/verify.mjs --artifact
node prototypes/worldkit/verify-ui.mjs
```

The runner uses Node built-ins only. It reads Worldkit's own model and local JSON samples. It does
not start a server, browser, game build, game test suite, network request or automatic hook.

## Bounded questions

- Can a directed route reach its checkpoint, including a returning detour that grants a gate key?
- Do self-locked and circular capability dependencies remain blocked?
- Can mutually exclusive one-way branches incorrectly pool their capabilities?
- Are unknown capability references, missing endpoints, duplicate identifiers and disconnected
  checkpoints reported against the affected entity?
- Do imported coordinates reject strings, null, booleans and other non-number values?
- Is candidate JSON deterministic across equivalent entity/set orderings and reimport?
- Is route control-point order preserved, and are validation/export non-mutating?
- Do all documented local samples parse, report their intended conditions and roundtrip?

## Execution status

On 2026-12-01, installed Node v24.14.1 completed all 16 model/sample checks and the standalone
packaging check with exit code 0: **17 / 17 passed**. Console evidence is retained in
[`validation-evidence.txt`](validation-evidence.txt).
The sample assertions check their intended findings, not only whether parsing succeeds.

| Sample | Reachable nodes | Errors | Warnings | Observed graph result |
| --- | ---: | ---: | ---: | --- |
| `opening-act.json` | 15 / 15 | 0 | 0 | Opening progression and return loop reachable |
| `interior-loops.json` | 7 / 7 | 0 | 0 | Interior transitions and reward shortcuts reachable |
| `broken-gates.json` | 2 / 6 | 9 | 7 | Missing endpoint/capability/provider, locked reward and disconnected checkpoint detected |
| `one-way-trap.json` | 3 / 4 | 1 | 1 | One-way key branch cannot unlock the other branch |

The one-way sample is also repaired in memory by making `key_drop` bidirectional. Validation then
reports valid, reaches `cp_locked`, and returns the witnessed walk
`key_drop -> key_drop -> right_path -> key_gate`. The sample file is not modified by verification.

Static standalone packaging evidence passed with `--artifact`. That check parses all three inline
scripts, rejects external asset references, requires the network-blocking policy and compares all
four embedded samples with their source JSON. It does not execute the application DOM or a browser.

Scoped source inspection confirmed the search only lets supersets dominate states at the same
node and suppresses definitive unreachable diagnostics when its search limit is reached. The
acquired-capability union is reported for information; traversal gates use each walk's inventory.

The final action-wiring check executed the actual application event handlers in a hand-built Node
DOM stub: **16 / 16 passed**, exit code 0. Console evidence is in
[`ui-evidence.txt`](ui-evidence.txt). It exercises default/sample opening, node rename with start and
route reference updates, checkpoint and gated-route creation, ordered bends, undo/redo, malformed
bend rejection, coordinate/catalog rollback, keyboard movement, out-of-range drag rollback,
deterministic export/reopen, draft save/restore, malformed/unsupported imports, candidate-bound
reports and cancelled replacement. The stub does not render pixels or operate a browser.

Final built identity: **Worldkit 0.1.0**, `Worldkit.html`, 66,441 bytes, SHA256
`a70b01f63a91420b08f9b37b03956cd836812f1f5f0c7a2b85b7484c36e008f9`.
All model, sample, static packaging and action checks above ran against the final source and
repacked artifact. No game tests or application build were run. The Node-only ZIP checkpoints
preserve relative source paths; independent Python `zipfile` integrity and SHA256-manifest checks
are the final recovery verification, recorded in `checkpoint-evidence.txt`.

Scoped Coherence Pass: editable model fields feed the same renderer and validator; unique node
renames update endpoints and start, while ambiguous duplicate IDs retain old references. Plan
and elevation movement share the numeric coordinates and bounds. Validation findings select
their entities, incomplete analysis is labeled unknown, and the inspector exposes concrete
walk witnesses. Export and draft operations serialize that same model. Graph progression does
not imply physical simulation, game checkpoint safety, controller/audio behavior or game saves.
This is source/action evidence, with actual presentation still outside the observed boundary.

## Acceptance boundary

Browser permission was denied in other lanes. No browser engine or alternative browser-control
path is used here. Actual screen presentation, direct file opening, pointer dragging, touch,
keyboard interaction and download behavior remain unobserved until the owner permits and performs
that acceptance. Static or Node evidence must not be described as browser acceptance.
