# Mourning Wood: forest study 02

Atlas #1 only. A self-contained, offline 3D browser prototype for Bon3D/R, built on the isolated candidate `codex/bon3d-forest-20261201`. Characters, world details, starting abilities and interaction rules are provisional. It does not integrate into the campaign or replace the existing preview.

Study 02 adds **Bellweather Grove**, a visible lore encounter with Widow Wicker, a springcap/glide challenge and two reversible rewards. The traversable terrain envelope expands from 76 by 76 m to 108 by 108 m, with a newly sculpted northeastern hollow, pink/chalk vegetation, survey markings and a split bell-tree landmark. The original root/canopy loop remains intact.

## Play

Open **[Mourning-Wood.html](Mourning-Wood.html)** in a browser. The file contains the application, Three.js, CSS and all procedural content. It does not need a CDN, downloaded assets, an account or a service.

Optional loopback launch from the repository root:

```powershell
node prototypes/forest/serve.mjs
```

Then open `http://127.0.0.1:5186/` yourself. Stop the server with Ctrl+C. `?gl=1` selects WebGL2 explicitly. Otherwise the renderer requests WebGPU and uses Three's WebGL2 fallback when needed. The actual selected backend appears in the title and pause menu. No server is left running by this delivery.

The browser approval denials reported in other lanes were respected. This session did not open a browser, produce a GPU render or observe device play. Build and simulation evidence are described in [QA.md](QA.md).

## The walk

1. Follow amber marks west from the trailhead into a sculpted root hollow. Change to torso form to pass through the low log.
2. Carry the seedstone onto the root scale in the northwest nursery. Your own weight can demonstrate the switch, but the stone keeps it pressed when you leave.
3. Turn the wind vane toward the nursery. Return to the growth bed and wake the vine stair.
4. Walk the grown ascent to the central tree's canopy. Circle to its north side and gather the crown seed.
5. The east bough opens a descending return path. Bring the seed to the trailhead and plant it.

After the loop, six optional wandering spores encourage both levels and the stream bank. Turn the vane back toward the stream, jump upright and hold jump to use its updraft. The draft is a separate glide experiment; it does not replace the growth puzzle.

The root passage is a useful low route with an overland alternative. Growth stays once awakened. No combat, lives, campaign currency, new core-bone acquisition or companion behavior is claimed.

## Bellweather Grove

Follow the rose/chalk trail beyond the eastern ridge to Widow Wicker. You can visit before or after the original loop. Use E, B or USE near her, then choose a silent gesture with the pointer, keyboard or gamepad.

Wicker remembers Rowan, a neighbour renamed Timber Seventeen by the logging survey. Accept her request or leave without accepting. To recover his echo:

1. Stand upright on the rose springcap and press Jump.
2. Hold Jump to glide and steer through the three airborne rings in order.
3. Land on the high listening nest. Passing rings without landing there does not finish the request.
4. Return to Wicker. Choose a walking bough to the central canopy, or a memorial bloom whose tall updraft permits a flight back to the canopy.

Missing the flight loses no discoveries. Return to Wicker for the retry option or jump from the pad again. The next ring is highlighted, the HUD counts caught echoes and the final nest changes its cue when ready. Both reward choices persist and can be changed later. Merely reconsidering or canceling preserves the current reward.

If you reach the crown via the grove first, your original growth puzzle stays unsolved across reloads. The new bridge also supports carried stones; withdrawing it safely returns an unsupported stone to the nursery. Existing saves load with the grove request undiscovered.

## Controls

| Action | Keyboard / mouse | Standard gamepad | Touch |
|---|---|---|---|
| Move | WASD or arrows | Left stick | Left pad |
| Look | Drag open view | Right stick | Drag open view |
| Jump / glide | Space / hold in air | A / hold in air | JUMP / hold |
| Use / carry / place | E | B | USE |
| Upright / torso | Q | LB | FORM |
| Camera behind | C | R3 | Circular-arrow button |
| Guide | Tab | Y | Field guide |
| Pause | Esc | Start | Pause button |
| Safe recovery | R or Pause | Pause menu | Pause menu |

Menus support native Tab, Shift+Tab, Enter and Space, or gamepad D-pad and A. Esc/B returns from in-game menus. Pause includes sound, forced touch controls and gentle decorative motion. Touch controls appear automatically on coarse-pointer devices. Touch pointer cancellation and window focus loss release movement; focus loss pauses the walk.

Progress saves under `bon3dr.prototype.forest.20261201.v1`, separate from campaign saves. Reload resumes at safe ground and retains grown paths, rewards and spores. A carried stone returns safely to its original position. If browser storage is unavailable, the session remains playable and the pause menu reports the limitation. Start a fresh walk resets only this prototype's save.

## Source and rebuild

```powershell
node prototypes/forest/build.mjs
```

The isolated bundler uses existing local Vite and Three packages. It does not run the repository's Vite configuration or write to its existing `build/` or preview files. Scratch bundled assets are in ignored `prototypes/forest/output/`. Optional checkpoint naming: `node prototypes/forest/build.mjs milestone-name` also preserves that packed artifact under `checkpoints/`.

| File | Responsibility |
|---|---|
| `layout.mjs` | Terrain, path topology, object positions and shared surfaces |
| `sim.mjs` | Fixed-step movement, collision, interaction, progression and saves |
| `world.mjs`, `world-helpers.mjs`, `grove-view.mjs` | Original procedural scene, geometry and animation |
| `main.mjs`, `input.mjs` | Renderer, camera, HUD, menus and device action mapping |
| `audio.mjs`, `content.mjs`, `grove-content.mjs` | Original sound, provisional writing and state-dependent dialogue |
| `version.mjs` | Shared runtime/build identity |
| `verify-*.mjs` | Bounded evidence scripts, no hooks or automatic suite |

Current state, source identity, Git recovery and next actions are in the unique [forest handoff](HANDOFF-forest-20261201.md). Milestone artifacts are retained under `checkpoints/`.

The pre-expansion source and HTML are preserved under `checkpoints/milestone-04-before-expansion/`. New named builds refuse to overwrite an existing checkpoint. No automatic test or server starts when opening a source file or committing.

## Provenance

All geometry, animation, writing, sound and visual marks are generated from original local source. System fonts only. Three.js 0.187.0 is MIT licensed; the local copy of its license is preserved in [THREE-LICENSE.txt](THREE-LICENSE.txt). Vite 8.4.0 is a build tool, not a runtime service. No imported game art, audio samples, new services, paid calls, deployment or other-checkout edits were used.
