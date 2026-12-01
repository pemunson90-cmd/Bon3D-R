# Region content candidate

## Expanded candidate v0.2

The original six regions, twelve pickup IDs and fourteen travel IDs remain. Necropolis,
Mourning Wood and the coast expand from radius two to three. Six additional regions form an
ungated circuit: Scareground, Bone Chilling Heights, De Nile, Industrial Reanimation, Bone
Appetit and The Great Beyond. This totals twelve regions, 508 chunks, thirty pickups and
forty-one directed portals. Every region is reachable without completing an optional task.

Twelve three-stage local service routes add thirty-six visible objectives. Each route asks
for standing at a post, rolling a service lane and standing at dispatch, with setting-specific
instructions and a persistent shortcut reward. Stages use stable `task:<task.id>:stage:<n>`
flags; reward flags come from `region.task.rewardFlag`. No new save schema or storage key is
needed. Heights includes a gated same-region lift from `(56,0)` to `(-56,-32)`, exercising a
distant landing in the same coordinate space. Other links cover distant landings, larger
outdoor regions and compact interiors. All arrivals are outside interaction triggers.

New terrain silhouettes use deterministic analytic heights: concentric midway berms, alpine
ridges, dunes, freight-yard undulations, a broad pantry countertop and observation causeways.
All are triangulated through the same height sampler. Scenery remains non-colliding; generation
now clears spawn-to-portal, pickup, arrival and task-chain routes using primitive footprints.
The new names, local tasks and shortcuts are reversible test content, not accepted lore.

Bounded checks actually run for this change:

```powershell
node --experimental-strip-types prototypes/regionengine/scripts/verify-regions.ts
node --experimental-strip-types prototypes/regionengine/scripts/verify-save.ts
```

Both passed. `evidence/regions-v02.json` records 11,232 exact shared vertices, 292,608 height
samples with maximum error 2.292e-7 m, all 508 deterministic repeat chunk hashes and route
clearance for 5,076 scenery props. `evidence/save-v02.json` records eleven cases, preserving
the prior nine migration/storage cases and adding all-region expanded bounds/task flags plus
pre-expansion v3 continuity. Original reports remain unchanged. These are CPU/source checks;
they establish no browser rendering, GPU performance, audio or physical input acceptance.

## Original v0.1 module notes

Six procedural spaces exercise lifecycle boundaries: Dead End, Necropolis, Mourning Wood,
Municipal Archive, Dead Sea Resort and Mourning Wood Canopy. The archive has a smaller
independent footprint and an intentionally improbable connection to the canopy. All routes
have return paths. Every space has two stable collectible IDs, `region:stamp` and `region:seal`.
This is reversible proving-ground geography and makes no additions to game canon.

The five exterior regions contain 25 chunks each. The archive contains nine, for 134 total.
Each 24 m square contains a 12 by 12 triangulated grid. Global sampling coordinates and the
same triangle interpolation in the simulation keep collision height continuous across seams.
Each terrain payload owns 5,784 bytes of typed arrays. This measures terrain arrays only;
procedural prop geometry and renderer allocations belong in the rendering ownership ledger.

The dependency-free Mulberry32 pattern follows `src/sim/math.ts`. No current runtime module is
imported. Prop placement is deterministic per region and chunk and leaves the central paths,
entrances and pickups clear. Props are scenery in this candidate, not collision obstacles.
No imported assets, external textures, network fetches or services are used by this module.

The landmark labels and municipal jokes are prototype flavor only. These spaces do not
implement the atlas quests, combat, companions or canonical production-scale world layouts.
