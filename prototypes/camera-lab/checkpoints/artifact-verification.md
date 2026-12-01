# Packed artifact smoke verification checkpoint

- Scope: local `Camera-Lab.html` startup and interaction wiring through a Node VM with minimal DOM and WebGL API doubles.
- Source: `verify-artifact.mjs`. Evidence: `evidence/artifact-verification.json`.
- Checks target packed-script startup, two equal viewports over one scene, view switching, comfort controls, keyboard movement/jump, control focus, blur and pause, explicit lock and manual release, mock controller disconnect, touch pointer cancellation, practice reset, recorded-route replay/export and absence of network/storage requests.
- Limits: no browser was opened. Shader compilation/linking are stubbed. No GPU pixels, hardware input, Fold7, performance, audio or comfort evidence is produced.
- First milestone: all 11 initial packed integration checks passed on artifact SHA256 `5e49612c32db75504fbe3c5e915e0962d1b7f809b75e30006c5fdd99387a1909`.
- Final milestone: all 13 scoped checks passed on the 71,278-byte artifact SHA256 `3f2ecf6dfbf869b2333a8bb7aff9b4232a9f140cf4f8359993a1ab0976919155`.
- Replay result: 188 captured simulation steps replayed with zero end-position error, matching gates and falls. Replay resumed from pause, paused during playback, ignored live movement/look, restored recorded distance control state and exported two camera summaries.
- Substep jump result: a press across 1 ms, 1 ms and 7 ms animation intervals remained pending until the first simulation tick, then raised the displayed hero mesh by 0.0651 m. No edge was lost between fixed ticks.
- One intermediate replay pause assertion read a stale HUD map point. The harness now allows the 10 Hz HUD update to complete before measuring pause stability. This was a fixture timing correction; no product change was needed.
- Next executable action: parent includes this evidence in delivery documentation. No additional verification is needed without a source change or a new unresolved question. Actual browser/device acceptance remains pending.
