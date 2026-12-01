# Score Lab decisions

All decisions below apply only to this prototype. They do not supersede the game's design or audio decisions.

| ID | Decision | Reason and reversal |
| --- | --- | --- |
| SL01 | Standalone dependency-free HTML, source modules and local Node packaging | The owner requested a local offline artifact with no browser bypass or network dependency. Rebuild from the source; no runtime integration is implied. |
| SL02 | Dead End plus the nine destinations in PDD v0.4 section 16, and one Lilith relationship candidate | Covers the approved atlas and established reunion premise without adding narrative canon. Motif names and musical proposals remain editable. |
| SL03 | Four beats per bar, four-bar base statements, default 104 BPM | Gives every boundary a predictable place and makes transformation audible in an A/B comparison. Tempo remains 60-160 BPM. |
| SL04 | State changes alter rhythm, phrase length, harmony, bass, register and counterline | The requested work is composition and arrangement. The existing runtime synth, gain staging and effects remain untouched. |
| SL05 | Latest manual request wins at the next bar; selecting manually leaves the tour | Prevents a growing queue of stale movement states. Both selection and actual playing state have explicit text. |
| SL06 | 56-bar authored tour with two short encounter/recovery pairs and a final relationship reunion | Provides identical replayable composition material plus local musical closure. Cue order and counts are prototype choices. |
| SL07 | Explicit audio unlock, short-release stop, automatic hidden-tab stop, no auto-resume | Makes transport state predictable and prevents background or stuck notes. No permission or browser policy change is needed. |
| SL08 | Native accessible controls, optional single-key shortcuts, textual notes, motion preference | Allows touch, keyboard and silent inspection. Device and assistive-technology acceptance still require observation. No controller support is claimed. |
| SL09 | JSON source/score export, separate MIDI tracks, deterministic PCM audition export | Supports reuse outside this workstation. MIDI sound depends on the recipient; WAV uses the same procedural voice generator as live audition at a lower sample rate. |
| SL10 | Scoped documentation and checkpoints live inside score-lab | The owner's write boundary prohibits changing root handoff or design logs. This folder holds the current state, provenance, QA and exact staging list without creating a second source of game state. |
| SL11 | No Git publication over the network | The owner explicitly prohibited network use. If Git staging is denied, retain named paths and recoverable source artifacts; do not bypass metadata permissions. |
