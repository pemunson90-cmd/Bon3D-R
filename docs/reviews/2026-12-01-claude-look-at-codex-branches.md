# Claude's look at the Codex branches, 2026-12-01

Read-only check made in the Claude session at Pat's request, after `git fetch`. Nothing on the Codex
branches was changed. Written for whoever integrates next.

## State when checked

- `main` was still `d8f894b`; `gh-pages` ended at "Publish build from d8f894b". The live site was the
  vertical slice.
- 29 `codex/bon3d-*-20261201` branches plus `design/expanded-world-20261201`, all based on `d8f894b`,
  none merged.
- The one game integration line is `codex/bon3d-expanded-world-20261201` ("Preview 3", commits
  `968b2d8` and `64a5dd0`). The other 28 add one lab or candidate each on top of the shared commit
  `07f9a86` "Preserve Bon3D/R world candidate".

## Preview 3 build, checked in a browser

- `build/Bon3D-R.html` from that branch: SHA-256
  `4bd2432ef74d5b4438daafde3133379b4a9bac3dc6f13435b11f38e6f2edbb11`, 1,213,076 bytes. This matches
  the hash in its `docs/HANDOFF.md`.
- Served on `http://127.0.0.1` in the Claude desktop app's browser (Windows, NVIDIA Turing): it booted
  on WebGPU ("v0.2B preview 3 | 2026-12-01 · WebGPU", `"three":"187"`), the console showed no errors,
  and New Game reached play in The Big Finish.
- The level lists checkpoints `cp_pub`, `cp_attic`, `cp_commons` and `cp_commons_crest` besides the
  original ones, and still 40 fragments.
- Not done: playing it, running its tests, replays, the WebGL2 fallback.
- It uses three.js 0.187.0 from npm (`package.json`, `package-lock.json`); every three import in `src/`
  is `'three/webgpu'` (13 of them).

## Things to fix before merging

1. `docs/HANDOFF.md` on the Preview 3 branch says Preview 3 is "uncommitted"; it was committed and pushed
   (`968b2d8`, `64a5dd0`).
2. The full test suite was not re-run on Preview 3; its handoff says "45 affected rail/input/menu/audio
   checks and one eight-step completionist campaign path passed" and "no repeat full suite". Rendered
   views and replays on both renderers were also left unverified there ("Browser origin approval is
   still denied").
3. Size: `codex/bon3d-encounter-lab-20261201` adds about 1.39 million lines, mostly three JSON traces
   each committed three times (`gauntlet-trace-first.json` is 223,520 lines per copy, under
   `prototypes/encounter-lab/evidence/` and two `checkpoints/` folders). `atlas69` and `anatomy` each
   vendor their own three.js r187 (`prototypes/*/vendor/three.core.js`, 61,162 lines). Fine on side
   branches; do not merge them into `main` as they are.

## Also saved here

`2026-12-01-gpt-review-of-64de332.md` is GPT's independent review of commit `64de332`, copied unchanged
from the file Pat shared. Its six findings and their fixes are in `QA_REPORT.md` (bug sweep, "Found by an
outside review") on `main`.
