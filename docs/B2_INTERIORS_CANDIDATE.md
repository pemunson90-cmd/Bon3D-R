# B2 interiors candidate checkpoint

Owner: Pat. Native local session requested 2026-12-01.
Branch: `codex/bon3d-interiors-20261201`.
Exact starting commit: `28221a29f24beb0fadc31a29c8286bee94a17c3d`.
Integration owner: separate Astra session. No merge or deployment authorized here.

## Active state

- HEAD remains the exact starting commit. Source and artifacts are uncommitted because `.git/index.lock` creation was denied. Nothing was pushed, merged or deployed.
- Created: both interiors, guides, challenges, return doors, alternate exits, reward feedback, save import and room persistence.
- Integrated locally: candidate boot, input, camera reset, audio cues, HUD and scene selection are wired. Not integrated into Astra's branch.
- Playable evidence: both routes complete through ordinary simulation inputs in the focused test file, after explicit outdoor save/position setup. The pub route uses a torso with Rev Roll; the attic route uses legs, a ramp and a running jump. No direct room reward/position injection in those route checks.
- Observed: source, headless route results and built artifacts. No rendered scene or browser input observation, no physical device/audio/feel acceptance.
- Owner accepted: no. Deployed: no. The public game and original standalone are untouched.
- Build label: `v0.2B B2 candidate 1`. Runtime opt-in: `?interiors=1`; default stays the original Game.

## Run and play

```powershell
npm run dev -- --port 5183 --strictPort
```

Open `http://127.0.0.1:5183/?interiors=1`. The same candidate is available as `http://127.0.0.1:5183/build/Bon3D-R-B2-candidate.html?interiors=1` while this server runs. Add `&gl=1` for the existing WebGL2 fallback. Neither renderer was observed in this session. File URL loading remains unverified.

The candidate imports a valid existing save on the same origin once, or starts the normal opening route. It does not grant progression. New Game and Continue use only the candidate slot. Reach Dead End normally; the pub needs Lumbar Support for its activity, and the residence jump is intended for legs from Francis. Both can be entered and exited earlier.

1. Pub: use the new green door on the right of Stiff Upper Lip's existing facade. Talk to Tapster if needed. Fold to torso, stand at START, face down the lane, fully charge Rev Roll, release and steer forward through all three bells. Continue beyond the rails, go around their far end to the counter and claim House Tab. The counter now refills existing ribs; the delivery door opens to Yard Road. The front door always returns to Pub Lane.
2. Residence: enter the small southwest house in Dead End. Take the left ramp, stand, get a short run on the landing and jump right onto the higher attic shelf. Follow the narrow bridge to claim Latchkey. Falling lands on the ground floor without losing progress. The linen chute opens to Pub Lane; the front door returns to the house frontage.
3. Use the existing Interact action: keyboard E (or rebound key), Xbox B, touch DOOR/CLAIM/USE. Movement, Rev Roll, jump and form use existing bindings. Room guides use existing text dialogue. The protagonist remains silent.

All coordinates below are feet positions, not character centres. Room coordinates are local to each separate scene.

| Room | Exterior entry | Front return | Reward alternate exit | Safe room entry |
|---|---|---|---|---|
| `stiff-upper-lip` | `(40.4, 0, -8.7)` | `(40.4, 0, -6.2)`, yaw 0 | `(38, 0, 12.2)`, yaw 0, Yard Road approach | `(0, 0, 8.8)`, yaw PI |
| `borrowed-room` | `(32.6, 0, 9.4)` | `(32.6, 0, 7.9)`, yaw PI | `(40.4, 0, -6.2)`, yaw 0, Pub Lane | `(0, 0, 8.8)`, yaw PI |

The existing exterior building colliders remain solid. Interact starts a classic fade, then selects room colliders and a different scene. The actual transition point is 0.56 seconds after starting, with input held out until 1.3 seconds. Pause is ignored during this short transition to avoid a menu hidden behind the fade. There is no new checkpoint and no outdoor terrain change.

## Saves and rewards

- Prefix all candidate storage keys with `bon3dr.b2-interiors.`. The usual main, backup and corrupt-slot handling then works within that namespace. A separate initialized marker prevents wiping a candidate save from silently reimporting the old save.
- First import is read-only even when the old save and backup are corrupt. Original main, backup and quarantine slots are not written.
- Retain schema 1. Add only optional `b2Interior: { version: 1, roomId }`. Validate the version and authored ID before using it. Store no arbitrary position or raw collider data in saves.
- Continue inside a known room restores its safe entry and saved form. Unknown or malformed room metadata falls back to the original saved outdoor checkpoint.
- `b2:pub:tab` and `b2:attic:key` live in existing flags. Claims are idempotent and save immediately. Pub bell progress is transient and resets on re-entry; an earned tab persists.
- Normal door returns save the new outdoor location state by clearing room metadata, without changing checkpoint ID. A later outdoor Continue follows the normal checkpoint behavior. Death or Restart Checkpoint from a room delegates to existing `Game.respawn`, keeps reward flags, clears room metadata and saves.
- No changes to old 40-fragment, 3-Funny-Bone, 2-memento totals, fifth-rib cellar, health maximum, boss order, progression gates or checkpoint activation rules. Rooms have no enemies or Heart On targets; owned attack/Heart buttons retain their pose or pulse and existing cooldowns.

## Exact affected files and integration seams

| Path | Change and dependency seam |
|---|---|
| `src/data/interiors.ts` (new) | Typed room IDs, local collision geometry, doors, fixed exterior return points, guide text and reward IDs. Uses existing collider/math helpers. Terrain owner must review only the exterior anchor table if town geometry moves. No edits to `level.ts`. |
| `src/sim/interior-game.ts` (new) | Opt-in `Game` subclass. Overrides `newGame`, `continueGame`, `serialize`, `respawn`, `step`, `objective`; delegates all outdoor play to base Game. Selects `cols` only while indoors; `level` remains the outdoor data for baseline stats/saves. Uses public player motor, form, dialogue, events and progression fields. Room-specific transient input handling should be reconciled with any new A movement behavior at integration. |
| `src/sim/interior-save.ts` (new) | KV namespace wrapper plus read-only import. Base `save.ts`, keys and validator are unchanged. Keep this separate until the integration owner explicitly decides release migration. |
| `src/render/interiors.ts` (new) | Two cached scenes, collider-matched geometry, guide animation, reward/bell/door states, original textures/models, blob shadow, Heart pulse, room objective HUD and candidate badge. Adds only door overlays to the existing outdoor scene. `dispose()` is the teardown seam; shared character material/texture assets are not disposed. No scene rebuild on entry. GPU stability and disposal have not been observed. |
| `src/main.ts` | Query flag, candidate storage/Game/view construction; optional title identity; `interior_fade` and `interior_arrive` events; camera target snap without tuning edits; pause during transition guard; indoor music selection; update/render selected scene and avoid sending indoor effects to the outdoor scene. Transplant these narrow hooks into the integration owner's current main, preserving A fixes. |
| `src/input/touch-layout.ts` | Only adds DOOR, CLAIM and USE labels for existing Interact action. No hit-area, binding or movement edits. |
| `src/ui/ui.ts` | Optional `App.buildLabel` title footer and matching touch prompt labels. Default title remains the original slice identity. |
| `tests/interiors.test.ts` (new) | Eight bounded cases for import/isolation, counts/checkpoints, corrupt originals, floor/body clearance, both input-driven routes, persistence/re-entry, return/death/restart and unknown-room fallback. Outdoor starting progress/positions are fixtures, not proof of playing the old route. |
| `docs/B2_INTERIORS_CANDIDATE.md` (new), `docs/HANDOFF.md` | This single active candidate checkpoint and its link. Preserve Astra's existing mission. |
| `README.md`, `DESIGN_BASELINE.md`, `DECISIONS.md`, `docs/CONTINUITY.md`, `QA_REPORT.md` | Clearly labelled candidate usage, behavior, defaults, on-screen lore and actual evidence; historical content retained. |
| `build/Bon3D-R-B2-candidate.html` (new) | Standalone package of this candidate; still opt-in with `?interiors=1`. Original `build/Bon3D-R.html` is byte-unchanged. |
| `build/B2-candidate-manifest.json`, `build/Bon3D-R-B2-recovery.zip` (new) | Handoff-only file hashes and recovery bundle for Dot. No runtime dependencies. |

Unchanged by git comparison against the starting commit: `src/sim/{game,level,player,save,colliders}.ts`, `src/render/{camera,world}.ts`, `src/audio/audio.ts`, `src/ui/settings.ts`, `package.json`, `package-lock.json` and the original standalone. No v0.2A fixes were duplicated. No new dependencies, CI, hooks, global config or infrastructure.

## Verification and identity

- Final code check on 2026-12-01: `npm run typecheck` passed; `npm test -- --run tests/interiors.test.ts` passed all 8 tests at 16:32:34 America/New_York; `npm run build` passed. No broad suite run. `git diff --check` passed before packaging.
- Node 24.14.1, npm 11.11.0. Offline npm cache was incomplete; copied existing local dependencies from the world candidate with identical lockfile SHA256 `815DFA846F0082CFB8365E58BC5D14F5E4FA35269056CC565B24819DFEB5C141`. No downloads or dependency edits. Failed initial copy is preserved under ignored `.vite/dependency-copy-attempt`.
- Standalone: 1,174,454 bytes, SHA256 `D2586FF5144135794C8BED134443A8DFC60AA19F1FAB0E1B661C8DD8CB56A049`. Packed using the unchanged existing single-file packer in an isolated temporary directory, then copied to its candidate-only filename.
- JS: `dist/assets/index-DxTcn31r.js`, SHA256 `F14116F0C61F5EB88189D3AF8B060DE705FDBC68022368C2F82E875C9A0DCFC8`.
- Coherence Pass: scoped source inspection plus the input-driven tests traced doors, selected colliders, movement, form, camera collision/target reset, renderer scene, guide text/animation, reward HUD/audio cues, namespace saves and return outcomes. It found/fixed a private rail-arrival method collision, ramp/landing lip, overlapping bridge top faces, corrupt-original quarantine write, touch label mismatch and shared-material disposal risk. This is not rendered or human evidence.
- Browser inspection was attempted once via the supported Chrome tool. Automatic approval review rejected `http://127.0.0.1:5183/?interiors=1`, reporting declined origin permission. No workaround was attempted. No WebGPU/WebGL2 observation, screenshots, real browser reload, UI-driven play, physical Fold7/controller check, audible sound check, memory/performance observation or owner feel acceptance in this session.
- Git add and commit both failed creating `.git/index.lock` with Permission denied. No candidate commit exists, and no push was attempted because there is no commit to push. All files remain in the workspace.

## Next executable action

Dot: back up `build/Bon3D-R-B2-recovery.zip`, `build/Bon3D-R-B2-candidate.html` and `build/B2-candidate-manifest.json` before a reset. In a permitted native session, open the local URL above and play the two listed routes. Confirm room geometry and camera framing, touch/pad interaction, black-screen transfer, reward cues, repeat entry and a real page reload inside each room. If a developer needs direct setup for this bounded check, use the existing `window.__bon3dr` handle to load a test save and approach an exterior door; label that setup explicitly and do not treat it as a full-route playthrough. The tested step routes are executable in `tests/interiors.test.ts`.

After inspecting the actual playable and reconciling the seam table with Astra's A changes, commit only on `codex/bon3d-interiors-20261201` using the repo's no-reply identity. Push only with `git push origin HEAD:refs/heads/codex/bon3d-interiors-20261201`, then compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/codex/bon3d-interiors-20261201`. Do not merge or deploy from this candidate. Further visual changes should produce a fresh standalone and manifest; docs-only edits need no application checks.

## Recovery and delivery

Workspace: `C:\Users\Archi\Documents\Codex Homebase C\Bon3D-R-astra-interiors-20261201`. The recovery zip contains all named changed source/docs/tests plus the standalone and a hash manifest, retaining relative paths. It excludes dependencies, `.git`, local browser data, caches and unrelated work. It can be extracted to a new directory for review; copying reviewed files onto a clean clone of the exact baseline reconstructs this candidate. Do not overwrite another session's dirty files. The source remains authoritative; the backup is a recoverable delivery step, not a commit or release.
