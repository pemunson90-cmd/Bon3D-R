# Wing return art pilot

## Paired portal refinement | local source review

The preserved single-housing pilot is `c785fc544be785607d2177bffcce3e1ce36251da`. The six private stills compare that commit with `c87b48413315d68d6799fed46ba3843163780a9f`. In the decision view, the yellow collectible appeared against the cream panel. At the threshold the box appeared detached. Those observations apply to the single housing.

The Workbook's decision-angle walkthrough caught a problem the source description missed. The prop made the landing recognizable, but its brightest face made it look like equipment for the pickup. Pat supplied the missing purpose. The crew built a shortcut back to the ride and tapped the repaired dispatch machinery to power it. The matching frame at the ride end gives the factory apparatus a destination the player can recognize.

The regional renderer owns both frames. Both apertures show their translucent field and moving bands only with dispatch running and the inspection walk earned. The former housing mounts to the factory jamb on a bracket. Its panel is muted. At the recorded turn the pickup center is about 1.41 metres off the portal centerline in frame-local coordinates. The lit opening extends 0.86 metres each way. Glow and apparent separation still require visual review.

### Criteria for a separately approved comparison

Reuse the original staged player poses, 1280 × 720 viewport, 62-degree vertical field of view and fixed camera coordinates from the saved capture script. Compare against the single-housing pilot with the collectible still present.

- **Approach from the extraction draft.** Can you identify the upper installation above the service deck before earning the high walk? Its inactive opening should read as unpowered.
- **Turn on the upper walk.** With the passage earned, point to the place you would use. The brightest portal detail should sit within the opening, clear of the yellow collectible and checkpoint post. A pull toward the pickup or the deck rim counts against the design.
- **At the threshold.** Look for a visible mechanical joint between the housing and the frame. The shimmer should remain inside a traversable-looking opening and let the far side show through.
- **At the ride end, if separately approved.** Look for the same construction and powered aperture on the overhead landing. The ground-level public door and lower service corridor should retain their distinct markings.

Source inspection is the only evidence for this revision. Its contrast, mounting and shimmer still need visual judgment.

## Original single-housing pilot

Local source review on `codex/scareground-workbook-wing-return-20261211`. The base is `design/master-layout-20261202` at `c87b48413315d68d6799fed46ba3843163780a9f`, including the December 9 lane merges. The Campaign04 HTML predates this pilot.

## Change and ownership

The renderer owner (GPT-6.2 Sol, low) edited [ScaregroundIndustrialView](../../src/render/scareground-industrial.ts). One merged mesh uses seven vertex-coloured boxes to make a stepped steel housing. Its foot meets the east rim of the upper inspection deck, three metres past the existing passage interaction point. The cream panel faces west across the walk. The housing has no opening, arrow or interaction. Its visibility follows dispatch to make the cue available on approach, before landing unlocks the passage.

A second GPT-6.2 Sol worker (low, read-only) pinned the Workbook and traced the views. Astra (medium) reviewed the complete diff against the [route source](../../src/sim/scareground-industrial.ts), wrote this receipt (`docs/checkpoints/scareground-wing-return-art-pilot.md`) and linked it from [the branch handoff](../HANDOFF.md). Those two documents and the renderer comprise the patch. The existing continuity entry already describes the return above the entrance.

## What the Workbook contributed

The chapter's walkthrough uses three moments to judge where the eye goes. It calls for a recognizable silhouette through a turn, a clear background around it and the strongest local contrast at the useful action. Those ideas informed the stepped profile and the single light panel aligned with the passage. Visibility through motion and contrast against the actual scene remain questions for review. [Visual hierarchy, pinned chapter](https://github.com/pemunson90-cmd/Game-Art-Workbook/blob/920f24bdcd0de4a2a1ec6f3d32948590986e3df0/workbook/chapters/visual-hierarchy.md)

The agents supplied the dispatch condition, deck measurements, viewing side, palette and mesh construction. They also identified a limit to the chapter's departure example. The existing passage transfers the player instantly to another part of the map. A continuous view of the factory landmark receding into the distance would misrepresent this route.

## Matched views for later approval

For each pair use the same player position and form, progression, camera yaw, pitch, distance, field of view and viewport on the base and pilot. Coordinates below are world XYZ. Keep dispatch running. At the decision and departure, use the earned high walk.

| Moment | Proposed framing | Question for the reviewer |
|---|---|---|
| Approach | Wing rising near (2753, 10, 380), on the east side of the extraction draft. Face the two stacked decks toward (2763, 10, 377). | Can you pick out the upper landing on approach and recognize its profile as you turn, without mistaking the 5-metre service deck for the target? |
| Decision | Grounded near (2761, 10, 379), looking diagonally across the deck toward the passage at (2763, 10, 377). Include the walking surface and the east rim. | Does the light panel draw attention back to the existing passage? Point to where you would act. Choosing the housing itself or stepping over the rim would count against the design. |
| Departure | Immediately before transfer, at (2763, 10, 375.5), facing along +Z toward the existing doorway. The housing is east of the doorway. | As you line up to leave, does the doorway become the focus while the housing falls to the edge of view? |

The ground-level public unloading door at (2712, 0, 364) and the service corridor at (2763, 5, 380) have their own destinations. Only the upper passage leads to the Scareground landing at (2515, 6, 226), where the existing ramp descends toward (2508, 0.03, 243). The door frame belongs to the [activity renderer](../../src/render/activities.ts). Static inspection establishes placement and scope. Visual judgment, play observation and any Workbook case study await separate approval.
