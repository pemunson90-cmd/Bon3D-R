# Quest Lab

Open [the offline playable](output/Quest-Lab.html) in a local browser. No server, network, dependencies or installation is required. This is an independent quest-and-favor interaction fixture, not a campaign map or production game build.

Choose a Travel stop, then Act here. Track a favor or skip it; world actions count regardless. A white token marks you, a mint token marks the caretaker, an amber token marks the runner, and colored links show unlocked travel. Keyboard uses Tab and Enter/Space. The optional gamepad adapter uses D-pad focus and A activation. Sound is optional and starts with a click.

Six route cards demonstrate ordered, skipped and world-first play. The original three favors remain; the expansion adds two intersecting favors and a third that joins their outcomes:

| Choice | Immediate consequence | Recovery work | Shared result |
|---|---|---|---|
| Regulator in pump | Passage drains; stairs and culvert open | Recover hand tools below, repair the bench by hand | Fabricate the axle and supply the runner; cargo hoist opens |
| Regulator in bench | Bench can fabricate an axle | Collect rope, rig at Signal platform, descend to the flooded spillway and clear it | Same crew favor through different work and persistent method |
| Both by hand | Regulator stays available | Rope/spillway first, then exposed tools and bench repair | All favors still completable before accepting any request |

Preview, step, scrub or play a route. The schematic, both NPC locations, journal, consequence panel and action history show the state at that replay position. Return to my run leaves live progress intact. Take control here branches from the viewed prefix; Undo restores the previous run in this session. Any three of six favors still grant the guest badge.

Local save slots are namespaced to this lab. Export/import JSON works independently of browser storage and includes the deterministic action tape. Campaign saves are neither read nor written. File-origin storage varies by browser, so keep a JSON export for durable continuation. No save backend is proposed.

Build with installed Node:

```powershell
node prototypes/quest-lab/build.mjs
```

The owner's focused local evidence authorization was used for these three commands, each scoped to this candidate:

```powershell
node prototypes/quest-lab/evidence.mjs
node prototypes/quest-lab/expansion-evidence.mjs
node prototypes/quest-lab/ui-evidence.mjs
```

The last command uses a fake DOM in Node, not a browser. Evidence is saved under `evidence/`, including importable JSON and action traces for all six cards, plus `manual-first.json`. Exact old v0.2 tapes remain in `fixtures/` and are supported on import. See [QA.md](QA.md) for results and [DECISIONS.md](DECISIONS.md) for the source conventions reused. `checkpoints/` retains additive milestone source copies; [DOT_HANDOFF.md](DOT_HANDOFF.md) has exact candidate staging instructions.

See [HANDOFF.md](HANDOFF.md) for current evidence and continuation. Browser rendering and actual-device acceptance remain pending.
