# Bon3D/R Ghost Lab

Open **build/Ghost-Lab.html** locally. It is a self-contained playable artifact with embedded code, geometry, fonts from the device, and synthesized optional sound. No server, account, installation, network dependency or campaign save is required. `index.html` is the build template, not the packaged entry point.

Ghost Lab 0.2.0 includes two selectable courses. Marrow Circuit keeps the original eight rings and 136 m gate-to-gate layout. The Long Way Home extends to nineteen rings across a 96 m square island: 394 m gate-to-gate, about 2.9 times the original, with two low tunnels, three hop bars and long outer straights. These are isolated lab routes, not production geography.

Choose a circuit before starting. After a three-second countdown, enter the gold rings in order. The timer measures active simulation time at 60 ticks per second. Personal bests, last attempts and six-entry recent histories are separate for each course. The cyan ghost has no collision and cannot change your run. Changing routes during a countdown, run or pause is disabled.

The course has a torso-height tunnel and a jump bar. Hold rev while nearly stopped, aim with movement, then release. You can go around obstacles, jump over the bar, switch to legs for a higher jump, or use an extra jump and glide. Only ordered rings count. Falling off or reaching three minutes ends an incomplete attempt without awarding a score.

| Action | Keyboard | Standard Xbox-style pad | Touch |
| --- | --- | --- | --- |
| Move | WASD / arrows | Left stick | MOVE disc |
| Jump / extra jump | Space | A | JUMP |
| Glide while falling in legs | Hold Space | Hold A | Hold JUMP |
| Rev / brake | Shift | RT | REV / BRAKE |
| Form | C | LB | FORM |
| Start with selected rival / resume | Enter | B | Start / Repeat / Resume |
| Retry immediately with prior ghost | T | X | Retry with prior ghost |
| Pause / resume | P / Escape | Menu | Pause / Resume |
| Reset | R | View | Reset |
| Camera | V | R3 | Camera selector |
| Ghost selection before attempt | G | Y | Race against selector |
| Replay frame back / forward | [ / ] | D-pad left / right | Frame buttons or slider |

Both cameras keep world north toward the top of the screen. All controls remain available through visible buttons. Keyboard, touch and standard-pad wiring have synthetic evidence; actual devices have not been exercised in this delivery.

Choose Personal best, Last attempt or Ghost off before a run. Reset preserves a nonempty partial attempt, returns to ready and automatically selects it as the next ghost. Retry immediately starts a new countdown against the attempt you just made, including one interrupted by pause/reset. From a replay, Retry races the attempt being watched. The chosen reference stays fixed throughout the run. Partial attempts never earn a PB. A partial ghost disappears after its last recorded tick, and the status explicitly says where it ended.

Watch opens a replay desk with pause, single-frame stepping, scrubbing and 0.5x/1x/2x speed. At each reached ring the HUD reports an exact cumulative difference in words, such as `0.20s behind`, and the last sector's change, such as `0.20s slower`. The table shows sector time, sector change, cumulative lap split and signed lap delta. Minus means ahead; plus means behind. Comparisons exist only at common recorded rings. Rings a partial ghost never reached display no reference instead of inventing a delta. A recorded local attempt keeps its race comparison when watched later.

Records live only in the current tab. Export writes an input tape through the browser's download mechanism. Import reads a file you choose, validates it and runs the inputs again to reconstruct its trajectory, splits and score, then selects the matching course. A forged stored score is ignored. A compatible completed import may become that course's session PB. Export contains inputs, not the previous race's comparison metadata. Partial tapes can be watched and selected as the last ghost but never earn a PB. Tape schema 1 accepts `marrow-circuit-1` and `long-way-home-2` at 60 Hz. The intermediate `long-way-home-1` draft is deliberately incompatible after its return gate moved. This is not a production save format.

For immediate replay examples, import `qa/reference-attempt.json` for the original course (1,317 ticks, display 21.95 seconds), or `qa/long-reference-attempt.json` for the alternate (3,526 ticks, display 58.76 seconds). These are scripted movement verification records, never loaded automatically and not human records. They become benchmarks only if you choose to import them. Files prefixed `expansion-initial-` are historical evidence from the rejected draft layout, not current sample tapes.

Pause excludes time and movement. Losing focus, hiding the page, disconnecting a gamepad or a frame interruption longer than 0.5 seconds pauses the live trial. Ordinary slow frames preserve all simulation ticks rather than discarding them. This is an offline practice score, with no competitive leaderboard or wall-clock claim.

Local development commands from the repository root:

```powershell
node prototypes/ghost-lab/build.mjs
node prototypes/ghost-lab/typecheck.mjs
node prototypes/ghost-lab/verify.mjs
node prototypes/ghost-lab/verify-ui.mjs
node prototypes/ghost-lab/verify-expansion.mjs
node prototypes/ghost-lab/check-artifact.mjs
```

These scripts use an existing local toolchain only. Resolution checks `GHOST_LAB_MODULES`, this checkout's `node_modules`, then the sibling expanded-world checkout's existing `node_modules`. Sibling dependencies are read only. No installation or writes to that checkout occur. Set `GHOST_LAB_MODULES` to another existing dependency directory if relocating this source. The packed HTML needs none of those folders.

Source boundaries: `core.ts` imports the existing production Player, colliders, math and terrain as read-only build inputs. All lab UI, route, state, replay, tooling, tests, evidence and artifacts are confined here. Three.js 0.187.0 is bundled under its MIT license, included inside the HTML. Bon3D/R source retains the repository's existing ownership and license status. No new franchise lore is established.

`routes.ts` owns the two course definitions. The view rebuilds only course geometry when switching and releases that geometry/material/texture set. The original route and old schema-1 tape remain compatible. `checkpoint.ps1 -Name <unique-name>` saves a local source/build/evidence archive and refuses to overwrite an existing checkpoint. The named pre-expansion archive preserves the working 0.1.0 delivery.

See HANDOFF.md for the active continuation checkpoint, DECISIONS.md for reversible lab choices and QA_REPORT.md for observed evidence and limits. This artifact is created and integrated locally; browser rendering, sound, real-time feel and owner acceptance remain unobserved. No deployment occurred.
