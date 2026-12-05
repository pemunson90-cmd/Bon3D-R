# Buffered jump state guard

Baseline: f0980d4450a492f230e49a6d54a86b3400d792ec, same Region branch and clean worktree.
Reproduced six failures: queued ground/air jumps fired while dead, frozen or knocked back. Jump legality now clears the buffer when health is zero, frozen or knockback is active. Fresh presses use the same guard. Poke code is unchanged.
Focused verification: 10 passed across jump-state and selected systems checks, including normal/air jumps, landing buffer, coyote behavior and queued Poke. No full suite, saves, content or browser changes.
Next: investigate held input across viewport resize, then stale-tab saves. This checkpoint is independently portable.
