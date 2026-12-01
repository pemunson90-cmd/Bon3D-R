# Necropolis simulation observations

Date: 2026-12-01. Source: `src/sim.mjs`, `src/world.mjs`, `src/content.mjs` in this candidate only.
The commands below were explicitly run through local Node 24.14.1. No browser gate was accessed.

## Executed evidence

- Syntax: `node --check prototypes/necro/src/sim.mjs` passed.
- Fresh ordinary-input civic route passed in 5,797 fixed ticks and 96.28 simulation seconds, using 34 steering waypoints. Spawn, enter office, ask clerk, climb the west ramp, cross the roofs, recover roof letter, release lift, descend lift, enter canal, fold through duct, recover canal letter, leave by north ramp, return to office, complete delivery, descend Central station, ride the animated line and disembark at Financial Crypt. Zero recovery events. Eight district IDs discovered. Saved checkpoint `(40,-4,-42)` and one completed ride. No position or progression fixture was used in this complete route.
- A first route attempt reached the roof letter and lever, then stopped because the world worker had moved the lower-lift interaction during the run. The probe was updated to use the interaction's actual coordinates, and the full route above then passed. This was a stale probe target, not an observed movement failure.
- Four additional bounded questions passed: fresh Central to Undertaking travel with Financial destination denied; durable permit/lift restoration and both lift directions; invalid checkpoint fallback plus unrelated save identity rejection; standing duct collision, refusal to reassemble under the low ceiling, torso passage, north ramp exit and letter retention after municipal recovery.
- Optional keepsake jump passed using ordinary jump and held glide from a declared valid roof checkpoint fixture. Landing was `(-10.058295897176631,6,-29)`, grounded, zero recovery events; interaction saved the keepsake flag.
- Fresh absent flags were initially `null` rather than `false`. This was corrected after the civic route; the subsequent fresh-transit probe explicitly confirmed every initial flag is boolean false. Serialization was already boolean-normalized.

## Reusable bounded replay

The executed scripts are consolidated as `interaction-probe.mjs`, with relative imports and explicit assertions. It contains the same route and additional cases listed above. The consolidated file was preserved for the integration owner, not executed again merely to increase counts.

```powershell
node prototypes/necro/evidence/interaction-probe.mjs
```

## Scope of claims

These are state and ordinary-input simulations. They establish reachable routes, gating, forms, progression, safe restoration and rail arrival. They do not establish rendered appearance, camera comfort, audio, human feel, touch layout, physical controller response or Fold7 performance. The root integration owner must report packaging and any later checks separately.

## Scoped volume correction

World inspection identified visible ramp wedges without horizontal volume collision. A targeted pre-fix reproduction started from the valid checkpoint `(-48,0,-5)` and applied 50 right-move ticks. It reached `(-43.12869048737891,0,-5)`, inside the visible ramp, whose local top is 5.1 m. This was a real geometry/state mismatch.

Simulation now uses the same exported `surfaceBase` as rendering. Flat slabs and foundations block their visible volumes; a linear ramp's part above the current step allowance clips to an exact rectangular obstruction. Surface undersides stop upward head penetration. Active solid tops support landing, excluding gate tops. The world worker replaced decorative pitched roofs with shared walkable roof ramp geometry.

A targeted post-fix probe passed four related checks, with ordinary movement from declared valid checkpoints:

- Ramp side stops at `(-47.421,0,-5)`.
- The intended ramp still climbs to `(-43,6,-10.504642755603971)`.
- Jumping under the office gallery stops at a 1.765 m feet apex and returns to its floor.
- A jump onto the clock base lands grounded at `(-10.821,1.2,-2)` instead of passing through the solid.

The exact probe is preserved in `volume-probe.mjs`. It was not rerun after copying to a file. The root integration owner will run the consolidated civic replay once against these integrated geometry changes. A possible high-roof bypass of the former 9 m permit gates was identified by source inspection only; world gates were raised visibly to preserve staged access. No claim of a reproduced exploit is made.
