# Implementation opportunity shortlist

Research hypotheses only. No runtime change is authorized by this shortlist. Current baseline already contains moving jump/collapse/landing-roll, revised torso/standing tuning, contextual activities, two interiors, and limited Heart On interactions. Do not present those as new work. Early O01-O06 IDs are retained; priority below expresses a suggested experiment order, not approval.

| ID | Bounded opportunity | Acceptance example | Rejection condition | Existing basis |
|---|---|---|---|---|
| O01 | Make the existing jump-collapse-roll chain discoverable in a safe optional loop | Player uses normal jump/form inputs, sees continuous body/landing feedback, returns safely, can also take ordinary route | Requires a new mandatory button, wrong form display, or bypasses a gate | P35; X54; baseline movement |
| O02 | Compare one torso slope route with a precise standing shortcut | Both forms have an obvious advantage; camera shows landing and runout; touch braking remains reachable | All routes favor one form or fast route demands hidden automation | P30/P35; current terrain |
| O03 | Add a second use of an existing Heart-compatible object rule in a research prototype | An unfamiliar but similarly marked object responds consistently; weight solution and movement route both finish | New object-specific exception or save-only ghost state | 10.2/10.5; existing Heart On |
| O04 | Improve an existing optional return loop's landmark and social response | Without objective hints the player can identify home; completed activity changes one truthful NPC line | Duplicate reward or stale line after reload | P32/P34; existing interiors/favors |
| O05 | Audit contextual action feedback as one coherent player contract | Touch, keyboard and controller each show correct action/cost/unavailability; no hidden activation | Prompt or animation disagrees with simulation | 10.4/10.8; existing controls |
| O06 | Stage one original procedural scene around values and silhouettes | Torso, standing hero, interactable and exit remain distinguishable at phone scale | Extra detail hides landing edges or borrowed imagery ships | P07/P13; existing render pipeline |

## Suggested order and concrete delivery contracts

### First: O05, one truthful interaction offer

**Evidence:** root and implementation worker read two differing maps. `src/input/touch-layout.ts:5` includes `door: ENTER` and `practice: TRY`; `src/ui/ui.ts:197` includes neither, so its touch prompt prefix falls back to `ACT`. Replay wording also needs comparison with the practice button. This establishes a source discrepancy, not observed user confusion. [Implementation report](16-implementation.md), [Ocarina](05-ocarina.md), [Conker](10-conker.md).

**Small candidate:** derive display and activation from one current offer, retaining existing selection priority and action bindings. Enter a doorway, approach a locked activity, start an available one, finish it, then return for replay. The touch button, nearby HUD and keyboard/controller prompt should describe the same action and unavailable reason. Muted play and a small screen should still be understandable. An invalid offer must not alter state or save. No new UI system is needed merely to unify these labels.

**Affected layers:** simulation eligibility/target, input device label, touch target, DOM prompt, ordinary success/denial sound, transition cleanup and saved completion. Camera and scene changes remain tied to the committed interaction. Estimated scope: small if it stays a shared label/offer change; larger if target selection is redesigned. Reject scope growth until a real ambiguity is shown.

### Next: O01, make the current chain earn its place

**Evidence:** X54 and `Player.step` already implement airborne collapse into qualified landing carry. The carry caps at ordinary torso speed and does not by itself grant ram damage. The existing Fall to Pieces card teaches the sequence. [Movement report](11-movement.md), [Odyssey report](03-odyssey.md).

**Candidate:** one optional Last Bell Common apron and route, with a contact-derived accent only when carry actually occurs. Keep the normal low route. Moving upright, Jump, then Form should produce a legible landing roll through normal bindings. Early/late or sideways attempts should land safely; Brake should suppress the assist. Repeat with Wing and blocked reassembly. Preserve the original pipe and story gates, current Wing reset rules, and Lilith's double-wave solution. Use no permanent reward in the first experiment.

**Affected layers:** existing motor predicates, held/edge input semantics, collision and foot height, camera view of landing/runout, body animation, dust/sound, optional help, transient reset and replay fields. Estimated scope: small to medium depending on geometry. A successful simulation trace alone does not establish feel on Fold7 or Xbox.

### O02 and O04, one place with two useful approaches

**Evidence:** Last Bell Common already has a bowl, ridge, two town seams and a bell. Last Orders Green already has torso and Wing activities. Existing source does not prove the player can read these routes or safely leave every reachable failed Last Flight landing. [World report](12-world-structure.md), [BOTW](06-botw.md), [Sunshine](02-sunshine.md), [Sonic](09-sonic-adventure.md).

**Candidate:** first observe a pre-Wing visit with What Now unused, then a Wing revisit. Identify home from a landmark, take a deliberate low/fast route or high/precise route, and return by a different seam. Keep reachable failure landings safe before making a fast return a reward. If Last Flight's isolated perch is reachable without `commons_wing_done`, verify a normal escape without the guest badge; this is an unresolved reachability question, not a confirmed softlock.

**Affected layers:** authored terrain/geometry and shared collision, form access, direction of held movement during camera changes, visible landmark/edges, route prompt, failed-attempt reset, checkpoints, existing favor flags and resident response. Estimated scope: medium if new geometry is needed. Prefer one changed approach over a new district. Success is recognizable navigation and a safe return, not a larger area count.

### O03, bounded property puzzle

**Evidence:** current Heart On and pushable weights provide a smaller starting vocabulary than a construction engine. The systemic worker traced pull ranges, bounds, line-of-sight helper caveats and a replay fingerprint that does not cover every world-object state. [Systems](13-systemic-interaction.md), [TOTK](07-totk.md).

**Candidate:** one optional yard with one weight, plate and shortcut. Early torso pushing and later Wing/Heart On pulling reach the same real result; a mixed method also works. Use visible compatibility marks and a supported route home. A wall blocks interaction where intended; a target's own collider must not accidentally block its eligibility test. Reset an abandoned attempt safely, complete once, reload, and verify physical opening, prompt, resident line and persistent flag agree.

**Affected layers:** object identity/material tags, selected action and range, collision/occlusion, supported weight motion, plate/latch geometry, effect range/cue, audio/denial, one existing-style completion flag and object-state replay checks. Estimated scope: medium to high relative to presentation trials. Prototype before committing a save schema. Reject mandatory-route bypass, hidden exception lists, unlimited object count, or new global currency.

### O06 and O07, original scene readability and affectionate feedback

**O06 evidence:** [Art direction](15-art-direction.md) uses linked external images and actual local historical screenshot inspection with edition limits. The original reference art is not imported. **Candidate:** one scene with clear hero silhouette, near landing edge, active object and return landmark at Fold7-scale layout. Compare normal and reduced effects, muted sound, both camera modes and torso/upright pose. Keep the procedural renderer and shared contact geometry. Scope: small to medium, based on the actual failed visual cue.

**O07 is a new tone-only candidate:** keep one task instruction plain, then give Tapster's completed reply or Francis's recognition gesture an affectionate payoff. Source has unconditional victory lines about a wall shot or left feint; treat these as old habits unless actual telemetry selects a reaction. The player remains headless and silent. Skip dialogue, reload after completion and repeat the interaction; no extra reward, stale reaction or input drift. [Tone](14-tone-provenance.md). Scope: small presentation/content change, with Pat's tone acceptance separate from source validation.

### Later: O08, a distinct standing technique

The Mario and movement workers offer different new jump hypotheses. Do not merge them into one untested move list. First establish what the existing chain and authored routes still lack. If a standing corner-turn or timed second takeoff provides a distinct advantage, try one optional low-height route using Move and Jump. Missed timing must produce an ordinary safe jump, holding must not auto-chain, and form change/death/travel must clear transient state. Ordinary route completion stays available. Numerical timing/angle proposals in [movement](11-movement.md) are prototype values, not source-measured Mario tuning or owner requirements. Scope: medium with significant input/feel risk.

## Technical and license findings

The source-backed technical recommendation is to keep authoritative gameplay in the existing fixed-step simulation, publish presentation from actual outcomes, and explicitly represent cancellation versus intentional release where needed. The movement worker found a source-derived risk that clearing held Charge on interruption can look like Rev release. A bounded real-play comparison must establish reachability before calling it a bug. [Movement](11-movement.md), [Implementation](16-implementation.md).

The implementation worker read the exact [three.js r187 MIT license](https://raw.githubusercontent.com/mrdoob/three.js/r187/LICENSE) and found no full notice in the checked-in standalone HTML. The current packer inlines JS/CSS without an explicit notice step. A later authorized packaging change should preserve the upstream copyright and permission notice with redistributed copies. This research makes no package/build changes and imports no upstream code. W3C platform documents and their linked license are recorded separately from implementation code. See the exact source checks and limitations in [16-implementation.md](16-implementation.md).

## Evidence needed for any later implementation

Each selected candidate needs only checks that answer its remaining questions. Compare against this branch's actual accepted/integrated baseline, not an older version label. Complete the scoped Coherence Pass across state, supported inputs, camera, rendered contact geometry/animation, HUD, audio, save/replay and real player outcome. Reuse applicable earlier evidence. Application builds/tests, physical devices, listening, game feel and owner acceptance are not claimed by this research. No candidate is integrated, newly playable, observed in the current runtime, accepted by Pat, or deployed here.
