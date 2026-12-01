# Feedback Foundry synthetic verification

The lab integration owner runs `node prototypes/vfx-lab/build.mjs` followed by `node prototypes/vfx-lab/verify.mjs` against the final packed artifact. The harness writes `evidence/verification.json` and `evidence/verification.log` under the lab directory and exits nonzero if a check group fails.

- Inspect the packed HTML for inline scripts, external references, network and storage APIs, runtime imports, and unresolved template markers.
- Check the immediate Poke thrust, outcome delivery at the end of the 0.28s active window, the 0.5s recovery gate, guarded and open contact, range and facing misses, and eligibility for the lever and seal. The fixture fixes Poke contact eligibility at press time.
- Walk the complete five-station challenge with simulation input in all three styles and both motion modes. Record warning, catch, re-entry, clear, one seal, and route reset. Compare outcomes across all presentations.
- Record Canvas 2D commands from the packed renderer. Check finite coordinates, balanced drawing state, distinct motion treatments and fixed reduced-motion preview stamps with labels visible at 1.39s. Miss uses shared geometry for readability.
- Boot the packed app in a synthetic DOM. Exercise keyboard and pointer controls, release and cancel paths, pause and blur, reduced motion, guard selection, sample scrub and replay, event history, and session route results.

The check uses Node built-ins and records simulation state and draw commands. Browser rendering, physical touch, layout, audio, play feel and owner acceptance remain outside its evidence. The harness author left execution to the integration owner.
