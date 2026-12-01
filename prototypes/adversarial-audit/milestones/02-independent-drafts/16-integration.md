# 16 | Integration and promotion

Scope: read-only integration audit requested by the root for the Astra adversarial audit. Actual model context is the inherited Codex GPT-6 agent. Candidate is `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`. No runtime, tests, network or product edits.

## Authority and ancestry

PDD v0.3 P03/P08/P13/P14/P16/P24 and §9.2 establish actual rail branching, the three friendships, touch and Xbox support, configuration traversal, the practical greater-world gate, and native WebGPU. P30-P38 and v0.4 §15/§18 add the post-playtest fixes and starter sandbox while preserving the old route and saves. X51-X59 implement Preview 1, X60-X63 select Preview 2 modules, and X64-X66 authorize the three bounded Preview 3 ports. Handoff language about uncommitted changes predates the current Git pin. The human playtest's exact build identity is unknown.

The local chain is `d8f894bf77a6ce4df2dcd9ed837718934f0a0021` through the design/docs commits to `07f9a863bb56c8155aa5f7c257e669888c6e9634` (Preview 1), `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9` (Preview 2), `968b2d885c9e2283698cd9a9505b7dcf0eadb70b` (Preview 3 ports), then `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20` (six controls CSS lines). The expanded-world local ref points to the same pin. The only local remote-tracking ref observed was the design branch. Public deployment and remote candidate identity cannot be inferred.

Independent exports `c411f8aef2212f4cb75d44ccf6043e8f7f6c72f3`, `b8ddac249dce1642c0daa0f5f8744b67757b5f43`, and `450c803ee76c9a6ca3fde95b9030398fdcaf3ad3` are provenance claims in the input manifest. All three objects were unavailable in the local Git store. This is an adapted port, and no ancestry claim follows from its manifest.

## Material seams

1. **Keyboard focus can replace the pending mouse click's row (P1, A14/X65).** Open Options with a mouse and aim at a different focusable row. Preview 3 assigns every interactive row a tabindex and makes its focus callback rebuild the entire menu (`src/ui/ui.ts:264-286`), even when the captured pointer-down flag is true (`src/ui/ui.ts:85-86`). A pointer-induced focus before click can detach the row and its slider track before activation (`src/ui/ui.ts:297-303`). The flag only gates automatic DOM focus and device redraw (`src/ui/ui.ts:129-132,312-314`). The actual browser outcome is a source-based risk. Update focus in place or defer structural redraw through click/pointer cancellation, then check click and touch on a nonfocused option.
2. **Artifact and source identity are recoverable, staging notes are stale (P2, A17).** Current HTML hash is directly inspected and matches `docs/qa/v02b-preview3-milestone.json`. The committed six-line CSS fix follows the commit that stored the HTML. Existing QA logs document the build and headless checks. The audit checkout has no recovery ZIP or fresh tape path. Cite actual committed IDs and independently verify any recovery files from the granted world checkout when gate review needs them.
3. **Preserve the single canonical world/save/UI path (P1, P03/§15/§18/X58-X66).** Preview 3 changes none of `sim/save.ts`, `sim/interiors.ts`, `sim/level.ts` or `ui/settings.ts` relative to Preview 2. It does change the shared main loop, menus, rail pose and audio lifecycle. Future imports must adapt those interfaces and preserve the world, favor flags, legacy jank setting and existing named choices. Earlier port choices in `docs/NATIVE_LANES.md` already specify retained content and omitted parallel namespaces.

## Coverage and verdict

See the companion CSV for row-level authority, acceptance and source evidence. Existing `docs/qa/v02b-preview3-affected-output.txt` and `docs/qa/v02b-preview3-campaign-output.txt` directly show 45 synthetic/headless checks and 8 completionist checks reported passed in the world checkout. The committed standalone file is present and identified by hash. Runtime launch, both backends, physical Fold7/Xbox, assistive technology, audio, owner acceptance and deployment are separate, unverified outcomes for this pin. Preserve the committed candidate while reviewing cross-layer counterexamples before wider promotion.
