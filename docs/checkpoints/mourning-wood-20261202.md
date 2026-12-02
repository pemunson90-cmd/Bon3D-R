# Mourning Wood tributary

Open [Bon3D-R-Mourning-Wood.html](../../build/Bon3D-R-Mourning-Wood.html) on MetaWeave. Branch `codex/dot-mourning-wood-20261202`, playable commit `68c8efb`, 1,247,412 bytes, SHA-256 `852799dbfe29fb03d2183c607fe3e9671d71f81c610c01a450231b7e7d1687c3`. The [verified opening](../../build/Bon3D-R-Campaign.html) and its original playthrough are pinned at `21eed39`.

## Walk it

1. With Lilith's Heart On and Mabel's crossing permit, ride or walk to Financial Crypt. Visit the planter beside the canal, then use the timber landing south of the bank steps.
2. In the tributary, look for a loose seed on a shelf fungus, a planting bed at the water's edge and the timber sluice. Heart On pulls the seed, plants it and opens the sluice. Watering before planting also works. A missed crossing lands in the creek. Walk downstream to the sloping timber exit.
3. Walk the grown root to the old tree and use Heart On for its crown seed. Return through the timber landing. Plant the seed in the old quay and walk straight onto Receiving roof. The route also works downhill. Count Ledger has a new line about his porter's trolley. The puzzle and both walks survive Continue.

Build with `npm ci` and `npm run single`. This branch writes the forest HTML only. The forest uses its own primary, backup and recovery slots. On first open, it can copy an existing campaign save visible to that browser origin. A browser that isolates local files can instead start at New Game. The new route uses the regular opening's rewards. There is no special control to learn. Heart On uses Q on keyboard, Y on the default controller mapping and the Heart On touch button.

## Playable evidence

Both runs clicked Continue on the local standalone with fresh offline Chrome storage. The starting fixture reconstructed the prior opening receipt's friends, anatomy and postal permit at the Crypt stop. It contained zero forest flags. All subsequent progress came from moving, interacting, pulsing Heart On and reloading. The original opening separately has a full New Game run. The forest playchecks start at the city.

| Route | Observed result |
| --- | --- |
| WebGPU, water first | A dry quay before departure. The open sluice persisted through reload. Planting after watering grew the forest crossing. The player stood 1.75 m above datum on it, retrieved the crown seed, came back and grew the quay walk. After a second reload the player stood 2.36 m above datum on the new canal span and reached the old Receiving roof at 4.20 m. [Receipt](../qa/tributary-journey.json) |
| WebGL2, seed first | Fell to the creek bed at -3.15 m and walked out downstream without losing a rib to a forced restart. An actual keyboard Q pulled the seed. A planted dry bed survived reload and opening the sluice grew the crossing. The same return reached the roof after another reload. [Receipt](../qa/tributary-seed-first.json) |
| Persistence and rendering | Both runs confirmed that the source primary and backup stayed byte-identical and the separate forest slot contained the city root. Both recorded zero uncaught page errors and zero HTTP requests. TypeScript and the standalone build passed. [Arrival](../qa/screens/tributary-arrival.jpg) · [Forest crossing](../qa/screens/tributary-crossing.jpg) · [Quay before](../qa/screens/tributary-quay-before.jpg) · [Quay after](../qa/screens/tributary-quay-after.jpg) |

To reproduce with the existing local Playwright Core installation, set `LAB_PLAYWRIGHT` to its absolute package path and run `npm run review:tributary`. Use `npm run review:tributary -- --seed-first` for the WebGL2 recovery route. `TRIBUTARY_SCREENS` optionally selects a screenshot output directory. The checks create disposable browser contexts. The first root prototype stopped the player against the last few centimeters of the far bank. The final ramp meets the upper bank before the upright collision sphere reaches the lip.

## Design and provenance

- The project's non-canon [forest study at 4c6e7f0](https://github.com/pemunson90-cmd/Bon3D-R/tree/4c6e7f0a90f87f9429690987af88bd41a35c9d84/prototypes/forest) gave us the nursery, physical grown ascent and a crown seed carried home. The in-repo tributary gallery at `4959a13:prototypes/prototype-gallery/fixtures/mourning-wood-tributary.html` supplied the seed shelf, bed and creek gate, including both valid orders. The connected candidate takes the crown seed back to an existing city roof. All new scene geometry and artwork were built from project primitives. Neither prototype's bundled engine nor its standalone artwork was copied.
- Nintendo's dungeon and field designers describe building on an understood action, then letting it pay off in a previously visited place. The player uses the existing Heart On power in both regions. The forest teaches the growing bridge, then the city lets the player recognize the same bed and reach Receiving without taking the west ramp. [Iwata Asks, Twilight Princess](https://iwataasks.nintendo.com/interviews/wii/twilight_princess/0/0/)
- In Valve's Portal developer commentary, Kerry Davis describes how a displaced puzzle object could strand the player. The forest therefore keeps seed and water progress through retries and Continue. A missed jump lands on a walkable creek bed with an exit to the seed bank. The WebGL2 run exercised that recovery before solving. [Valve commentary, Portal, node prtl-Comment060, transcript](https://www.combineoverwiki.net/wiki/Developer_commentary/Portal)
- Prior footage at `8bd0b0e:prototypes/inspiration-research/FOOTAGE_REVIEW.md`, Mumbo's Mountain at 15:17 and the lagoon settlement at 3:22:05, informed the dirt path leaving the landing and the tree visible across the creek. Worldkit's return-reachability example at `347c56a:prototypes/worldkit/SAMPLES.md` informed the two reload checks. The talks and footage were design references. No third-party code, game assets or audio were incorporated. The project retains its existing three.js MIT license and original procedural sound.

## Scope and next playcheck

The local build tests one expedition and its city payoff. The crown seed, placement of the timber landing and route to Receiving are reversible choices. Later region order, the finale and final lore stay open. The initial plan at `9cbdb84` described a cutting. The inspected forest study already had a crown seed with the same function, so the playable uses the seed.

On Fold7, enter at the timber landing and find the seed shelf, bed and sluice without the route notes. Return the crown seed, then walk the city root downhill as well as uphill. Repeat the pulse from a physical controller using Y. Check whether the forest's dry/wet difference reads at arm's length, whether the sluice is audible on the device and whether the return reward is recognizable before the prompt. Physical touch, controller latency, rumble, listening, sustained frame pacing and Pat's creative acceptance remain open.
