## Owner directive: delivery-only testing (2026-12-04)

Pat: "I do not want random tests and I must approve any testing before it begins".
Production, content, tweaks, fixes, edits, commits, pushes, merges and branch organization require no tests. Only a requested deliverable may justify the smallest effective verification scope after actual owner approval. A commit, checkpoint or PR is not a deliverable. Reuse applicable evidence; unchanged features need no tests without a concrete affected dependency. Do not repair production code for stale assertions or require a permanent test for every fix. After delivery, preserve useful tests and archive obsolete, redundant or dormant checks outside discovery. Never permanently delete files. Approval flags acknowledge consent and do not grant it. Keep production moving while approval is pending. Existing signing, security and product features remain intact. This directive overrides conflicting historical instructions, including delegated work and CI.

The current executable inventory and commands are in docs/TEST_INVENTORY.md. No full-suite default, watch mode, per-edit, per-commit or per-push testing is permitted. Builds, packaging and optional type diagnostics remain separate commands.

# Bon3D/R agent instructions

Preserve product behavior and historical branches. Never force-push or permanently delete files.


## Dependency selection and version checks

- Before choosing a library or changing version-sensitive code, read the project's manifest and lockfile. Check the exact API and the current stable release against official docs, release notes, and migration guides. Record the resolved version, source links, and any relevant device or runtime constraint in the handoff.
- Use the newest compatible stable release by default. If the current pin is older, favor moving forward; name the specific blocker if staying back. Keep version changes explicit in the manifest and lockfile and report what changed. Do not fold a dependency migration into an unrelated change.
- Look at beta or preview versions when they offer a concrete feature or fix worth trying. Keep the experiment on an isolated branch or build and keep the working stable baseline available. Record the benefit, risks, and rollback path before proposing adoption.
- This rule does not authorize installs, upgrades, tests, builds, commits, pushes, or changes outside the approved task.
