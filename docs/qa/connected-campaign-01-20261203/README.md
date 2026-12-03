# Campaign01 native New Game observation | 3 December 2026

Candidate: `b2a86c82fa7f2a6376cae5dd5d937c9f8d88abb7`, immutable
`build/Bon3D-R-Connected-Campaign-01-20261202.html`, 1,441,732 bytes,
SHA256 `587da2dca8d30d44e62b55fa4408041a61915dcaeae2e94b1e38b539636978a7`.
This evidence does not belong to the newer Campaign02 package.

## Supported method and isolated state

Reused the documented native Chrome preview and the existing byte-identical
`docs/qa/connected-campaign-01-20261202/preview/game.html` copy. The previous
tab could not attach. A fresh tab in the same selected Chrome browser restored
control without changing an extension, account, permission or security setting.
The old port5186 profile contains the explicitly labeled late fixture. New Game
there warned that it would replace that save, so M selected Never mind.

For the normal New Game run, serve the same files on an empty private origin:

```powershell
python -m http.server 5187 --bind 127.0.0.1 --directory docs/qa/connected-campaign-01-20261202/preview
```

Open `http://127.0.0.1:5187/index.html` in the documented native Chrome surface.
Select **Open exact Campaign01**, without pressing the fixture button. The title
offered New Game and no Continue, establishing an empty candidate profile at this
origin. Select New Game. The production `connected-campaign-01-20261202.` profile
and all save code are unchanged. The old origin, package and saves are preserved.
On a repeat visit use Continue to preserve this new test save. Do not clear
storage or replace it to repeat a first-run claim.

## Actual observation, approximately 10:02-10:07 AM ET

- WebGPU and the correct Campaign01 build label appeared on the normal title.
- New Game rendered the lost-battle opening. Normal gameplay then showed the
  torso at The Big Finish, health4/4, fragments0/70 and Funny Bones0/12.
- Native W, D and A inputs moved the torso and camera around the first rubble
  approach. P opened the real pause menu with the current first-bone objective;
  Resume returned to gameplay. Options identified the NVIDIA Turing adapter.
- The only optional setting changed was Show frame rate in this isolated profile.
  Visible samples were roughly18-24fps; this is neither a benchmark nor accepted
  performance. No rendering scale, gameplay rule, save, health or position edit.
- Two Escape attempts produced no visible pause; P did. This is an unresolved
  native-input observation, not a diagnosed game defect or a passed Escape check.
- The later **single gameplay Space command** requested a220ms press. The tool
  timed out before returning state or the intended screenshot; a same-tab
  reconnect could not attach. Whether that command was delivered or produced a
  jump is **unverified**. Do not call this NOT RUN or a product failure. Earlier
  Space attempts were opening-cutscene skip inputs, not this gameplay check.
- No normal death/respawn was reached: that check is **NOT RUN**. No first bone,
  friend encounter, regional connection or ending was played in this native run.
  The existing full New Game-to-epilogue simulation receipt remains separate.

Saved, unedited native screenshots:

| File | What it establishes |
|---|---|
| `01-new-game-opening.jpg` | Actual rendered opening scene after normal New Game. |
| `02-normal-new-game.jpg` | Torso starting state, HUD and first movement instruction. |
| `03-keyboard-roll.jpg` | Changed torso/camera position following native W input. |

No fourth jump capture is available. No invented screenshot or scripted
state is substituted. Physical Fold7/controller, listening, sustained performance,
native full progression, duration and Pat acceptance remain unverified.

## Next action and stop

Control became unavailable again during the jump attempt. This was promptly
reported for Lilith; M continued independent CK5 assembly/documentation. No denied
Scareground artifact or source was opened, copied, derived or rerouted. No browser
policy or access control was bypassed. Resume normal Continue on this exact origin
when supported control is available, reach an ordinary fall/enemy death through
play and observe one jump press across respawn. Keep its result separate from
the title, movement and simulation receipts. Campaign02 needs its own native
regional proof; do not reuse these older screenshots as that acceptance.

At10:11 AM ET, both private preview server processes were stopped and returned
exit. Tab closure was not verified after control detached. Saved profiles and
files remain; no background play, polling or worker activity is promised.
