# Atlas 5: Bone Chilling Heights candidate

Authored only for the isolated atlas35 prototype. This is a reversible pitch, not canon.

The Last Resort is a small downhill route with an icy center chute, grippy snow shoulders,
three frozen rescue bells, an open crystal alcove and a warming lodge. Torso form skis faster
and receives more downhill force. Upright form can jump and use Heel Hammer. That move arrests
horizontal slide, forces a steep descent, and cracks a bell shell when landing within 2.8 units.
The player must then ring its exposed rope with F while grounded and within 3 units. Ringing
all three does not finish remotely: return to the lower lodge and use F at its entrance.

## Intended ordinary-input route

1. Spawn upright at `(0, -20)`, height 10. Follow increasing z downhill.
2. Approach Ridge bell `(-3, -11)`, Cavern bell `(4, 2)`, then Refuge bell `(-2, 12)`.
3. At each collar, brake to settle inside about 1.5 horizontal units. Remain upright.
4. Press jump, allow at least 0.08 seconds of ascent, then press skill. Hammer requires
   feet more than 0.3 units above local terrain. It cannot trigger while grounded or in torso.
5. Let the motor land. The shell disappears, marker becomes F TO RING. Press interact while
   grounded within 3 units. Shell cracking and bell ringing persist for this run.
6. Move to lodge entrance `(-11, 16.3)` and press interact grounded within 3.5 units.

The route does not require skiing; torso is an optional faster approach. The player may toggle
to torso for each descent, brake, then reassemble for the hammer. All bells are directly
reachable over the continuous heightfield. Missing a bell can be recovered by climbing the
snow shoulders at absolute x greater than about 8, then cutting across. No lethal avalanche,
oxygen, hidden timer, jump gap or camera-obscuring closed cavern is introduced.

## Feedback and continuity

Blue collar and translucent ice shell identify hammer targets. The pulse marks the actual
landing, the shell disappears only on a valid hammer, and the exposed rope remains visible.
The brass bell sways after ringing; progress counts ringing, not cracking. Marm speaks only
from authored NPC lines. The protagonist remains headless and silent. The candidate establishes
only that this local lodge uses rescue bells and employs Marm, a yeti attendant. It establishes
no predecessor history and no broader alpine canon.

## Verification scope

This content worker performed no browser access, tests or builds. Root owns bounded integration
verification. GPU appearance, actual touch/controller input, sound and physical feel remain
unobserved until explicitly recorded by the integration owner.

## Atlas35.3 western thermal shelf expansion

Pat's follow-up adds a larger alternate route and a separate optional rescue without moving
the original bell coordinates or changing their completion requirement. The bounds expand
from 34 by 46 to 60 by 55 units, from x `-43..17`, z `-27..28`. The western shelf has a
continuous raised heightfield, a pale snow path, dark slippery basin shortcuts, lit trail
posts, distant ridgelines, thermal crystal grotto, porter and sled. Former west background
mountains move to the new outer edge so they do not visually occupy the playable shelf.
The original run, lodge, snow shoulders, bells and main-route progress prefix remain.

Optional goal: **Hot Lunch, Cold Feet**, stable ID `heights-hot-lunch`. Porter Rime, a frozen
corpse in a coat, has lost his kettle over the geothermal grotto. A valid airborne Heel Hammer
landing cracks each of two blue vent caps. An open vent produces a real rising force, visible
steam and a warm patch with grip. Both caps must be open before the kettle can be caught at
its actual floating altitude. Carry it along the lower snow shelf and use F beside Rime to
earn the Thermal Service pin. The lantern becomes warm and the kettle rests beside him.
No remote goal completion, extra campaign bone or canon reward is established.

### Exact ordinary-input loop

1. The route is usable before or after finishing the original bell goal. From initial spawn,
   travel to `(-12,-20)`, then `(-28,-18)` along the green trail lights. This is the supply vent.
2. Upright, brake near the cap center. Jump, wait about 9 fixed ticks, then press E. Allow the
   hammer landing. The cap disappears and the steam immediately begins lifting the player.
3. Travel toward `(-36,-3)` by the western snow shelf. The 17-unit traversal allows the player
   to exit the first plume and descend. Stop and land beside the second cap before hammering.
4. At `(-36,-3)`, repeat jump, 9 ticks of ascent, E. Remain within 1.8 horizontal units of the
   center for about 80 ticks after the stamp. The opened plume lifts the player to the kettle.
   Both vents must be open. No second interact press is needed for airborne physical pickup.
5. Leave the plume horizontally toward `(-32,10)`, then `(-23,16)`. The player descends naturally
   outside the 1.9-unit plume footprint. Brake and land beside Rime, then press F.
6. Continue through `(-17,15)` to original lodge approach `(-11,16.3)`. This reconnects the longer
   loop to the original main route and leaves both steam lifts usable for later exploration.

The reverse route also connects: lodge approach -> `(-17,15)` -> Rime `(-23,16)` -> `(-32,10)`
-> grotto `(-36,-3)` -> supply `(-28,-18)` -> `(-12,-20)` -> original spawn. The optional quest
can start by speaking to Rime first or by discovering the vents; conversation is not a hidden
acceptance gate. If the grotto cap is opened first, the kettle stays suspended until the supply
cap is opened. Returning to the already-open grotto then grants the same physical pickup.

### Constraints and useful verification questions

- Grounded E, torso E or walking onto a cap cannot open it. A valid hammer landing must be
  within 2.4 horizontal units and 1.1 vertical units of that vent's terrain height.
- Each steam plume pushes upward at at least 5.2 units/second below local ground +7.1, within
  1.9 horizontal units. It never fixes x/z or teleports the player; moving away always exits.
- Kettle rests at grotto ground +5.8. Pickup needs both vents open, horizontal distance <1.8,
  and `abs(player.y + 0.8 - kettle.y) < 1.2`. Seabed-style horizontal collection is impossible.
- F at Rime requires grounded feet, distance <3 and vertical difference from his terrain <1.4.
  Empty-handed F only gives the appropriate zero/one/two-vent dialogue. It cannot grant the pin.
- The player can carry the kettle in either form; its position follows the actual player.
  Delivery is idempotent, changes the lantern and kettle placement, and leaves main completion
  untouched. Reset reconstructs caps, steam state, NPC encounter flags, kettle and reward.
- Post-main play keeps Heel Hammer and the optional goal functional. The main HUD retains the
  `N / 3 bells ringing` prefix; `optionalGoals()` exposes the separate stage and completion.

The authored encounter has unaccepted-job, one-vent, both-vents, delivery and post-delivery
lines. The grotto reveals a delivery tag when approached. Rime's soup is alive while he is
not; the protagonist remains silent. All of this is candidate scene lore only.

This expansion worker did not run tests, a build, a browser, a render or a device check.
The integration owner must record the actual results of the routes above. Terrain shading,
steam transparency and airborne marker legibility are unobserved pending permitted rendering.
