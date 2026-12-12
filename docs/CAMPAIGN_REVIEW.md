# Campaign review

## Opening-act route and return inventory

Read the rows in play order. A player can reach the threshold without clearing the optional routes. Names in the provisional Plot Twist area describe the candidate only.

| First visit and what the player can see | What changes | Reason to come back |
| --- | --- | --- |
| The Big Finish starts the hero rolling. The ramp and gap lead to the lumbar vertebra. The blocked east exit keeps the ruined arena legible as one place. | Rev Roll breaks the rubble and operates the arena mechanism. The sword on the causeway opens the bramble route with Poke. | A player can return for the spire climb or the block-and-plate vault. These already work in torso form. They distinguish a missed discovery from a later-power lock. |
| Dead End has a pub service hatch, an attic with high shelves, a cellar entrance and a heart-locked cage. | A Short Shift uses the torso to reach pub stock. Francis returns the legs and opens the Franken Line. | Finish the count for a loading hatch into town. Use standing jumps to complete the attic inventory and ride the parcel chute. The cellar's existing Funny Bone gate pays out a permanent extra rib. |
| Last Orders Green has a low circuit, a crest, suspended rings and a landing below. The allotments offer two routes toward the survey frame and mast. | Rib Rally brings the crest lift into service. After Francis, the inspection route alternates forms. After Nose Fur Alpha 2, the Wing makes Last Flight possible. | The crest enables another approach. The completed inspection provides a quick way back to Dead End. The flight ends with a return draft to the Bone Dial. Observe what each route leads *to* after the reward. |
| After Francis, the postal board beside the original Dead End platform serves Last Stop Central. From the arrival, the player sees the Dead Letter Office and roof ramp. Mabel needs an order from a low canal and another from the receiving roof. | Fold under the lintel for the signal order. Return after earning the Wing to glide to the bridge order. Alternatively, revisit the old Dead End well, catch its draft to the pub awning and ride the roof post directly to Receiving. | Filing both with Mabel reopens the pedestrian crossing and Crypt rail service. The parcel hatch connects her counter with the residence attic in Dead End. The Lodger and city residents acknowledge the change. |
| From Dead End station, the rail fork leads into Belfry Works. The low pipe and high step teach why the old and new forms both matter. The overlook faces a separated ledge. | Legs clear the step, then the tower route leads to Nose Fur Alpha 2. Bone Wing adds an extra jump and glide. | From the overlook, cross to the north ledge for a Funny Bone. The old terrain becomes the landing route. Returning to town can open the cellar. |
| The terraces let players practice aerial control before Lilith's double wave. Beyond her, the threshold mechanism is out of reach. | Reconciliation grants Heart On. Pull the latch, then move the block onto the world plate to reach the opening-act results. | Heart On opens the earlier town cage. Continue Exploring restores movement after results. Friends, bones and permanent changes must survive Continue. |

Evidence for the inventory is the level, interiors, commons, inspection definitions and the existing route and completionist scripts. Coverage of each released candidate is recorded separately in the campaign checkpoint.

## Review in the playable

- **First visit.** Enter on the normal camera. A player should be able to point to the interesting destination, say what is physically in the way and walk onward safely. Read signs up close. Review the same view without relying on tiny text, an objective arrow or a sound cue.
- **Return.** Use the later ability or earlier puzzle reward on the obstruction. Walk the newly opened route to a useful destination. Check that an adjacent ordinary exit still works, that repeating the interaction gives accurate feedback, and that the benefit survives a reload. Ask the first-time player where they remembered seeing it.
- **Form change.** Hold a movement direction through roll, unfold, jump and glide. Try the same change under a low roof. Check direction, speed, silhouette and camera together. A blocked change must leave the player in control, explain the clearance problem, and allow another attempt.
- **Combat and input.** The input that starts a Poke, the visible weapon and the hit cue should agree. A press near recovery should fire once at the legal instant. Pause, refocus and resume without a phantom strike. Check actual keyboard, simultaneous touch and physical pad separately.
- **Presentation and saves.** From the default camera, distinguish the hero, traversable ground, arrival footing and next exit at phone scale. Reward, prompt, motion, audio and reduced-motion feedback should describe the same change. Interrupt after the reward, use Continue, and verify the new path, actor and checkpoint state. Judge audio balance by listening.
- **Finish.** Start through the title, reach each reunion, use Heart On at the threshold and continue exploring. Separate ordinary inputs from seeded checkpoints or accelerated replay when reporting evidence.

## Repeat the opening replay

Archived 12 December 2026 under Pat's 9 December test rule: `tests/route.test.ts`, `scripts/review-campaign.mjs` and the `review:campaign` script now sit in `Scrap/test-purge-20261212/`, so the commands below are history. The one kept launch check is listed in [the delivery inventory](TEST_INVENTORY.md).

Use Node 24, the locked development dependencies, Chrome and a local installation of `playwright-core`. The review driver uses `LAB_PLAYWRIGHT` when the browser library is outside the checkout. It opens the packed file offline in a disposable browser profile. On this MetaWeave worktree use the following PowerShell commands. Generate the critical-path tape when it is missing or the route has changed.

```powershell
$env:BON_TAPE = '1'
npm exec --offline -- vitest run tests/route.test.ts
$env:LAB_PLAYWRIGHT = Join-Path $env:TEMP 'bon3d-wave-review/node_modules/playwright-core'
npm run review:campaign
```

The receipt identifies the exact HTML by SHA-256, compares simulation fingerprints, uses the title actions, performs the mid-route reload, opens results, and checks Continue after the final reload. It samples full frames once per simulated second. The two-visit postal route has its own play record in the checkpoint.

## Beyond the threshold

| Campaign position | Existing authority and dependency | Release work |
| --- | --- | --- |
| Opening act | Big Finish, Dead End, rail, Works, terraces and threshold are playable. | Close the cross-lane control, return, presentation and save checks on the packed file. |
| Greater hub | The approved next destination is Necropolis. Start with a round trip on the Franken Line between the two inhabited hubs. | The candidate now contains that first rail trip and a clerk's postal problem with two linked returns. Review the playable district and its sightlines, then enlarge the hub and connect the next expedition. |
| First adventure | Mourning Wood follows Necropolis. Geography, local conflict and the existing forest prototype give it a starting point. | Take one reward from a forest puzzle back to a recognizable hub obstruction. Prove that the return opens a route or changes a resident's situation. Final power and encounter are open. |
| Wider world | Scareground, Dead Sea Resort, Bone Chilling Heights, De Nile, The Industrial Reanimation, Bone Appétit and The Great Beyond are approved destinations. Later order and regional grouping remain open. | For each regional production decision, map its source of access, prior-location payoff and outward rail or direct connection. Give its inhabitants a reason to care about the change. Validate the combined route and saves before expansion. |
| Finale and aftermath | The opening establishes a lost fight and a desire to confront the culprit. A final confrontation and playable outcome need authoring. The current threshold concludes the opening only. | Decide identity, stakes, location and resolution with Pat. Use recovered anatomy and relationships in the finale, then establish the ending, credits and persistence contract for continued play. These are production needs, with no new lore established. |

### Later production sequence for review

After the first forest out-and-back works, use the following order to evaluate the remaining atlas. It is a proposed **build order** so the team can estimate dependencies. Pat can choose a different order for players.

| Build step | Design material already in the PDD | Evidence needed before connecting the following step |
| --- | --- | --- |
| Scareground, then Dead Sea Resort | Scareground can reuse rail switches, torso courses and Wing. The resort introduces shoreline currents and buoyancy. | Ride into the park and return under the same campaign save. At the resort, prove water handling and the transition back to familiar land controls before promising a water-dependent return elsewhere. |
| Bone Chilling Heights, then De Nile | Slopes and ice give the torso another use. Shifting tombs and quicksand need legible safe footing. | Show that steering, braking and unfolding communicate their different results on each surface. Re-enter a changed route through its original entrance after reload. |
| The Industrial Reanimation, then Bone Appétit | Conveyors, magnetism and modular construction are factory candidates. Giant kitchens and food physics establish a distinct regional identity. | Choose one consequence residents can notice in each region. Demonstrate which existing ability it reuses, what later reward changes, and how the player gets home with it. |
| The Great Beyond, then the finale | The atlas offers observatories and gravity manipulation. The game's initial loss gives the finale its unresolved conflict. | Verify safe gravity transitions and return transport. Choose the final confrontation's setting and stakes with Pat. Play through the resolution, credits and subsequent Continue from a real save. |

## Research decisions and provenance

Nintendo describes leaving evidence of a route beyond an obstruction and using a later ability to make a remembered site relevant. This led to the first-visit/return review above: examine the blocked site from the arrival camera, then traverse it with the earned ability and check its destination after reload. At Central that check exposed a dismount aimed along the track. Moving the canopy and facing the arrival toward the office puts the roof approach and crossing in the player's first view. The opening results also use earned postal progress to point back into the world. [Metroid Dread Report Vol. 11, Finding your bearings](https://www.nintendo.com/en-gb/News/2022/January/Metroid-Dread-Report-Vol-11-Power-through-with-these-pointers-for-exploration-and-combat-2102114.html)

Valve identifies test builds by their file manifests and supports validating a specific build separately from the default release. Applied locally, the packer now writes a dedicated campaign HTML, the game displays the candidate identity, and the checkpoint pairs exact bytes with the route run through those bytes. The previous two playable files remain recovery points. [Steamworks, Builds](https://partner.steamgames.com/doc/store/application/builds)

Prior footage notes at `8bd0b0e:prototypes/inspiration-research/FOOTAGE_REVIEW.md` record the arrival footing and path in Mumbo's Mountain at 15:17, and a building recognized across the lagoon settlement before its sign becomes legible at 3:22:05. These shaped the rail-arrival and first-visit camera checks. The Worldkit sample at `347c56a:prototypes/worldkit/SAMPLES.md` distinguishes access from return reachability, including a one-way trap. We used that distinction in the review of unlocked exits and save restoration. Worldkit's graph represents activities as node visits, so passing its sample cannot certify the timed route or collision in this game. [Banjo-Kazooie 15:17](https://www.youtube.com/watch?v=6gAUabB4glI&t=917s) · [Banjo-Tooie 3:22:05](https://www.youtube.com/watch?v=vUu3Fzw5uSc&t=12125s)

The research and footage supplied observations only. No third-party text, game code, meshes, audio or footage was packaged. The project still generates its art and sound locally and bundles three.js under the existing MIT license. See [licenses](../LICENSES.md).
