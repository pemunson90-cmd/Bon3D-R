# Simulation milestone 1

- Implemented isolated `EncounterLab` using the copied movement motor and bounded Poke assist.
- Geometry is authored once as colliders; targets and hazard footprints expose their live state to the renderer.
- Three candidates: Clapper Yard, Squeeze Play and Double Take. They connect by two walkable bridges along z=8.
- Start/practice, retry, leave, completed-goal retention and validated independent save payload are implemented.
- Retry restarts warnings with 1.5 seconds of grace; Relay A becomes a safe pocket; falls return safely. Arrival strips remain safe and exits remain open.
- No tests or browser observation by this worker. Root integrates, builds and runs focused evidence.
- Next executable action: typecheck integration, then run ordinary-input completion routes and failure recovery evidence.

## Scoped coherence correction

- Clapper warning and impact now share a clipped box footprint ending at z=6, so neither visual extends onto the safe apron. The existing hazard collision safe-strip rule remains.
- Leave feedback now instructs the player to follow the next marker before ACT at that arrival.
- Recovery still preserves goals, resets a full warning and grants 1.5 seconds of grace. No timing or motor changes.
- Focused route worker notified; this correction includes no separate test run.

## Connected gauntlet milestone 1

- Added `src/gauntlet.ts` as the isolated route geometry, route rewards, retry points and environmental telling data module. The three original encounters and both straight bridges remain in `lab.ts`.
- Pressure release: an optional low route from (8, 8) through a timed throat at (17, 17) to a Poke vent at (23, 17), returning to Squeeze via (28, 8). The vent stops its piston and extends Squeeze clear windows by two seconds. No new move is granted.
- Counterweight climb: optional jump/glide pads at (50, 18), (56, 21), (62, 17), returning via (59, 12) to a high retry at (58, 8). The Poke counterweight unlocks that retry and an elevated Double Take start. High return slabs have 2.6 metres of ground clearance so the original direct lane remains walkable beneath them.
- ACT at the central service junction (48, 8) saves a useful midpoint. Entering either branch records a local branch landing before its reward is earned. Retry, falls and pressure impacts retain prior goals and route flags, grant 1.5 seconds of grace and reset full warnings.
- Branch pressure is an explicit route hazard, so the court-only safe-apron rule does not make the new pressure throat harmless. Route targets use their own route IDs and do not index encounter state.
- Save schema v2 stores two strictly validated route flags and a known retry ID. V1 saves migrate with original encounter goals preserved and both optional branches available.
- Source implementation is ready for focused route verification. No new test or browser run was performed by this worker; integration and evidence belong to the root and focused route worker.
- Scoped geometry seam correction: equal-height spur/bridge and high/return surfaces now meet at edges instead of overlapping; maintenance lane widened to the full spur width. All target, route and retry coordinates remain unchanged.
- Focused route evidence found the elevated platform could catch the existing x=60 Double Take launch despite ground clearance. Its width is now 2.6 metres (right edge x=59.3), keeping that accepted jump envelope open and the x=58 high retry usable. Verification belongs to the route worker.
- The preceding narrowing was superseded before delivery: root required a broad direct takeoff area, so the high retry and return slab are now one platform at (59, 3, 12). The old new-prototype slab at (58, 3, 8) is no longer in the layout. All baseline takeoff geometry at z=8 stays clear. `high-perch` retains its ID and respawns at (59, 3.55, 12); its optional jump/glide approach aims at the first court pad (60, 1, 3). View and evidence workers were notified.
