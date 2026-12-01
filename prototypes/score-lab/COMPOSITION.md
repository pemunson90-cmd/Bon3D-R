# Atlas scorebook

These eleven melodies were composed for this prototype on 2026-12-01. They are original score proposals, not replacements for the game's existing synth music. No audio files, external melodies, samples or runtime audio code were imported. The source definitions are reusable independent of the workstation.

The working goal is recognition through transformation: a place keeps the shape and rhythm of its tune while traversal changes note lengths, bass movement, register and counterpoint. An encounter has a readable entrance and a musical way out. This prototype does not change gain staging or production audio.

## Melodic identities

| Location | Working motif title | Identifying gesture | Harmonic color |
| --- | --- | --- | --- |
| Dead End | A Loose Joint | A fourth, a step down, then a low pickup home | G Dorian |
| Necropolis | Night Bus, No Fare | Two offbeat rising and falling pairs | D Dorian |
| Mourning Wood | Roots Remember Rain | A step, an upward sixth and a leaf-like descent | E Dorian |
| Scareground | One More Unsafe Turn | A bright raised fourth that misses the obvious landing | C Lydian |
| Dead Sea Resort | Sun on Layaway | A long sixth, syncopated turn and late tonic | F Mixolydian |
| Bone Chilling Heights | Footprints Above the Clouds | An octave summit followed by a measured descent | D Lydian |
| De Nile | Permit to Disturb | Close turns punctuated by a raised leading note | E harmonic minor |
| The Industrial Reanimation | Some Assembly Remembers | Two short root strikes followed by a fifth | C natural minor |
| Bone Appetit | Service with a Grimace | A bouncing fifth-to-third question and quick falling reply | F Mixolydian |
| The Great Beyond | Return Address: Elsewhere | Wide fourths with room between the notes | C Lydian |
| Lilith relationship candidate | You Still Know the Steps | A rising third, a low tonic turn and delayed answer | Adapts to the host region |

The titles are score-lab labels. They do not canonize quests, encounters, predecessor events or geography. The relationship candidate draws only on the established reunion premise and Lilith's relationship with the hero. It adds no intimate history.

## Arrangement grammar

All sketches share four beats per bar, with a four-bar melodic statement. The tempo is external so the workstation can make a bar-quantized change without tearing time. Melodies have a call and an independently authored reply. Harmony follows each region's four-bar progression; melody remains modal rather than mechanically transposing to every chord.

| Requested state | Compositional change | What remains recognizable |
| --- | --- | --- |
| Rest / explore | Full melody, small reply, long chords and two bass steps | The uncompressed four-bar phrase |
| Torso roll | Eighth-note bass, short arpeggio and rhythmic reply | The original lead contour and rhythm |
| Wing glide | The opening half-phrase doubles its length, open fifths, no drums | The hook's intervals, with more air |
| Franken Line | Even motor pulse, cycling arpeggio, higher reply | The lead remains a location marker |
| Something stirs | First three notes fragment into a question over a dominant pedal | The opening cell |
| Short encounter | The first two bars compress into one and repeat, short note lengths and dominant pedal | The same opening shape under pressure |
| Catch your breath | First-cell acknowledgement followed by a three-note descent; pulse withdrawn | Opening recognition followed by closure |
| Old friend | Full regional phrase plus Lilith candidate bell countertheme, settled harmony | Regional identity and relationship theme together |

In Necropolis encounter, the relationship melody is an impatient, short plucked counterline. In reunion its same pitches and onsets receive longer bell durations. This is an explicit sparring-to-recognition composition comparison. It does not assert that a new Necropolis fight exists in the game.

The relationship countertheme's shared Necropolis onsets were written to emphasize thirds, fifths and sixths against the regional line. A source coherence pass removed coincident neighboring semitones from this duet. Both four-bar lines land on tonic in the final bar. Recovery precedes this with a subdominant-to-tonic pair and a 3-2-1 descent. These are score-level observations, not a claim that the result has been heard or owner-approved.

Density reduces accompaniment while keeping lead and bass. It does not randomize or erase the melodic identity. Transposition moves pitched notes together by up to an octave. All choices and events are deterministic; no probability or machine-generated song service is involved.

Transition events are short four-note bridges at a state boundary. A location change acknowledges the previous tonic before entering the new region. Rest, recovery and reunion transitions descend to the new tonic. An alert or encounter transition ends on suspended tension. The bridge is separate from the reusable motif and is identified as the `transition` layer.

Melody isolation means the current state's lead only. Rest gives the complete original four-bar tune; alert gives its three-note question, encounter its compressed hook, recovery its resolving response and glide its stretched opening. The Answer part is necessary for the Lilith countertheme. The original motif reference remains useful for comparing these transformations but is not a transcription of every sounding arrangement.

## Deterministic route

The cue is 56 bars: 134.4 seconds at 100 BPM, plus any renderer release tail. It visits Dead End and all nine approved atlas destinations. It begins by comparing the same Dead End tune at rest and rolling, then alternates rail, glide and stillness before a four-bar industrial encounter and two-bar recovery. The last ten bars revisit Necropolis for a four-bar relationship-theme encounter, two-bar recovery and four-bar reunion. Repeating the sequence repeats identical note events.

Each cue entry carries a human-readable `reason`. Manual region/state choices use the same arrangement functions as the cue. `cueAtBar(bar, false)` returns `null` at completion, allowing the transport to stop. `cueAtBar(bar)` loops only when requested by its default contract. The caller owns cue restart and bar quantization.

## Reuse contract

- `motifs.mjs` exports `MOTIFS`, `REGIONS`, `STATES`, `getRegion`, `getState` and `degreeToMidi`.
- Motif note fields are `beat`, `duration`, `degree` and `velocity`. Degrees are zero-based scale indices and can be negative or cross octaves. Beats span one 16-beat phrase. A negative degree correctly uses the preceding octave.
- `arrangeBar({regionId,stateId,bar,transpose,density})` returns deterministic musical events for one bar. The event `beat` is local to the bar. `duration` is in beats; voices and layers are explicit. `motifId` identifies melody provenance when applicable.
- `transitionEvents({fromRegionId,toRegionId,fromStateId,toStateId,transpose})` returns an independent boundary figure. Identical source and target produce no transition.
- `CUE_SEQUENCE`, `CUE_TOTAL_BARS` and `cueAtBar` carry the authored score route. Cue entries have no dependency on game saves or runtime state.

Unknown region or state IDs fall back to Dead End or Rest. Nonfinite transpose/density inputs are bounded to defaults. Bar numbers are floored and wrap within the phrase; a nonfinite bar uses the first bar. The transport owns its absolute timeline validation. Synth instrument names are restricted to `reed`, `bell`, `pluck`, `pad`, `bass`, `kick` and `tick`.

## Authority and limits

Read sources: repository `AGENTS.md`, the current checkpoint in `docs/HANDOFF.md`, the amendment at the front of `docs/Bon3D-R_PDD_v0.4.md`, the existing `src/audio/audio.ts`, audio statements in `DESIGN_BASELINE.md`, and `docs/CONTINUITY.md`. The PDD atlas determines the destination inventory and the relationship premise guides the optional duet. Existing melodies were inspected for context and not reused.

Composition source is written and available to the prototype. Root integration, synthetic verification and build status belong in the workstation checkpoint. No listening, browser execution, accessibility-device testing, Fold7 use, owner acceptance or game-runtime integration is claimed here. Musical balance, perceived memorability and transition feel require listening when permitted.
