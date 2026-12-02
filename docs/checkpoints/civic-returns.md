# Civic Afterlife campaign checkpoint

Branch `codex/dot-revisits-wave-20261202`, base `d5cc519`. Provisional fittings for the Necropolis lane.

1. Add a physical postal rail departure from Dead End and return service. Keep the existing Belfry platforms and fork.
2. Refit Mabel and her two missing orders into the shared campaign. Make the roof visible before Wing, give the low canal a torso approach, and use Mabel's clearance to open the crossing, Financial Crypt stop and Dead End residence parcel connection.
3. Play through the actual local build, collect first/repeat/reload evidence, pack a separately named HTML, then record the tip and verify the private branch.

The Necropolis quays prototype at `42e7e067` supplies the district, clerk and paired order premise. The transit lab at `f248a0a` separates a departure board from ordinary travel. Its campaign fit is the north postal board on the familiar platform. The quest lab at `b8df303` shows consequences through residents and later actions. Its campaign fit is the Lodger's two-way parcel run. Reuse the campaign's rail and saved flags. No lab inventory or storage.

The prior visual review at `8bd0b0e` records Sonic Adventure at 7:50 with the loop and exit ramp readable together. Frame the upper route and its destination together across the sorting gap. This is a reused observation from that review.

Nintendo's developer report describes showing a glimpse or another clue to a route that a later ability opens. Give the office an elevated receiving roof, visible from the steps before Wing, with a signed launch and a safe missed landing. [Metroid Dread Report 11](https://www.nintendo.com/en-gb/News/2022/January/Metroid-Dread-Report-Vol-11-Power-through-with-these-pointers-for-exploration-and-combat-2102114.html)

The Level Design Book compares the direct path a player wants against the longer route they must initially walk. Bring the attic and sorting counter together through a reopened mail hatch, so the payoff cuts out an entire commute and changes what the Lodger says. [Flow](https://book.leveldesignbook.com/process/layout/flow)

These external sources inform design only. All new geometry and code use the project's procedural tools. Three.js 0.187.0 is already bundled under MIT. The local prototype supplies project-authored ideas and names. External code, game art, clips and audio were not imported.

## Playable and evidence

The playable and its evidence are committed at `8cf92159bae10be0a1a568cb70790d79094a2b47`. Rail foundation: `8071f82`. Quest, residents and save flags: `e63c697`. Branch: `codex/dot-revisits-wave-20261202`.

Open [Civic Afterlife](../../build/Bon3D-R-Civic-Afterlife.html) from disk. The artifact is 1,234,434 bytes, SHA-256 `e164beaeae53ca8cf8347498b6e20a098537539a19c848cca5a94821eab447e3`. Build with `npm run single`. The Plot Twist and Preview 4 files retain their recorded SHA-256 hashes. The candidate reuses the campaign's existing schema and keys. Separate browser profiles kept QA saves isolated.

On MetaWeave, headless Chrome opened this exact HTML with WebGPU on NVIDIA Turing. New Game started a fresh campaign. The existing Bot helper sent ordinary simulation inputs through the shipped external driver, with UI clicks for New Game, Continue and train choices. The browser state readings include checkpoints, inventory, gate collision, cart and saved flags. No warp, seeded inventory or lab save was used. [Fourteen sampled states](../qa/civic-trip-browser.json)

| Play check | Observed result |
| --- | --- |
| First trip with Legs | Francis awarded Legs. The north postal board at Dead End boarded the night car. At Central the player met Mabel and saw the closed crossing. The torso fit beneath the canal lintel and recovered the signal order. [Closed bridge](../qa/screens/civic-first-crossing.jpg) |
| Original rail and later power | Returned by rail to Dead End, rode the scenic branch to Belfry Works, earned Wing from Nose Fur Alpha 2 and rode the express branch back. Before clearance, the attic refused the player passage. [Locked attic](../qa/screens/civic-attic-before.jpg) |
| Return to Receiving | The west ramp and copper lip give a view across a 9 m roof gap. The player flew across with Wing, collected the bridge order and delivered both to Mabel. [Receiving roof](../qa/screens/civic-roof-launch.jpg) |
| Persistent consequence | Reloading and clicking Continue restored the office checkpoint and both orders. The crossing gate was fully lowered and its collider disabled. A test walk previously hit a masonry lip after the bars retracted. The final walk crossed the cut opening to Count Ledger, then rode from Financial Crypt to Central and back. A second reload restored the car at Crypt. [Open bridge](../qa/screens/civic-open-crossing.jpg) / [Crypt stop](../qa/screens/civic-financial-stop.jpg) |
| Dead End interior return | The office hatch led into the old residence. The Lodger acknowledged the deliveries. The previously locked hatch carried the player back to Mabel's office, then back home again. [Lodger on return](../qa/screens/civic-lodger-return.jpg) |
| Independent Dead End power route | The old well's draft lifted the winged player to the pub awning. Using the roof post landed on the receiving roof at `cp_receiving`. This approach can carry a winged player to the city before postal clearance. [Pub awning](../qa/screens/civic-well-roof.jpg) |

Screenshots show actual browser renders. The Lodger uses the game dialogue camera. The other captures use fixed inspection views. TypeScript passed and Vite built 56 modules before the final pack. The samples establish traversal and persistence. Fold7 touch ergonomics, physical controller feel, audible playback, renderer fallback, frame rate and owner creative acceptance remain unverified.

Next playcheck: on Fold7 or a physical controller, begin at Dead End with earned Wing, find the old well's updraft and reach the pub awning, then ride the roof post. Inspect whether the street sign and awning read from the approach and whether the landing feels deliberate. For integration, take this branch through the campaign integration worktree and resolve its shared `game.ts`, rail, level, renderer and build-identity changes there.
