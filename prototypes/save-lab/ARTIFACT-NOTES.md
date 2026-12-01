# Bounded integration audit

Scope: offline packaging, storage isolation and the connection between the diagnostic UI and actual simulation. No browser, DOM emulation, application build outside the subtree or broad test suite was used.

`node prototypes/save-lab/artifact-check.mjs` parses the packaged inline script without executing it, checks for external resources and network APIs, checks the restrictive connection policy, compares the generated baseline exactly with type-stripped `src/sim/save.ts`, and verifies every source manifest hash against the local file. Run after the final lab build; a changed source intentionally fails provenance validation.

Source inspection confirmed that every physical LabKV read and write is prefixed with the validated unique run plus lane. Only four named logical slots are allowed. The adapter never enumerates browser storage and rejects deletion. The game is hydrated through its actual Continue path using a private in-memory normal schema-1 payload. Subsequent gameplay saves are delegated to the selected lane writer. The production browser entry point is absent.

Issues reported to the integration owner: diagnostic draw skipped hidden colliders that have no replacement geometry in this view; player/Poke facing did not match the simulation's +z convention; autosave status and trace needed refreshing after live saves. The owner handles fixes and final evidence. This document records source inspection, not observed browser behavior.

Final integration: the owner corrected all three issues, made Enter/Next advance dialogue rather than skip it, and made fault arming preserve power-off/read-denied state. Added Arm + play for actual gameplay save triggers. The build manifest now also covers its own builder and HTML template, plus the standalone artifact hash. The rebuilt artifact passed `artifact-check.mjs`; exact output is preserved in `artifact-evidence.json`. No browser or DOM execution was used.

Expansion audit: inspected app, timeline presentation and cumulative journey wiring. Corrected unpaired empty-run rows, hidden selected-operation details and active journey descriptions changing when only the pending selector changed. Added static checks for UI lookup targets, required expansion handlers and bundled modules. Final expanded output passed all checks in `expansion-artifact-evidence.json`; 24 source hashes, 33 literal targets and 10 required controls matched. Earlier 0.1 artifact evidence remains intact. No DOM or browser execution was used.
