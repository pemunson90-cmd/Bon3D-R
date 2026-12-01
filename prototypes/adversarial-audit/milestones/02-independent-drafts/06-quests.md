# Quests, collectibles and local activities

Candidate reviewed: `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20` (Preview 3 integration candidate). Comparison: quest-lab `00bf2be36f14dfcc7da19fee1969440b343eb030`, plus the local 0.3 handoff. Scope: read-only adversarial audit, source and retained evidence. Actual model: the inherited Astra task request. No new execution evidence.

## Authority

PDD P21/P22 set collectathon-first, revisitable adventure objectives. P28 requires satisfying major pickups with gameplay consequences. Historical §4.7 delegates thresholds and proposes an optional no-grind unlock. P30 and §§15,18 expand the starter region to useful interiors, independent optional choices and ability revisits while retaining the three-boss arc. The phased handoff B2/B3 gives an interior and activity floor, with examples still delegated. X18 introduces 40 fragments, three Funny Bones, two lore mementos and a cellar rib. X58/X59 add four local favors, shortcut doors and the any-three guest badge. X62 adapts Tapster and the Lodger to existing challenges. CONTINUITY C18 records the badge. Quest-lab QL01-10 are prototype choices.

## Initial findings

1. **P1, Last Flight can strand a successful explorer on the far perch.** Start at the crest, miss a scoring ring and land on the perch, or cross before activating the trial. The only authored return draft requires `commons_wing_done`; only an ordered run that reaches its final stage can set it. Below three favors, the pause-menu badge cannot return the player to town. Restarting at a checkpoint remains a recovery path. Give the perch an ordinary escape independent of scoring and put the earned shortcut on a path the player will use again. `src/sim/commons.ts:29-42,122-145`, `src/sim/game.ts:1020-1048,1061-1064`, `src/ui/ui.ts:382-385`.
2. **P1, the resident loop is thinner than the town's quests imply.** Tapster and the Lodger explain the marker trials and respond to completion; an Interact at the marker starts a progress run, and crossing the ordered stages awards a flag, health and a door. Doing the work outside that run cannot produce completion. The committed lab demonstrates optional tracking, world-first outcomes, usable shortcuts and changed caretaker position/service. Adapt one small world-first favor alongside the trials without introducing a quest prerequisite. `src/sim/game.ts:1011-1043,1084-1109`.
3. **P2, the third Funny Bone has no incremental gameplay payout.** Any two open the same cellar rib; the third remains a flexible alternative as one of the first two and receives acquisition feedback. Picking it up after the unlock changes the total only. Preserve the two-of-three shortcut and give completion a small optional world affordance. `src/sim/game.ts:887-890,990-994`, `src/sim/level.ts:241,280,328-335,415`.

## State and evidence

Source integrates two inhabited interiors and four activities, preserved collectible totals, and a boss-route ending with no fragment, Funny Bone or favor threshold. Preview 3 packaged HTML and completionist simulation are retained. Quest-lab 0.2 is a distinct offline HTML fixture with automated route traces. Its worktree handoff identifies an uncommitted 0.3 expansion. A lab test or campaign headless trace establishes only the modeled outcome. Rendered observation, Pat acceptance on this candidate and deployment are unverified.

