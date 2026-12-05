## Owner directive: delivery-only testing (2026-12-04)

Pat: "I do not want random tests and I must approve any testing before it begins".
Production, content, tweaks, fixes, edits, commits, pushes, merges and branch organization require no tests. Only a requested deliverable may justify the smallest effective verification scope after actual owner approval. A commit, checkpoint or PR is not a deliverable. Reuse applicable evidence; unchanged features need no tests without a concrete affected dependency. Do not repair production code for stale assertions or require a permanent test for every fix. After delivery, preserve useful tests and archive obsolete, redundant or dormant checks outside discovery. Never permanently delete files. Approval flags acknowledge consent and do not grant it. Keep production moving while approval is pending. Existing signing, security and product features remain intact. This directive overrides conflicting historical instructions, including delegated work and CI.

The current executable inventory and commands are in docs/TEST_INVENTORY.md. No full-suite default, watch mode, per-edit, per-commit or per-push testing is permitted. Builds, packaging and optional type diagnostics remain separate commands.

# Bon3D/R agent instructions

Preserve product behavior and historical branches. Never force-push or permanently delete files.
