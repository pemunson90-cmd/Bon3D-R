# Stale save session guard

Same isolated Region branch. Work follows separately committed jump and viewport fixes.

Reproduced: two Game instances sharing a synthetic KV both loaded the same save; after the first saved a new flag, the stale second instance overwrote it and returned success.

Fix: each Game now owns a SaveSession adapter. It snapshots primary and backup bytes at construction, checks both before each save-slot mutation, and tracks its own successful writes. A mismatch permanently blocks that session's save writes and wipes. Reads, hasSave and Continue do not reset ownership. A fresh page/session may load the latest save and write again. The existing saveFailed path now explains a detected conflict rather than reporting it as generic unavailable storage. Save format and namespacing unchanged.

Focused synthetic evidence: four stale-session checks passed, including newer primary preservation, backup-only conflict, no rearm through Continue, stale wipe protection, repeated owner saves and fresh-session recovery. The eight prior preview-storage checks also passed. Typecheck passed after correcting an optional event-text assertion in the new test.

Boundary: this is optimistic stale-session detection, not an atomic cross-process transaction. It blocks a stale tab when another write is already visible at the check. Exactly simultaneous localStorage writes between check and mutation would require an asynchronous lock/transaction design. No such redesign or merge policy is introduced, and no concurrency guarantee is claimed beyond the tested stale-tab sequence.

No real saves, other worktrees, main, remote repository or services accessed. No full suite or physical device testing.
