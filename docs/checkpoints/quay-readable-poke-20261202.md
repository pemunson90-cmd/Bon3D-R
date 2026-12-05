# Readable Poke checkpoint | 2 December 2026

## State

Playable source/artifact commit: `48721b251a177928a275ab66ad67b71f0d77a3c8`. Subsequent exact-SHA recording is documentation only.

Only workspace: `C:/Users/Archi/Documents/Codex Homebase C/Dot-Queue-Bon3D-Quay`. Branch `codex/dot-queue-bon3d-quay-20261202`. Verified clean baseline `f8708f58a91a5af5758a6ba92cd058ce39db1c55`, exact Input Parity playable source `90cc12ed6c969cd9fe084336a34c359c14708990`.

**Use [Quay Readable Poke](../../build/Bon3D-R-Quay-Readable-Poke-20261202.html).** SHA-256 `311d72429798506ff3f6f1704402be77d42e3b80f5b3f4a4075258fb0e44d9c9`. Created, integrated and browser-exercised: yes. Owner/hardware acceptance: pending. No new content, external assets, services, push, deployment, merge, deletion or other worktree edits.

## Verified issue and one improvement

The gameplay Poke status rendered at 9.36 CSS px on both 812 x 375 and 390 x 844 viewports. Its queued state occupied an 80.23 x 20.59 px box and was substantially smaller than nearby action labels. This was observed in the actual HTML build, after trusted touch presses through the production input/frame path. It was the most directly actionable measured readability issue in this scoped inspection; no new camera defect was established.

The Poke status now has a 24 CSS px minimum, a 1.25 line height and a viewport-bounded wrapping container. At compact size, queued text occupies 199.64 x 48.38 px. The existing READY, recovering timer, QUEUED and HIT wording, progress fill, palette and state logic are retained. No input binding or action target changed. When this cue is visible on compact screens, notifications begin below it; when absent or in a menu, existing notification placement is retained. This is one cue-readability improvement, including its necessary layout clearance.

Direct primary guidance: [Xbox Accessibility Guideline 101: Text display](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-101-text-display), accessed 2 December 2026. It identifies small-screen HUD readability as an accessibility concern, distinguishes rendered glyph body height from CSS/font size, and recommends sufficient default text size and spacing. This supports enlarging the verified undersized cue and checking the surrounding layout. This package does not claim full XAG conformance, physical DPI calibration or a complete text-scaling system. Browser canvas metrics for the final font measured the sample `Ag` body at 22 px; that is a font measurement, not a physical-device reading test.

## Before and after proof

| Viewport | Before queued cue | After queued cue |
| --- | --- | --- |
| Compact, 812 x 375 | [Before](../qa/quay-readable-poke/before-compact-queued.png) | [After](../qa/quay-readable-poke/after-compact-queued.png) |
| Portrait, 390 x 844 | [Before](../qa/quay-readable-poke/before-portrait-queued.png) | [After](../qa/quay-readable-poke/after-portrait-queued.png) |
| Wide, 1280 x 720 | [Before](../qa/quay-readable-poke/before-wide-queued.png) | [After](../qa/quay-readable-poke/after-wide-queued.png) |

[Baseline measurements](../qa/quay-readable-poke/before.json) and [exact-final measurements](../qa/quay-readable-poke/after.json) cover ready, recovering, queued and ready-again at all three sizes. All matched touch-button bounds/labels, cue text, queue flags and cooldown values are identical. The pictures hold the production simulation at the captured frame for inspection; they do not extend the in-game queue window.

[Layout and import receipt](../qa/quay-readable-poke/navigation.json) and [portrait layout](../qa/quay-readable-poke/layout-portrait.png): cue bottom 161.31 px, compact notification top 174.19 px, giving 12.88 px clearance. Visible touch controls still pass center hit-testing. Wide layout also has no cue/toast intersection. The layout stress view reuses an existing quay message as a test toast; repeated visible copies are fixture-generated, not a new game dialogue or observed duplication bug. New Game without Poke restores the original 111.8 px notification top. Menu notification selector is unchanged and excluded from the enlarged-cue rule.

## Preservation and focused verification

- Typecheck passed; final 61-module production/single build passed. Final CSS-only conditional-spacing adjustment rebuilt and received fresh browser evidence; no unnecessary unit/full-suite rerun.
- [Exact-final input receipt](../qa/quay-readable-poke/parity/after.json): keyboard/mouse, touch-to-controller camera, and controller-to-keyboard movement all retain press edges 0/25 and exactly two thrusts at 0/31. The prior mixed-device fix remains intact. Trusted keyboard/touch/mouse events, scripted standard-pad polling, controlled production 60 Hz frames. No physical controller or latency claim.
- [Save/navigation receipt](../qa/quay-readable-poke/navigation.json): Continue imports the exact input-parity profile, retains crown/forest flags, uses the west-facing timber return, walks down the quay with keyboard input, completes the original roof glide from debug launch setup, then Continues successfully. Source primary/backup, forest and campaign sentinel values stay byte-identical. No page errors or HTTP requests in these focused runs.
- New candidate progress uses `quay-readable-poke-20261202.`. First use imports the input-parity slots when present, then retains the previous quay/review/tributary/campaign fallback chain. Schema and settings/binding serialization are unchanged. Disposable profiles only; personal saves were not opened.
- [Preservation receipt](../qa/quay-readable-poke/provenance.json): every earlier HTML file is byte-identical. Input/binding source, motor, simulation, save schema, camera, UI state logic and settings are unchanged. All five features and the quay path remain. Reuse the preceding route and feature evidence for unchanged geometry and progression.

## Next executable action

Open the named HTML and read ready/recovering/queued status while moving and looking on a compact screen. Try the preserved mixed-input handoff, then verify comfortable text size on the actual Fold7 and controller setup. Physical hardware, low-vision participant feedback and owner acceptance remain unperformed. No background work continues after delivery.
