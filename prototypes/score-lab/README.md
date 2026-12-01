# Bon3D/R Atlas Score Lab

Open **score-lab.html** directly in a modern browser, then press **Play cue tour**. It is a self-contained offline artifact: no server, install, network request, account, external font or downloaded sample is required. Browser use was not attempted in this session because permission remains denied. The supplied **evidence/atlas-tour.wav** is also available to open in a local audio player.

The workstation proposes original musical identities for Dead End and all nine approved atlas destinations. Eleven authored call-and-answer motifs, including a Lilith relationship candidate, feed eight traversal and encounter arrangements. This is a separate composition experiment, with no game-runtime integration or alteration of the existing soundtrack.

Ready-made reusable files are in **exports/**: the full score JSON, motif library JSON, multi-track MIDI and timed cue sheet CSV. They do not require opening the workstation first.

## Play

1. **Play cue tour** follows the deterministic 56-bar, 15-cue sequence. At the default 104 BPM it lasts about 129 seconds plus release. The route visits every destination and ends with encounter, recovery and reunion versions of the same relationship melody.
2. **Play selection** repeats the selected region/state. Region and state buttons queue a change for the next bar; the last request wins. A manual choice during the tour changes to manual mode at that boundary.
3. Change tempo, transposition, density or audible parts. Their changes enter on the next bar. Listening volume changes immediately. **Isolate the melody** makes the main hook easy to learn; enable Answer to hear its reply or relationship counterline.
4. Use eight note pads to improvise in the selected scale. Notes release automatically. Each cue tile starts the tour at that point. **Stop & rewind** stops active and queued notes, returns to bar 1 and keeps the selected arrangement. The tour stops at its end unless Repeat is checked.
5. Under **Take the music with you**, export the full cue score as reusable JSON, multi-track MIDI, or a deterministic mono WAV. Current arrangement settings apply. WAV and MIDI honor the part checkboxes; JSON retains the complete definitions and events. Rendering WAV stops playback and may briefly occupy the page.

No gamepad mapping is implemented. Native buttons, checkboxes, sliders and keyboard focus are the primary controls. Single-key shortcuts are optional and off by default: Space selection/stop, R tour, 1-8 states, A S D F G H J K note pads. They do not intercept ordinary form controls, links or focused buttons. Escape stops. Reduced motion honors the operating-system preference and can also be enabled explicitly. Visual note names, state explanations, the cue book and polite status text support use without sound. A hidden tab stops and rewinds; returning never starts sound automatically.

## Composition and reuse

See **COMPOSITION.md** for every motif's identity, musical transformations and source authority. `motifs.mjs` stores scale-degree phrases rather than baked audio. `arrangement.mjs` expands a chosen region/state into note events. `transport.mjs` applies boundary changes and compiles the deterministic tour. `synth.mjs` uses the same deterministic sample generator for the live audition and the offline WAV.

```js
import { arrangeBar } from './arrangement.mjs';
const events = arrangeBar({
  regionId: 'mourning-wood', stateId: 'glide', bar: 0,
  transpose: 0, density: 1,
});
// Each event: beat, duration (beats), midi, velocity, voice, layer, motifId.
```

The workstation's notation displays the canonical four-bar lead, while the state explanation describes its current transformation. The playhead indicates phrase position, not a note-by-note transcription of transformed accompaniment. MIDI carries pitches, note lengths, tempo and separate part tracks with suggested programs; its playback timbres depend on the receiving instrument. No game save, localStorage entry, service worker or permission setting is written.

## Local build and bounded verification

Requires an already installed Node.js; no packages are needed. Run from this repository root, or use absolute paths:

```powershell
& 'C:/Program Files/nodejs/node.exe' prototypes/score-lab/build.mjs
& 'C:/Program Files/nodejs/node.exe' prototypes/score-lab/verify.mjs
& 'C:/Program Files/nodejs/node.exe' prototypes/score-lab/render.mjs
& 'C:/Program Files/nodejs/node.exe' prototypes/score-lab/export.mjs
```

`build.mjs` assembles the five modules, stylesheet and template into `score-lab.html`, checks packed JavaScript syntax, and writes `evidence/build.json`. `index.html` is the build template, so open the packed artifact to play. `verify.mjs` answers the bounded composition, transport, export and synthetic control questions recorded in `QA.md`. `render.mjs` regenerates the default tour WAV and its signal receipt. None run from a hook.

`export.mjs` regenerates the ready-made score, motif library, MIDI and cue sheet using the same verified functions. Export hashes are recorded in `evidence/exports.json`.

## Delivery state

Created and integrated into this standalone prototype: yes. Offline artifact built and synthetically exercised: see **QA.md** and **evidence/**. Browser pixels and playback, listening quality, screen-reader behavior, Fold7 touch feel, controller acceptance and owner acceptance: not observed. No claim of game integration or deployment. Current continuation state is **HANDOFF.md**; historical source milestones remain in **checkpoints/**.
