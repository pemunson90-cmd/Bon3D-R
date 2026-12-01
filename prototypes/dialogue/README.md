# The Unfinished Atlas

An independent Bon3D/R dialogue fieldbook, now expanded with multi-resident quests and lasting
relationship consequences. All scenes, resident names, local favors and incidental
history here are **drafts, not canon**. This is a preview of conversations under staged conditions,
not a replacement game build or a new playable region in the campaign.

Open **`fieldbook.html`** directly in a browser. The complete bank, runner, interface, styles and
procedural SVG postcards are embedded. No server, installation, network or account is required.
Browser storage on local files varies; notebook export is the durable fallback.

The authoring session did not open a browser because the existing browser gate remained denied.
The artifact is prepared for local opening by Pat or Dot; no rendered/device acceptance is claimed.

## Exercise the writing

1. Choose a destination, then a resident. Start a conversation and choose physical responses.
2. Use **View local quests** to find a job. The quest board names the current step and the person
   to visit. Its buttons start real exchanges under current conditions, without setting quest facts.
   Finish each step to move the obligation forward; the board shows its eventual outcome and
   lasting relationship facts. All quests have a route for the starting torso without abilities.
3. Use the condition panel to switch between torso and standing, toggle Bone Wing or Heart On,
   or bring a friend. Conditions hold while an exchange is open.
4. Local facts track the small favors described in that resident's scenes. Finish an exchange
   to commit its changes. Leave it to roll back the unfinished favor. Reloading also discards
   an unfinished exchange while preserving previously committed progress.
5. Talk again. Eligible unread scenes and repeatable quest offers play by priority. Once those run out, barks rotate through
   the eligible pool without immediate repetition, including after notebook reload.
6. Enable the Legacy Jank master and an individual effect to make its optional scenes eligible.
   Turning off the master suppresses them even if the individual box is still checked.
7. Open the Writer's desk to inspect text, conditions and effects. Search spans the entire bank.
   Stage required conditions explicitly, or reread under current conditions. Rereads simulate
   effects temporarily and restore facts on exit; they do not consume a draft.
8. Export a JSON notebook to resume, or a plain text transcript to discuss the writing. Import
   accepts v0.3 and v0.4 notebooks with known scene/fact identities. A fresh notebook resets
   preview reading state and local facts after a second confirming click.

Each quest has a **Compare this quest's draft paths** drawer. Restarting there resets only that
quest's flags and scene history, leaving other quests and original conversations intact. It is
an editorial comparison tool, not a campaign ability. The manual fact controls are optional;
the quest board is designed to reach every declared outcome through conversations alone.

Keyboard: number keys choose the displayed response; Escape leaves an exchange. Enter activates
a focused button, or finishes an ending when focus is outside a button. Mouse and touch use the
same native buttons and selects. There is no controller or spoken-audio implementation in this
isolated text prototype. The hero never speaks or acquires a skull or arms here.

## What the conditions mean

Body, abilities and companion presence are writer-controlled hypothetical situations. They do
not import campaign saves, assert a world unlock order or grant actual game progress. The stage
describes props and actions through prose; favor outcomes appear in local facts and the transcript.
There is no hidden 3D traversal or physics behind the postcard. All nine destinations are selectable.

The two Legacy Jank hooks use the existing registry names and master semantics from
`src/data/legacy-jank.ts`: `closeHeroPop` and `looseCartWheels`. This fieldbook changes eligibility
and dialogue only. It does not reproduce the game renderer's cosmetic approximations.

Selection is deterministic: highest priority eligible unread or repeatable scene, then scene ID. A completed
ordinary scene is consumed on Finish, not on opening. Quest offers can recur after a decline;
their conditions retire them once accepted. A cancelled conversation stays unread. Choices with
unmet conditions remain visible with their reason and cannot execute. Save/export includes only
committed facts; transcript events retain attempted and aborted paths for editorial review.
The transcript retains the latest 1,200 events. Export before an extended session if preserving
every interaction matters. The visible field-note panel shows the latest 70 events.

The v0.4 browser storage key is separate from v0.3. If no v0.4 notebook exists, the interface reads
the old key and copies compatible progress forward while leaving the old value intact.

## Author and rebuild

Use the existing local Node installation, with no dependency installation:

```powershell
node prototypes/dialogue/build.mjs
```

Edit the JSON files in `data/`. The authoring contract is in [AUTHORING.md](AUTHORING.md).
Data is loaded only by the build script; the offline artifact performs no fetches. The build
receipt records the artifact hash, size and content counts. No root package scripts are changed.

The bounded candidate checks are explicit, never hooked:

```powershell
node prototypes/dialogue/verify.mjs
node prototypes/dialogue/verify-quests.mjs
node prototypes/dialogue/verify-relationships.mjs
node prototypes/dialogue/simulate-ui.mjs
```

The first enumerates only conditions read by each scene and executes branch witnesses through the
real runner. The second proves full quest outcomes and every new choice from fresh quest facts;
it does not inject progress flags. The third verifies conversation-earned relationship remarks
and later choices. The fourth exercises actual UI handlers, including one complete
quest route in each destination, in a local document simulation. None establishes layout, rendering,
audio, game feel, accessibility
with assistive technology, physical controller behavior or Fold7 acceptance. See [QA.md](QA.md).

## Files and authority

- `fieldbook.html`: current standalone artifact.
- `shell.html`, `style.css`, `ui.js`: preview interface and original procedural illustrations.
- `engine.js`: dependency-free condition, graph, bark and notebook runner.
- `data/`: original draft bank, divided by independent writing assignments.
- `data/quests-*.json`: additive quest arcs and relationship-aware barks; original bank files remain unchanged.
- `bank-loader.mjs`: combines additive data and resident bark extensions for build and verification.
- `checkpoint.mjs`: preserves source, evidence and offline output under a new immutable checkpoint name.
- `EXPANSION-CONTRACT.md`: shared quest schema and authoring requirements.
- `checkpoints/`: pre-expansion v0.3 preservation and named expansion milestones.
- `evidence/`: early recovery artifact, build receipt and bounded simulation evidence.
- [DECISIONS.md](DECISIONS.md): reversible candidate choices and design boundaries.
- [CONTINUITY.md](CONTINUITY.md): draft-only provenance and unresolved history.
- [HANDOFF-dialogue-20261201.md](HANDOFF-dialogue-20261201.md): unique active checkpoint.
- [DOT-GIT-dialogue-20261201.md](DOT-GIT-dialogue-20261201.md): exact candidate staging instructions.

Authority is the front amendment to PDD v0.4, its nine-destination atlas in section 16 and the
character briefs in section 2.3. Existing root continuity and baseline were consulted, not edited.
The original runtime, build, other prototypes and other checkouts remain outside this candidate.
