# Why these tests were archived

Pat's rule, 9 December 2026: "all tests must be audited before they are run every time without fail. I want the literal actual bare minimum amount of testing. If there are duplicate tests. If there are redundant tests. If there are tests that are written just to fail to prove something. I want all of those fucking destroyed. They go to the archive with a note as to why they suck."

Also applied: Pat's 4 December rule (test only right before a deliverable, bare minimum to launch the game without crashes, bugs or failures) and "Absolutely NO save tests unless I ask for them", except backing out of a game and resuming it in the same build.

Audited 12 December 2026 on design/master-layout-20261202 at c87b4841. Each file keeps its original relative path under this folder. Nothing was deleted. The only kept check is scripts/review-connected-entry.mjs: it opens a packed build offline in Chrome, fails on any page error or network request, and reloads into Continue, so it covers both launch and resume in the same build.

## Tests

tests/anatomy-core.test.ts: feature unit test of body part rules; not a launch check.
tests/arms-combat.test.ts: feature test of arm combat; not a launch check.
tests/audio-mix.test.ts: unit test of gain automation on a fake audio graph; not a launch check.
tests/bell-gardens.test.ts: region journey script for Bell Gardens; feature coverage, not launch.
tests/camera.test.ts: unit test of the orbit camera against collision shapes; not a launch check.
tests/checkpoints.test.ts: unit test of checkpoint reach and selection; not a launch check.
tests/coast-galley.test.ts: region journey script; feature coverage, not launch.
tests/coast-hotel.test.ts: region journey script; feature coverage, not launch.
tests/coast-kitchen.test.ts: region journey script with nine cases; feature coverage, not launch.
tests/collider-identities.test.ts: one-assertion unit check on collider ids; not a launch check.
tests/combat.test.ts: unit test of poke assistance; not a launch check.
tests/commons.test.ts: region journey script; feature coverage, not launch.
tests/connected-campaign.test.ts: headless bot campaign run; a simulation, not a build launch.
tests/connected-review.test.ts: level data and identity checks for the connected review; feature coverage, not launch.
tests/core-defects-laneA.test.ts: regression checks written to prove Lane A defect fixes; prove-a-point.
tests/expansion-state.test.ts: feature state test that starts from written saves; not a launch check.
tests/forest-rootyard.test.ts: region journey script; feature coverage, not launch.
tests/forest-society.test.ts: fixture-driven quest test; feature coverage, not launch.
tests/gb-finale.test.ts: region journey script; feature coverage, not launch.
tests/gb-observatory.test.ts: conditional region fixture test; feature coverage, not launch.
tests/hn-linen.test.ts: region journey script; feature coverage, not launch.
tests/hn-route.test.ts: region journey script; feature coverage, not launch.
tests/input.test.ts: unit test of the input layer on a fake DOM; not a launch check.
tests/interiors.test.ts: feature test of Dead End interiors; not a launch check.
tests/jump-state.test.ts: unit test of jump state; not a launch check.
tests/legacy-jank.test.ts: regression checks for old movement jank; prove-a-point.
tests/movement.test.ts: unit test of movement maths; not a launch check.
tests/npc-return-dialogue.test.ts: fixture test of NPC dialogue; feature coverage, not launch.
tests/preview-storage.test.ts: save storage boundary test; a save test Pat did not ask for.
tests/rail-placement.test.ts: unit test of rail state and meshes; not a launch check.
tests/rail-turnouts.test.ts: rail feature test that also writes evidence into docs/qa; not a launch check.
tests/regional-journal.test.ts: feature test of the journal; not a launch check.
tests/regress.test.ts: 20 regression snapshots from the 1 December bug sweep; prove-a-point.
tests/route.test.ts: bot playthrough of the opening act and tape source; a simulation, not a build launch.
tests/save-journey.test.ts: save audit on the campaign route; a save test Pat did not ask for.
tests/save-persistence.test.ts: 24 save round-trip, migration and damage cases; save tests Pat did not ask for. Its resume path is covered by the kept entry check in a real build.
tests/stale-save.test.ts: stale save handling; a save test Pat did not ask for.
tests/systems.test.ts: 41 system unit checks from the PDD automated list; not a launch check.
tests/terrain.test.ts: unit test of terrain; not a launch check.
tests/ui-controls.test.ts: UI state checks on a fake page; not a launch check.

## Test helpers (used only by archived tests and scripts)

tests/bot.ts: scripted player used only by archived journeys and review-five-francis.
tests/recorder.ts: tape recorder used only by archived route runs.
tests/replay-browser.ts: tape replayer used only by archived review-campaign.
tests/save-audit.ts: save audit helper used only by archived save audits.
tests/save-audit-setup.ts: setup that attaches the save audit; save tooling only.

## Scripts

scripts/audit-connected-source.py: checks source files against an old receipt; a check of evidence, not of the game.
scripts/review-campaign.mjs: full tape replay of the opening in a browser; a long journey, and needs a gitignored tape.
scripts/review-connected-air.mjs: browser journey for air steering; duplicates the kept boot check plus feature play.
scripts/review-connected-forest.mjs: browser journey through the forest; duplicates the kept boot check plus feature play.
scripts/review-connected-industrial.mjs: browser journey through Industrial; duplicates the kept boot check plus feature play.
scripts/review-connected-stair.mjs: browser journey for the quay stair; duplicates the kept boot check plus feature play.
scripts/review-five-arrival.mjs: screenshot review of a frozen feature build; not a launch check.
scripts/review-five-francis.mjs: bot fight review of a frozen feature build; not a launch check.
scripts/review-five-journey.mjs: browser journey of a frozen feature build; duplicates the kept boot check.
scripts/review-five-signs.mjs: sign readability review with screenshots; not a launch check.
scripts/review-five-steering.mjs: steering feel review with screenshots; not a launch check.
scripts/review-tributary.mjs: Mourning Wood audio and route review; not a launch check.
scripts/save-audit.config.mjs: Vitest config that exists only to run the save audit; gating for archived tests.
scripts/tape.mjs: runner that records tapes from archived route tests; exists only to run tests.
