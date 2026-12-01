# Feedback Foundry

An isolated Bon3D/R visual feedback comparison lab. Open [Bon3D-VFX-Lab.html](Bon3D-VFX-Lab.html) directly from disk. The file contains its own scripts, styles and code-drawn art. It needs no server, installation, network, fonts or packages.

## Play

- Move with WASD, arrow keys or the on-screen directional buttons. Hold a direction and use an action with a second finger.
- B or Bonk: contact cue within the bumper's range.
- J or Poke: face the target within reach. The 0.28s active window resolves to hit, miss or blocked. The cooldown is 0.5s from the press.
- E or Interact: operate the lever, arm a timing trial, transfer bays or collect a seal when ready.
- Classic route / 5 steps: bonk, Poke, activate the lever, escape the danger field, collect the seal. This original route remains available. A failed base danger read can be retried by leaving and re-entering its circle.
- Start full relay / 10 steps: complete the classic five, press E again at the seal plinth to enter the annex, then read Late Dodge, Near Miss and Cue Mixer before collecting the relay seal. There is no time limit.
- Base practice and Timing annex practice let you focus on either bay without a full route. Practice resets fixture progress but preserves this session's route results and cue history.
- P or Pause: freeze the course and previews. Scrub the comparison timeline to hold a frame. Replay cue can animate the comparison while the course remains paused.

The base practice target can be Open or Guarded. Starting a route resets it to Open. Style, effect detail and reduced motion are presentation-only. A route that changes presentation settings is recorded as Mixed. The last six results and last twelve cue records live only in memory. Simultaneous cues occupy one history entry and replay together. Refresh clears this session.

## Timing annex

| Fixture | Player path | Actual timing and success condition |
| --- | --- | --- |
| Late Dodge | Move inside the ring near its rim and press E. Wait, then cross the edge late and remain outside. | 1.50s warning, 0.45s active pulse. Your final outward crossing must occur in the last 0.30s of the warning. Result records milliseconds of lead. |
| Near Miss | Press E near the ring and stand in the marked outer band. | 1.00s warning, 0.30s active pulse. Stay outside the 70-unit solid circle throughout the pulse and pass within its 20-unit outer band at least once. Result records closest clearance. |
| Cue Mixer | Press E near the mixer, move to the right-hand safe pad, face left and Poke the small target while ACTIVE. Stay outside until it ends. | 1.40s warning, 0.80s active pulse. Poke contact resolves after 0.28s and must fall inside that active interval. Clear, hit and sync seal are confirmed on the same tick at pulse end. |

The timing readout below the course remains full-size text on narrow screens. The cue transcript preserves every label in a simultaneous group. Early exits, far clears, catches and missed sync hits give distinct retry instructions and do not unlock the next step. Retry an annex trial with E after it ends. The final seal is gated by all three successful reads and awards once.

## Three signatures

| Style | Visual grammar | Comparison intent |
| --- | --- | --- |
| Marrow Pop | Chunky cream stars, bone-like flecks and warm contact stamps | Exaggerated, immediate cartoon impact |
| Spectral Signal | Nested rings, arcs and cool reticles | Precise direction and spatial timing |
| Grave Print | Angular cuts, hatching and jagged stamps | Strong silhouettes without relying on glow |

Reduced motion defaults to the operating system preference on first load and can be overridden for this page. It uses fixed stamps, stable silhouettes and longer labels instead of moving particles, scaling or spin. All styles avoid camera shake and full-screen flashes. Danger still has its actual 1.6s warning and 0.7s active interval; readiness, recovery and collected status also have persistent text or geometry.

Late Dodge uses a clock and escape cut; Near Miss uses paired clearance shapes and a narrow central gap. Both have different art in all three styles. Late Dodge lasts 1.15s in full motion and 2.10s reduced; Near Miss lasts 0.75s and 1.70s. Simultaneous comparisons reserve three rows for clearance, hit and reward, with independent lifetime indicators. All labels remain for the full 2.80s composition, extended to 3.20s in reduced motion. Reduced icons remain still; progress indicators convey elapsed time without decorative movement. The scrubber reaches 3.50s.

## Scope and source relationship

The course is a flat, fixed-camera Canvas2D feedback fixture, not the game's 3D renderer. Its player is a rib-cage marker. It has no anatomy progression, enemies, encounters, health economy, game imports or production integration. Bonk is a proposed contact cue; production wall collision has no dedicated bonk event. Explicit miss and blocked labels are proposed distinctions. There is no audio, haptics or controller implementation in this lab.

Poke borrows the production 0.28s active window and 0.5s cooldown. The lab snapshots target reach, facing and guard state at press. The mixer additionally validates the contact time against its active interval and withholds the grouped success until the field clears. Swept movement segments prevent a player crossing the active field between sampled positions from counting as safe. This is a comparison fixture, not a reproduction of production collision or aim assistance. Its warning lengths, coordinates and touch movement are local prototype choices. Read [SOURCE_NOTES.md](SOURCE_NOTES.md) for provenance.

No localStorage, sessionStorage, cookies, IndexedDB, service workers, file saving or remote calls are used. No production files, root docs, saves, other worktrees, main or deployments are changed.

## Rebuild and bounded checks

From the repository root:

```powershell
node prototypes/vfx-lab/build.mjs
node prototypes/vfx-lab/verify.mjs
```

Both scripts use Node built-ins only. Build writes the standalone HTML and `evidence/build.json` inside this directory. The verifier runs the core, renderer and page wiring in a synthetic Node VM and writes its local evidence. It does not open a browser or provide physical-device or visual acceptance.

Current source and continuation state: [CHECKPOINT.md](CHECKPOINT.md). Verification and limitations: [QA.md](QA.md). Incremental artifacts and source snapshots are preserved under `checkpoints/`.
