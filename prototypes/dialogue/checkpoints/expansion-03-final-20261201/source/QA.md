# Dialogue fieldbook evidence

## Current quest expansion, v0.4

The current delivery is the owner-requested quest expansion documented in
[QA-EXPANSION.md](QA-EXPANSION.md). Its standalone is 424,077 bytes, SHA256
`0bfe73e3994ebfb979e98c33cc938c77ca306160b3e05af8b9d16a1a0d20b5a9`.
The v0.3 report below is retained as historical evidence and is not the current artifact identity.

## Historical v0.3 evidence

Date: 2026-12-01. Candidate branch `codex/bon3d-dialogue-20261201`, base `07f9a86`.
Identity: `dialogue-fieldbook-0.3.0`. Original game build identity is unchanged.

## Current artifact

`fieldbook.html`, 160,004 bytes, SHA256
`845beb9af8205284383792530b2cc72c447ca84188bc482852b7e6e83d846820`.

The artifact embeds 28 residents, 56 branching exchanges, 298 text nodes, 337 choices and
115 barks. Spoken text, stage text, responses and barks together total approximately 12,536
whitespace-delimited words. Six optional scenes react to the two actual Legacy Jank effect IDs.
All nine atlas destinations have at least three residents. The additional Necropolis porter is
the early prototype's welcoming conversation, retained in the final bank.

| Delivery state | Evidence |
|---|---|
| Created | JSON bank, runner, UI, original procedural SVG art and documentation are on disk. |
| Integrated in prototype | All four content files embedded in one offline artifact by `build.mjs`. |
| Runtime integrated | No. Existing preview/runtime and other lanes are untouched. |
| Exercisable in simulation | Yes. All branch edges have actual runner witnesses; UI event paths ran in Node. |
| Browser-playable output prepared | Self-contained HTML with no external resources or server requirement. |
| Rendered / experienced | Unverified. No browser opened, screenshots produced or live player session observed. |
| Owner accepted | Pending. |
| Committed / pushed | Neither. `.git/index.lock` creation was denied; source and named staging handoff retained. |
| Deployed | No. |

## Bounded verification

- `node --check` accepted engine and UI syntax at the first artifact milestone. The final embedded
  scripts subsequently executed in the UI simulation, including the updated import callback.
- `node prototypes/dialogue/verify.mjs` passed schema/identity checks, all nine-region coverage,
  state-conditioned graph reachability, actual runner choice witnesses, save restoration,
  incomplete-favor rollback, editorial reread isolation, repeat-safe barks across reload,
  settings gates and atomic rejection of invalid notebooks and malformed transcript effects.
  This enumerated 22,912 eligible
  scene configurations, not 22,912 human playtests. See `evidence/verification.json` and the
  reproducible `evidence/branch-witnesses.json`.
- Deliberate reconsideration loops are supported. The first verifier incorrectly treated all
  loops as nontermination; the final finite-state graph audit instead checks that every reachable
  node/state has a path to an ending. No writing was removed to satisfy that mistaken assumption.
- `node prototypes/dialogue/simulate-ui.mjs` passed eight bounded interaction groups against the
  exact artifact hash above. It ran the embedded data, engine and UI in Node with explicit
  document, storage and download doubles. Atlas/resident selection, conditions, disabled choices,
  keyboard choice/abort, commit/rollback, search/staging/reread, export, reload, reset and import
  were exercised. This found and verified the stale preset-label fix after import.
- A targeted prose scan found no response using the screened head/hand/speech gestures. The
  authors reviewed physical choices against the headless, armless protagonist. This is editorial
  evidence, not a physics claim. All bank text is original candidate prose; no new em dashes.

No root application suite, package installation, paid service, Actions workflow, cloud renderer
or new background service was used. The owner authorized proportionate code/build/interaction
simulation. These checks answer this isolated candidate's delivery questions and are not hooks.

## Scoped Coherence Pass

| Layer | Candidate behavior and limit |
|---|---|
| Owner intent | Nine-region draft bank, PDD character voices, meaningful choices and settings reactions. All content is visibly noncanonical. |
| State | Explicit body/ability/companion/setting conditions; boolean local favors; no campaign saves. |
| Input | Native click/tap controls and keyboard choices use the same runner. The DOM simulation exercises handlers, not physical devices. No controller support claimed. |
| Camera / geometry | Static original procedural postcards and geometric portraits. No 3D camera, traversal or physics presented as implemented. |
| HUD / feedback | Disabled choices explain unmet conditions. Favor facts, reading coverage, transcript and scene availability reflect runner state. Conditions lock during an exchange. |
| Audio / motion | Text-only, no audio implementation and no required animation. Existing game audio untouched. |
| Persistence / replay | Versioned notebook with committed-state export, unknown-data rejection, bark memory and editorial rereads. Browser file-origin storage remains unobserved. |
| Player outcome | Select a place/person, choose a physical response, finish a favor, return for its follow-up, change staged conditions, inspect alternate branches. |

## Acceptance still needed when browser permission is available

Open the standalone file locally and check typography, clipping and overflow at desktop and
Fold7 widths. Exercise touch scrolling versus selection, keyboard focus, local-file autosave,
native downloads/import, the visible condition locks and returning to a resident after a favor.
Read scenes for rhythm, emotional specificity and joke density. Confirm whether portraits and
postcards help the writing without suggesting a playable 3D region. No browser-gate workaround
was attempted, and no device or accessibility-technology acceptance is claimed.
