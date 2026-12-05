# When the root takes weight

Audio lane on MetaWeave, `codex/dot-feature-audio-20261202`, based on `33ed6a8`. The starting worktree and deleted-file list were clean. The previous Mourning Wood playable gives a seed pickup, sluice opening, dry planting and newly traversable root the same unlock arpeggio. A Heart On pulse plays over each of these.

## Goal and acceptance

Give the nursery crossing and its city counterpart a shared, original, short wood-strain and seating sound. The first usable frame earns exactly one cue in either puzzle order. Ordinary progress keeps its unlock sound. Repeat pulses and Continue earn zero growth cues. The effect ends within one second and follows the existing SFX slider, distance, mute and suspend lifecycle. Measure signal at normal and reduced gain, peak in the Heart On mix, and silence after the tail or interruption. Play a standalone disk file from isolated storage and leave a reproducible cross-lane check.

## Playable component

The first playable uses one 0.83 second, 22.05 kHz mono buffer generated from damped wood resonances. The grain catches closer together before a low knock at 500 ms. Heart On already sweeps upward for roughly 400 ms. The distinct landing follows its tail. The sender inspects the existing root collision transition immediately before world refresh, and locates the response at the newly grown bed, including when the player worked the distant sluice. TypeScript and the 59-module production build passed. The prior packer was invoked with a lane-specific output filename.

A player describes the solved chime as part of the reward when a puzzle clicks. Nintendo's own replay counts distinct confirmations across varied solutions. These changed the implementation from a sound on operating the sluice to one sound only when a traversable span appears, reused later at the quay. Rare's Gregg Mayles connects the character of Talon Trot to the noise of that particular action. Here the sound belongs to timber taking weight. MDN's one-shot source guidance informed the shared original PCM buffer and fresh tracked source per activation. All modes, timings and synthesis are original. [Player discussion](https://www.zeldadungeon.net/forum/threads/do-you-want-shrines-to-return.64575/page-2) | [Nintendo replay journal](https://www.nintendo.com/jp/topics/article/f211f894-83d7-11e6-9b38-063b7ac45a6d) | [Rare developer oral history](https://www.inverse.com/gaming/banjo-kazooie-rare-oral-history) | [MDN AudioBufferSourceNode](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode)

On Nintendo's Echoes of Wisdom site, I viewed three decoded gameplay frames from the 8.45 s water-block clip at 0.68, 4.23 and 7.27 s. Zelda makes a block, extends the suspended water across the gap, and reaches the chest shelf. This provided a visual comparison for the check: record the actual supported crossing after the world changes, then walk it. The footage was muted and supplied no source audio or game assets. [Official gameplay, water block in the echoes carousel](https://www.nintendo.com/jp/switch/bdgea/wisdom/index.html)

## Independent listening check

The [standalone](../../build/Bon3D-R-Root-Seat-Audio.html) is at playable commit `af10f5d`, 1,248,268 bytes, SHA-256 `7f1512a09ff9f9eb72076cc2cff38ec43533e466489079d842db1a70a47d2b3d`. The four prior HTML files matched their base Git blobs byte for byte.

Run this from the checkout on MetaWeave.

```powershell
$env:LAB_PLAYWRIGHT = Join-Path $env:TEMP 'bon3d-wave-review/node_modules/playwright-core'
node scripts/review-tributary.mjs --audition
```

A fresh offline Chrome window uses a synthetic post-opening Crypt save. The route takes the timber run, opens the sluice and fetches the seed. At the nursery bed, press **Q** and walk onto the new span. Compare whether the final knock reads as the bank taking weight through the music and Heart On pulse. Close the window and run the same command with `--baseline` to hear the old unlock arpeggio in the same situation. Each run owns its disposable profile. I verified the audition handoff in headed Chrome with WebGPU: the watered bed was still unplanted at (310.82, -168.10), and a browser keyboard Q made one active root source and a walkable crossing.

## Verification

The [Chrome receipt](../qa/root-seat-audio.json) records the baseline water-first route and both candidate routes. Before, all five steps played unlock. In the candidate, the creek and quay each played the timber cue when their crossing became walkable. The three intermediate changes kept unlock. Both candidate runs registered actual buffer sources, reached the supported creek crossing at 1.75 m, and walked from the city root onto the roof at 4.20 m. A seventh Heart On pulse at the completed quay and Continue produced no extra growth sound. WebGPU ran water first, forced WebGL2 ran seed first with a browser keyboard Q at the shelf. Other movement used the game fixed-step input driver. The growing root's gain was 0.990 at the nursery and 0.731 from the sluice. The original campaign slots were byte-identical in each isolated run. All three reported zero uncaught page errors and zero HTTP requests.

Chrome's 48 kHz post-output meter measured 0.05144 RMS at default SFX and 0.02581 at half the slider setting. Peak was 0.427 for the isolated sample and 0.645 for the sampled Heart On, seating and live city music mix. Zero samples exceeded full scale in that window. The isolated tail after 910 ms and the fully muted cue measured zero. Muting during the opening strain removed the seating knock. Suspending while the effect was active stopped the context. Resuming returned it to running with zero measured signal and zero tracked effect sources. The probe used a silent script-processor tap because Chrome refused a blob worklet from the offline file origin. The game itself uses its normal production graph.

Run `node scripts/review-tributary.mjs --root-audio` for the water-first route and live mix measurement, then add `--seed-first` for WebGL2. The original goal checkpoint is `847557b`. Shared hunks are the Heart On plant-success event in `src/sim/game.ts`, one import, buffer field and SFX case in `src/audio/audio.ts`, and opt-in switches and measurement calls in the existing forest review script. The generated sample and meter live in separate lane files. The following commands rebuild the standalone under its unique filename.

```powershell
npm run build
(Get-Content scripts/single-file.mjs -Raw).Replace("'Bon3D-R-Mourning-Wood.html'", "'Bon3D-R-Root-Seat-Audio.html'") | node --input-type=module
```

Human listening, phone-speaker balance, physical controller, touch and rumble remain unverified. Pat's listening comparison is the next acceptance step.
