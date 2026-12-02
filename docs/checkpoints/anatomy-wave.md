# Campaign movement checkpoint

Private branch `codex/dot-anatomy-wave-20261202`, base `d5cc519`.

1. Port the one-slot, six-tick recovery press from the movement bench at `323541d`. Use the campaign's actual attack start, aim and hit path. Cancel pending input across interruptions.
2. Carry forward roll speed into standing and glide. Compare a rolling and a standing launch through Last Flight, preserving its existing reward and timing. Use the pub service hatch to measure blocked assembly.
3. Pack a separate local playable, run focused input and boss checks, and record the browser entry, movement traces and outstanding hardware checks here.

## Play the candidate

Open [Bon3D-R-Anatomy.html](../../build/Bon3D-R-Anatomy.html) from disk. Candidate commit `5732e74`, 1,223,933 bytes, SHA-256 `a0c6838da41570b6e83a973819d74227e0308f478b209e186cbfacabaddeb694`. The original Preview 4 and Plot Twist files still match their recorded hashes. The candidate uses the existing campaign save format. The browser checks used an isolated profile.

After earning the Bone Wing, start Last Flight on Bone Dial Crest in Last Orders Green. The standing route has a higher jump. For the quicker line, roll toward the west lip, jump and flap through the first ring, then press Form while moving forward. Keep Jump held on descent for the glide ring. Release above the perch. The finish displays the time and opens the usual return draft on the first clear. Replays restore ribs and keep the single favor.

Keyboard uses C for Form, Space for Jump and F for Poke. Xbox uses LB, A and X. Touch uses FORM, JUMP and POKE. The pub service hatch is a second place to try the transition. An early stand press there gives the existing denial. Press Form again once clear. Rev/brake and directional slowing retain their usual controls.

## What informed the changes

- The project movement bench at `323541d` supplied the 60 Hz Poke boundary cases and the matched brake-first and moving-tuck traces. A single pending attack edge now reaches the original thrust, which evaluates facing, legal targets and obstruction on the start tick. The HUD acknowledges a queued press. The new roll handoff uses already earned speed while steering forward. Stationary Rev remains available.
- The prior anatomy lab's hatch detour and the encounter lab's two legal approaches at `5479f0a` suggested two approaches to the same goal with the same reward. The earlier footage review at `8bd0b0e` recorded a visible upcoming ramp after the Sonic loop at 7:50 and a destination marker approached along an Odyssey street at 16:40. Last Flight uses its visible second ring and landing perch to show where both choices converge. The footage was sampled by the earlier reviewer. [Sonic Adventure, 7:50](https://www.youtube.com/watch?v=-zLOfEjA0EA&t=470s) · [Super Mario Odyssey, 16:40](https://www.youtube.com/watch?v=t92phCwLJVw&t=1000s)
- Maddy Thorson's description of buffering a jump until the landing frame informed the admission rule. A late Poke starts on the first legal recovery tick. An early press cannot advance cooldown, acquire a target ahead of time, or add another strike to the queue. [Celeste & Forgiveness, jump buffering](https://www.maddymakesgames.com/articles/celeste_and_forgiveness/index.html)
- Celeste's dash coroutine tests the direction and magnitude of existing horizontal speed before inheriting it. The campaign motor now checks the forward component of a rolling entry. Standing and gliding shed excess speed gradually. Braking, letting up or turning sharply ends the carry. Contact can remove velocity at any time. The pose blends from the orientation actually on screen, including when the player switches back partway through. [Player.cs, dash coroutine](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs#L3293-L3296)
- The implementation is original project code, based on the internal experiments. The external code is MIT-licensed for inspection and reuse. The commercial game's art and audio are outside that license. No third-party code or assets were imported. The existing three.js dependency and its license remain in the bundle. [Celeste repository license note](https://github.com/NoelFB/Celeste#source-code)

## Play evidence

Headless Chrome on MetaWeave opened the file offline with WebGPU. New Game reached the opening cutscene. Continue loaded synthetic post-Wing checkpoints through the title. Movement used the game's fixed-step external input driver. The second flight used the first flight's saved completion flag and displayed Replay. The Poke presses went through the browser's keyboard listener. [Trace](../qa/anatomy-wave.jsonl) · [Rendered glide](../qa/screens/anatomy-last-flight.jpg) · [Reproduction driver](../../scripts/check-anatomy.mjs)

| Measurement | Standing start | Rolling start |
| --- | ---: | ---: |
| Horizontal speed at lip | 5.00 m/s | 6.50 m/s |
| Feet height at glide entry | 6.69 m | 6.07 m |
| Horizontal speed before / after airborne assembly | Already standing | 6.50 / 6.50 m/s |
| Speed on first glide tick | 5.167 m/s | 6.433 m/s |
| First glide after assembly | Already standing | 9 ticks (150 ms), on descent |
| Finish shown on landing | 2.88 s | 2.58 s |

These were two driven passes. The 0.30 s difference applies to these approaches. Both landed with four ribs. In the rendered glide, the extended Wing, next ring and landing platform were visible together. The zone banner was still visible after loading the nearby checkpoint.

The pub hatch underside is 1.15 m above the floor. A stand request inside kept 6.50 m/s and stayed folded through the exit. A fresh press 16 ticks later stood at 6.433 m/s after the first ground-control tick. A separate 4 cm thick shelf exposed a missed obstruction between the initial and final head positions. The failing regression passed after checking overlapping head positions along the extension.

Keyboard Pokes at ticks 0, 25, 28 and 31 started at 0 and 31. The final HTML displayed POKE QUEUED and the touch button's accessible queued label. The boundary test rejected tick 24. In the combat fixture a target introduced on tick 25 took one hit at tick 31. A thin shutter closed on tick 28 prevented the hit. Knockback and teleport cleared pending input. The nominal cooldown remains 0.50 s and the active window remains 0.28 s.

TypeScript passed and Vite packed 55 modules. The 15-part campaign input route passed at the first integrated movement build, including all three bosses and save/reload. Subsequent changes were checked against the thin shelf, buffered strike/occlusion cases and final standalone. No browser exceptions were observed. Real Fold7, physical controller, listening, latency and subjective feel await play.

## Delivery

`f267080` is the starting checkpoint, `6c5cabe` the Poke integration, `d268506` the first playable route, and `5732e74` the final playable. The only configured origin is the public GitHub repository `pemunson90-cmd/Bon3D-R`. The private candidate is local pending an authorized private remote.

Next playcheck: on Fold7, take the same Last Flight launch upright, then roll the first ring and reassemble with the movement finger still held. Compare the wings opening and the perch landing. Repeat with LB/A on the physical controller and use X just before the Poke meter refills.
