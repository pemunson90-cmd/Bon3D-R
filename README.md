## Local Industrial readability

Local standalone: [Readability 02](build/Bon3D-R-Industrial-Readability-20261202-02.html). [Current checkpoint](docs/checkpoints/industrial-readability.md). Prior packages remain intact.

# Bon3D/R

## Industrial second payoff

Open [Industrial Air 03](build/Bon3D-R-Industrial-Air-20261202-03.html) offline. Return to the fitting hall with Bone Wing and try the inspection at the upper edge. Glide through three rings without landing to permanently start extraction. Launch from the marked south lip of the catch-bay grate, steer onto the upper belt, and release Jump to land. This is a physical ascent; the existing freight and maintenance routes remain. [Concise checkpoint and evidence](docs/checkpoints/industrial-second-payoff.md).

This package copies visible old industrial saves into separate `industrial-air-20261202.` slots and leaves the originals intact. A browser that isolates local files may instead offer New Game. For another build, set `BON3D_ARTIFACT` to a new filename; the packer refuses to overwrite an existing standalone.

## Local Industrial Reanimation slice

Open [Industrial Region 09](build/Bon3D-R-Industrial-20261202-09.html) directly from disk. After reuniting with Francis, use the fitting-line entrance in his Yard. Ride the sizing belt folded, seat the body drive, then stand at the upper release bench. The magnetic clutch grips conveyors when you fold and steer against their flow. Fit it to the Yard freight winch to open a two-way route to the Works. An optional return through the low RETURNS duct opens the factory maintenance passage.

This candidate uses separate `industrial-region-20261202.` save slots, copying a visible feature-review save or legacy campaign save once. It does not modify those source slots. All prior HTML files remain. [Exact scope, evidence and next playcheck](docs/checkpoints/industrial-region-20261202.md). New room labels and incidental writing remain provisional. No push or deployment.

Rebuild with `npm run single`. The packer refuses to overwrite an existing output; set `BON3D_ARTIFACT` to a fresh filename for further iterations. Dependencies were restored from the local npm cache with installation scripts disabled.

## Mourning Wood expedition

Open [Bon3D-R-Mourning-Wood.html](build/Bon3D-R-Mourning-Wood.html). With Heart On and the Crypt crossing permit, take the timber landing from Financial Crypt. The forest can change a route in Necropolis. Build this branch with `npm ci` and `npm run single`. [Expedition playcheck](docs/checkpoints/mourning-wood-20261202.md)

## Private campaign candidate

Open [Bon3D-R-Campaign.html](build/Bon3D-R-Campaign.html) from disk. Use a separate browser profile for a fresh run. The title and Options identify the build. The pinned campaign branch at `21eed39` rebuilds this file. See the [campaign checkpoint](docs/checkpoints/campaign-wave-20261202.md) for the route, evidence and review gaps.

From Dead End, you can visit the residence and the well before you have everything you need. After Francis, look for the postal board at the north end of the station platform. Ride to Necropolis, find the Dead Letter Office and see how far your current body can take you. The Belfry train still boards at the original platform.

For a movement comparison after earning Wing, start Last Flight on Bone Dial Crest. Try the standing takeoff first, then roll toward the lip, jump, unfold in the air and hold Jump on descent. The finish shows the time for each run. On keyboard use C and Space. On Xbox use LB and A.

## Plot Twist local playable

Open [Bon3D-R-Plot-Twist.html](build/Bon3D-R-Plot-Twist.html) in a desktop browser. The title screen shows **v0.2B Plot Twist | 2026-12-02**. From Dead End, take the southeast opening, follow the giant calipers east to the Repossession Grounds and read the Plot Inspector's clipboard. After Francis returns your legs, complete Plot Inspection to open the return draft at the mast.

The original [Preview 4 standalone](build/Bon3D-R.html) is also available. See the [local continuation note](docs/checkpoints/dot-plot-twist-20261202.md) for artifact hashes, browser checks and creative review notes.

The third game in a beloved series nobody has played. A late-1990s-style 3D platform adventure about a
dismembered skeleton rolling around as a ribcage, getting his bones (and his friends) back, with a sword
stuck hilt-first in his pelvis.

Plot Twist builds on the **v0.2B preview 4** implementation under the amendment in
[`docs/Bon3D-R_PDD_v0.4.md`](docs/Bon3D-R_PDD_v0.4.md): the ruined final-boss arena, three reunion
bosses (Francis, Nose Fur Alpha 2, Lilith), the Franken Line minecart with a real fork, the Bone Wing,
body reconfiguration, and a first look over the edge of the wider world. The preview adds camera,
checkpoint and control refinements, two playable interiors, Last Orders Green and the sculpted
Last Bell Common outside Dead End. Preview 2 reduces static geometry storage and particle churn.
Preview 3 adds solid parked carts, aligned boarding and riding poses, help for every input device,
clearer key rebinding, and audio fades with reliable mute and interruption handling.
Preview 4 extends Last Bell Common into Bell Gardens, with a long ridge and shorter meadow route,
a shape-changing garden round, a useful Bell Tender route card, new garden art and compact rail
turnout connectors. The existing campaign, controls and save identities remain.
The QA report records the checks for each packaged revision. See
[`QA_REPORT.md`](QA_REPORT.md) for evidence and [`docs/HANDOFF.md`](docs/HANDOFF.md) for Git status.

Everything in the game is generated by code at runtime: geometry, textures, animation, music, sound
effects, UI art and text. There are no imported models, images, fonts or audio files.

## Play it

- **Published game (also the existing phone path):** https://pemunson90-cmd.github.io/Bon3D-R/
  This session did not change the public game. It does not contain the new preview.
- **From this repo:**
  ```
  npm ci
  npm run dev        # http://127.0.0.1:5173 (localhost counts as a secure context, so WebGPU works)
  ```
- **Built files:** `npm run build` writes a static site to `dist/` (one HTML, one JS, one CSS; no
  network requests at runtime). Serve it with `npm run preview` (http://127.0.0.1:4173) or any static
  host.
- **Standalone build.** `npm run single` regenerates `build/Bon3D-R-Campaign.html`. Open it directly from disk. The title screen and Options show the build and active renderer.

## What to try in the preview

- Roll into the Stiff Upper Lip doorway in Dead End. A Short Shift takes the torso through a service
  hatch and stockroom; finishing opens a loading hatch back to the alley. Tapster now keeps the stock
  list inside the furnished pub and comments on your progress.
- Enter the residence opposite the pub. Return with legs for High Shelf Inventory, a shelf climb
  and catwalk that opens the parcel chute. The normal exit works before acquiring legs. The Lodger
  has advice and a complaint about how the landlord measured this room.
- Follow the south road opening to Last Orders Green. Rib Rally circles the Bone Dial and opens
  its lift. Walk the hillside loop back down, or revisit the crest with the Bone Wing for Last Flight
  and its return draft. Use Interact at each activity's first marker to begin or replay it.
- Take Dead End's southeast opening to Plot Twist. Follow the low dirt loop through the bowl,
  climb the continuous ridge around the giant calipers, or find the quiet path behind the hill. Both
  torso and legs can return through either town connection; no new unlock is needed.
- Follow the east path from the calipers into the Repossession Grounds. The long ridge and shorter meadow path
  join Quiet Corner. Read the Plot Inspector's card. After Francis, try Plot Inspection at the start ring.
- Check Bones & Memories for five optional favors. Any three earn a guest badge in Pause that
  returns to Dead End during ordinary exploration. Original collectible totals remain 40 fragments,
  3 Funny Bones and 2 memorabilia; the pub cellar and all three bosses are still present.
- Try steering, braking, a standing jump followed by FORM and a landing roll, and the POKE cooldown
  cue. Options has gentle Poke aim help and default-off Legacy Jank with two visual quirks.

These are authored routes verified with simulation inputs, not claims of hands-on game feel.

Development was done with Node 24.14.1 and npm 11.11.0; other Node versions are untested. Playing
needs only a browser. The renderer prefers **WebGPU** and falls back to WebGL2; the pause menu's Options screen
shows which one is actually in use. `?gl=1` in the address forces the WebGL2 fallback for testing.

## Controls

| Action | Keyboard / mouse | Xbox controller | Touch |
|---|---|---|---|
| Move | WASD or arrows | Left stick / D-pad | Drag on the left side |
| Camera | Mouse (click the game to capture it) | Right stick | Drag on the right side |
| Jump / extra jump / glide (hold) | Space | A | JUMP |
| Pelvic Thrust | F or left click | X | POKE |
| Rev (hold, release) / brake | Shift | RT | REV (reads BRAKE when braking is all it does: before the first bone, and while standing) |
| Interact / talk / advance text | E | B | Green button, or tap the text box |
| Heart On | Q | Y | Heart button |
| Stand up / fall to pieces | C | LB | FORM |
| Boss lock-on | Tab or right mouse (hold) | LT (hold) | LOCK (toggle) |
| Re-centre camera | V or middle mouse | R3 | CAM |
| Pause / skip dialogue or cutscene | Esc or P | Menu | II |

Controls lets you choose keyboard, Xbox or touch help without connecting that device. Keyboard keys
can be rebound there, with explicit swap feedback and cancellation. Tab / Shift+Tab navigates menu
rows; gameplay bindings stay unchanged. Prompts on screen follow whichever device you touched last.
After acquiring legs, jump while moving, press FORM in the air and land to carry motion into a roll.
Poke aim help makes only a small correction when a thrust starts; the existing lock button still
controls boss camera framing. The ready cue and touch ring show the half-second POKE cooldown.
Only buttons that currently do something are shown on touch. Sound starts on the first tap, click or
key press; until then a small notice says so (a controller press alone may not count, depending on
the browser).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run single` | Build, then pack `build/Bon3D-R-Campaign.html` |
| `npm test` | All automated tests (headless) |
| `npm run typecheck` | TypeScript check |
| `npm run check` | Type check + tests |
| `npm run deploy` | Publish to `gh-pages`; requires separate owner authorization and is not part of preview delivery |
| `npm run tape` | Record the two scripted playthroughs to `tapes/` for replaying inside the real app (see below) |

## How it is put together

```
src/sim/      Game simulation with no rendering or browser code: motor, level layout, bosses,
              rail, progression, saving. Runs headless, fixed 60 Hz step.
src/data/     Bones, Muscle Memory skills, lore, dialogue, tutorial text.
src/render/   three.js WebGPURenderer setup; lighting baked into vertex colours at load (bake, batch);
              painted textures (paint); scenery and props; characters with swappable faces
              (characters, model); effects; camera.
src/input/    Keyboard/mouse, gamepad and multi-touch behind one action layer.
src/audio/    Web Audio synthesiser, sequenced music, sound effects, dialogue blips.
src/ui/       DOM HUD, dialogue with talking portraits, menus, options, log, completion screen.
tests/        Tests of the simulation, the input layer and the camera, two scripted full
              playthroughs, and a tool that replays them inside the real app (see QA_REPORT.md).
scripts/      Single-file packer, the GitHub Pages publisher, the tape recorder.
docs/         The PDD, the continuity ledger, QA evidence.
```

The level's collision shapes are also what is drawn as its floors, walls and platforms. Dressing added
on top of them (foliage, arches, wall trim, signposts) has no collision.
Saves live in the browser's `localStorage` (`bon3dr.save.v1`, with a backup slot); nothing is sent
anywhere.

`window.__bon3dr` in the browser console exposes the running game for debugging and for the checks
described in the QA report. The game itself does not use it.

### Replaying a whole playthrough inside the app

The headless tests prove the game can be finished; they cannot see the HUD, menus, sound or
rendering. To run the same playthroughs through the real app:

```
npm run tape       # writes tapes/route.json and tapes/hundred.json (not committed)
npm run dev
```

then, in the browser console on the dev server:

```js
const R = await import('/tests/replay-browser.ts');
await R.load('hundred', true);   // or 'route'
R.go(20000);                     // repeat until it says done; reload the page when it says needReload,
                                 // then load('route'), R.fresh(), R.go() again
```

It reports any error thrown along the way and stops if the app's state ever differs from the
headless run.

## Other documents

- [`DESIGN_BASELINE.md`](DESIGN_BASELINE.md): what was built, condensed from the PDD.
- [`DECISIONS.md`](DECISIONS.md): every default chosen, why, what is still open, and deviations.
- [`QA_REPORT.md`](QA_REPORT.md): what was tested, how, and what was not.
- [`LICENSES.md`](LICENSES.md): dependencies and asset provenance.
- [`docs/CONTINUITY.md`](docs/CONTINUITY.md): the predecessor lore the slice has actually established.
- [`docs/NATIVE_LANES.md`](docs/NATIVE_LANES.md): bounded independent session candidates and integration ownership.

## Local five-feature review, 2 December 2026

[Open the combined standalone](build/Bon3D-R-Five-Feature-Review-20261202.html). [Independent review and exact provenance](docs/checkpoints/feature-review-20261202.md). All five features are integrated locally; both forest/bank orders and focused input, sign and encounter checks passed. Human device/listening acceptance remains open. Earlier playables and source branches are unchanged. No push or deployment.
