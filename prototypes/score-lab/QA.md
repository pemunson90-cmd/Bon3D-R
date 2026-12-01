# Score Lab verification and limits

Build identity: score-lab-0.3.0-20261201. Scope: standalone prototype only. Owner authorized a local build and bounded synthetic key-interaction checks. No hook or game test suite was run.

## Observed synthetic evidence

| Question | Evidence and result |
| --- | --- |
| Can the offline artifact be built without dependencies? | Local Node 24.14.1 built and parsed the packed script successfully. score-lab.html is 68,424 bytes, SHA256 `5c3977fc20711a5380caa62027919123783aa5037325aa674256b7ce9b5739b9`. No external resource or network call is present. See evidence/build.json. |
| Are motifs reusable and treatments valid? | All ten regional motifs are distinct in authored degree/rhythm data. Eleven total motifs and eight states exist. 960 sampled region/state/bar/transposition combinations produced finite, valid events. Every state changes writing beyond velocity. See verify.mjs and evidence/verification.json. |
| Is the tour deterministic? | The 56-bar/15-cue score contains 1,184 events. Repeated compilation is identical and matches the live transport transcript, including transition figures. Every region occurs. |
| Do requests and controls affect actual state? | The actual packed script was executed in a Node VM with a synthetic DOM and fake Web Audio clock. Start/stop, scene requests, latest-choice queuing, tempo, density, transposition, stem isolation, pads, reset, cue jumps, finish and opt-in repeat passed. |
| Are accessibility-oriented interactions wired? | Synthetic handlers confirm optional shortcuts, protection of native controls, Escape stop, hidden-tab rewind and reduced-motion wiring. Real layout, touch and assistive technology were not exercised. |
| Does explicit audio lifecycle behave? | Fake Web Audio verifies locked/denied resume, explicit unlock, selected layers and stopped-voice cleanup. Delayed older Play requests neither revive a stopped score nor silence a newer one. |
| Do exports carry actual score data? | MIDI decoding confirms seven tracks and matched note events. Packed JSON/MIDI/WAV export handlers honor settings and part selection. During WAV rendering, cue and pad handlers cannot restart playback. |
| Is the audio file real, deterministic and bounded? | The mono 22,050 Hz/16-bit WAV is 129.7154 seconds. Peak 0.23233, RMS 0.051929, zero clipped PCM samples. SHA256 `02e594d0cd38e656aa3a20b71845418b2ace4496aa301bb49bb76ec0633ffb59`. Short rendered excerpts repeated identically. See evidence/atlas-tour-audio.json. |

The twelve bounded verification question groups passed. This count describes the scope of synthetic evidence, not a quality rating. The full receipts are authoritative for exact checks and values.

Ready-made export artifacts were generated locally with export.mjs after those checks, using the verified compiler and MIDI encoder. Hashes are in evidence/exports.json. Source recovery ZIP SHA256: `D8398D0F45B8D1CC5D081A2F3E69D44B17D0BF23B94FA35DA36FA4C8D6B409FC`. Git staging was attempted once using STAGING_PATHS.txt and denied at index.lock; the exact receipt is evidence/git-staging.txt. No commit, push or deployment occurred.

## Scoped Coherence Pass

- Intent to composition: atlas places have distinct modal/interval/rhythmic identities. Short encounters fragment the current hook over a pedal; recovery moves through a settling cadence; the Necropolis reunion restores a full phrase with the same relationship counterline.
- State to sound: the shared pure transport emits the events played by the synth and exported by the compiler. Latest queued choices apply atomically. The currently playing status is separate from queued selection text.
- Input to feedback: touch-sized native controls, focus outlines and optional keyboard shortcuts invoke the same handlers. The canonical motif reference is explicitly labeled; it is not presented as exact notation of transformed state notes. State text describes the transformation.
- Audio lifecycle: sound requires explicit Play or pad input. Stop, hidden tabs and timing interruptions cancel queued sources. End-of-tour stop and opt-in looping have separate behavior. A stale asynchronous Play completion no longer affects the newer run.
- Reuse: the same original note definitions drive live arrangement, deterministic score JSON, MIDI and WAV. The waveform generator is shared between live playback and offline rendering; sample rate and listening volume can differ.
- World/camera/saves/controller: intentionally absent from this standalone workstation. It simulates scoring inputs, not traversal physics or a game encounter. No runtime wiring, save migration or controller acceptance is implied.

## Unobserved and remaining acceptance

No browser was opened or automated, and no alternative surface was used to bypass denied browser permission. No listening occurred. Browser AudioContext behavior, timing under real load, perceived motif recognition, transitions, balance, clipping at an actual output device, screen-reader announcements, rendered responsiveness, Fold7 touch and controller feel are unverified. Synthetic PCM bounds do not establish production mix quality.

The exported MIDI may sound different with a receiving player's instrument library. WAV rendering is synchronous after a short status-paint yield and can briefly occupy the UI. Live sample synthesis performance on mobile is unmeasured. No gamepad mapping is implemented. Owner acceptance remains pending. Nothing is deployed or installed into the current game.
