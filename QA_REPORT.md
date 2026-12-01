# Bon3D/R: QA report

Build under test: commit `f9178a8` (source), published as `assets/index-CCMvwgAZ.js` at
https://pemunson90-cmd.github.io/Bon3D-R/. Date: 1 December 2026.

This report separates three kinds of evidence, because they are not worth the same:

- **Automated**: headless tests that step the real game simulation. Raw output is in
  [`docs/qa/test-output.txt`](docs/qa/test-output.txt).
- **Browser check**: something looked at or measured in the real build running in a browser, by
  screenshot or by reading values from the page. Screenshots are in [`docs/qa/screens/`](docs/qa/screens/).
- **Not tested**: said plainly.

## What could not be tested, and why it matters

1. **Nobody has played this in real time.** The browser available to the build session ran as a hidden
   background tab: its frame loop fired only a few times a second and could not be brought to the
   front. Every gameplay check in the browser was done by stepping the simulation directly or by
   sending synthetic input events. So **movement feel, camera comfort, difficulty, pacing and frame
   rate are unverified.** They need Pat's hands.
2. **Nothing was listened to.** The audio code was run and its output level measured; whether it
   sounds good, balanced or even pleasant is unverified.
3. **No Galaxy Z Fold7, no physical touch screen, no physical Xbox controller, no Android browser.**
   Touch and gamepad handling were exercised with synthetic pointer events and a mocked gamepad
   object. That proves the code paths, not the hardware.
4. **Opening the single-file build straight from disk (`file://`) was not tested**; the browser used
   refuses `file://` addresses. The file was tested served from `http://127.0.0.1`.
5. Only one machine: Windows (NT 10.0), Chromium 156 inside the Claude desktop app
   (`Chrome/156.0.8078.100`), WebGPU adapter reported as vendor "nvidia", architecture "turing".

## Automated tests

`npm test` on commit `f9178a8`: **"Test Files 4 passed (4) / Tests 67 passed (67)"**. Type check:
"tsc exit code: 0" ([`docs/qa/typecheck-output.txt`](docs/qa/typecheck-output.txt)).

| File | Tests | What it covers |
|---|---:|---|
| `tests/route.test.ts` | 15 | **Fresh run + resumed run.** A scripted player finishes the opening act using only ordinary inputs (move, jump, attack, rev, interact, ability, shape). It never sets flags or teleports. Halfway (after the bat) the game is rebuilt from the save and the run continues from the checkpoint. |
| `tests/hundred.test.ts` | 8 | **Completionist run.** The same kind of scripted player collects every pickup and uses every optional puzzle and revisit. |
| `tests/systems.test.ts` | 41 | Movement maths, acquisition, prerequisites, saving, encounters, rail, world rules. Tests that set state directly instead of playing to it say so in their names. |
| `tests/smoke.test.ts` | 3 | Boot, basic rolling, content counts. |

Lines printed by the two playthroughs (from `docs/qa/test-output.txt`):

- "[route] Francis fight: 15.4s sim time, hits taken 1, deaths 0"
- "[route] Bat fight: 27.9s sim time, hits taken 1, deaths 0"
- "[route] Lilith fight: 25.3s sim time, hits taken 2, deaths 0"
- "[route] complete: sim play time 3.0 min, fragments 13/40, funny 1/3, total hits taken 3, deaths 0 (since reload)"
- "[100%] fragments 40/40, funny 3/3, mementos 2/2, max health 5, sim time 6.0 min, deaths 0, hits taken 3"

These times are a script that never reads, explores or hesitates. They say the game is completable;
they say nothing about how long or how hard it is for a person.

### Bugs the tests found (all fixed)

| Found by | Problem | Fix |
|---|---|---|
| `systems` rail test | A rider who made no choice at the fork looped between the junction and the merge forever. | Forks no longer offer options that double back (`onward` in `src/sim/game.ts`). |
| `hundred` | Updrafts did not lift a glider; it hovered. | Glide may rise while inside an updraft (`src/sim/player.ts`). |
| `hundred` | A 6 cm seam at the top of Lilith's ramp blocked walking back up. | Small lips are stepped over while walking. |
| `route` | Braking beside the steam jets and letting go fired a rev launch into them. | Braking comes first; the wind-up only starts once nearly stopped. |
| `route` | The steam corridor's safe pocket was too tight. | Wall and jets moved to give 1.6 m and 2.5 m pockets. |
| `systems` | The "wing over the pen wall" alternative was marginal. | A tall crate only the extra jump reaches now leads onto the wall. |

## Browser checks

All on the machine described above. "adv" below means the simulation was stepped from the page's debug
handle (`window.__bon3dr.adv`), because the frame loop was throttled.

| Check | Result | Evidence |
|---|---|---|
| Real WebGPU backend on `http://127.0.0.1:5173` | Console: "[Bon3D/R] renderer backend: WebGPU \| adapter: nvidia turing \| three r187" | `01-title-webgpu.jpg` |
| Real WebGPU backend on the HTTPS site | Page reported `"backend":"WebGPU"`, `"secureContext":true`, script `index-CCMvwgAZ.js` | `10-live-build-gameplay.jpg` |
| WebGL2 fallback (`?gl=1`) | Console: "renderer backend: WebGL2 (fallback) … WebGL2 was forced by the ?gl=1 option"; scene renders the same | `03-town-webgl2-fallback.jpg` |
| No outside requests | Live site: two resources besides the page, both same-origin (`/Bon3D-R/assets/index-CCMvwgAZ.js`, `…/index-Bqwlm0dc.css`), `"offOrigin":0`. Single-file build served locally: `"requests":[]`. | — |
| No imported asset files | `git ls-files` shows no image, model, audio or font files outside `docs/qa/screens/` (the count printed was "0"). | — |
| Title, new game, opening, skip | Keyboard: Down/Up moved focus ("New Game" / "Continue"), Enter started; new game gave mode "cutscene", skip gave "play" | `01`, `02-arena-dialogue.jpg` |
| Each zone renders | Arena, town, yard, station, works, belfry, terraces, The Old Flame, World's Edge looked at by screenshot; no missing geometry or textures seen in those shots | `02` to `08` |
| Both body shapes, sword hilt-first, wing, kiss mark | Seen on the model: blade points forward out of the pelvis with only the crossguard showing | `06-lilith-sweep.jpg`, `07-worlds-edge-touch-760x850.jpg` |
| Boss telegraphs | Francis's shockwave band, Lilith's sweep arc, hit pips and names visible | `04-francis-shockwave.jpg`, `06` |
| Rail fork | Signs name destinations; HUD shows both options, marks the default and "✔ SELECTED" | `05-rail-fork.jpg` |
| Dialogue, card, pause, options, controls, log, completion | All opened and read correctly | `02`, `08-completion.jpg`, `09-log.jpg` |
| Pause stops the game | With the pause menu open, simulation time stayed at 2.0999… for 1.5 s (`"pausedTimeFrozen":true`), then advanced after Resume | — |
| Keyboard input path | Synthetic key events: Space gave a jump edge, W moved the player 2.90 m along the camera's forward, Esc raised pause | — |
| Touch input path (synthetic) | Three simultaneous pointers: stick drag gave move (0.00, 0.96), right-side drag gave look deltas, JUMP was held and edge-triggered; `pointercancel` and window blur cleared everything | — |
| Gamepad input path (mocked) | Standard-mapping mock: stick, A (edge, no repeat), RT held, Menu, dead zone, and a "dual-rumble" call | — |
| Touch layout | 880×780 and 760×850 (near-square, like an unfolded Fold): all buttons on screen, none overlapping the HUD. 812×375: title, dialogue and pause menu looked at; the title logo overlapped the menu, so short screens were given a compact layout, confirmed on the live build's title screen | `07`, `11-title-812x375-before-compact-fix.jpg`, `12-title-812x375-compact-live.jpg` |
| Audio runs | After one real click: context "running" at 48000 Hz; all 68 effect ids and 10 music tracks executed with no errors (run on the dev build, before the final music-level change). On the live build: master output peak 0.437 at default volumes with the arena track playing (not clipping) | — |
| Render load | `renderer.info` at six spots: 58 to 226 draw calls, about 16,000 to 39,000 triangles | — |

Not re-checked after the last small changes (compact short-screen menus, fullscreen option): only that
the title shows the Fullscreen item and the page reports `"canFullscreen":true`. Fullscreen itself and
the orientation lock were not exercised.

## Acceptance checklist (PDD §9.2)

**Pass (automated)** = proven by a test. **Pass (browser)** = seen in the build. **Partial** = some of
it is proven, the rest is listed. **Needs Pat** = cannot be judged without playing.

| ID | Status | Basis |
|---|---|---|
| A01 | Pass (browser) | Title menu works by keyboard; new game enters the opening. Mouse/touch clicks on menu items use the same handler. |
| A02 | Pass (automated + browser) | `route`: form "torso", bones exactly pelvis + ribcage at the start; no skull exists in the bone table. |
| A03 | **Partial** | Movement, jump, buffer, coyote, brake and fall-recovery tests pass. Camera collision exists. **Responsiveness at target frame rate and camera comfort: needs Pat.** No exhaustive search for out-of-bounds exploits. |
| A04 | Pass (automated) | First bone restores Rev Roll, which launches above 9 m/s only as a torso, breaks rubble and rings the bell; survives save and reload. |
| A05 | Pass (automated) | Francis beaten as a bare torso with no legs; losing returns to the checkpoint with the fight reset and no intro replay; victory gives rail access and a friendly Francis you can talk to. |
| A06 | Pass (automated) | Both branches ridden; scenic is over 20 m longer with barriers and a Funny Bone; both arrive at Belfry Works; return trip, quick travel and cart failure tested. |
| A07 | Pass (automated) | Bat beaten before the wing exists; wing gives one extra jump and a capped glide; both reset on landing. |
| A08 | Pass (automated) | Terraces need the extra jump (a single jump fails) and glides; the arena's north ledge and the updraft perch become reachable; a lever opens a way back. |
| A09 | Pass (automated) for winnable / nobody dies / state persists. **Characterisation: needs Pat.** | Dialogue is in `src/data/defs.ts`. |
| A10 | Pass (automated) | Reload after Francis, after the bat (run continues) and after completion; no duplicate pickups; gates restored; corrupt and half-written saves handled. |
| A11 | Pass (automated) | Continue exploring works; all three friends can be talked to; stations work; completion stats match (40/40, 3/3, 2/2 in the completionist run). |
| A12 | Pass (automated) | Vault and pen puzzles change real state; the pen has two tested solutions (block on button; wing via the tall crate). |
| A13 | **Partial** | Every zone and character looked at on WebGPU and WebGL2; text readable; audio controls present. **Audio not heard. Cohesion and charm: needs Pat.** |
| A14 | **Partial** | All three input paths proven with synthetic events in the real build. **No physical touch screen or controller.** |
| A15 | Pass (automated + browser) | Death, fall and cart failure recover; pause freezes the simulation; skipping the victory dialogue still grants the reward; repeated pulls and collects do nothing extra. |
| A16 | Pass (automated) | Fresh and resumed runs are the `route` test; limits are in this report. |
| A17 | Pass | Source, `build/Bon3D-R.html`, README, DESIGN_BASELINE, DECISIONS, LICENSES, this report. |
| A18 | Pass (automated + browser) | Shape changes swap real abilities; the pipe needs the torso and the step needs legs; refused where there is no headroom; saved shape and ownership restored. |
| A19 | **Partial** | Code-only content and zero outside requests confirmed. Audio unlocked from a real click. **Unlock from a real touch or controller press not tested**; some browsers do not count a controller press as a gesture, in which case the game shows "Sound is waiting for one tap, click or key press." |
| A20 | Pass (automated) | Heart On trips the heart locks and drags the caged block onto the button; the gate opens onto a walkable overlook. |
| A21 | **Partial, needs Pat** | Landmark spire, townsfolk with jobs, two revisits, zone music and optional finds all exist. Whether the place is memorable is his call. |
| A22 | Pass on this PC; **Fold7 not tested** | WebGPU backend initialised on localhost and on the HTTPS site and drew gameplay; fallback tested separately. |
| A23 | Pass (automated + browser) | Spawn is at The Big Finish; crater, chalk outline, scoreboard and throne note are there; nothing requires knowing earlier games. |
| A24 | Pass (automated) | Two Funny Bones open the cellar for a fifth rib; no Funny Bone sits behind that gate. |

## Known limitations

- Feel, difficulty, frame rate and sound quality are unverified (see the top of this report).
- Boss fights are tuned by a script. A person may find them short or easy, or the opposite.
- Only keyboard keys can be rebound; controller and touch layouts are fixed.
- A controller alone may not be able to start the sound until one tap, click or key press.
- No boss rematches, no damage-knocks-pieces-off, no Windows executable (all optional or open in the PDD).
- Signposts have no collision and can be walked through.
- Progress is stored per browser and per address: the phone, the PC and `127.0.0.1` each keep their own save.
- On a very slow device the simulation slows down rather than skipping time (at most five steps per frame).
