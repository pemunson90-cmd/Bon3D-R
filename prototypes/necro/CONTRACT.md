# Necropolis independent prototype contract

Scope: PDD atlas 2 only. Branch `codex/bon3d-necro-20261201`, base `07f9a86`.
Everything authored here is reversible prototype material, not canon. No existing runtime edits.

## Shared modules

Use plain ES modules (`.mjs`), local Three 0.187.0. No fetched assets. Coordinates x east, z south, y up. Player position is feet.

`src/world.mjs` exports `WORLD`, containing:
- `spawn: {x,y,z}`, `bounds: {x0,x1,z0,z1}`.
- `surfaces: [{id,scene,x0,x1,z0,z1,y,color, ramp?:{axis:'x'|'z',from,to},need?:flag}]`. Ramps interpolate from at minimum axis to to at maximum axis. Scene `city` or `office`. Flat surfaces use y. All walkable surfaces rendered from these bounds.
- `solids: [{id,scene,x0,x1,z0,z1,y0,y1,color,unless?:flag}]`. Active solids are player collision and camera obstructions. Blocking gates use unless `permit`.
- `districts: [{id,name,subtitle,x0,x1,z0,z1,scene}]`.
- `interactions: [{id,kind,label,x,y,z,scene, radius?:number,need?:flag}]`. Kinds `door`,`clerk`,`parcel`,`lever`,`station`,`npc`,`sign`,`souvenir`. IDs and logic coordinated below.
- `stations: [{id,name,x,y,z,scene,need?:flag}]`. All city. Station IDs `arrival`, `undertaking`, `financial` (need `permit`).
- `rail: [{x,y,z}]` one continuous loop, passing all stations at the same height. Separate boarding points may stand above tracks.
- `decor: []`, renderer-owned descriptions.
- `doors: {office_in:{scene:'office',x,y,z},office_out:{scene:'city',x,y,z}}`.

`src/content.mjs` exports `COPY` containing title, subtitle, intro (string array), district intros keyed by district id, NPC dialogue keyed by interaction id (array strings or function(state)->array strings), objective(state)->{title,detail}, and `journal(state)->string[]`. Content coordinates must follow world IDs. A small coherent roster, plain readable lines, headless hero never speaks.

`src/sim.mjs` exports `createState(saved?)`, `step(state,input,dt)`, `interact(state,id?)`, `chooseDestination(state,id)`, `dismiss(state)`, `serialize(state)`, `nearestInteraction(state)`, `surfaceAt(scene,x,z,maxY,flags)`, `resetToSafe(state)`.
- state: `player:{x,y,z,vx,vy,vz,yaw,grounded,form:'legs'|'torso'}`, `scene`, `flags:{job,roofMail,canalMail,permit,lift,souvenir}`, `discovered: string[]`, `checkpoint:{scene,x,y,z}`, `time`, `dialogue:null|{title,lines}`, `menu:null|'transit'`, `ride:null|{...}`, `toast:string`, `toastTime:number`, `events:string[]`, `completedRides:number`, `paused:boolean`.
- Input moveX,moveZ world-relative in [-1,1]; jump edge, jumpHeld, form edge, interact edge, brake boolean. Fixed 1/60 ticks. Sim mutates state, no browser dependencies. UI clears events after consuming.
- Start with legs and Wing already recovered (lab fixture, no new power-up progression). Jump and hold to glide, torso for low route. Jump max height ~2.3, safe ramps no steeper than 0.5.
- `interact` returns useful feedback, never silently ignores unavailable content. Parcel pickup physical range and scene checked, job optional before collecting; clerk accepts both and issues permit. Permit opens Financial Crypt bridge and station. Lever opens persistent lift shortcut once reached from roof. Optional roof souvenir.
- Interaction IDs: `office_in`, `office_out`, `clerk`, `roof_mail`, `canal_mail`, `roof_lever`, `arrival`, `undertaking`, `financial`, `souvenir`, and named NPC/sign IDs coordinated with world/content agent.
- Stages: arrival; ask office clerk; recover roof and canal letters via alternate routes; return to clerk; east financial district opens plus transit stop; optional rooftop shortcut and keepsake. Rail playable from start between arrival and undertaking, unlock financial after permit. Travel visibly animated along rail, reversible and saves at safe disembark. Save persists durable flags/discoveries/checkpoint only; load cancels transient modes. New slot only `bon3dr.necro.prototype.v1`.

`src/world-view.mjs` exports `createWorldView(THREE)` => `{root, update(state,dt), solids:[{mesh,box}], markers:Map, dispose()}`. Must render both scenes in groups and show only active scene, shared geometry for surfaces/ramps/solids, original procedural architectural city identity, lamps, NPC silhouettes, rails and animated rail cart. Root handles camera, player model, UI, audio and minimap. Renderer can inspect state. Dynamic gates follow flags. No DOM needed except optional canvas labels guarded in Node. Group visibility matches state.scene. Solids camera metadata uses world boxes, mesh list allows fading.

Workers own assigned modules only. Root integrates, builds, runs bounded simulation evidence and writes unique handoff. No browser automation or browser approval bypass. No em dashes in new material.
