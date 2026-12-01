# Bon3D/R connected encounter gauntlet

Candidate encounter design, built with the existing Bon3D/R movement and Poke vocabulary. This directory is independent of the preview and campaign. No atlas worlds, new ability catalog or rail work.

Open `build/Bon3D-R-Encounter-Lab.html` directly in a WebGL2 or WebGPU capable browser. It contains all runtime code, procedural geometry, styling and audio, with no network assets. WebGPU is preferred when available; the renderer reports the actual backend. If a browser restricts graphics in local files, run `node prototypes/encounter-lab/scripts/serve.mjs` from the repository root, then open `http://127.0.0.1:5186/`. This is a local launch instruction, not a claim that browser permission was granted to this agent.

Choose **Start connected gauntlet** for all three courts. The straight service bridges retain the original quick route. Two colored outer loops offer optional work that changes the next challenge. Walk to your choice; there is no route-selection teleport. The Pause menu has a route board showing both forks and your location.

| Fork | Quick route | Optional route and consequence |
| --- | --- | --- |
| Clapper to Squeeze | Straight bridge, original 7.2 s pressure cycle | Teal **Pressure release** loop: collapse through a telegraphed piston throat and Poke the vent. Squeeze gets two additional seconds of clear time each cycle, and the maintenance piston stays vented |
| Squeeze to Double Take | Straight bridge, original ground approach | Violet **Counterweight climb**: stand, extra jump/glide across raised scaffold pads and Poke the latch. Earn a safe high retry perch at `(59, 3.55, 12)` and an elevated approach |

ACT at the central service beacon `(48, 0.55, 8)` to save that midpoint. Entering either outer branch also records a local safe landing. The high perk is activated by its Poke latch, then ACT at the high beacon starts/resumes Double Take. A failed attempt returns to the selected safe point with fresh warnings and grace; earned route work stays done. The high perch is offset from the original ground takeoff area, preserving the direct jump path.

**Practice** restarts only the selected court, retaining route repairs. **Rescue** keeps successful Pokes, relays and route rewards; **Leave encounter** returns to the first arrival and keeps progress. No finite life count, locked arena door or consumable key blocks exit. Completed runs can revisit both optional branches.

| Encounter | What the player does | Recovery |
| --- | --- | --- |
| Clapper Yard | Bait a fixed amber square, sidestep its impact, approach and Poke the opened core twice, across separate openings | 1.8 s warning, 0.45 s slam, 4.2 s opening. First clean Poke stays counted after rescue |
| Squeeze Play | Collapse through two low passages, time warning and active bars, Poke both relays | 1.8 s warning, 1.2 s danger, 4.2 s clear per bar, or 6.2 s clear after vent repair. Relay A saves the middle pocket |
| Double Take | Stand, use elevated pads and extra jump/glide to clear two tall wave walls, then Poke the high core | 2.2 s warning, two waves 0.75 s apart, 5.5 s recovery. Falls return to arrival or earned high perch |

Keyboard: WASD move, Space jump/extra jump/hold glide, F or left click Poke, C form, Shift rev/brake, E interact, Tab frame objective, V recenter, right mouse drag camera, R rescue, Esc pause. Xbox: left/right stick move/camera, A jump/glide, X Poke, B interact, LB form, RT rev/brake, LT objective framing, R3 recenter, Menu pause. Touch: independent stick, look region and action buttons; Pause is in the top bar. Menus support Tab/arrows/D-pad focus, Enter/A activation, B resume, and left/right practice selection.

Amber warning, red danger and mint opening have geometry and text cues. Poke shows its 0.5 s cooldown. Grace after rescue is 1.5 s. Court arrival strips freeze fight clocks, providing time to read and leave. The maintenance piston cycles only while its branch is occupied. All existing lab moves are supplied from the start; this grants nothing to campaign saves. The headless protagonist remains silent.

The isolated save key remains `bon3dr.encounter-lab.candidate.v1`. Its v2 schema stores latched progress, route repairs, authored retry ID, timer and recovery count. Old candidate v1 saves migrate without losing clears or granting unearned route repairs. Reload uses an authored safe spawn with fresh warnings. Storage refusal leaves the run playable in memory. A fresh run replaces only this candidate's save.

The procedural art adds shared deck textures, colored route stencils, pressure gauges/steam, scaffold pennants and supports, a mechanical bell, wave resonators and distinct vent/counterweight silhouettes. Geometry stays tied to colliders and actual hazard state. Camera aim precedes simulation; final visual synchronization follows the latest motor step in the same frame. No real-device frame rate or latency is claimed.

Build using installed local dependencies:

```powershell
node prototypes/encounter-lab/scripts/build.mjs candidate
node prototypes/encounter-lab/scripts/typecheck.mjs
```

Tools are read from an existing local `node_modules`, with `BON3D_LOCAL_MODULES` available as an override. No install, cloud service, browser automation or deployment is required. All output and tool cache paths stay here. The source snapshot of the existing motor is preserved under `src/motor/`; local `input.ts` changes only its motor import at initial copy. The renderer is also a local snapshot. Third-party notices are in `THIRD_PARTY_NOTICES.txt`.

Current package: candidate 0.2, 2026-12-01, 932,364-byte offline HTML. All four route combinations cleared with ordinary-input simulation; actual browser play is unobserved. See `HANDOFF.md` for the current artifact/milestone, `QA.md` for exact evidence and its limits, and `DOT_STAGING_PATHS.txt` for the exact handoff list when Git metadata is read only. Checkpoints preserve source, offline HTML, continuation notes, evidence and hashes. `m03-before-gauntlet` preserves the working candidate 0.1 before this expansion; `m04-gauntlet-first` preserves the first expanded artifact and its in-progress evidence; `m05-gauntlet-candidate` preserves the final expanded delivery.
