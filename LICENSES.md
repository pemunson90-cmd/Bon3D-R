# Licences and provenance

## Shipped with the game

| Component | Version | Licence | Notes |
|---|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | 0.187.0 (pinned exactly) | MIT, "Copyright © 2010-2026 three.js authors" | The only runtime dependency. Bundled into the build; nothing is loaded from a CDN. |

Licence and version were read from `node_modules/three/package.json` and `node_modules/three/LICENSE`
in this checkout.

## Development tools (not shipped)

| Tool | Version | Licence |
|---|---|---|
| Vite | 8.4.0 | MIT |
| TypeScript | 7.0.2 | Apache-2.0 |
| vitest | 5.1.2 | MIT |
| @types/three | 0.187.0 | MIT |

Versions and licence fields are from each package's `package.json` in `node_modules/`. Exact
transitive versions are in `package-lock.json`.

## Game content

Everything the player sees and hears is produced by this repository's source code at runtime:

- **Geometry and models:** three.js primitives and hand-built buffer geometry (`src/render/`).
- **Textures:** painted onto canvases by code (`src/render/textures.ts`).
- **Animation:** procedural, driven by simulation state (`src/render/characters.ts`).
- **Music and sound:** Web Audio oscillators, noise and filters playing note sequences written for this
  project (`src/audio/audio.ts`). No samples.
- **UI art and portraits:** CSS, inline SVG and canvas drawing (`src/ui/`).
- **Fonts:** the device's own system fonts (Georgia, Trebuchet MS and fallbacks). No font files are
  included.
- **Text:** written for this project (`src/data/defs.ts`, `src/sim/level.ts`). The line "You don't
  remember me? After everything we went through at the Meatball Mines? Christ. We had matching
  lunchboxes." and the three Lilith lines quoted in PDD §2.3 come from the project's own design
  document.

No models, images, audio, fonts or code were imported from other games or asset stores. The reference
games named in the design document informed mechanics vocabulary only; no characters, levels, music or
assets from them are reproduced.

The project itself has no licence file yet (`package.json` says `UNLICENSED`); that is Pat's call.

## B3 candidate provenance, 2026-12-01

`src/activities/` adds original provisional text, procedural primitive markers and canvas labels.
It reuses existing motor, UI, particle, sound and rumble modules. No art, audio, fonts, services or
dependencies were imported. Existing pinned local dependencies were copied into the isolated lane;
the source checkout was not modified. The original asset provenance above still applies.
