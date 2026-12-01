# 08 | Visual identity

Scope: Independent inspection of the current integration candidate `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`. The audit calls for comparison against all design chronology, with camera, visual geometry, original procedural art, and Legacy Jank examined from code and existing evidence. No runtime or test was started.

## Authority and initial findings

P05 requires an exposed blade with its hilt buried in the pelvis. P07 requires the late-1990s console feel, P12 a memorable opening, P13 code-only content, and P14 physical configurations. P30 reports actual texture flicker and camera/geometry issues on an unknown public revision. P31 keeps safe proven defects as default-off settings, with conditional dialogue. P33 and §15 ask for sculpted, varied places while allowing floating islands. X34-X36, X50-X52, X56-X62 and X64-X66 are implementation decisions. The accepted old mobile session cannot verify the Preview 3 rendering.

The candidate builds maps, paint, vertex lighting and presentation in source. Hair, cloth, anatomy, hardware and ruins are intentionally authored, and the active skeleton changes with flags and form (`src/render/paint.ts:1`, `world.ts:97-147`, `characters.ts:117-131,149-245`). The station roof and dialogue framing have current geometric remedies, but camera collision follows a proxy set and the general rail shot excludes decorative architecture at its final sweep (`camera.ts:154,170-182,289-297`). New Last Bell terrain, Last Orders Green and the two interior rooms supply substantially different paths and silhouettes. Branch turnout and rendered acceptance remain open. Existing legacy toggles are bounded cosmetics, with a pop and loose wheels in the render path (`world.ts:575-587`).

Current build receipts, host startup, mesh/scene checks, simulation and historical screenshots are distinct evidence. The actual Preview 3 browser/device play and owner acceptance remain open. This is the candidate branch and no deployment was performed in this audit.
