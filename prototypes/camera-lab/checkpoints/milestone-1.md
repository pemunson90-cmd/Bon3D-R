# Milestone 1: working offline artifact

- Created and integrated `Camera-Lab.html`, 58,704 bytes. SHA256: `0a46bc71d3563999f57defbabdbf714c00f5123b9d0f48b90b52b57a407c71c4`.
- Recovery snapshot: `milestone-1-source-and-playable.zip`, with the exact source and artifact at this milestone. No production files imported or altered.
- Usable implementation: shared 3D course and player, simultaneous A/B views, keyboard/mouse/touch/gamepad input adapters, optional landmark lock, smooth recenter, comfort sliders and presets, station selection, course checkpoints and map.
- Local build: dependency-free packaging and JavaScript parse passed.
- Synthetic evidence: eight scoped questions passed. Ordinary input completed nine gates with four jumps, zero falls, no camera-solid overlaps and no recovery safety resets on that trace. Tight spaces still brought both cameras within 0.6 m; recovery is not universally wider.
- Not observed: browser execution, GPU compilation, rendering, touchscreen/controller hardware, feel or comfort. No browser permission request or bypass.
- Next: add in-memory fixed-step input replay, comparison reports, protect one-frame button edges and verify bundled startup with local synthetic API doubles.
