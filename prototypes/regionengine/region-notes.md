# Region content candidate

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
