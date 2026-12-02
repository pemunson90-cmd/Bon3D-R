# Opening polish checkpoint

Branch `codex/dot-polish-wave-20261202`, base `d5cc519`. Local opening camera, touch, checkpoints and recovery.

1. Keep the Dead End post and resolve the overlapping Causeway save ID during Continue. Check both crossings and recovery at World's Edge.
2. Use the camera lab's obstruction recovery timing and the onboarding lab's independent input contacts to improve the actual station and dialogue views and touch controls. Preserve the player's steering.
3. Package a distinct standalone and inspect its title, routes, restart, two display sizes and renderer in isolated browser storage. Record evidence and remaining hardware checks here.

Dead End now owns the entrance and faces into town. Continue resolves legacy Causeway in memory. World's Edge pests start beyond their 5.5 m notice range. The eight focused checkpoint checks passed. Next: inspect the station and dialogue through the browser entry.

## Design evidence

- The December 1 footage review at `8bd0b0e` records Mumbo's Mountain at 15:17, where a pad opens onto a path. The unified Dead End landing now faces into town. Richard Terrell distinguishes the position a checkpoint restores from the progress a save retains. The old Causeway ID therefore resolves on Continue, without rewriting the original slot or backup. [Save System Design pt. 3](https://www.gamedeveloper.com/design/save-system-design-pt-3)
- The camera lab at `55a1ef0` demonstrated a short delay before extending an obstructed camera. Cinemachine describes holding the closest point across obstacles separately from damping the return. This branch holds extension for 0.14 seconds after a significant pull-in. Both station signs now sit above their roofs and the posts have camera-only volumes. The manual orbit and movement axes stay independent. [Cinemachine Collider](https://docs.unity.cn/Packages/com.unity.cinemachine@2.10/manual/CinemachineCollider.html)
- The onboarding lab at `e5eb6ca` and MDN's per-contact handling informed the touch change. Each existing contact keeps its role, the compact layout reserves the left stick region and a tap within the last 100 ms of Poke recovery can fire once. Dialogue uses its own tap surface and pause/skip button. [MDN multi-touch interaction](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction)
- The save lab at `054a29d` separates Continue from the next persistent write. The audit at `8e81626` distinguishes geometric checks from readable views. Used these methods and first-party reference descriptions. All new implementation is original project code. No external source code, art, footage or audio was incorporated.

## Playable

Open `build/Bon3D-R-Opening-Polish.html` directly or rebuild this branch with `npm run single`. Build identity is `v0.2B Opening Polish | 2026-12-02`.

At 1280 x 720, Chrome's forced WebGL2 backend (Three r187, app adapter unknown) ran the opening's recorded inputs from New Game. At step 406 the checkpoint became the arena. Crossing x=28.4 retained the arena after sword and brambles. At step 1386, x=29.947, the checkpoint became Dead End. Reload and Continue landed at x=32.4 facing east with four ribs. After walking away, a single click on Restart and one on its confirmation returned to x=32.4. Before the menu fix, the first click detached its focused row and confirmation never appeared.

The legacy ID fixture kept both save slots byte-identical through Continue. At World's Edge the three fresh enemy homes were 5.92, 6.73 and 5.82 m from the spawn. An isolated post-Lilith fixture retained four ribs through three seconds at rest. After induced lethal damage it respawned at (-71, 8.42, 0.6) with 1.43 seconds of grace and retained four ribs for another three seconds. No HTTP requests or uncaught page errors in that run.

Focused verification: eight checkpoint cases, six selected camera/input cases, typecheck and 55-module standalone build passed. The packaged file has isolated storage in all browser checks. Next: exercise simultaneous touch at cover-screen width and inspect the station and Lilith approach through Continue on WebGPU.
