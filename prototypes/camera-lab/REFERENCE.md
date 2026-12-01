# Exploration camera reference

Read locally on 2026-12-01. This document records source context for the isolated lab. It does not change game design authority or claim current browser observation.

## Authority and boundary

- The current owner assignment authorizes only `prototypes/camera-lab/`, two modes on identical terrain and input, opt-in lock, orientation comfort, offline output and bounded synthetic verification. It excludes cart camera, campaign, runtime integration, network and browser access.
- Root `AGENTS.md` requires a scoped Coherence Pass, recoverable milestones and a distinction between created, integrated, playable, observed, accepted and deployed. The assignment's narrower write boundary keeps this lab's checkpoints and evidence here instead of editing root docs.
- `docs/HANDOFF.md` records existing preview evidence and denied browser access. Its world-integration branch and artifact are historical context for this separate camera branch, not the identity of this lab.
- `docs/Bon3D-R_PDD_v0.4.md`, amendment sections 14 and 15, gives P30/E01 obstruction testimony: roof, wall, corner and pillar views. Screenshots establish symptoms, not causes. P35 emphasizes readable standing traversal and deliberate optional lock behavior.
- `docs/CONTINUITY.md` records only lore actually presented by the game. The laboratory should introduce no campaign lore or rewards.

## Existing implementation facts

| Source | Fact relevant to this lab |
|---|---|
| `DECISIONS.md`, X28 | Existing lock steers the camera. It is not automatic combat targeting. |
| `DECISIONS.md`, X50 | The chosen camera angle is preserved while the boom retracts. Overhead corner recovery is optional and off by default. |
| `DECISIONS.md`, X51; `DESIGN_BASELINE.md`, camera paragraph | The later preview adds near-plane clearance, opaque decorative architecture bounds, dialogue visibility selection and gradual close-hero fade. A simplified lab comparator is not an exact reproduction of this current baseline. |
| `src/render/camera.ts`, `CamOpts` and orbit branch | Settings include sensitivity, X/Y inversion, auto camera, lock, distance and optional overhead. Current default pitch is 0.36 radians. Manual look postpones automatic orientation. |
| `src/render/camera.ts`, `clearance` | Lens clearance accounts for near plane, field of view and aspect ratio. A center ray alone does not protect screen corners. |
| `src/render/camera-obstacles.ts` | Camera-only opaque architecture is queried separately from player collision. `clearBoom` handles a pivot already touching padding and refines the first blocked span. |
| `src/ui/settings.ts` | Existing default distance is 5 m, bounded 3 to 7 m; overhead is off, auto camera is on, inversions are off. Lab defaults may differ if stated as experiment defaults. |
| `QA_REPORT.md`, current limitations | Existing simulation evidence does not establish current camera comfort, real rendering, touch usability, Fold7 behavior or physical Xbox behavior. Browser origin approval remains denied. |

## Input continuity

The current game maps jump to Space or Xbox A, recenter to V or R3, and camera lock to Tab/RMB hold or LT hold. Touch has separate MOVE and LOOK pointer owners, JUMP, CAM and a LOCK toggle. The current input layer clears touch holds on pointer cancel or lost capture, and clears controller holds when the pad disappears. It ignores typing in input/select/text controls and avoids Ctrl movement chords that can close browser tabs.

The lab may offer simplified, clearly labeled controls. Recenter must be consumed by the orientation layer, not discarded by movement. A lock indicator must describe actual acquired state, not merely the requested state. No lock should imply attacks, hit assistance or mandatory targeting.

## Course and comparison guidance

Use a compact route with a wall-backed starting pad, a narrow corner, a low lintel, a pillar sightline and a raised landing. A shared player simulation, terrain list and world-space movement command prevent camera recovery from silently changing the traversal under comparison. Marked pose stops can make each obstruction repeatable. Returning to a pose is a lab action, not a campaign checkpoint or save.

Do not label mode A as the accepted current game camera. It is a controlled comparator. A split view should expose whether recovery preserves the requested angle, shortens the boom or takes a bounded side angle. Comfort controls need visible values, predictable reset, no roll or forced shake, and a way to suppress automatic side rotation. Reversing along the same narrow corner matters as much as entering it.

## Bounded synthetic questions

1. Does the built HTML contain all executable source and styles without remote dependencies or runtime file loading?
2. Do both cameras receive exactly the same pose, obstacles and input intent at every fixed step?
3. Do wall, pillar and low-roof cases preserve lens clearance and subject sightline, including wide and narrow aspect ratios?
4. Does recovery release gradually after clearance returns, remain bounded, and avoid oscillating sides at a corner?
5. Do inversion, sensitivity, recenter and lock requests produce the advertised orientation state? Can manual look release lock, and does occlusion avoid a misleading acquired indicator?
6. Do jump, landing, fall reset and course completion work with ordinary simulation inputs rather than pose teleport alone?
7. Do focus loss, pointer cancellation and controller disappearance release held motion? Do UI fields avoid accidental game commands?

These checks answer delivery questions for this artifact only. They cannot establish perceived smoothness, readable rendered composition, physical touch/controller behavior or owner acceptance. No application-wide test suite or browser fallback is implied.
