# Input and save hardening delivery

Branch: `codex/dot-queue-bon3d-region-20261202`, same local Region worktree. Verified clean start `f0980d4450a492f230e49a6d54a86b3400d792ec`.

Separate portable checkpoints, in order:

- `d7b0b54768732e274a2d873af101340b4f7a74a7`: [jump legality](jump-state-20261202.md). Reproduced six failures before fixing buffered ground/air jumps while dead, frozen or knocked back. Normal jumps, air jumps, landing/coyote behavior and Poke buffering preserved. Ten focused checks passed.
- `952159d0899cd30a7dd5691323bb9e3af21362e3`: [viewport interruption](viewport-input-20261202.md). Reproduced four resize/orientation/controller failures. Old gestures and edges cancel; a held pad must return neutral. Bindings unchanged. All 17 input-file checks passed.
- `afb381c278f7805c94502e7a362a89fac1ffeb58`: [stale save guard](stale-save-20261202.md). Reproduced overwrite by a stale Game session. Save-slot changes now block stale writes and wipes until a new session. Conflict feedback tells the player the recovery consequence. Four targeted stale-save checks plus eight prior storage checks passed.

Actual offline build: two browser tabs in one disposable context, sharing only seeded synthetic progress. Newer save survived the stale tab's rejected write; conflict feedback appeared; reload continued the newer state and saved successfully. Real viewport resizing cleared held keyboard movement/jump. Synthetic pad resumed only after neutral. No page errors or HTTP requests. [Receipt](../qa/input-save-hardening-20261202/receipt.json).

Typecheck and production standalone build passed. No full suite, external services, blocked browser actions or physical hardware testing. Prior tracked standalone artifacts were hash-compared against the starting commit and are unchanged. No real player save profile, other worktree, main or remote repository was modified.

Scope boundary: stale-session checks are optimistic and synchronous. They do not provide an atomic lock against exactly simultaneous cross-process writes. A transaction/locking redesign is separate from this verified stale-tab sequence. No automatic save merge or overwrite recovery is attempted.

Next executable action: integration owner can port each fix commit independently, then run its listed focused checks. Any requirement for atomic simultaneous writers needs a decision on asynchronous save transactions before expanding this guard. No port performed here.

Artifact: [local hardening 01](../../build/Bon3D-R-Input-Save-Hardening-20261202-01.html), 1273074 bytes, SHA-256 `56a95943037ce14b6a3cf121b26130b2ec8110e0ac91f77bd2ed464c1f4bc378`. The content title remains Industrial Readability 02; filename/hash distinguish the hardened build.
