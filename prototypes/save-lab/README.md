# Bon3D/R save resilience lab

Open `dist/Bon3D-Save-Lab.html` directly in a browser. It is a standalone offline page with no server, package install, network request or external asset. `index.html` is the build template, not the offline entry point.

This independent candidate compares the exact current save implementation with a resilience engine. Both windows use the actual Bon3D Game simulation and original authored level in a diagnostic map. Neither the campaign nor region-loading implementation is replaced.

## New in save-lab 0.2

The side-by-side timeline keeps operation groups across writes, restarts and repairs. Select a row to open its before/after main, backup and quarantine slots, ordered storage calls and exact bytes at each write. Actual Game Continue changes appear as stored-versus-resumed field diffs. Current recovery steps beneath each playable map offer explicit restart, restoration and persistence of reconstructed state. Guided repair buttons inject no new fault; the original manual fault controls remain available.

Two cumulative journeys each contain 22 actions: 16 saves, four restarts and two rollbacks. Start a new journey, use Next step to inspect each action, or Run to next stop to stop at failure or Continue. All actions use the same slots throughout the journey. The first scenario suspends the app after backup rotation, before committing the Belfry checkpoint. The second closes the tab after the Bat-defeat main commit, before Wing is granted. Restart demonstrates the difference between lost uncommitted arrival and a committed defeat whose earned reward must be reconstructed. A separate action persists the repaired reward.

Both journeys continue through the existing opening, pub and commons progression, then roll back and reverse after the longer save history. They are synthetic cumulative snapshots from the actual Game serializer and boss-reward code, not recorded playthroughs or new quests. Successful writes preview the returned committed payload; explicit Continue reads durable storage. Manual play and experiments remain independent; a later scripted Next step writes its displayed arranged snapshot.

Timeline history is session-local and included in Export run report. Resuming a URL hash restores slots, not prior timeline history or the scripted cursor. A fresh run clears the onscreen history and uses another namespace. Export first to retain the prior session's diagnostic history. The timeline visibly retains at most 120 operations and 512 calls per operation; dropped/omitted counts are reported. The two complete journeys fit within those limits.

## Try the comparison

1. Choose an experiment and a progression fixture, then **Prepare new run**.
2. For an interruption, choose Before, After, Quota or Torn and a write number. Click **Write both**, then **Restart + Continue**. Expand the traces to see the precise durable bytes and recovered identifiers.
3. Choose **Damaged main**, then compare **Restore**. The candidate retains damaged bytes before repair. Use **Rollback**, restart, and roll back again to reverse it.
4. Try **Legacy v1 without play time** and write with no interruption. The candidate adds its envelope while keeping payload schema 1 and all normal progression IDs.
5. Try invalid health, future schema, changed valid JSON, read denial, or interrupted boss reward. The status describes the actual operation rather than treating every failure as a new game.
6. Click **Play both**, or play one map. **Arm + play** applies the selected interruption to gameplay saves from actual pickups and checkpoints. The draft JSON is used only by **Write both**.

WASD/arrows move, Space jumps or holds glide, E uses an object, C changes form, X pokes, R holds Rev, Q uses Heart On, and Enter advances dialogue. Touch buttons support multiple pointers. A standard gamepad uses left stick, A jump, B interact, X Poke, Y Heart, LB form, RT Rev and Start to skip dialogue. Click a map or a Play button to select its input destination. Blur pauses and clears held input.

The map follows the actual character, shows active collision geometry including production-hidden blockers, and uses normal pickups, checkpoints, doors, NPCs, rails and boss states. It is a diagnostic view, with no production rendering, camera orbit or audio. Keyboard/touch/controller and browser persistence are implemented but have not been observed on a browser or device in this lane.

## Storage isolation

Each new run uses `bon3dr.prototype.save-lab-<unique-id>.<lane>.` followed by the normal `bon3dr.save.v1`, `bon3dr.save.bak`, or `bon3dr.save.corrupt` identifier. The candidate also has `bon3dr.save.corrupt.bak` for redundant quarantine. The namespace adapter accepts only these four logical keys. It never enumerates storage, accesses an unprefixed save, or deletes a slot.

The file URL hash identifies the run to resume. Preparing another run allocates a new namespace and leaves the previous one alone. If file storage is unavailable on first preparation, the UI clearly uses isolated memory instead. Export the report to retain that run. Export includes this run's payloads, statuses, trace and simulated state; it contains no original save data.

Single Web Storage writes are treated as atomic in the normal model. Torn writes are explicitly an adversarial damaged-byte experiment. The candidate supports one writer per run, not concurrent tabs editing the same run. Journals stop at one megacharacter and fail closed on capacity/quota failures. They are not silently pruned.

## Candidate fixes and limits

`engine.mjs` validates before mutation, distinguishes empty/corrupt/unavailable/unsupported saves, protects future versions, normalizes the real legacy optional playTime field, verifies checksums, preserves corrupted snapshots, and supports explicit restoration and reversible rollback. The envelope is a lab format version 2, not an official game schema 2. Its payload stays schema 1.

The engine preserves compatible extra payload fields even when a later normal Game serializer omits them. The Game still owns its existing reward repair, unknown-skill filtering, checkpoint fallback and capability derivation. Corruption checksums detect accidental changes and are not authentication.

Baseline Restore/Rollback buttons are lab actions that replay a normal payload through the unchanged `writeSave`; the baseline has no dedicated restore or rollback API. The candidate's actions use its explicit protocol. Both traces show that distinction.

Later integration requires a reviewed whole load/write bridge and UI handling for the richer statuses. The unchanged production loader cannot read the candidate envelope directly. Do not copy only the candidate writer into the campaign. Multi-writer locking, journal retention/export policy, browser storage behavior and owner acceptance remain separate integration decisions.

## Reproduce locally

From this repository root, with installed Node 24:

```powershell
node prototypes/save-lab/build.mjs
node --test --test-reporter=tap prototypes/save-lab/evidence.test.mjs
node --test --test-reporter=tap prototypes/save-lab/expansion.test.mjs
node prototypes/save-lab/artifact-check.mjs
```

The build reads only actual simulation/data dependencies and lab modules, and writes only here. It never imports production `src/main.ts`, settings, renderer or browser storage discovery. The generated baseline equals type-stripped `src/sim/save.ts`; `SOURCE-MANIFEST.json` records all build inputs and the artifact hash. Tests are explicit commands, never hooks.

See `HANDOFF.md` for the active checkpoint, `QA.md` for current evidence and its limits, `EVIDENCE-NOTES.md` for the initial failures and fixes, and `DOT-GIT-HANDOFF.md` for exact staging paths after the metadata permission block.

Expansion evidence is in `EXPANSION-EVIDENCE.md`, `expansion-evidence.tap`, `m5-regression-evidence.tap` and `expansion-artifact-evidence.json`. The prior working build was preserved before editing as M3; M4 records the early expanded build, and M5 records the verified candidate. Earlier evidence and checkpoints remain intact.
