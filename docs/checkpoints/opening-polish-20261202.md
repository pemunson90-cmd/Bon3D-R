# Opening polish checkpoint

Branch `codex/dot-polish-wave-20261202`, base `d5cc519`. Local opening camera, touch, checkpoints and recovery.

Initial plan

1. Keep the Dead End post and resolve the overlapping Causeway save ID during Continue. Check both crossings and recovery at World's Edge.
2. Use the camera lab's obstruction recovery timing and the onboarding lab's independent input contacts to improve the actual station and dialogue views and touch controls. Preserve the player's steering.
3. Package a distinct standalone and inspect its title, routes, restart, two display sizes and renderer in isolated browser storage. Record evidence and remaining hardware checks here.

Dead End now owns the entrance and faces into town. Continue resolves legacy Causeway in memory. World's Edge pests start beyond their 5.5 m notice range.

## Design evidence

- The December 1 footage review at `8bd0b0e` records Mumbo's Mountain at 15:17, where a pad opens onto a path. The unified Dead End landing now faces into town. Richard Terrell distinguishes the position a checkpoint restores from the progress a save retains. The old Causeway ID therefore resolves on Continue, without rewriting the original slot or backup. [Save System Design pt. 3](https://www.gamedeveloper.com/design/save-system-design-pt-3)
- Scott Rogers, *Level Up! The Guide to Great Video Game Design* (Wiley, 2010), Level 12, pp. 346-347, places recovery on stable ground clear of enemy detection, with the player facing the onward route. Applied this to the three pest homes and town landing direction.
- The camera lab at `55a1ef0` demonstrated a short delay before extending an obstructed camera. Cinemachine describes holding the closest point across obstacles separately from damping the return. This branch holds extension for 0.14 seconds after a significant pull-in. Both station signs now sit above their roofs and the posts have camera-only volumes. The manual orbit and movement axes stay independent. [Cinemachine Collider](https://docs.unity.cn/Packages/com.unity.cinemachine@2.10/manual/CinemachineCollider.html)
- The onboarding lab at `e5eb6ca` and MDN's per-contact handling informed the touch change. Each existing contact keeps its role, the compact layout reserves the left stick region and a tap within the last 100 ms of Poke recovery can fire once. Dialogue uses its own tap surface and pause/skip button. [MDN multi-touch interaction](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction)
- The save lab at `054a29d` separates Continue from the next persistent write. The audit at `8e81626` distinguishes geometric checks from readable views. Used these methods and first-party reference descriptions. All new implementation is original project code. No external source code, art, footage or audio was incorporated.

## Playable

Playable commit `7f0fbc3044c744d73df4730adada65ad8f51ec2a`. Open [Bon3D-R-Opening-Polish.html](../../build/Bon3D-R-Opening-Polish.html) directly or rebuild this branch with `npm run single`. Build identity is `v0.2B Opening Polish | 2026-12-02`.

At 1280 x 720, Chrome's forced WebGL2 backend (Three r187, app adapter unknown) ran the opening's recorded inputs from New Game. At step 406 the checkpoint became the arena. Crossing x=28.4 retained the arena after sword and brambles. At step 1386, x=29.947, the checkpoint became Dead End. Reload and Continue landed at x=32.4 facing east with four ribs. After walking away, a single click on Restart and one on its confirmation returned to x=32.4. Before the menu fix, the first click detached its focused row and confirmation never appeared.

The legacy ID fixture kept both save slots byte-identical through Continue. At World's Edge the three fresh enemy homes were 5.92, 6.73 and 5.82 m from the spawn. An isolated post-Lilith fixture retained four ribs through three seconds at rest. After induced lethal damage it respawned at (-71, 8.42, 0.6) with 1.43 seconds of grace and retained four ribs for another three seconds. No HTTP requests or uncaught page errors in that run.

Eight checkpoint cases passed. Six selected camera and input cases passed at the first integration. The two dialogue geometry cases passed after the follow-up framing change. Final typecheck and 55-module standalone build passed. Browser checks used isolated storage on MetaWeave.

| Display and renderer | Actual route and observation |
| --- | --- |
| 1280 x 720, forced WebGL2, Three r187 | The [town restart](../qa/screens/opening-polish-town.jpg) faces the square. On the Works wall check, WebGL reported ANGLE / NVIDIA GeForce RTX 2080 Ti / Direct3D11. From Belfry Works Station the player walked to x=8.463 beside the wall at x=7.6. A deliberately wall-backed camera stayed on the player's side at x=7.924. In that [close orbit](../qa/screens/opening-polish-works.jpg), the hero fades almost completely and the hazard lane is visible. Pressing V [restored the full body](../qa/screens/opening-polish-works-recenter.jpg) without moving the player. |
| 884 x 740, WebGPU, NVIDIA Turing, Three r187 | Continued a post-Francis station fixture, walked down the ramp and back under the [canopy](../qa/screens/opening-polish-station.jpg), saw the cart and RIDE prompt, tapped RIDE and entered rail mode. Continued a post-Bat fixture at Old Flame and walked from (-54, -11.2) through the entrance. The first two-shot showed the back of Lilith's head. The revised [dialogue shot](../qa/screens/opening-polish-lilith.jpg) shows her face and the player above the text box. Tapping the box advanced the conversation. |
| 360 x 840 cover-size emulation, same WebGPU backend | With the largest requested control setting, the [76 px Poke target](../qa/screens/opening-polish-cover.jpg) stayed clear of the 151 px movement region. Chromium delivered three touch contacts through hit testing and capture. Movement remained 0.734 while a separate look drag registered 0.112 and Poke began its 0.5 s recovery. A second tap at 83 ms remaining fired once after its finger lifted. Releasing all contacts returned movement to zero. |

The final standalone is 1,223,960 bytes, SHA-256 `c2e748e9aa984cb0d0df4b24f9b7d70c8263c6178faa559cf32c4a6b8986f199`. The earlier two standalones matched their pinned checksums. The WebGPU station, dialogue and contact run reported zero uncaught page errors and zero HTTP requests. The tests supplied synthetic checkpoint states only inside isolated browser contexts. The opening run started from New Game.

**Next action.** Open this HTML on a real Fold7, Continue at Dead End Station, walk down the ramp and back up, keep the left thumb moving and tap Poke twice around recovery. Then check Lilith's face from the porch and press Xbox R3 beside the Works wall. Physical Fold7 touch latency, controller mapping and rumble on hardware, audible feedback, sustained frame rate and Pat's comfort judgement remain open.
