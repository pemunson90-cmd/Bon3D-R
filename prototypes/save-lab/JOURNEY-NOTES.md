# Cumulative save journeys

`journey.mjs` exports `caseDefinitions` and `buildJourney(Game, caseId)`.

Each case is a 22-action sequence with 16 writes, four restarts and two rollbacks. The executor must use the same namespaced lane KV for every action. The builder never opens persistent storage and never reseeds a lane. It uses a private MemoryKV to construct cumulative snapshots through the actual Game serializer, actual boss-defeat method and actual reward derivation.

These are synthetic arranged progression states, not recorded player routes. They preserve normal checkpoint, bone, skill, friendship, station, collectible, lore, tutorial and flag identifiers. No new canon, quest or campaign path is introduced.

## Case 1: checkpoint-suspend

Step 6 simulates process suspension after write 1, the successful backup rotation during a Belfry checkpoint save. Both main and backup still hold the previously committed Dead End Station snapshot. Step 7 explicitly restarts and Continues from that old safe checkpoint. Step 8 visibly retries the Belfry arrival save. Ordinary atomic writes remain atomic; no torn payload is used.

## Case 2: boss-close

Step 10 simulates tab closure after write 2, the successful main commit of the Bat defeat. The payload is captured from the real `bossDefeated('bat')` intermediate state, before the dialogue reward callback grants Wing. Step 11 explicitly restarts and the real Game Continue repairs the earned reward in live state. Step 12 is a separate explicit persistence of that repaired state. Neither a failed writer return nor unavailable readback is proof that the main commit was lost.

## Longer history

Both cases proceed through the existing opening, pub, attic and commons rewards. Step 17 saves Bone Dial Crest with all four favor flags, 40 fragments, 3 Funny Bones, 2 memorabilia and five ribs. Step 18 saves a pub return in torso form. Steps 19 through 22 roll back to the crest, Continue, reverse the rollback, and Continue at the pub. Main, backup and the candidate recovery journals are thus exercised after a substantive sequence of prior writes.

The final expected state is `cp_pub`, torso form, playTime 1045, all three friendships, all four favor flags and full existing permanent collectibles. A later production integration decision remains outside this prototype.

The parent lane owns focused execution evidence and UI integration. Browser execution is not permitted in this lane; no rendered-play claim is made here.

Local authoring checks actually run: `node --check prototypes/save-lab/journey.mjs` passed. An installed-Node inline module imported `Game`, `buildJourney`, `caseDefinitions` and baseline `validate`, constructed both cases, and verified every write payload validates. It reported 22 steps, 16 writes, four restarts and two rollbacks for each case, exactly one requested fault, missing Wing in `bat-victory`, and present Wing in `persist-repair`. This smoke did not execute either persistent chain; the focused chain evidence is recorded separately by the integration owner.
