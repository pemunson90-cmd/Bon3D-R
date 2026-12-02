# Read the timber run in both directions

Branch `codex/dot-feature-wayfinding-20261202` starts at `33ed6a8e350e15b696607d4f57b45a5e574c39d2`. The assigned checkout started clean and had zero tracked deletions.

Open [Bon3D-R-Timber-Run.html](../../build/Bon3D-R-Timber-Run.html) from disk. To start an independent review at the railway platform on MetaWeave, use `node scripts/review-timber-run.mjs --play` in this checkout. It opens a disposable Chrome window with a post-opening Crypt fixture. A reviewer can explore freely. Close that window or press Enter in the terminal to finish.

## Goal and done bar

Recognize which service to use from Financial Crypt station and which landing returns to the bank when walking back from the nursery. At baseline both entrances use one-sided shop signs. The city board names the landing, the wood board names the entire city, and the wood board faces across the return path.

- Give both existing boarding points one recognizable piece of timber-yard equipment. Name the actual destination at each end.
- Walk from the station toward the city entrance, use it, walk out into the nursery and approach the return entrance on foot. Read each destination in the default gameplay camera at least 5 m before the corresponding door, before a boarding prompt. Keep the approach and boarding points clear.
- Capture comparable baseline and candidate frames from those walks, confirm arrival at both existing destinations, and leave the local standalone and replay evidence for a fresh player's independent read.

## Reference from players

In a blind Banjo-Tooie discussion, one player remembered getting lost among the five factory floors, while another remembered following room-name signs. That difference informed the test: give each load a specific destination and ask a fresh player to find both boarding points. A scripted return can establish where the sign is visible, but only a fresh player can say whether it helped them choose. [Player discussion](https://forums.somethingawful.com/showthread.php?threadid=4004798&userid=169970).

## First playable

The city and forest now use a triangular stack of six cut logs with a pale load ticket strapped across the two front stakes. The boarding outlines remain in their original positions. The city load faces the station and the forest load faces the path back from the creek. Two short rows and one crown log leave a stepped solid at the back of each boarding mark. The forest approach changed from the narrow edge of a shop sign to the face of the return ticket. On the first build the existing door outline crossed the lettering on both tickets. Raising the tickets from 1.48 m to 2.58 m cleared both sightlines in the next keyboard round trip.

Pat's station-roof screenshots in PDD E01 suggested keeping freight behind the boarding point and out of the camera boom. Andrea Wicklund describes using familiar visual representations to make game elements recognizable in Valve's developer commentary. Cut ends and a load ticket identify the timber run amid the station and civic signs. The Level Design Book distinguishes identifying a place from aiming at a physical landmark. Repeating the load made it possible to recognize the service before reading its destination. [Developer commentary transcript](https://lyrics.az/valve-corporation/-/team-fortress-2-developer-commentary.html) and [wayfinding guidance](https://book.leveldesignbook.com/process/blockout/wayfinding).

I viewed the Banjo-Tooie longplay at 3:22:08. Pawno's Emporium has its name painted across the shopfront beside Banjo's approach. The wide lettering physically attached to its destination changed the build from a floating shop board to a ticket mounted on freight. The earlier local footage journal at `8bd0b0e:prototypes/inspiration-research/FOOTAGE_REVIEW.md` records the longer approach. All load geometry and lettering use the existing local primitive batcher and unlit textBoard. No external code or art was copied. [Lagoon gameplay](https://www.youtube.com/watch?v=vUu3Fzw5uSc&t=12125s).

## Final local candidate

Goal checkpoint `49bcae8`, first playable `dd7e255`. The compact touch pass led to a final ticket 4.41 m wide and 1.00 m tall, centred at 2.68 m. The earlier face was 3.91 by 0.81 m. Its bottom stays above the original boarding outline from the station approach. File size is 1,248,146 bytes. SHA-256 is `99761d6c2d4b4b15bc4dcc58cfe2e640b9be6a75ef3f6552657a42adb51fe7cd`.

| Walk and input | Actual view before the timber prompt |
| --- | --- |
| Station, WebGPU, keyboard, 960 x 640 | At 6.49 m the original shop board said TIMBER LANDING. The candidate shows TO MOURNING WOOD above the load. The nearby Franken Line still offers its own ride. [Before](../qa/screens/timber-before-station.jpg) and [after](../qa/screens/timber-after-station.jpg). |
| Nursery return, same setup | At 6.92 m the original NECROPOLIS shop board is foreshortened and the letters merge. The new face reads TO FINANCIAL CRYPT above the retained checkpoint lamp and door. No interaction was offered at that distance. [Before](../qa/screens/timber-before-nursery.jpg) and [after](../qa/screens/timber-after-nursery.jpg). |
| Compact landscape, forced WebGL2, 812 x 375 | Touch-drag movement, CAM and the green context button completed the round trip. The destination faces clear the button clusters at 6.33 m on the station approach and 6.79 m on return. [Station](../qa/screens/timber-touch-station.jpg) and [nursery](../qa/screens/timber-touch-nursery.jpg). |

All three final walks used the actual offline files in fresh Chrome contexts. Continue started from a synthetic post-opening Crypt save. Each walk crossed the city door, continued at least 12 m along the nursery, turned back, used the return door and ended at `cp_crypt`. The driver sent browser keyboard or touch input throughout and used the ordinary recenter control on return. It read positions and prompts to stop at comparable views. Zero page exceptions and zero HTTP requests. TypeScript and the 58-module production build passed.

The candidate build mode writes progress to `timber-run.` slots. It can copy an initialized forest profile or the campaign save visible to its origin. The compact run preserved both forest slots, their ready marker and both campaign slots byte for byte. Its candidate save retained the forest fixture's watered sluice. The desktop run started with the campaign fixture and kept both campaign slots byte-identical. Schema stays at 1. The only changed build path relative to the base is the new standalone.

## Reproduce and integrate

Build in this worktree with the locked npm dependencies. From PowerShell:

```powershell
npm run build -- --mode timber-run
if ($LASTEXITCODE -eq 0) {
  (Get-Content -Raw scripts/single-file.mjs).Replace('Bon3D-R-Mourning-Wood.html','Bon3D-R-Timber-Run.html') | node --input-type=module
}
```

The original packing script still defaults to the forest file. The command above selects the distinct local output without editing that script. The title and version retain the forest base's identifiers. Recognize this review file by filename and hash.

With local Playwright Core available, run `node scripts/review-timber-run.mjs --baseline`, then `node scripts/review-timber-run.mjs` and `node scripts/review-timber-run.mjs --gl`. The reader can set `LAB_PLAYWRIGHT` to their existing package path. The review used locally cached Playwright Core 1.58.2 without adding a package dependency.

Shared source hunks are the `timber_load` case in `src/render/props.ts`, both entrance prop placements at the end of `appendTributary` in `src/sim/tributary.ts`, and candidate-only profile selection in `tributaryStorage` in `src/sim/save.ts`. The first two carry the feature into an integrated game. The save hunk is for standalone review isolation.

For the independent playcheck, give a fresh player two destinations in sequence: Mourning Wood, then Financial Crypt. See whether they choose the timber run over the railway and recognize it again on return without someone operating the camera for them. Physical Fold7 readability at arm's length, controller play and owner acceptance remain open. The logs use stepped collision and the thin ticket and stakes are decorative. The playchecks exercised the walking path, not climbing on freight.
