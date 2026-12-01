# Atlas 4: Dead Sea Resort candidate

Owned source: `src/worlds/resort.ts`. Factory: `createResort()`.

The miniature loop uses the artificial sun concept from PDD section 16. Three physical lenses sit on a gently sculpted seabed. Heart On releases a nearby lens and grants 3.4 seconds of buoyancy. The lens rises at 2.1 units/second, the player rises at at least 2.8 units/second, and collection requires proximity at the surface. Walking over a lens on the seabed cannot collect it. The player returns up the shore ramp and presses Interact at the lighthouse console to finish. There is no oxygen limit, damage, forced timer or destructive failure. All geography, dialogue and the precise skill are reversible prototype choices.

## Ordinary-input completion route

1. Spawn at `(0, 8)` in torso form. Roll to `(-8, -6)`. Ground there is approximately `-4.2`.
2. Stop within 2.8 units of the gold ring, with feet near the seabed. Press Skill once. Remain within 2.2 horizontal units while the lens rises. Allow roughly 2.5 seconds. If the player sinks before collection, Skill renews buoyancy. The lens stays at the surface until touched.
3. Move to `(0, -13)`. Let gravity bring the player back to the seabed before pressing Skill. Repeat the ascent and physical collection.
4. Move to `(8, -7)`, descend, and repeat. It is also valid to raise all lenses first and collect them later.
5. Travel back to `(0, 9)`, then approach `(0, 10)` and press Interact. The console accepts the action within 3 horizontal units and with player feet above `0.6`. The sun, lighthouse lamp, labels and completion state change together.

Optional resident: stand near `(-9, 8.2)` and press Interact for the hermit hotelier line. The player never speaks.

## Geometry and state notes

- Bounds are 34 by 34 units. The beach slope covers `z = -1..9` and reaches land at height 2. All walkable height comes from `ground()`; decorative planks sit just above that surface.
- Three explicit blockers cover the lighthouse, hotel and central wreck hull. Salvage routes do not cross these blockers.
- Underwater movement is slower and lower gravity. Torso moves at 5.6 units/second, upright at 4.1. Skill is edge-triggered and has a 0.65 second reuse interval. No form is required for completion.
- Lens activation checks both horizontal and vertical proximity. Collection checks actual surface altitude, horizontal contact and vertical contact. All three lenses are required for completion.
- Local mutable world state, props and labels are reconstructed by the factory on restart. No persistence is attempted by this module.
- The water slab is translucent and covers the lagoon. Hardware transparency, camera visibility, touch, sound and feel require the root lane's later permitted browser/device acceptance. This worker did not run a browser, build or tests.

## Provisional dialogue and lore

The artificial sun has sunk and its lenses are recovered from the lagoon. A hermit crab operates a hotel and jokes about deposits. Restored sunlight causes vampire complaints. These are candidate scene facts, not adopted canon or main-game continuity.
