# Worldkit focused validation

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
