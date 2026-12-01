# Feedback Relay synthetic verification

The lab integration owner runs `node prototypes/vfx-lab/build.mjs` followed by `node prototypes/vfx-lab/verify.mjs`. The verifier reads the packed HTML and writes `evidence/verification.json` and `evidence/verification.log` under the lab directory. Its exit code is nonzero if any group fails.

The five prior check groups still cover offline packaging, Poke and lever eligibility, the classic route in all presentations, Canvas 2D effect commands, and the packed app's existing inputs and cue controls. Four additional groups cover the relay.

1. Walk the ten-step route through the first seal, transfer, three timing fixtures and relay seal using movement ticks and ordinary actions. Draw every presentation across the run, compare outcomes, and check that the final seal awards once and the relay restarts cleanly.
2. Cross the late-dodge ring 0.35s and 0.25s before the pulse. Probe the near-miss band from 93, 67 and 73 units away, and move across a shallow chord whose endpoints are clear. Exercise mixer retries without a Poke and when Poke has 0.275s to complete its 0.28s window.
3. Complete the mixer and check one shared cue timestamp and batch ID. Inspect the three labels in reserved lanes in each preview and on the live Canvas 2D draw path. Compare full- and reduced-motion timing and record geometry at different ages and intensities. The text bounds use synthetic font metrics.
4. Boot the packed app with reduced motion and exercise route selection, annex focus, touch arming, cancellation and lost pointer capture, the live timing readout, and a mixer hit using keyboard and touch controls. Verify the complete batch in live previews, the transcript, history, scrub and replay while paused.

This evidence covers simulated input dispatch, state and recorded drawing commands. Browser layout and pixels, physical input hardware, audio, play feel and owner acceptance require separate observation.
