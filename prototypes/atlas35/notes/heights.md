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
