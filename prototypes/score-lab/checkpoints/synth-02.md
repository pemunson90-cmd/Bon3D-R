# Synth milestone 2

- Added `render.mjs`, consuming `buildCueScore` from the standalone transport module and writing `evidence/atlas-tour.wav` plus `evidence/atlas-tour-audio.json` inside this prototype only.
- Render evidence includes exact duration, event count, peak, RMS, clipping count and SHA256. Generation remains pending until root integrates the cue module and invokes the CLI.
- Live audition and offline export share the exact `voiceSamples` generator. Different hardware sample rates can change quantization. Export is mono 22050 Hz, 16-bit PCM by default; live output uses the browser audio context rate.
- Percussion is deterministic. All sources have finite buffers; ended sources disconnect; Stop releases current and future scheduled voices. The live voice ceiling is 256.
- No browser permission bypass, audio listening claim, game runtime change or production gain-staging change.
- Next executable action for integration owner: run `node prototypes/score-lab/render.mjs` after composition and transport are present, then the bounded synthetic integration verification.
