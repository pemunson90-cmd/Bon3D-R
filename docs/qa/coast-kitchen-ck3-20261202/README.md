# CK3 native evidence | 2 December 2026

Branch `codex/bon3d-coast-kitchen-20261202`, worker `/root/coast_kitchen`, receiver M
(`/root`). Source is c842fe54a7254ed726747fdbf58f6f62614c6591: CK3 salvage source
8e49f654f3305440bf338622145c491575d7b286 plus the separately selectable capability
and cold-burner correction. Source-only AC dependency import is
97a772668e43849d2f6ac3116daba973f628be6e. M has the original AC commits and must
exclude that import and this packaging change from source assembly.

Exact artifact: `build/Bon3D-R-Coast-Kitchen-CK3-20261202.html`, SHA256
31AA60AC910698E7E7EB3B18221DFFDDF9167BA7129CECB888A12BBA7131E07C.
Build label: `Coast + Kitchen CK3 | 2026-12-02 | source c842fe5`.
The identical preview copy lives under `build/coast-kitchen-ck3-preview/` beside a
separate disclosed QA wrapper. The wrapper is not part of the packaged game.
Storage is isolated under `coast-kitchen-ck3-20261202.`. The validated C0 import pair
is still first, followed by its unchanged fallback order. No CK2 profile import or
union. The CK2 artifact remains unchanged at SHA256
7A33EAF4BE472CD7D959F58A09F36D174C0599EBFA5A9D490DAF84987D39F4A7.

## Preflight and bounded scope

Before checks, reviewed exact current source, installed dependencies, fixture fields,
IDs, readiness rules and target expectations. Latest targeted source checks cover the
no-arms cave route, optional arms partial/reload/completion behavior, rail-only first
delivery/guidance and actual hot/cold burner acceptance. Details and test-route limits
are in the [active checkpoint](../../checkpoints/coast-kitchen-ck3-20261202.md).
Typecheck passed. The new package build passed with 70 modules and two inlined assets.
No full suite, unchanged route sweep or automatic hook tests were run.

M granted a bounded native CUA turn on loopback port 5183. The new tab was 547345467.
The wrapper visibly identified the exact source/hash and disclosed all setup. Prepare
buttons archived the two existing isolated profile slots and supplied post-Lilith
bones, optionally arms/ac_grip, at ck_cp_wreck. They supplied no CK completion flags
or rewards. Position buttons only moved the player/camera and visibly checked that
flags stayed unchanged. These placements are setup, never traversal evidence.

## Native observations

1. The no-arms fixture entered through ordinary Continue. The first landing showed
   the salvager, hull approach, rolled towpath and distant wreck. `ck3-first-cave.jpg`
   captures that view. This does not prove native traversal from the city or shore.
2. The arms fixture entered through Continue, then the disclosed drawbar position
   was selected. Resume showed `E Take the wreck-deck drawbar`. Native E changed it
   to hauling and showed both arms on the handle. A single six-second native S input
   produced small visible movement. Native C changed to torso and released the hold.
   `ck3-drawbar-before.jpg`, `ck3-drawbar-held.jpg` and `ck3-drawbar-release.jpg`
   show these states. It did not complete the towpath. Complete draw, crossing and
   partial-reset semantics remain ordinary-input simulation evidence.
3. Disclosed placement before the net, then native Resume and Q, changed the pink
   catch to gold, lowered the cage obstruction, raised the luggage and displayed
   `The cage swings open.` The exact before/after frames are `ck3-net-before.jpg`
   and `ck3-net-after-q.jpg`. No completion flag was granted by the wrapper.
4. Ordinary Escape, Quit to title and Continue reloaded the saved outcome. Disclosed
   placement at the worker followed by Resume and native E opened the reactive
   conversation: `The net is clear.` The visible line also acknowledged the far shore
   hatch. `ck3-salvager-after-continue.jpg` shows the changed response and working
   pose. The completion survives Continue. The Funny Bone was not collected natively
   in this bounded turn; that reward and far-hatch traversal have simulation proof.

AX and screenshot observations sometimes lagged by one rendered frame. Screenshots
were taken again after the action state, rather than attributing a stale frame to an
input. Held movement was small relative to wall-clock duration; no cause or measured
performance claim is inferred. No repeated input loop or broad play sweep followed.
The created tab was closed and the temporary server session 20969 was stopped before
releasing the slot to M. Other tabs were preserved.

## Capture, selection and remaining gates

Images are unchanged JPEG bytes returned by documented `Tab.getScreenshot()`.
Ordinary `node:fs/promises.writeFile` saved those bytes in OS temp, then an approved
filesystem copy put them here. No alternate browser capture, Playwright, CDP,
console/evaluate or denied C1 content was used. All content is newly authored CK.

For master, select source commits 8e49f654f3305440bf338622145c491575d7b286 and
c842fe54a7254ed726747fdbf58f6f62614c6591 after its already composed CK2 and AC source.
Include this receipt/screenshots as evidence if useful. Exclude candidate-specific
src/main.ts, src/build.ts, index.html, single-file output path, QA wrapper and package
identity changes from assembly. CK2 source 4863529e9a1b3c16d9054658f2788759bc830c07
and its immutable package are the pre-salvage rollback point. Source 8e49 is the
pre-audit-correction rollback point. No branch reset or artifact deletion is needed.

Created, locally playable, packaged and bounded native action/persistence observed.
Not owner accepted, published or deployed. Full native cave flight/return and complete
haul crossing remain unobserved. Physical Fold7, controller, audio, feel and measured
session duration are unverified. The region pair remains far below its intended
content depth/duration and full-game acceptance. Next production work should add a
meaningful occupied resort/interior consequence, with shared underwater specialty
still a dependency, rather than treating this salvage milestone as region completion.

## Image hashes

- `ck3-first-cave.jpg`: 82BDCE392841CF54F4E1CC39A7A3D41A6C1B2D45E5F85D9B6D9950E96DB687FA
- `ck3-drawbar-before.jpg`: 48F29AC57E90C746EEE7D46E8DEC2BF95EC0B433955A1D396CEC225E9D503EB9
- `ck3-drawbar-held.jpg`: 624AEF1A3EABE081C939471898B7FBF5DB5151397B4828BA54835112E2FF7F00
- `ck3-drawbar-release.jpg`: 0D9DB6DC2C66E45C3CC7AF346E90E4DCEE5CD398E5E735EE32DCBE0E7EE0001D
- `ck3-net-before.jpg`: 41C17E2212086E561C532CE20C871BD1F418F3527BEC15F73B5EC2971CE1903D
- `ck3-net-after-q.jpg`: A8AD9629025D14DBFAEF4C9AFE0F7AF65DE84AAF5FA76986598A5B03BCF64120
- `ck3-salvager-after-continue.jpg`: 1167D5039735255520DFDD9944EDAA0AE1532206A20B631E7A963EED879C6568
