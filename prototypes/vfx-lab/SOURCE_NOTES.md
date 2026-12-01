# Source notes and local decisions

Read-only reference base: `f3363cf`, branch `codex/bon3d-vfx-lab-20261201`. Owner request limits all changes to this directory. The earlier production handoff describes a different integration lane and does not authorize changes there.

Read before implementation: root AGENTS.md; active docs/HANDOFF.md; PDD v0.4 front amendment, especially P30 and its combat feedback direction; relevant DESIGN_BASELINE, DECISIONS X55/X60, QA_REPORT and CONTINUITY entries; effects, main, UI, player and game feedback source.

| Source | Relevant implementation fact | Lab treatment |
| --- | --- | --- |
| `src/sim/player.ts`, `src/data/defs.ts` | Poke active 0.28s, recovery 0.5s; ordinary wall collision has no bonk event | Borrow attack timings; propose a separate bumper contact cue |
| `src/render/effects.ts` | Named event bursts; hit uses stars and an expanding ring; reward sparkle is smaller | Three separate shape grammars share one event clock |
| `src/main.ts`, `src/ui/ui.ts` | `pokehit` drives hit confirmation; readiness follows actual cooldown | HUD readiness follows actual state, hit is separate from attack start |
| `src/sim/game.ts` | Prompt eligibility and successful interaction are separate; pickup state precedes reward effect | Blocked/out-of-range attempts cannot create activated or collected state |
| `src/sim/game.ts`, bosses and world warning paths | Taking damage, blocked contact and danger windup have different outcomes | Separate BLOCKED, MOVE OUT, DANGER ACTIVE, CAUGHT and CLEAR labels |
| `docs/CONTINUITY.md` | Headless protagonist has no dialogue before skull recovery | Silent rib-cage token; no new story or lore |

Local decisions, not production rulings:

- VFX01: use plain Canvas2D and a single HTML artifact so the feedback study works offline without dependencies. Production WebGPU/WebGL requirements remain untouched.
- VFX02: use a fixed test stage with five fixtures. Traversal exists only to read feedback in context; no encounter or anatomy framework is added.
- VFX03: all style previews consume the same event, age and detail scalar. Their core outcome is shared. No artificial slowing of gameplay, camera kick or full-screen flashes.
- VFX04: reduced motion holds static cue silhouettes and labels for at least 1.4s. Semantic state overlays always override obsolete transient warning/readiness labels in the course.
- VFX05: practice guard state is explicit; route resets it to Open. Contact is sampled on press and resolved after the attack window. Bonk has its own 0.4s repeat limiter.
- VFX06: warning leads to an active interval; any overlap during that active interval fails the danger station. Safe completion occurs only after it ends. A failed trigger must be rearmed by leaving the circle.
- VFX07: results and event history are memory-only. No game save schema or user data is read.

Continuity: no lore introduced, no existing lore changed. Lab seal is a test result marker, not a production collectible or reward promise.

## Pat's relay follow-up, 2026-12-01

Authority: direct request to lengthen the comparison course, add distinct art and timings for successful late dodge, near miss and simultaneous events, stress reduced-motion readability, preserve existing modes, and checkpoint source/build before editing. The prior production design remains reference only.

- VFX08: retain Classic 5 and base practice unchanged in purpose, and add a ten-step relay across two fixed-camera bays. An explicit E transfer at the first seal leads to the annex. Direct annex practice is available. Neither bay adds an encounter or anatomy system.
- VFX09: late dodge records a real circle-boundary crossing within the final 0.30s of a 1.50s warning, followed by 0.45s clear. Near miss measures closest positive clearance during a 0.30s active pulse after a 1.00s warning; its outer band is 20 units. All coordinates refer to the marker center, matching the drawn circles. Swept segment checks cover active overlap between ticks.
- VFX10: mixer warning is 1.40s and active period 0.80s. A Poke must resolve inside the active period from outside its radius. Contact timing is checked within the update step, so a press with only 0.275s left cannot complete a 0.28s Poke in time. Success is withheld until the pulse ends without a catch; clearance, hit and sync reward then share one timestamp and batch ID.
- VFX11: simultaneous batches remain intact in history, transcript, scrub and replay. A three-row composition places clearance above Poke above reward. Separate lifetime indicators communicate their different individual timings. Full composition lasts 2.80s; reduced composition retains all labels and stationary icons for 3.20s. Late/near preview durations are 1.15s/0.75s full and 2.10s/1.70s reduced.
- VFX12: session results distinguish classic from extended routes and include successful late-dodge lead and near-miss clearance. These are local practice records only. Existing no-storage and no-audio boundaries remain.

The new relay seal, fixtures and bay are prototype terminology. No production canon, collectible totals, runtime source or save schema is changed.
