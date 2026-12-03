# NPC return dialogue coordinator receipt

2 December 2026, METAWEAVE. Pat explicitly approved item 2 in
Sentinel_828076ca2ac48191b9ffa72db6bc0940. This lane owns only optional
first/return dialogue for existing NPCs on existing flags and the current surface.

## Exact identities

| Item | Identity |
|---|---|
| Branch | codex/bon3d-npc-return-dialogue-20261202 |
| Worktree | C:/Users/Archi/.codex/worktrees/bon3d-npc-return-dialogue-20261202/Dot-Bon3D-Master-Layout-20261202 |
| Exact connected base, including Quay | 3f1b4d5cf6f9e3a615ae416697928c4a88caf1ba |
| Source and affected checks | ab449b53701d1d70d8c54c5a724cf31ab74d7092 |
| Candidate identity and package | 9254e5178a44400e1faa16b71f628529c5039e03 |
| PDD publishing commit, read from master | d36bc47aad13aae5aa473230cdb7ed7a89026c1b |
| Full PDD blob | 493a4a25b98509455f06b96c9c56c052f9cd89c3 |
| New artifact | [Bon3D-R-NPC-Return-Dialogue-20261202.html](../../build/Bon3D-R-NPC-Return-Dialogue-20261202.html) |
| Bytes | 1,278,769 |
| SHA-256 | 0553933831fc2729c57357ae74435d2aa7367ed9b59db376dfdb37458c14a2a4 |
| Preserved Quay HTML SHA-256 | cef99636b66889db701b33bf5ed5834ab4395a141fab56116736cf2f8b1ebb27 |

The artifact's absolute path is the worktree above plus
/build/Bon3D-R-NPC-Return-Dialogue-20261202.html.
The final receipt commit is returned by
`git log -1 --format=%H codex/bon3d-npc-return-dialogue-20261202 -- docs/receipts/NPC-RETURN-DIALOGUE-20261202.md`.
The delivery reply records that SHA without a self-referential hash in this file.

Read master AGENTS, HANDOFF, full PDD, full FULL_GAME_SPEC_20261202.md and
MASTER_TEAM_BOARD.md. Master remained read-only. Authority for the lines is P06,
P19, P23, P41 and P47; PDD 2.3/2.4 and full-game spec section 5. Existing local
facts C04, C15/C16, C20/C21 and the civic parcel scene constrain the writing.
No predecessor story, new relation, player voice or new lore ruling is added.

## Selectable implementation

[npc-return-dialogue.ts](../../src/data/npc-return-dialogue.ts) supplies one
optional greeting before the original conversation. The only gameplay integration
is its import and one expression in Game's existing NPC talk callback. No new
input, visit counter, tutorial, flag, timer, service or mandatory conversation.
Pre-milestone lines repeat while that state holds; they are not once-only
first-meeting claims. Progress made without speaking still selects the right line.

| Existing resident | Existing condition | Local character concern |
|---|---|---|
| Mortimer | rail_unlocked | Kind concern, plot six kept without rushing its occupant |
| Barb | pub_shift_done | Stock count compared with the hero's tab |
| Gourdon | rail_unlocked, then civic_permit | Station service, haste and the night-post boarding mark |
| Tapster | pub_shift_done | The list remembers; completed work identifies staff |
| The Lodger | attic_inventory_done | Shelves versus exits and tenancy |

The Lodger's existing civic parcel response, Barb's cellar line and Gourdon's
Legacy Jank response remain in their original paths. All old lines are retained
verbatim. Existing NPC models/portraits, dialogue chirps, camera and input handling
are reused. Other NPCs, bosses and inspectable forest sites are untouched.

Source commit can be selected independently of package identity. The two shared
game.ts hunks are the entire runtime seam; compose them with other lanes rather
than copying their Game file. Master assembly acknowledgment is pending and no
integration into master is claimed. No shared API signature or persistent ID changes.

## Evidence and limits

Created, integrated into this base, packaged and observed: yes, for Dead End.
Integrated into master, owner accepted, deployed, public push: no.

- Typecheck passed once. Three targeted checks passed at 9:07 PM ET: ten
  milestone fixtures across five residents, repeat after reload, original-line
  reachability, no dialogue-caused flag/bone/collectible mutation, existing
  Jump/Interact/Attack advance and skip, plus room-guide approaches and existing
  civic/Legacy Jank responses. The affected room-guide assertion was updated in
  place. The three unrelated tests in that file were skipped, not passed.
- The 68-module production build and standalone pack passed. Existing packed
  artifacts stayed unchanged. Static resource tags contain no external URL.
- The exact bytes were served by [serve.mjs](../qa/npc-return-dialogue/serve.mjs)
  on private 127.0.0.1:5194. A separate review frame hosts labeled synthetic
  milestones/positions. Its fixture code is not in the shipped artifact. The
  unchanged save implementation/profile keys use that otherwise separate origin;
  no personal progress or other lane's browser storage was read.
- Native in-app browser on METAWEAVE rendered WebGPU, NVIDIA Turing, Three r187.
  Normal New Game worked. Native E opened Tapster before and after the stock-count
  fixture; original advice followed and Escape returned to play. Page reload,
  native Continue, reposition only and E reproduced the saved return line:
  [capture](../qa/npc-return-dialogue/tapster-reloaded.jpg),
  [state](../qa/npc-return-dialogue/tapster-reloaded.json).
- At an 812 x 375 frame, the Lodger's
  [before](../qa/npc-return-dialogue/lodger-before-compact.jpg) and
  [return](../qa/npc-return-dialogue/lodger-return-compact.jpg) lines fit the existing
  textbox. Clicking the textbox advanced to the preserved
  [parcel response](../qa/npc-return-dialogue/lodger-parcel-response.json).
  [Escape result](../qa/npc-return-dialogue/after-skip.json) records play mode.
- Recorded candidate resource entries contained zero foreign requests. This is
  bundled-runtime observation, not a claim that the computer's network was disabled.
- One [browser message](../qa/npc-return-dialogue/browser-messages.json) reports
  an unattributed MutationObserver Node error with no URL/stack. The candidate's
  inherited Vite preload code contains an observer; the message was not localized
  to it. Normal rendering and all scoped interactions continued. Do not describe
  the run as console-clean. A fixture-button focus change also caused the ordinary
  blur pause; native Resume resolved it before the reload check continued.

This is synthetic milestone setup plus actual rendered talk/advance/skip/Continue,
not an end-to-end boss, stock-count or forest playthrough. The room-guide motor
approaches are simulation evidence. No physical Fold7, Xbox, listening, haptics,
uncoached discovery or tone acceptance is asserted. The browser tab and temporary
server were stopped. No monitor, worker or async continuation remains.

## Remaining blocker

The exact requested base has no Mourning Wood NPC. Its
[tributary source](../../src/sim/tributary.ts) adds terrain, props, inspectable
sites and doors, with no NPC registration. Existing plants/signs are not speakers.
Creating or moving a character, changing that map or borrowing another lane's new
content would exceed this assignment. Pat was asked whether existing Dead End
residents should acknowledge forest milestones, or that portion should remain
blocked until a forest NPC exists. No answer arrived during independent work.

Dead End is reviewable now. Full two-area acceptance remains blocked by that
placement decision. No forest lines, new quest flags or invented lore were
silently substituted. Next action: apply Pat's answer within existing speakers,
or receive an explicitly approved source seam. Coordinator may select the bounded
Dead End source without representing the forest portion as complete.

## Reproduce only the bounded check

From the worktree above, use the existing local dependencies:

```powershell
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run tests/npc-return-dialogue.test.ts tests/interiors.test.ts -t 'town greetings|keeps the Lodger|both room guides' --reporter=verbose
node docs/qa/npc-return-dialogue/serve.mjs
```

Open http://127.0.0.1:5194/ for labeled fixture controls, or /candidate.html for
the plain candidate. Use normal in-frame E/Space, textbox pointer and Escape.
After Reload candidate, click the actual Continue button; Approach saved resident
changes position only. Resume if focus loss paused the game. Do not count fixture
buttons as earned progress. Stop the server when finished.

Packaging used `node node_modules/vite/bin/vite.js build --emptyOutDir=false`,
then evaluated the existing scripts/single-file.mjs with only its output filename
substituted in memory. That script, dependency manifests, main.ts, save.ts,
quest data, geometry, menus and input sources are unchanged from the exact base.
No hooks, services, external assets, remote Git, other worktrees or main changed.
