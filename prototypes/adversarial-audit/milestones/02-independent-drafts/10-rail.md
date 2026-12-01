# 10. Franken Line and world continuity

Source audit at `64a5dd08041abc1e2f5d59aafd2c9f60b3b2ae20`. The audit request is to trace the railway from the owner’s original primary-transport and switch requirements into Preview 3 and compare the separate transit work without changing the game or running it.

## Initial findings

- P03 and PDD §5.3 have a physical two-station railway with a real fork, distinct rewards and hazards, and a manual return ride. `src/sim/rail.ts:57-80` defines the route. `src/sim/game.ts:1243-1348` applies fork input, obstacle hits, collection, destination discovery, and arrival. Quick travel unlocks after both stations are known (`src/sim/game.ts:1133-1152`).
- X64 ports cart placement and collision into Preview 3. It preserves the route graph. The current browser view, actual-device inputs and owner acceptance are still unverified. See `QA_REPORT.md:19-48`.
- P16 requires a playable opening after Lilith. The current physical threshold and its Heart On puzzle satisfy the opening-act contract. A physically reachable Necropolis and new routes belong to v0.3 under P38 and §18. See `src/sim/level.ts:578-599`.
