# Atlas 4: Dead Sea Resort candidate

Owned source: `src/worlds/resort.ts`. Factory: `createResort()`.

The miniature loop uses the artificial sun concept from PDD section 16. Three physical lenses sit on a gently sculpted seabed. Heart On releases a nearby lens and grants 3.4 seconds of buoyancy. The lens rises at 2.1 units/second, the player rises at at least 2.8 units/second, and collection requires proximity at the surface. Walking over a lens on the seabed cannot collect it. The player returns up the shore ramp and presses Interact at the lighthouse console to finish. There is no oxygen limit, damage, forced timer or destructive failure. All geography, dialogue and the precise skill are reversible prototype choices.

## Ordinary-input completion route

1. Spawn at `(0, 8)` in torso form. Roll to `(-8, -6)`. Ground there is approximately `-4.2`.
2. Stop within 2.8 units of the gold ring, with feet near the seabed. Press Skill once. Remain within 2.2 horizontal units while the lens rises. Allow roughly 2.5 seconds. If the player sinks before collection, Skill renews buoyancy. The lens stays at the surface until touched.
3. Move to `(0, -13)`. Let gravity bring the player back to the seabed before pressing Skill. Repeat the ascent and physical collection.
4. Move to `(8, -7)`, descend, and repeat. It is also valid to raise all lenses first and collect them later.
5. Travel back to `(0, 9)`, then approach `(0, 10)` and press Interact. The console accepts the action within 3 horizontal units and with player feet above `0.6`. The sun, lighthouse lamp, labels and completion state change together.

Resident location: stand near `(-9, 8.2)` and press Interact for the hermit hotelier. In the expanded version this begins or advances the optional lease request described below. The player never speaks.

## Geometry and state notes

- Original atlas35.2 bounds were 34 by 34 units; the expanded bounds are documented below. The original beach slope covers `z = -1..9` and reaches land at height 2. All walkable height comes from `ground()`; decorative planks sit just above that surface.
- Three explicit blockers cover the lighthouse, hotel and central wreck hull. Salvage routes do not cross these blockers.
- Underwater movement is slower and lower gravity. Torso moves at 5.6 units/second, upright at 4.1. Skill is edge-triggered and has a 0.65 second reuse interval. No form is required for completion.
- Lens activation checks both horizontal and vertical proximity. Collection checks actual surface altitude, horizontal contact and vertical contact. All three lenses are required for completion.
- Local mutable world state, props and labels are reconstructed by the factory on restart. No persistence is attempted by this module.
- The water slab is translucent and covers the lagoon. Hardware transparency, camera visibility, touch, sound and feel require the root lane's later permitted browser/device acceptance. This worker did not run a browser, build or tests.

## Provisional dialogue and lore

The artificial sun has sunk and its lenses are recovered from the lagoon. A hermit crab operates a hotel and jokes about deposits. Restored sunlight causes vampire complaints. These are candidate scene facts, not adopted canon or main-game continuity.

## Atlas35.3 expansion: West Promenade and Drowned Lease

Pat's expanded-path assignment adds a western cliff and northern cove loop. Bounds grow from
34 by 34 to 52 by 48 units, about 2.16 times the original footprint. All original terrain at
x greater than or equal to -17 remains numerically unchanged. All new terrain remains one
continuous heightfield: the high promenade rises west of the hotel, descends through a shell
arch into the cove, and returns east through a seabed channel to the old lagoon. Trail planks,
lit stakes, a ghost clerk's lookout, sea stacks, fan coral and the shell arch mark that route.
There are no teleport links or unmodeled walkable bridge tops.

The optional goal `resort-lease`, **A room of one's own**, uses actual buoyancy and physical
surface contact to recover a red lease crate at `(-27, -23)`. F on the seabed only reports its
anchor. E within 2.8 horizontal units and 1.8 vertical units of the crate releases it. It rises
at the same 2.1 units/second as sun lenses. The player must touch it within 2.2 horizontal units
at surface height. While carried it follows the player visibly. Core sunlight completion does
not disable Heart On, so this optional route works before or after the primary goal.

The hotelier requests the lease, while the ghost clerk reveals that the guests are also named
on it. Physical return determines the authored branch, with no offscreen choice:

- F at hotelier `(-9, 8.2)` files a fixed private lease. A gold hotel plaque and a reserved-room
  light appear. The hotelier and clerk have corresponding follow-up lines.
- F at lookout clerk `(-26, 9)` files a guest co-op. A green hotel plaque appears and three ghost
  guests occupy the beach chairs. Both residents respond to that outcome.

Neither branch is required to restore the sun. The optional goal never calls `game.finish`.
It can be found before asking either resident. Each factory restart resets the request,
release, carried crate, chosen outcome, markers, room light and guest geometry. Once filed,
subsequent resident interactions cannot switch the outcome or duplicate rewards.

### Exact expanded ordinary-input routes

Use these x/z waypoints with the root's ordinary-input `go` helper; do not teleport or write
state. The standing/torso motor handles the grade directly. Brake when settling for actions.

1. From spawn `(0,8)`, go to `(-9,8.2)` and press F to hear the request. This is an early-delivery
   refusal as well: optional completion remains false with no crate.
2. Take the marked high route through `(-16,7)`, `(-19,9)`, `(-25,10)`, `(-26,9)`. Press F at the
   clerk for the branch reveal. Terrain at the lookout is about 9.2 units high.
3. Continue `(-30,3)`, `(-29,-8)`, `(-27,-16)`, `(-27,-23)` through the shell arch. Let gravity
   settle the player, about 180 fixed steps while braking. F here must not collect the crate.
4. Press E once and brake in place for about 180 fixed steps. The crate rises and actual surface
   contact changes optional progress to `Lease carried: choose hotelier or lookout clerk`.
5. For the low return and hotel branch, follow `(-19,-25)`, `(-12,-24)`, `(-5,-20)`, `(-9,-6)`,
   `(-9,7)`, `(-9,8.2)`, then F. This path avoids the original wreck and hotel blocker.
6. For the alternate clerk outcome on a fresh run, after step 4 return uphill via `(-27,-16)`,
   `(-29,-8)`, `(-30,3)`, `(-25,10)`, `(-26,9)`, then F. This exercises the full reverse grade.
   The player can then continue `(-19,9)`, `(-16,7)`, `(-9,8.2)` and F to hear the hotelier's
   response. No roof or prop floor is required on either return.

Additional meaningful refusals: an unlifted crate cannot be collected by walking over it;
shore E cannot release it remotely; interacting at either filing location without a carried
crate cannot complete the optional goal. Core sun lenses and console coordinates are unchanged.
To demonstrate post-primary reachability, finish the three-lens route first, continue exploring,
then perform the west loop. The root owns that simulation and the continue-exploring UI.

### Expansion verification boundary

This worker changed only `src/worlds/resort.ts` and this note. No tests, build, browser, renderer,
device, sound-listening or performance run was performed here. The integration owner records
the exact bounded checks and any fixes. All new scene facts and both lease outcomes remain
reversible prototype fiction, not adopted franchise canon.
