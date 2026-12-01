# Orientation candidate checkpoint

Owner: Pat. Date: 2026-12-01. Integration owner: separate Dot lane.

## State

- Checkout: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-orientation-20261201`.
- Branch: `codex/bon3d-orientation-20261201`; HEAD remains `28221a29f24beb0fadc31a29c8286bee94a17c3d`.
- Assigned scope: optional field guide for readable exploration; no geometry, movement, camera, combat or default input changes.
- Created and candidate-wired: opt-in recording, 14 level-anchored landmarks, discovered-only north-up sketch,
  per-landmark detail, player bearing/distance/height, persisted notes, readable notes while recording is stopped.
- Standalone: [Bon3D-R-orientation.html](../build/Bon3D-R-orientation.html), 1,166,704 bytes,
  SHA-256 `6f89e9752a47ee8bef0ba5f85c4723fbbb102a237b5c9c41365bd34e2be4f4c3`.
- Separate entry `orientation.html`; title labels the candidate. Every storage key uses `bon3dr.orientation-candidate.v1:`.
- Evidence: [QA receipt](qa/orientation-20261201/README.md). Typecheck, candidate single build and 12 focused synthetic checks pass.
  The regular standalone is byte-identical to HEAD. No full suite or route replay was run.
- Observed playable: not yet. Browser access blocked. Physical controller, Fold7, audio, feel and orientation usefulness remain unverified.
- Integration into the lead's expanded world, owner acceptance and deployment: not performed.
- Recoverable state: working files plus `delivery/orientation-candidate.patch` and
  [source-files.json](qa/orientation-20261201/source-files.json). Git metadata is read-only in this sandbox;
  fetch failed with `cannot open .git/FETCH_HEAD: Permission denied`. No commit or push was attempted after that blocker.

## Next action

Dot: in an approved lane, verify loopback 5189 is free, start `npm run dev -- --host 127.0.0.1 --port 5189 --strictPort`,
then exercise the built candidate in a disposable profile. Exact input, browser, integration and Git recovery steps:
[continuation procedure](qa/orientation-20261201/CONTINUATION.md).

The prior dev session was stopped. No task work continues after this delivery. Existing Codex turn-ended
notification is configured; no delivery receipt was observed and no new mechanism was installed.
