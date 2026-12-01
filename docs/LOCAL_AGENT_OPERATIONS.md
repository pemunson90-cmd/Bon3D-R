# Local agent operations and hook candidates

## Actual local inspection, 2026-12-01

- The isolated clone contains one registered worktree on `codex/bon3d-expanded-world-20261201`,
  initially clean at prepared commit `28221a2`. No other checkout was changed.
- `.git/hooks` contains sample hooks only. `git config --show-origin --get core.hooksPath` returned
  no configured path. No project hooks, automatic tests or persistent services were added.
- Existing Development Flight Recorder is under `Documents/DevFlightRecorder`. Its configured
  discovery root already includes `Documents/Codex Homebase C` with depth 3, covering this checkout.
  The local health request was denied by socket permissions and scheduled-task inspection was
  denied by CIM access. Coverage is configured; actual running capture was not verified.
- Existing Codex configuration has a `notify` command using the installed application's
  `codex-computer-use.exe` with `turn-ended`. It was reused as configured. Notification delivery
  cannot be claimed from configuration alone. No duplicate notifier was installed or sent.
- Git fetch was denied when opening `.git/FETCH_HEAD`; the requested prepared commit was already
  present. Git recovery is delegated to Dot in `DOT_GIT_HANDOFF.md`, with named paths and only the
  implementation branch authorized. This session did not bypass the read-only Git boundary.
- Network dependency installation was unavailable. The existing Bon3D-R dependency directory was
  copied locally from the other checkout after confirming identical lockfile SHA256
  `815DFA846F0082CFB8365E58BC5D14F5E4FA35269056CC565B24819DFEB5C141` at launch. That checkout was
  read only. Package version subsequently changed locally; dependency versions did not change.

Useful additions remain the read-only session identity check and a repository-scoped branch guard
described below. Neither is needed to finish this preview, and this session was not authorized to
change global hooks, services or recorder settings. The active checkpoint and explicit Dot commands
provide the immediate recovery record. No Claude process was launched.

Historical proposal follows unchanged.

2026-12-01. Proposal for Astra to inspect and implement locally where safe; no PC access or hook installation from Marlow. Do not delay playable work for optional infrastructure.

## Existing infrastructure first
Inspect installed Development Flight Recorder (https://github.com/pemunson90-cmd/dev-flight-recorder), its actual configuration, status and watch roots. Its README describes passive Windows Git/file/Codex/Claude history monitoring, encrypted text snapshots, secret exclusion, and private Tailscale dashboard. It installs no agent hooks. Add Bon3D-R to an existing discovery root or explicit watch root only if not already covered; preserve config and backup before any change. Verify the actual recorder sees repo and worktree, not merely that a config was edited. Do not expose private dashboard publicly. Reuse existing stop notifications where present; inspect their actual delivery, avoid duplicates. Do not start Claude.

## Proposed lightweight hooks (priority order)
1. Session start: read-only project identity, branch, HEAD, dirty status, current handoff path; warn if wrong branch/worktree or stale checkpoint. Do not fetch, switch, reset, or run tests automatically.
2. Stop/session end: record timestamp, session identity, branch, HEAD, dirty paths (not contents), last known task state; notify owner using existing local notification channel if available. Distinguish turn stop from actual session/process exit. Use existing recorder/process supervision for exit events when available; deduplicate notifications. Never claim delivered unless channel confirms. Do not commit/push or keep agent alive automatically.
3. Git pre-push: repository-scoped guard against unauthorized main/gh-pages writes and force/destructive ref updates; inspect existing hooks and core.hooksPath before proposing. Do not overwrite shared hooks. No automatic tests/builds, no network queries, no destructive actions. Fail safely with clear manual recovery and legitimate owner-approved release path. Explicitly distinguish local guard from remote branch protection.
4. Optional pre-tool warning: use installed Codex hook schema to flag potentially destructive commands and unauthorized test/build invocations. Prefer warning or narrowly scoped prevention, not brittle regex blanket blocking. Never claim hook is a security sandbox; shell aliases, nested scripts and other tools can bypass naive matching. No secrets or command argument logging by default.
5. Optional post-commit reminder: check affected docs/status freshness and print concise reminder. No automated edits, recursive commits or expensive model calls.

## Local installation gate
Codex supports lifecycle hooks, but exact event names, trust, config locations and command semantics depend on installed runtime. Inspect codex --version, existing ~/.codex (or Windows equivalent), project config and installed documentation. Current public documentation: https://developers.openai.com/plugins/build/plugins (hook trust review and execution-environment scripts). Do not invent hook syntax or assume Claude and Codex are interchangeable. Check whether existing project/global hooks or Flight Recorder already meet need. Back up existing settings non-destructively. Propose only minimal additive, scoped changes; obtain owner approval before global configuration edits, persistent tasks, outbound notification setup or hook trust changes. Test benign hook behavior with explicit authorization; do not trigger application tests. If runtime lacks hook support, use existing Git hooks or recorder rather than changing agent versions. Prefer no extra infrastructure over consuming this session on tooling.

## Acceptance
Astra reports existing hooks and recorder state, exact proposed or authorized changes, files affected, rollback and evidence. No secret data, no paid services, no duplicated monitors. Keep game implementation the priority. This file is planning, not evidence that anything is installed.
