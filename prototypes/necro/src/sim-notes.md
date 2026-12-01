# Simulation integration notes

- All interactions validate scene, horizontal distance and floor distance. Letter positions cannot be reached from the ground above: the canal is 3 m below street level, greater than the 1.45 m interaction allowance; roof letters are 6 m high. The canal letter sits at least 3 m from exterior wall approaches, beyond its 2.15 m radius.
- `surfaceAt` returns null or a copy of the highest active surface with its sampled `y`. World ramps and floor meshes are shared data. Collision respects solid `unless` flags. District discovery respects `need`, `minY` and `maxY`.
- `surfaceAt` also supports visible solid tops, except gate rods. `surfaceBase` is imported from world data for shared underside collision, ramp side volumes and safe save validation. The grounded step allowance is 0.4 m; ramp rise is evaluated continuously rather than as a staircase.
- `player.y` is feet. Facing uses `atan2(vx,vz)`, so yaw zero faces positive Z. Root models/camera must follow this convention. Rail state carries cart `x,y,z,yaw`; player rides 0.55 m above the rail.
- Input edges are owned by the UI. Move vectors are world-relative. Sim blocks movement while paused, in dialogue, choosing transit or riding. A second air jump and held glide are available only in leg form; they represent already recovered Bone Wing in the isolated fixture.
- `COPY.dialogue` and `COPY.npcs` are both accepted. Clerk updates task flags before fetching context-sensitive lines. Hero speech is never created.
- Durable save payload identifies `necro-district-transit-1`; unrelated game saves are ignored. Positions are safe checkpoints rather than arbitrary midair coordinates. Loading cancels dialogue, transit selection and train rides. The root owns storage key `bon3dr.necro.prototype.v1` and save failure UX.
- Root clears `state.events` after consumption. Recognized events include `jump`, `wing`, `land`, `form`, `pickup`, `unlock`, `talk`, `locked`, `station`, `door`, `discover`, `ride-start`, `ride-end`, `recover`, `save`. The queue is bounded to 64.
- Reversible default: the released municipal lift is an explicit fade transition between safe landings. The physical Franken Line is continuously animated and never substitutes an instantaneous map teleport.
- Evidence and unresolved device acceptance are recorded in `../evidence/simulation-observations.md`.
