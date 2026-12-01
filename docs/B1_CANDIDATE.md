# Dead End B1 candidate checkpoint

Owner: Pat. Candidate session: 2026-12-01. Integration owner: separate Astra v0.2A session.

- Branch: `codex/bon3d-terrain-20261201`.
- Exact starting and current HEAD: `28221a29f24beb0fadc31a29c8286bee94a17c3d`. Candidate work is uncommitted.
- Scope: opt-in expanded outdoor block, shared sculpted terrain and collision, landmark, low/high loops, return paths. No camera, checkpoint, combat, interior or integration-checkout changes.
- State: built standalone and opt-in source connected; fresh-game torso traversal of both loops and the tucked return passed with zero hits, death timers or respawns. Standing loops and fall recovery passed as explicit fixtures. Shared terrain contact, ground probe and emitted mesh checks passed. Typecheck and the existing full route check passed. Rendered observation is blocked, not completed.
- Design: southeast of town, outside the rail and yard. Two town connections, shallow bowl, winding upper ridge, bell landmark, tucked-away lower return. Existing progression and collectible totals preserved.
- Delivery seam: optional prepared `Level` passed into `Game`; candidate builder selected by `?world=b1` or the named standalone's explicit attribute; separate storage prefix. Default builder stays unchanged.
- Checks authorized by this task: typecheck/build at integration boundary, targeted terrain/contact and traversal verification, local browser observation. No broad suite or hooks.
- Git blocker: `.git` is read-only under this session's filesystem policy. Fetch failed opening `.git/FETCH_HEAD`; `git add -- src/main.ts` failed creating `.git/index.lock`. No commit, push or remote verification was possible. Source and backup paths are below.
- Dependency setup: offline cache incomplete; normal npm install also failed. Copied only existing `node_modules` from the atmosphere candidate into this checkout. Both lockfiles have SHA-256 `815DFA846F0082CFB8365E58BC5D14F5E4FA35269056CC565B24819DFEB5C141`. No dependencies changed and no neighboring source was written.
- Browser blocker: the browser permission gate rejected `http://127.0.0.1:5191/?world=b1` because local-origin network access was declined. Do not work around this via another browser surface or raw commands. Owner/Dot must perform or authorize the rendered inspection in a session with access.
- Current local dev server: `npm run dev -- --host 127.0.0.1 --port 5191 --strictPort` (session-local, not a deployment). Port 5178 was occupied, so it was left alone.
- Next executable action: Dot backs up the recovery ZIP and opens the candidate in an authorized local browser to inspect entry, bowl, bell/ridge, quiet corner and both returns. Record backend and screenshots, then inspect the fallback once. Integration owner reviews the wall and boot seams against current v0.2A before accepting or revising this candidate.

This is a candidate, not the release. It is not integrated into v0.2A, owner accepted or deployed.

## Playable files and route

[build/Bon3D-R-B1.html](../build/Bon3D-R-B1.html) explicitly selects B1 through `data-b1="true"`. JS and CSS are inlined. Actual browser startup and opening from disk remain unverified. The normal dev URL retains the baseline world; `?world=b1&gl=1` requests B1 with the existing fallback renderer. B1 prefixes all local storage keys with `bon3dr.candidate.b1.`. Ordinary saves and settings are not used or changed by the candidate.

Play the original opening to Dead End. Cross town toward the station, stay south of its platform, then use the east opening at `(60,0,9)`. The entry sign explains the paths. The lower loop returns through the southeast town opening around `(57,0,15)`. Paths are material regions of the ground mesh, not floating decals. The bell is a scenery landmark, not a new interaction or challenge.

Rebuild without overwriting the baseline standalone:

```powershell
npm run build -- --outDir dist/b1 --emptyOutDir false
node scripts/package-b1.mjs
```

## Actual spatial content

The new footprint is `x=55..103, z=5..47`; parts of the return routes remain in old town. Ground ranges from `y=-1.0504` in the bowl to `y=6.2437` on the ridge. Steepest top triangle: 34.49 degrees, below the existing airborne landing limit. Terrain has 2,871 top triangles, 3,132 including solid sides/bottom, and 9,396 emitted vertices.

- Low loop: east entry, rolling bowl, southern turn, southeast town return. No upgrade needed.
- Ridge loop: north ascent, bell overlook, east ridge, southern saddle, bowl. No upgrade needed.
- Tucked path: southern side of the knoll, quiet bench nook, west return. No added reward or currency.
- Landmark: open stone frame and copper bell at `(89,about 6.10,23)`.
- Solid-geometry sightline samples are clear from entry to bell, bowl to bell, and ridge to Finale Spire crown. Foliage, fog, framing and perceived readability are unverified.
- Two original town-wall pieces centered at `(59.7,1.2,10)` and `(50.6,1.2,14.7)` are replaced only in B1. North-bank fences block the direct jump toward the rail; existing station boarding rules are unchanged.
- The decorative far rock at `(90,-6,30)` would intersect the new walking area. B1 relocates it to `(121,-6,59)`; the default world retains it.

[Layout map](qa/b1/layout.svg) and [exact geometry/route samples](qa/b1/geometry.json) are source-derived, not rendered play screenshots.

## Integration owner: precise files and dependency seams

| File | Change and integration concern |
|---|---|
| `src/sim/terrain.ts` (new) | Shared outward triangles, spatial buckets, closest-face/edge contacts and vertical queries. Closed, single-valued ground; not a cave or overhang system. No Three dependency. |
| `src/sim/colliders.ts` | Adds `terrain` kind, `makeTerrain`, dispatch in `sphereVs` / `surfaceBelow`. Original box/cylinder algorithms unchanged. Future collider consumers must handle or explicitly exclude this kind. |
| `src/render/batch.ts` | Emits exactly the shared positions and face normals through existing material/bake batches. No independently generated visual ground. |
| `src/sim/dead-end-b1.ts` (new) | Candidate builder, identity/storage prefix, route waypoints, guarded wall substitutions, signs, props and landmark solids. Starts from `buildLevel()`. Fails loudly if either wall seam moves. Reconcile against v0.2A. |
| `src/render/props.ts` | One `b1_bell` procedural prop case, using existing primitives. Candidate supplies its solid envelope and open stone frame. |
| `src/sim/game.ts` | Constructor only: optional second `Level` argument, default `buildLevel()`. Carry over this signature seam, not an older copy of the file. No checkpoint, trigger, combat or save-logic changes. |
| `src/main.ts` | Explicit opt-in, separate storage prefix, prepared-level constructor call and identity badge. Reconcile boot/storage wiring with integration work. Normal URL retains original default. |
| `tests/b1.test.ts` (new) | Six bounded checks, including fresh-game traversal and explicitly labeled standing/boundary fixtures. |
| `scripts/package-b1.mjs` (new) | Candidate-only packer; preserves original standalone. |
| `scripts/b1-layout.mjs` (new) | Source-derived map and geometry/sightline report. Vite middleware mode; starts no server. |

Supporting files: `README.md`, `DESIGN_BASELINE.md`, `DECISIONS.md`, `QA_REPORT.md`, `docs/HANDOFF.md`, `docs/CONTINUITY.md`, this checkpoint, `docs/qa/b1/*`, and the new `build/Bon3D-R-B1.html`. The recovery manifest lists every concrete file and hash.

Unchanged: `src/sim/level.ts`, `src/sim/player.ts`, `src/render/camera.ts`, `src/sim/save.ts`, `src/sim/bosses.ts`, input, audio, existing tests, dependency manifests and `build/Bon3D-R.html`. No neighboring source was written. Do not apply the whole snapshot over the integration checkout.

## Scoped Coherence Pass

The expansion uses the existing movement/form/interaction inputs on keyboard, touch and controller, with no binding change. Signs use the existing Read prompt and dialogue; the entry sign was exercised. No new collectible, progression flag or checkpoint. B1 remains in Dead End's existing zone/music after ordinary entry. Terrain normals feed existing rolling and blob shadows. Existing camera sphere queries recognize terrain, but camera code and settings were not changed. All supports, terrain faces and landmark solids are authored with the visible geometry; one decorative rock was relocated to prevent overlap. Ordinary checkpoint reload and fall recovery remain intact.

This is a scoped inspection plus simulation evidence. Actual touch/controller availability, audio, camera framing and visual feel still need device observation.

## Evidence and limits

- Final runtime typecheck passed. [Output](qa/b1/typecheck-output.txt).
- Six B1 checks passed. [Verbose output](qa/b1/check-output.txt).
- Fresh-game route: 4,423 fixed simulation steps, 73.72 simulated seconds including skipped dialogue, zero teleports/grants/forced gate state, zero hits/death timers/respawn events. It reads the entry sign, returns to town and reloads the existing checkpoint. This is not human completion time.
- Standing and north-bank checks explicitly set fixture state. Standing loops pass. Walking off the outer edge invokes the original immediate respawn to `cp_town`; the fixture checks position reset because the old bot death counter does not count immediate fall recovery.
- Existing `tests/route.test.ts`: 15 passed at 16:26 local time on December 1, after the shared collision/constructor seams were added. Subsequent geometry edits were candidate-only. No full suite or automatic hook ran; that baseline evidence was reused.
- Build passed. [Output](qa/b1/build-output.txt). Candidate standalone: 1,166,877 bytes, SHA-256 `393016696477d66759ce00aba0cddfcf116464021ac1da0111a4ed473075d668`. [Identity](qa/b1/artifact.json).
- Original standalone preserved, SHA-256 `d0af404459bcdf81c8a7530d02c4fb4ea34a25b6bfc76c611e348337f2e33ff8`.
- [Recorded simulation tape](qa/b1/b1-tape.json) has not been replayed through the rendered app. Copy to `tapes/b1.json` and use the existing `tests/replay-browser.ts` driver when authorized browser access is available. Steps 1,555 / 2,847 / 3,721 / 4,423 identify entry / ridge / nook / return.
- Not verified: WebGPU or WebGL2 in the actual browser, visual clipping/fog/text, camera comfort, real-time performance, audio, Fold7 touch, physical controller, owner feel/aesthetic acceptance, standalone startup or deployment.

## Recoverable delivery

Git metadata writes and browser origin access are blocked as recorded above. There is no candidate commit or push to verify. No forced operation, destructive reset, merge or deployment was attempted.

Dot backup: `recovery/Bon3D-R-B1-20261201.zip` contains all affected source, documentation, evidence and playable files with relative paths. `recovery/b1-20261201/tracked.patch` is the tracked-file delta from the exact baseline. `recovery/b1-20261201/manifest.json` lists every copied file and SHA-256. Preserve these together with the checkout and starting commit. No asynchronous agent work is implied.

First remaining acceptance action: an authorized browser session must inspect actual play and produce screenshots/backend identity. Then the integration owner decides whether and how to combine this candidate with v0.2A. No release is authorized.
