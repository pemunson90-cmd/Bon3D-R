# Financial Crypt counting room

Branch `codex/dot-feature-interior-20261202`, clean base `33ed6a8e350e15b696607d4f57b45a5e574c39d2`. The bank at the Crypt stop has columns, signs, windows and Count Ledger outside. Its solid shell has no entry. The shipped quay already gives his porter a trolley route to Receiving.

Build a walk-in bank. Push the porter's book trolley along its rails onto the scale to open the service wicket to the quay. Return after growing the quay walk to find the trolley loaded. Use the counterweighted book lift to reach the actual bank roof and glide off. The room, fittings and service arrangements are provisional.

## Done bar

From an isolated pre-quay Crypt save, enter from the colonnade, push the trolley, use its wicket and prove that the lift is still locked. Grow the existing quay walk, revisit the same bank, ride up and leave the roof on foot or Wing. Reload through Continue to verify the trolley and gates. Keep prior standalone files and progress intact. Record the exact candidate, relevant shared seams, observed inputs and renderer for independent evaluation.
## First component checkpoint

The packed WebGPU baseline had no bank prompt at (184.60, -76.14). At that same point the candidate offered entry on E. In the first candidate, one five-metre push opened the wicket. The empty lift refused the ride. The wicket delivered the player within range of the quay planter. Heart On grew the existing walk, the trolley filled with bound ledgers, and Continue restored its position and the open gate. The lift put both feet at 9.00 m. A westward Wing exit landed on the quay walk at 3.16 m. No page exceptions or HTTP requests. Candidate SHA-256 was `a61d7400d73db7bde8b977fbb110db07da6b08242d3c6b373dc0d106ef4a49f3`.

The lobby screenshot exposed a problem. The unladen trolley was beyond the left edge at arrival. Reframe the arrival and give the scale a working indicator before packaging for review.

## Sources and build decisions

Nintendo's development team describes giving the player a glimpse of a route that can open later. I played the official Phantom Cloak example in Chrome and inspected the moving scene at 0.38, 1.88 and 3.38 seconds. Samus below and the machine on the raised passage stay in one view while the search cone sweeps down. Here that changed the arrival composition: both the empty trolley and the barred lift must fit in the same ordinary camera view. The first packaged room failed that check. Moving the entrance and the checkpoint lantern separately fixed it. [Development report](https://metroid.nintendo.com/dread/news/metroid-dread-report-vol-11/) · [Gameplay clip](https://assets.nintendo.com/video/upload/E3/2021/Microsite/SWVdY3w7WO/dread-report-11/01.mp4)

In their Click Clock Wood discussion, Chapter Select players enjoyed recognizing the changed tree and singled out repeating the climb as frustrating. That led to keeping the trolley parked on Continue, adding the load and a moving dial to the original view, and letting a player who grew the quay first operate the lift on their first bank trip. [Player discussion](https://maxfrequency.net/transcript/cs-s3e1/)

The shipped civic source already puts a teller on the far bank, gives Count Ledger a porter and credits the grown quay with moving his trolley. The new room uses the existing push-block, weight plate, gate, door, checkpoint and string flag mechanisms. Its trolley, books and dial are procedural meshes authored here. The books are a child of the trolley so wheels, deck and load travel together. [Three.js grouping](https://threejs.org/docs/pages/Group.html) · [Local dependency licence](../../LICENSES.md)

## Candidate for independent review

Open [Bon3D-R-Counting-Room.html](../../build/Bon3D-R-Counting-Room.html). The file is 1,253,201 bytes, SHA-256 `f3c241987398cd127b5aab0f40248bca3daa3707a429658ed759839a4fd2f545`. The first component is recoverable at `44966a8`. Build in this worktree with `npm ci` then `npm run single`. The packer targets only the counting-room filename.

- Baseline and candidate used the same test location on the same bank steps. The baseline offered a wall. Keyboard E entered the candidate. At first entry the trolley, scale, teller and barred lift are visible. On the second visit, four volumes sit on the parked trolley, the needle points to the opposite end of the dial and the wicket is open. [Old facade](../qa/screens/counting-before.jpg) · [First visit](../qa/screens/counting-lobby.jpg) · [Return](../qa/screens/counting-return.jpg)
- Offline WebGPU started from a synthetic Crypt save with the forest crown already obtained. Quay and bank progress were earned during this check. Fixed-step movement pushed the trolley five metres, the empty lift stayed grounded, and the wicket delivered the player near the planter. Heart On grew the quay. The second visit and file reload restored the docked trolley, books and open wicket. The lift delivered the player to the bank roof at 9.00 m. Wing opened on the westward jump and landed on the existing quay walk at 3.16 m. [WebGPU receipt](../qa/counting-room-webgpu.json) · [Roof view](../qa/screens/counting-roof.jpg)
- In the 390 by 844 touch emulation on WebGL2, a real screen tap entered the bank. This fixture already had the quay. The teller acknowledged the books, the front door returned to the bank steps, and trying to walk through the closed wicket stopped the player. Docking the trolley unlocked the ride. Continue restored the player on the roof. Other traversal, pushing, Heart On and Wing used the game's fixed-step input driver. Both runs had zero page exceptions and HTTP requests, and checked that the prior campaign and tributary primary and backup bytes survived. [WebGL2 receipt](../qa/counting-room-touch-webgl2.json)
- TypeScript and the production single-file build passed. To repeat the browser routes set `LAB_PLAYWRIGHT` to the existing local playwright-core installation, then run `node scripts/review-counting-room.mjs` and `node scripts/review-counting-room.mjs --gl --late`. Add `--baseline` for the prior facade.
- The candidate uses schema 1 and a private `counting-room.` namespace. On first open it copies progress from the tributary slots if available, otherwise from the campaign slots. Browser file-origin isolation can require starting a fresh game. Local foes, bosses, collectible totals and badge requirements have their original definitions.

## Integration seams and next playcheck

Keep the new room and trolley model together. The shared hunks are the counting-room zone and level append in `src/sim/level.ts`, the room objective, teller, Ledger clue and docked trolley in `src/sim/game.ts`, and the counting-room tint, trolley model and scale update in `src/render/world.ts`. Audio contributes one town-track zone alias in `src/audio/mix.ts`. The private entry uses `src/main.ts`, the optional storage prefix in `src/sim/save.ts`, the HTML title and the packer filename. The version, schema, original playables and central handoff retain the base revision.

For a blind check on physical controller or Fold7, approach the bank from the platform. See whether the trolley and lift are understandable from the doorway. Use the quay wicket, grow the quay and return. Check the unfurling Wing and the landing from the copper roof lip. Human discoverability, physical controls, listening, haptics and sustained device performance are open. The external comparison, bank fittings and teller dialogue are local design choices for review.
