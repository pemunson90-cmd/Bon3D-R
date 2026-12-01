# Quest Lab

Open [the offline playable](output/Quest-Lab.html) in a local browser. No server, network, dependencies or installation is required. This is an independent quest-and-favor interaction fixture, not a campaign map or production game build.

Choose a Travel stop, then Act here. Track a favor or skip it; world actions count regardless. A white token marks you, a mint token marks the caretaker, and colored links show usable shortcuts. Keyboard uses Tab and Enter/Space. The optional gamepad adapter uses D-pad focus and A activation. Sound is optional and starts with a click.

Three route cards demonstrate an ordered run, completing work before accepting its request, and skipping a favor before returning. Preview, step, scrub or play a route. The geometry, character location, journal, feedback and action history all show the state at that replay position. Return to my run leaves live progress intact. Take control here branches from the viewed prefix; Undo restores the previous run in this session.

Local save slots are namespaced to this lab. Export/import JSON works independently of browser storage and includes the deterministic action tape. Campaign saves are neither read nor written. File-origin storage varies by browser, so keep a JSON export for durable continuation. No save backend is proposed.

Build with installed Node:

```powershell
node prototypes/quest-lab/build.mjs
```

The owner's focused local evidence authorization was used for these two commands, each scoped to this candidate:

```powershell
node prototypes/quest-lab/evidence.mjs
node prototypes/quest-lab/ui-evidence.mjs
```

The second command uses a fake DOM in Node, not a browser. Evidence is saved under `evidence/`, including importable JSON for all three paths. See [QA.md](QA.md) for results and [DECISIONS.md](DECISIONS.md) for the source conventions reused. `checkpoints/` retains milestone source copies; [DOT_HANDOFF.md](DOT_HANDOFF.md) has exact candidate staging instructions.

See [HANDOFF.md](HANDOFF.md) for current evidence and continuation. Browser rendering and actual-device acceptance remain pending.
