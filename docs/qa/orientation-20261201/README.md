# Orientation candidate evidence

Date: 2026-12-01. Branch: `codex/bon3d-orientation-20261201`. Base: `28221a2`.
Working-tree candidate, not a committed or integrated release. Active state and continuation:
[ORIENTATION_CHECKPOINT.md](../../ORIENTATION_CHECKPOINT.md).

## Artifact identity

- `build/Bon3D-R-orientation.html`: 1,166,704 bytes.
- SHA-256: `6f89e9752a47ee8bef0ba5f85c4723fbbb102a237b5c9c41365bd34e2be4f4c3`.
- Build label: `Orientation candidate 0.1 / separate save`.
- Title: `Bon3D/R | Orientation candidate`.
- One inline module and two inline style blocks, no external HTML asset references.
- Separate namespace `bon3dr.orientation-candidate.v1:` prefixes game, backup, corrupt-save and settings keys.
- The original `build/Bon3D-R.html` matches HEAD byte for byte, SHA-256 `d0af404459bcdf81c8a7530d02c4fb4ea34a25b6bfc76c611e348337f2e33ff8`.
- Machine-readable static artifact check: [artifact.json](artifact.json). This is not runtime network evidence.

## Bounded checks performed

| Question | Evidence | Result |
|---|---|---|
| Does the source typecheck? | [typecheck-output.txt](typecheck-output.txt), `npm run typecheck` | Pass |
| Does the isolated entry pack into one HTML? | [single-output.txt](single-output.txt), `BON3DR_ENTRY=orientation` with `npm run single` | Pass |
| Is opt-in required, with no remote landmark names or route arrows in the generated sketch? | `tests/orientation.test.ts` | Pass |
| Do wall, height, grounded, death and dialogue checks prevent ghost discoveries? | Same focused model checks | Pass |
| Do notes round-trip, survive respawn, remain after recording stops and reset on New Game? | Same, real Game/save implementation | Pass |
| Can save/backup/corrupt/settings operations touch regular keys? | Candidate KV tests plus static entry inspection | Prefix isolation passes |
| Do all 14 registry entries have a floor and unobstructed discovery spot? | Real collider queries with grounded position fixtures | Pass; not a traversal replay |
| Do keyboard, controller layout and touch events open pause, opt in, read a note, go back and resume? | `tests/orientation-input.test.ts`, real Input/UI classes with DOM and gamepad stubs | Pass, synthetic only |
| Are device hints refreshed without replacing rows during an active touch? | Same input/menu check | Pass, synthetic only |
| Is the regular pause list unchanged with no extension? | Same, no `pausePages` on App | Pass |

[test-output.txt](test-output.txt): 2 files, 12 checks passed. No full test suite, full critical-route replay,
Actions, paid/cloud services or deployment ran. After the last test pass, only SVG coordinate padding
changed to reserve space for the YOU label; final typecheck and single build include that change.

## Browser attempt and limits

The dev server reported Vite ready at `http://127.0.0.1:5189/`, launched with
`--host 127.0.0.1 --port 5189 --strictPort`. The server session was stopped at delivery.
A hidden disposable Chrome launch was attempted with a workspace-only profile and loopback CDP port 9349.
The subsequent local driver failed before opening a game page with `connect EACCES 127.0.0.1:9349`.
The approved CUA inventory exposed Chrome; selecting it returned exactly
`Computer Use was not approved to use Google Chrome`.
No Chrome settings were changed and no user browser page was used for gameplay verification.
The unsuccessful helper is preserved under `Scrap/orientation-20261201/orientation-cdp.mjs`.

Consequently there are no candidate screenshots, observed renderer backend, actual keyboard play,
physical pad or touch observations, measured frame rate, or audio observations. DOM stubs do not
establish menu layout, touch target fit, scrolling comfort, pointer capture behavior in a browser,
visual readability or player orientation success. File-URL execution also remains untested.

## Scoped Coherence Pass

- Intent: optional recovery of orientation using visited, recognizable landmarks.
- State and saves: per-run opt-in and discovered flags only; no progress/reward changes, no regular save access.
- Inputs: same pause binding, menu navigation, accept/back, click and touch-row conventions. No new gameplay binding.
- Geometry: all anchors resolved from this actual level. A spire observation point initially intersected a stump;
  it now has a separate ground arrival spot while the sketch marks the actual spire. All registered spots pass the floor/sight fixture.
- Camera, animation and combat: source unchanged. The candidate loop uses the same menu pause branch.
- HUD and audio: no new in-play overlay or discovery toast; menu feedback uses the existing UI sounds. Sound was not heard.
- Sketch: fixed north, discovered-only extents, double-ring player marker, numbered notes, closer per-note view,
  bearing/distance/height text. Blank space expressly makes no claim about routes or safe crossings.
- Replay: guide observation runs from the candidate frame loop; standard tapes begin with recording off.
  No candidate replay was performed. Debug position fixtures are not player travel evidence.
- Outcome: created and wired into a standalone candidate; rendered play, orientation usefulness, owner acceptance,
  integration into expanded geometry and deployment remain unclaimed.
