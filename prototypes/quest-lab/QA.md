# Quest lab focused evidence

Build: `quest-lab 0.2.0`, 2026-12-01. Standalone: `output/Quest-Lab.html`, 45,904 bytes. SHA256 `a3ac4744afd900c09979fe2fbafe1868c575f7872a5dfd391fcdc9a0d91cccdb`.

The owner authorized focused local builds/evidence. Only installed Node and PowerShell were used. No dependency install, campaign build or full test suite, hooks, browser automation, cloud request or deployment occurred.

## Observed routes

These are deterministic simulation and scripted event-adapter observations, not human or rendered browser play.

| Route | Actions | Result | Evidence |
|---|---:|---|---|
| Follow the requests | 14 | 3 favors, caretaker service at landing, guest badge used, no blocked actions | `evidence/ordered.json`, `ordered-trace.json` |
| Work before words | 9 | Gate repaired before tracking, caretaker relocated, crossing actually used, 1 favor counted once | `evidence/world-first.json`, `world-first-trace.json` |
| Leave it for later | 16 | Gate skipped; signal denied before power at action 4; delivery completed first; later gate and signal completion; guest badge used | `evidence/skip-return.json`, `skip-return-trace.json` |

All three tapes can be imported through the playable, or selected from its route cards. Prefix replay and reload were checked at every action boundary across these tapes. All favors skipped still allows travel to the far landing.

## Bounded checks and results

- `node prototypes/quest-lab/build.mjs`: passed; inlines all code/styles with no external script or stylesheet references. No runtime network APIs or external assets are present.
- `node prototypes/quest-lab/evidence.mjs`: 10 focused questions passed, recorded in `evidence/report.json`. Covers route results, shortcuts before/after, skipped traversal, prerequisites/location, one-time rewards, immutable transitions, all prefix reloads, malformed/foreign/tampered inputs, and packaged script syntax/element wiring.
- `node prototypes/quest-lab/ui-evidence.mjs`: six adapter questions passed, recorded in `evidence/ui-report.json`. Runs actual app handlers against a small fake DOM and in-memory storage. Covers app startup/actions, caretaker feedback, preview stepping/autoplay isolation, fork/undo, corrupt/backup recovery including full storage, completely denied storage, and rejected import preservation.
- Scoped source Coherence Pass: one independent review found no additional actionable UI wiring/replay/focus issue. Integration fixed a feedback layout mismatch, action-description wrapping, strict action field types, corrupt-slot preservation collisions, and controller API denial handling. No additional review or campaign suite was run.

## Coherence inspection

| Layer | Candidate behavior | Evidence limit |
|---|---|---|
| Intent / state | Optional tracking and skipping; monotone completion; actual prerequisites | Route and reducer checks |
| Input | Tap/click, native keyboard buttons, optional D-pad focus/A activation | Event adapter checked; real inputs not observed |
| Camera / geometry | Fixed illustrative schematic; gate arm, lit signal, caretaker and player markers, colored travel links derive from state | SVG strings inspected; no GPU/browser render observed |
| Animation / feedback | Button transitions, sequential replay frames, state-colored feedback, live text and recent history | Adapter text checked; visual timing/feel pending |
| Audio | Optional short synthesized action/reward/blocked tones, enabled by gesture | Code inspected; no playback observed |
| Save / replay | Lab-only keys, valid backup, corruption retention, JSON export/import, replay preview and branch undo | Pure replay and fake-storage checks; real storage/download pending |
| Player outcome | Direct crossing/lift/shuttle become usable; caretaker moves and offers service; three favors allow return | All three shortcuts and badge exercised in model |

## Remaining acceptance

Browser permission was denied in other lanes; this lane did not request a browser, use headless rendering or bypass that denial. No screenshot or real-browser playable observation is claimed. Fold7 touch, actual controller, screen reader, file-origin localStorage, downloaded JSON, sound and perceived feedback quality remain unverified. Source and artifact are candidate only. No owner acceptance or deployment is claimed.

When the owner opens the file, a short useful acceptance pass is path 03 step-by-step, a manual repair and crossing, a rewind/branch/undo, and JSON export/reopen/import. A separate rendering pass is needed before treating UI layout as accepted.
