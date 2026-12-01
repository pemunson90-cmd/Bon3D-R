# Bon3D/R Worldkit

An offline route editor and validator for candidate layouts. Open **Worldkit.html** directly in a modern desktop browser. Worldkit 0.2.0 includes five samples, reusable route segments, editing-history comparison and spatial issue navigation in that file. No server, installation, network, game checkout or account is needed to use it. Browser permission was denied in prior lanes, so this session did not open a browser; presentation and actual download behavior still need human acceptance.

## Use the editor

1. Start with the opening-act sample or select another local sample and click **Open sample**. **Open JSON** reads a local Worldkit candidate. Malformed files leave the current document intact.
2. Select a node or route in the map or searchable object list. Node coordinates use X / Z for ground position and Y for height. Edit fields and click **Apply node** or **Apply route**. Renaming a unique node updates its references; renaming a duplicated ID leaves existing references on the remaining old ID.
3. Click **+ Checkpoint**, then the map, or use **Add checkpoint at view center**. Click **+ Route**, then its source and destination, or use the inspector's **Connect nodes** form. New routes are bidirectional walk routes. Set one-way travel, kind, required capabilities and ordered bend coordinates in the inspector.
4. Define capability IDs in the left catalog, then click **Apply capabilities**. Set initially owned capabilities, node grants and route requirements. Requirements are an AND gate; capabilities persist along a walk. They do not model the player's current body form. A route's kind is a label: it does not automatically impose movement requirements.
5. Drag nodes in plan or elevation view, or use their numeric fields. Select a route to drag its square bend handles. Drag empty space to pan. Wheel or +/- buttons zoom; **Fit** frames the candidate. Grid controls map and keyboard snapping.
6. Click a validation finding to select its object. Checkpoint witnesses list the actual route-ID walk used to reach them, including required detours. Fix red checkpoints and gate errors, then export a candidate and its validation report.

Ctrl+Z undoes document edits, Ctrl+Shift+Z redoes, Ctrl+S exports, Escape cancels the drawing tool and F fits the map. With the map focused and a node selected, arrow keys move by one grid step; Shift moves ten steps. Forms and object selection remain usable without map dragging. Undo retains the last 80 document changes, including layout replacement. Removal is reversible through Undo and never removes files from disk.

**Save draft** explicitly saves one draft in browser local storage. **Restore draft** recovers it. Storage can be unavailable for local files or restricted browser profiles; JSON export is the portable recovery route. Downloads request a new file through the browser and never overwrite source layouts directly. Applying a form is required before export; fields still being edited are not part of the candidate yet.

## Reusable route segments

The left sidebar's **Reusable segments** panel contains three built-ins: a reward detour with a gated shortcut, a vertical ascent with a return loop, and an interior with two exits. Choose a unique instance prefix, an X/Y/Z origin, rotation and optional existing node to connect to the entrance. **Insert segment** adds the complete segment as one undoable edit. Nodes, routes, bends, grants and requirements transform together. Every instance has isolated IDs and capability IDs; insertion never overwrites an existing object. Coordinate, size and collision failures leave the document intact. The optional anchor creates a bidirectional walk route; inspect its physical suitability separately.

To reuse your own work, select a route, expand **Capture and reuse a route**, enter a prefab ID/name and click **Capture selected route**. Capture includes the route, both endpoints, ordered bends, grants and capability definitions. It preserves external gate prerequisites without inventing a reward provider. Reused instances may therefore need an intentional grant connection before validation clears. All built-in and captured segments remain ordinary editable nodes and routes after insertion.

**Export prefab** writes deterministic `bon3d-worldkit-prefab` version 1 JSON. **Open prefab** reads that separate format; candidate files still open with **Open JSON**. A duplicate prefab ID is rejected with a repair message. Custom prefabs live in the current session until **Save library** or individual export. **Restore library** merges identical saved prefabs and rejects conflicts without replacing session work. Libraries and history are not embedded into candidate JSON. Original candidate schema 1 and old sample compatibility are unchanged.

## Compare edits and find larger-layout faults

Open **Compare history**, name a baseline and choose **Pin current as baseline** before editing. Reopen it after a change to inspect additions, removals and exact field values before/current. The source selector can also compare against any retained undo state. Reordering entity lists or capability sets does not create noise; route-bend order does. A renamed entity appears as removed plus added. Duplicate IDs must be repaired before comparison because matching them would be ambiguous.

The comparison includes before/current reachability and finding counts. **Locate** frames an added or changed node/route. **Export comparison** includes both exact canonical candidates, field changes and both validation results, without timestamps. Pinned baselines survive undo/redo and new edits for this session; export is the portable record. A new edit after undo clears redo, while merely selecting objects, changing views or exporting does not add history.

The **Survey Yard** sample has 80 nodes and 125 routes across four labeled districts, with five documented repair faults. **Smart** labels reduce detail at overview scale; **All** and **Issues / selection** offer alternate density. Numbered issue pins correspond to stable I01-style finding numbers within the current validation result. Findings show coordinates; clicking a finding or its pin selects and frames the affected location. Multiple findings for one object share a pin with a count. Filters affect the list and pins together. A broken route with one known endpoint is located at its available geometry; an entirely nonspatial finding is explicitly labeled **No spatial reference**. Finding numbers may change after edits, so object IDs remain the durable reference.

See the exact five repairs and coordinates in **SAMPLES.md**. Pin its initial state, make the repairs, and compare the resulting 80/80 reachable candidate against the original 75/80 state. A clear graph still requires physical play validation.

## What validation means

The instrument finds missing starts/endpoints, duplicate IDs, unknown gate requirements, absent reward providers, self/circular prerequisite locks, unreachable checkpoints and blocked routes. It tracks an inventory for each feasible directed walk, so a reward stranded on a one-way branch cannot magically unlock a different branch. It exposes a concrete route witness for each reachable node.

This is a graph instrument. It does not import the world atlas, infer collision or gate data from game source, run the game, estimate jumps, check enemy clearance, simulate timed activities, or verify safe respawns. Shape-valid candidates with graph errors can be opened, edited and exported for repair; their errors remain visible. If analysis reaches its 50,000-state limit, the result is explicitly inconclusive.

Canonical candidate JSON has fixed field order, sorted entity/capability sets, ordered route bends, two-space indentation and a trailing newline. No clock, random identifier or machine path enters export. Reopening and exporting unchanged candidate data produces identical bytes. Validation reports embed their exact candidate so findings stay attached to the reviewed data.

See **SAMPLES.md** for format version 1, local source provenance and expected sample results. These are abstracted opening-act/interior examples plus deliberate repair exercises. They are not official geography, game level files, saves or loader inputs.

## Local source and focused evidence

Run from this checkout with installed Node:

```powershell
node prototypes/worldkit/build.mjs
node prototypes/worldkit/verify.mjs --artifact
node prototypes/worldkit/verify-authoring.mjs
node prototypes/worldkit/verify-ui.mjs
```

The build embeds `core.js`, `authoring.js`, `app.js`, `style.css` and `samples/*.json` in the `index.html` template to produce `Worldkit.html`. The source template alone is not the launch file. There are no npm dependencies or application build/test hooks. The verification commands are focused evidence for this prototype; they do not invoke the game suite or a browser. `verify-ui.mjs` uses an in-memory DOM stub to exercise action wiring and does not establish rendering or real input acceptance.

`HANDOFF.md` is the only active continuation checkpoint for this lane. `VALIDATION.md` records evidence and limitations. `DECISIONS.md` records prototype defaults; no game continuity is added. `checkpoint.mjs milestone-N` preserves a new, non-overwriting source ZIP and SHA256 manifest under `checkpoints/`, using only Node. `DOT_STAGING.txt` lists exact candidate-only paths for local staging after the Git permission boundary is resolved. No commit, push, integration, owner acceptance or deployment is implied by built output.
