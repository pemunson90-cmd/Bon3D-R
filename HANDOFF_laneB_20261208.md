# Lane B handoff: input, touch, controller, settings, readability (8 December 2026)

## Identity

- Branch: `claude/bon3dr-laneB-20261208` (pushed to origin as a backup only; not merged).
- Worktree: `Documents\Claude Cowork Homebase C\worktrees\bon3dr-laneB`.
- Base: `db7251e8cae2da683ac9052f18ca809ffefef361` (`origin/integrate/campaign04-recovery-20261205`, "Record completed Campaign04 development-master reception"). Chosen because docs/HANDOFF.md on that branch names it the current packaged candidate (package source e032785) and it was the newest Bon3D/R branch on origin after `git fetch` on 8 December. Lane C uses the same base.
- The release review with a "which build is which" section was not found: no file in Documents contains that phrase and no claude.ai artifact matches "Bon3D". This lane therefore audited the base directly against PDD v0.4 sections 4.2, 6.2 and 8.1 (lines 302, 384, 431-433) instead of re-checking the review's list.

## Commits

| Commit | Change |
|---|---|
| 5b901be | Controller button remap per action (swap on conflict, View cancels, reset); prompts name the remapped button; menus keep A choose / B back. Options: touch camera drag speed, controller stick dead zone, subtitle and dialogue text size, high-contrast text backing, tap-to-toggle boss lock for keys and controller. Rail fork signs tappable/clickable. Option sliders draggable on touch. Keyboard rebinding refuses WASD/arrows. Touch HUD prompt uses the touch button's word (was "ACT" for ENTER/TRY). Non-standard controller named on connect. |
| c8dd627 | While riding the cart, touch shows only JUMP, II and CAM (BRAKE, POKE and a stale RIDE were inert). Portrait phone: fork signs sit above JUMP instead of covering BRAKE. Rail tutorial uses a new `{fork}` token that names the active device's way to choose. |
| 216e2e8 | Options grouped under Sound, Camera, Text and subtitles, Controls, Display. Screen shake defaults to 0 under prefers-reduced-motion. |
| ccc1930 | Left-handed touch layout option (stick zone right, thumb buttons mirrored left). |
| (next) | Hints on screen relabel when the left-handed layout or lock style changes; the disconnect message names the controller. Browser check: hint changed from "left stick" to "right-hand stick"; toast "Controller disconnected: Xbox Wireless Controller. Its held buttons were released." |

Files: `src/input/input.ts`, `src/input/touch-layout.ts`, `src/ui/ui.ts`, `src/ui/settings.ts`, `src/ui/controls.ts`, `src/ui/style.css`, plus two shared files kept minimal:
- `src/main.ts`: `applySettings` passes the new settings to input and the UI root; `onPad` toast text.
- `src/data/defs.ts`: one line, `tut_rail` text now uses `{fork}`.
No sim, save, level or test files were edited.

## What was verified, and how

All "browser" checks ran in the Claude desktop in-app Chromium against `vite` dev on 127.0.0.1:5182, driven by page scripts (synthetic PointerEvents with pointerType "touch", a fake `navigator.getGamepads` pad, dispatched key events). This is scripted browser evidence, not human play and not real hardware.

| Check | Method | Result |
|---|---|---|
| Type check | `tsc --noEmit` after each batch | no errors |
| Pad remap swap, label, persistence | browser, fake pad | Pelvic Thrust X to Y swapped Heart On to X; stored under `connected-campaign-04-20261205.bon3dr.settings.v1`; survived reload; `isHeld('attack')` true on Y; `label('attack')` = "Y" |
| Pad remap cancel; B back | browser, fake pad | View cancelled ("stays on A"); B returned to Controls |
| Dead zone | browser, fake pad | stick 0.3: moveX 0.133 at 20%, 0 at 35% |
| Touch: stick + camera drag + JUMP at once, independent release, blur release | browser, synthetic touch at 904x816 | moveY 1 and jump held together; jump release kept movement; blur zeroed movement, hid stick, opened pause; stale pointer ignored after resume |
| Fold/unfold resize release | browser, viewport 904x816 to 412x900 with stick and JUMP held | both released, mode stayed "play" |
| Fork tap | browser, rail from stationA | choice null to "right" on tap; "tap to pick" / "SELECTED" text |
| Portrait fork layout | browser 375x812, screenshot | before: fork covered BRAKE (x 282-337, y 612-650 overlap); after: fork bottom 667 above JUMP top 694; riding shows JUMP, II, CAM only |
| Slider drag | browser, synthetic touch drag | Music 0 to 0.3 to 0.5 mid-drag, row node kept, value text "50%" |
| Lock tap/hold | browser, key events | toggle mode: on, off; hold mode: on while held, off on release |
| Move-key refusal | browser, key events | W refused with message, still waiting; J accepted |
| High contrast + text size | browser screenshot, dialogue | solid black dialogue, white text, larger size |
| Settings reach systems | browser | volumes `{music:.2,sfx:.4,voice:0}`; textSpeed 96 at 2x; invertY flips pitch delta (-0.1 vs +0.1) |
| Hotplug toasts | browser, dispatched events | standard pad named; non-standard pad warned to remap; disconnect toast |
| Pad menu navigation | browser, fake pad | D-pad moves focus, A opens, B back |
| Left-handed layout | browser screenshot + synthetic touch | cluster on left (JUMP left 22 px); right-side stick moves hero; hints say "right-hand stick" |

Not run: no Vitest files, replay or tape (AGENTS.md and docs/HANDOFF.md require Pat's approval before any test). Not verified: real Galaxy Z Fold7, real Xbox controller (Bluetooth, rumble, analog triggers), real pointer lock, audio by ear.

## Existing tests that touch this lane (not run, vetted by reading)

- `tests/ui-controls.test.ts`: still matches by reading. Options focus starts on Music and Tab reaches Sound effects (section headings are text rows, skipped by focus). Xbox page still contains "LT (hold)" and "R3". Touch page still contains "CAM", "REV / BRAKE", "separate fingers". Keyboard rebind swap and B cancel paths unchanged. `loadSettings(kv)` round trip includes the new fields.
- `tests/input.test.ts`: touch-layout cases are in play mode, unchanged. Default pad mapping and the 0.2 dead zone curve are unchanged by default.
- Suggested new cases for Lane C if Pat approves: pad remap swap and persistence, fork tap sets `railX`, riding hides inert touch buttons, move-key refusal.

## Remaining issues and next steps

1. Real-hardware acceptance still open: Fold7 unfolded and cover screen, Xbox Series controller over Bluetooth (remap, dead zone, rumble, hotplug), Windows keyboard/mouse pointer lock.
2. Left as is on purpose: `tests/input.test.ts:190-207` (Lane C) expects every resize event to release input, and `docs/checkpoints/viewport-input-20261202.md` made that choice deliberately. The page does not scroll (`overflow: hidden`), so the address bar may never toggle in play (unverified). `visualViewport` resize also releases all input (`src/input/input.ts`, `viewportChanged`). On Android Chrome an address-bar show/hide could drop a held stick. Unverified on device; if Pat sees the stick cut out without rotating or folding, limit the release to width or orientation changes.
3. Touch buttons are not remappable (layout is spatial; size and handedness are adjustable).
4. Shared docs (DECISIONS, QA_REPORT, MASTER_TEAM_BOARD, docs/HANDOFF.md) were not edited, to avoid collisions with lanes A and C. Proposed decision entries for the integrator: controller remapping keeps menu A/B fixed; a remap swaps rather than unbinds; touch riding shows only working buttons; high-contrast text is an option, not the default.
5. A local, uncommitted `.claude/launch.json` and a `node_modules` junction to the main clone exist in this worktree for the dev server.
