# Viewport input interruption

Reproduced with fake DOM, touch pointers, keyboard and controller: resize and visualViewport resize retained held movement; orientationchange retained a queued jump; a held pad resumed movement immediately.
Viewport interruption now releases old gestures and pending presses, clears camera deltas and waits for controller neutral. Bindings and ordinary input behavior unchanged. Existing lock toggle preference remains deliberate state.
Verification: all 17 focused input tests passed, including four new viewport cases and existing simultaneous touch, disconnect and input edge cases. Typecheck passed. Synthetic verification only, no physical fold/controller claim.
Next: investigate stale-tab save writes. This checkpoint is separately portable.
