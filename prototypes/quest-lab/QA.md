# Quest lab focused evidence

## Current expansion evidence, quest-lab 0.3.0

Final standalone: `output/Quest-Lab.html`, 67,901 bytes, SHA256 `e6ef6015e7fc2de6a856b40a0244fe9a5b480f4ee0799e196ad846d6c622255d`. Source baseline HEAD: `00bf2be36f14dfcc7da19fee1969440b343eb030`; expansion is uncommitted. All writes stayed in the candidate subtree.

Exact final commands actually run after the last source changes:

```powershell
node prototypes/quest-lab/build.mjs
node prototypes/quest-lab/evidence.mjs
node prototypes/quest-lab/expansion-evidence.mjs
node prototypes/quest-lab/ui-evidence.mjs
```

All exited successfully. Final stdout for the three evidence commands is retained in `evidence/verification-0.3.txt`; structured reports are `report.json`, `expansion-report.json` and `ui-report.json` in that directory. Results: 10 baseline/artifact checks, nine expansion checks and eight fake-DOM adapter checks, all passed. The same three scoped scripts also passed at milestone 04 before minor route/action copy was corrected; repeating them was justified by those source changes. No broad campaign suite or browser was run.

An implementation worker additionally ran one inline PowerShell here-string piped to `node --input-type=module -`. It imported the candidate reducer, replayed six routes, round-tripped packs, and compared legacy fixtures/core read through `git show HEAD:...`; it checked equivalent 0.1 headers, tampered legacy movement and impossible legacy regulator actions. It read the archived 0.1 core to confirm the actual old envelope shape. This was extra simulation evidence, not browser play; final reproducible coverage is in the three scripts above. No separate `node --check` command was run in this expansion turn; the artifact check compiles both inline scripts with Node VM.

| Route | Actions | Blocked actions | Outcome |
|---|---:|---|---|
| Original ordered | 14 | None | Original three favors and badge retained |
| Original world-first | 9 | None | Gate completion before tracking and usable crossing retained |
| Original skip-return | 16 | 4 | Signal denied before supply; original recovery retained |
| Pump-first | 25 | None | Regulator in pump; bench repaired with exposed tools; runner and cargo hoist active |
| Bench-first recovery | 27 | 12 | Powered pump denied after bench allocation; rope reaches flooded passage; spillway clears; runner supplied |
| World-first expanded | 25 | 9 | Early runner delivery denied; both machines repaired by hand; skipped/untracked favors complete; regulator unspent |

All six cards end in their expected state. All three new card paths complete the new three favors, relocate the runner to Parts rack and use the guest badge. All seven declared links are exercised by the baseline and expansion checks; new links are checked before unlock and in both directions afterward. A separate manual-first tape denies submerged tools before drainage. Combining original ordered and pump-first routes reaches all six completions with old NPC service and badge intact. Repeated or conflicting attempts do not reassign the regulator or duplicate completion. Every prefix of every built-in route survives save/replay continuation. All three exact v0.2 fixtures import; tampered versions are rejected.

Adapter observations: both allocation branches show their consequences and drained SVG state; the runner marker follows state; scrubbing to the start restores locked/flooded presentation; preview does not mutate live saved bytes; forking and undo retain consistent state. These checks use actual event handlers with a fake DOM/storage, not a browser renderer. Existing import-denial and storage-denial/recovery checks still pass.

The scoped source Coherence Pass examined branch hints/progress, world flags, links, inventory, both NPCs, replay and legacy import. No blocker was found. Copy was clarified for six paths, access links and checking a completed delivery after the runner departs. SVG adds only a disposable lower-passage fixture and worker token, not a campaign map. Audio remains the existing optional local cue system; all outcomes also have visible text. No latency claim is made.

Checkpoints 03, 04 and 05 preserve pre-edit, integrated and verified states respectively. Original checkpoints 01 and 02 were retained. Remaining acceptance: browser rendering, actual touch/keyboard/controller use, screen reader, file-origin storage/download, audio and perceived clarity. Prior browser denials were respected without workaround. Candidate is not owner accepted, merged or deployed.

## Historical v0.2 evidence, preserved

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
