# NPC memory dialogue checkpoint

Owner scope: Pat's item 2 approval in Sentinel_828076ca2ac48191b9ffa72db6bc0940.
Native host: METAWEAVE. Local branch: codex/bon3d-npc-return-dialogue-20261202.
Worktree: C:/Users/Archi/.codex/worktrees/bon3d-npc-return-dialogue-20261202/Dot-Bon3D-Master-Layout-20261202.
Exact base: 3f1b4d5cf6f9e3a615ae416697928c4a88caf1ba, including Quay.

Read master AGENTS, HANDOFF, full PDD, full working spec and master team board.
PDD publishing commit d36bc47aad13aae5aa473230cdb7ed7a89026c1b;
blob 493a4a25b98509455f06b96c9c56c052f9cd89c3. Master is read-only.

Created: one pure optional greeting selector for Mortimer, Barb, Gourdon,
Tapster and the Lodger, plus one call in the existing NPC talk callback.
Existing dialogue follows unchanged; no quest mutation, new saved IDs or
conversation requirement. Typecheck and three targeted checks passed on
2 December 2026 at 9:07 PM ET. These verify five residents before/after
existing outcomes, after reload, preservation of original dialogue, Lodger's
civic response, Gourdon's enabled Legacy Jank response and advance/skip.
The affected room-guide assertion was updated in place. No broad suite ran.
Source not yet packaged or observed.

Blocker: exact base has no NPC in Mourning Wood. Its sites are inspectable
plants/signs, not characters. Asked Pat whether forest outcomes should be
acknowledged by existing Dead End residents or remain blocked. No new NPC,
speaker or forest quest is being invented while that decision is pending.

Next: finish permitted lines, verify narrow before/after/reload conversations,
original dialogue/skip reachability and unchanged progression; package and
observe a unique offline candidate. Record exact source, artifact hash and
acceptance limits in the lane receipt. No broad tests or public Git.
