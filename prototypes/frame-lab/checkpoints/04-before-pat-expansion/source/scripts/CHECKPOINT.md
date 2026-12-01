# Offline tooling checkpoint

2026-12-01. Scope: scripts/ and package.json within the frame lab only.

Implemented build.mjs, serve.mjs, snapshot.mjs and staging-paths.mjs. The build reads existing local three 0.187.0 and rolldown 1.3.4; no dependency installation or network call. Output stays under the frame lab. The optional server binds only 127.0.0.1. Snapshot names are immutable and existing snapshots are never replaced. Snapshots include the HTML, build manifest and current source tree, excluding generated outputs, old snapshots and dependencies.

All five tooling modules passed Node syntax checks. Build is waiting for the integration owner's index.html, style.css and app.mjs. Required template markers are FRAME_LAB_STYLE and FRAME_LAB_SCRIPT HTML comments. No browser was invoked and no rendered result was observed. No game source, other worktree, Git metadata, permissions, saves or deployment was changed.

Next action: after the integration owner marks the app ready, run node prototypes/frame-lab/scripts/build.mjs. Preserve the first artifact with snapshot.mjs milestone-1-offline, then refresh exact staging paths using staging-paths.mjs after the final files exist.
