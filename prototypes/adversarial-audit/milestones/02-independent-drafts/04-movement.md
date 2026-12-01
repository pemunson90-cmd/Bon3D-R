# 04 | Movement and physical anatomy

Source pin: `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`. Assigned model: inherited from the root audit. Scope: read-only adversarial source and recorded-evidence inspection. Status: working report.

P02 establishes the initial rolling torso, P04 the Bone Wing, P11 mechanical Muscle Memories from recovery, and P14 deliberate deconstruction and exclusive configurations. P26 leaves damage-induced disassembly open. P30 records Pat's observed awkward torso steering, underwhelming legs and successful Lilith glide surprise. P35 and §15 call for expressive standing movement and continued momentum, with future traversal combinations. The reference inventory, exact moves in the example chain and numerical seeds do not individually bind this release.

X06-X08 implement the core and specialty acquisition order and select two shapes. X54 adds differentiated acceleration, lateral steering, drag and reversal, plus one moving jump-to-collapse-to-landing-roll. Current implementation supports both mandatory and optional form routes. Standing remains a more precise corrective platforming form and the only glide posture, while real-world liberation and momentum feel have no candidate acceptance evidence yet.

## Early counterexamples

- **P1, P14 / §4.1.1, configuration fit.** The toggle near a ceiling uses an upright head probe of radius .34 at +.05 from the actual .40 head collider. The reverse toggle uses no destination occupancy probe for the larger .50 torso. Either can change the physical shape before the ordinary overlap solver pushes the character away. A low beam, close wall or ledge edge can turn a manual switch into penetration/correction rather than preserving position and rejecting with feedback. Actual authored route geometry and save/respawn interactions are being traced. `src/sim/player.ts:84-99,260-281`; `src/sim/game.ts:469-473`.
- **P2, P35 / §15, chain legibility.** Jump / collapse asks the player to infer success from velocity. A conditional landing gain needs descent, alignment, sufficient stick input and no brake. The chain uses generic form and landing feedback shared with failed attempts and ordinary landings. `src/sim/player.ts:287-297`; `src/sim/game.ts:469-473`.
- **P2, P04 / §4.3, Bone Wing HUD.** Once the extra jump is spent, the airborne text advertises holding jump to glide in upright form even when the finite budget is exhausted. The empty bar is the only competing signal, and updrafts can permit glide despite the depleted bar. Inspect physical behavior independently from the wording. `src/ui/ui.ts:173-178`; `src/sim/player.ts:227-245`.

The Preview 3 recorded build exists. Historical owner play was on an unidentified mobile revision. Current screen, timing, listening, Fold7, Xbox and owner acceptance remain open. No audit runtime, tests, browser, network or deployment used.
