# B4 atmosphere candidate

## Active checkpoint

- Branch: `codex/bon3d-atmosphere-20261201`.
- HEAD and exact starting baseline: `28221a29f24beb0fadc31a29c8286bee94a17c3d`. The worktree was clean before edits. Only this worktree is registered in this clone.
- Scope: opt-in B4 atmosphere candidate only. The other Astra session owns A and final integration. No merge, deployment, expanded geometry or interiors.
- Created and integrated: independent audio/visual module, three physical region profiles, settings migration, normal-game opt-in, temporary playable comparison with existing movement and checkpoints, named standalone build.
- Verification: typecheck and production build pass; seven focused checks pass. Real checkpoint loads and ordinary simulation movement passed for all three samples. Live browser play and listening remain unobserved.
- Blockers: browser approval denied the Chrome preview at `http://127.0.0.1:5186`; git staging failed to create `.git/index.lock` with permission denied. No new commit or push exists. All changes remain intact.
- Next executable action: open the local comparison with browser access allowed, visit each location, play and listen, then follow the bounded checks below. If this session cannot resume, Dot should back up the named recovery archive and full worktree before a new native session.
- No background agent work, external service, new package, hook, Actions workflow or notification mechanism was installed. No configured stop-notification mechanism was found in this checkout.

## Play the candidate

Start from this worktree:

```powershell
npm run dev -- --port 5186 --strictPort
```

Open `http://127.0.0.1:5186/?atmosphere=compare`. A server was started on that address in this session; rerun the command if it has stopped. The comparison is explicit opt-in. Select **Starter area**, **Practice bowl**, or **Deeper route**. Use ordinary game controls, including C/LB/FORM to stand up and Space/A/JUMP to jump or glide. The pause menu has **Compare atmosphere / visit another area**, an **Added atmosphere** switch, music/effects levels, and **Resume at this spot**. Returning to the normal title leaves the temporary tour. Reloading resets it.

The full traversal kit and friendly bosses are comparison fixtures, not earned progress. Both progress and settings use MemoryKV in this mode. Normal play still defaults atmosphere to OFF and persists an explicit opt-in through the existing settings key. No gameplay save schema change.

The self-contained artifact is [Bon3D-R-B4-atmosphere-candidate.html](../build/Bon3D-R-B4-atmosphere-candidate.html). It opens at the normal title; choose **B4 atmosphere comparison**. It can also be served at `http://127.0.0.1:5186/build/Bon3D-R-B4-atmosphere-candidate.html?atmosphere=compare`. Direct disk launch and either browser renderer are unverified for this candidate.

## Build identity and evidence

Candidate 1, source at the above HEAD plus this worktree's changes. Package version remains the baseline's `0.1.0`; the title and comparison identify the B4 candidate separately.

| Item | Observed result |
|---|---|
| `npm run typecheck` | Passed after final source integration, including the new test file |
| `npx --no-install vitest run tests/atmosphere.test.ts` | 1 file, 7 tests passed; 617 ms reported on the final focused run |
| `npm run build` | Passed, 43 modules; final JS `index-DMI3jrF2.js`, CSS `index-BSI1AIIL.css` |
| `node scripts/single-file.mjs build/Bon3D-R-B4-atmosphere-candidate.html` | Packed 2 assets, 1,169,405 bytes |
| Candidate SHA-256 | `a00d540d688faf048a424e2cc7d880e308bd90a82e7ba6e5d0c418898a628108` |
| Original `build/Bon3D-R.html` | Unchanged, SHA-256 `d0af404459bcdf81c8a7530d02c4fb4ea34a25b6bfc76c611e348337f2e33ff8` |
| Live browser | Preview request rejected before opening; no screenshot, listening or live input proof |
| Commit/push | `git add` denied `.git/index.lock`; no commit and no push attempted afterward |

The seven checks answer: old/default settings remain opt-in; physical/vertical boundaries and edge hysteresis do not inherit a stale sim zone; each sample loads a grounded checkpoint and accepts real simulation input; a persistent KV is rejected by the tour before writes; active/future/tail sound sources are cancelled on mute; re-entry and rapid switches stay bounded with no catch-up; disabled/paused visuals and audio are cleaned up. The audio graph is a test model. It does not prove browser output, audibility, timbre, balance, click-free transitions, autoplay recovery or device performance. No full route replay or full test suite was run.

## Portable hookup

Adopt only `src/atmosphere/{regions,sound,view,atmosphere}.ts` when the integration owner is ready. `comparison.ts` and comparison menus are optional access scaffolding. Dependencies are the existing `three/webgpu` and browser Web Audio only.

1. Create `new Atmosphere(world.scene)` beside the host audio system. For new geometry pass replacement `Region[]` as the second argument; profiles accept unions of physical bounds. The current mapping is below. No `Game` import is needed by the module.
2. Add a boolean setting defaulting to `false`. This candidate adds `atmosphere` to the existing settings loader and exposes it in Options. Legacy settings without the key keep it false.
3. Once per displayed frame, after simulation/events and before rendering, call:

```ts
atmosphere.update({
  position: game.player.pos, dt,
  enabled: settings.atmosphere,
  active: inGame && !ui.menuOpen && !document.hidden
    && game.mode === 'play' && game.deadT === 0 && !game.activeBoss(),
  effectsVolume: settings.sfx,
  context: audio.ctx,
});
```

4. Call `silence()` immediately when hidden or on explicit effects mute/opt-out; call `dispose()` on renderer loss, page exit or scene teardown. These methods touch only B4-owned nodes/geometry. The host continues owning its AudioContext and gesture unlock.
5. Preserve the active predicate when adding scenes or combat modes. The module does not subscribe to attack, damage, pickup or achievement events. `status` is diagnostic state, not a gameplay trigger. The comparison HUD is optional.

| Profile | Current physical mapping | Candidate cues |
|---|---|---|
| Starter | Dead End, x 30..61, z -15..15, y -0.5..7 | Amber motes, filtered low breeze, short reed calls |
| Bowl | Existing Big Finish disc, radius 19, y -0.5..10 | Pale drifting dust, wider wind, low hollow stone echoes |
| Deeper | Wingding Terraces, x -58..-35, z -44..-18, y 14..30 | Cool crosswind flecks, thinner wind, sparse wire chimes |

Entry requires 0.35 seconds of stable membership; horizontal exit margin is 1 metre with no vertical margin. No region is selected outside these volumes. Sound has its own low-gain output bus, a seeded noise buffer, sparse original oscillator phrases, and at most two layers while changing profiles. The first phrase waits 1.5 seconds after audio starts. Muting or leaving active play cancels current and scheduled sources. Re-entry has one wind source and a fresh delay, never a backlog. Sound effects volume zero keeps cosmetic motes visible. OFF removes both the added sound graph and visual batch.

## Scoped Coherence Pass

Intent is place recognition through optional atmosphere, with baseline comparison available. The module only reads position and host activity/volume state. Existing touch/keyboard/controller movement and menu navigation stay in charge; no new gameplay binding or progression flag. Camera, collision, geometry, character animation, combat feedback and existing audio source files are unchanged. Motes are noninteractive and have no reward, damage, light or collider. The comparison HUD names the active cue, baseline state, mute or waiting state; it hides in menus. The independent audio RNG does not consume simulation randomness. The setting is not part of save or replay progression. Only the comparison harness writes its own temporary progress, using real existing save loading to reach the samples.

Not verified: live rendering on WebGPU/WebGL2, controller/touch navigation, real Fold7, headphone/speaker balance, browser visibility/autoplay behavior and feel. No owner acceptance is claimed. New lore is not established.

## Bounded next play check and recovery

With browser access allowed: visit each sample and move/jump with ordinary inputs; toggle OFF/ON at the same spot; set effects to zero then restore; pause/resume; leave/re-enter each physical region; hide/show the tab; quit/revisit; reload the comparison and return to normal play. Confirm no doubled bed, old-area sound, queued burst, attack-warning confusion or saved-adventure mutation. Check the two renderers only for the added batch and menu, then stop. Owner listening and Fold7/controller feel remain separate acceptance.

Dot backup paths, relative to this worktree:

- `build/B4-atmosphere-recovery.zip`: changed source/docs plus the named standalone, with relative paths preserved.
- `build/Bon3D-R-B4-atmosphere-candidate.html`: self-contained playable.
- `src/atmosphere/`, `src/main.ts`, `src/ui/{settings,ui,style.css}`, `tests/atmosphere.test.ts`, `scripts/single-file.mjs` and the changed current-state docs are the recoverable work if the archive is unavailable.

Git recovery, only in a session permitted to write this candidate branch: inspect `git status`, verify HEAD and branch still match this checkpoint, use a GitHub no-reply commit identity, stage the named candidate changes, commit, push only `codex/bon3d-atmosphere-20261201`, then verify its remote hash. Never merge into the integration branch or publish. This session's inherited Git identity was not a no-reply address; no private identity was printed or committed.
