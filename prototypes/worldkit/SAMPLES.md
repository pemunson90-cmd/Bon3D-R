# Local candidate sample layouts

These JSON files are editable route graphs for the offline Worldkit instrument. They are not game level files, atlas sources, official geography, save files or loader inputs. All source reading was local. No game files are imported at runtime.

| Sample | Purpose | Expected outcome |
| --- | --- | --- |
| `samples/opening-act.json` | Abstract opening progression, rail connection, Wing revisit and Heart return loop | All checkpoints reachable; no graph errors |
| `samples/interior-loops.json` | Pub and attic transitions, activity grants, alternate returns and vertical route points | All checkpoints reachable; no graph errors |
| `samples/broken-gates.json` | Deliberate missing endpoint, undeclared capability, absent provider, locked rewards and disconnected checkpoint | Multiple actionable graph errors |
| `samples/one-way-trap.json` | A key acquired on a one-way branch cannot be used from a different branch | `cp_locked` unreachable; `key_gate` blocked |

## Local provenance

Source baseline: `07f9a863bb56c8155aa5f7c257e669888c6e9634`.

Opening sample: `src/sim/level.ts` checkpoint definitions provide the actual coordinates used for `cp_spawn`, `cp_arena`, `cp_town`, `cp_yard`, `cp_stationA`, `cp_stationB`, `cp_bat`, `cp_terrace`, `cp_t2`, `cp_lilith` and `cp_threshold`. `src/data/defs.ts` supplies the roll, glide and Heart capability vocabulary. `src/sim/game.ts` provides the Francis rail unlock relationship. Reward nodes, route shapes and gate abstractions are candidate authoring assumptions. In particular, the arena bell, boss completion, latch operation, form switching and persistent activities are collapsed into node visits. The sample does not reproduce every gameplay requirement.

Interior sample: `src/sim/interiors.ts` provides `cp_pub` at `(350, 0, 353.4)`, `cp_attic` at `(410, 0, 354.2)`, stock markers, pub service hatch, high shelves, loading hatch and chute destinations. `cp_town` comes from `src/sim/level.ts`. Door routes intentionally span distant local coordinates because the game uses transitions. Timed activities are represented as unconditional rewards on an activity node. Form requirements are simplified persistent capability predicates, not player-form simulation.

The two repair exercises are synthetic graphs constructed locally to expose validator defects. They do not claim corresponding game defects or add lore. No world atlas source was changed or imported.

## Format version 1

Every listed field is required. Unknown fields and malformed values are rejected rather than silently discarded.

```json
{
  "format": "bon3d-worldkit-candidate",
  "version": 1,
  "id": "example",
  "name": "Example candidate",
  "notes": "Candidate only.",
  "start": "start",
  "initialCapabilities": [],
  "capabilities": [{ "id": "key", "label": "Route key" }],
  "nodes": [
    { "id": "start", "label": "Start", "x": 0, "y": 0, "z": 0, "kind": "checkpoint", "grants": [] }
  ],
  "routes": []
}
```

A route has `id`, `from`, `to`, `bidirectional`, `kind`, `requires` and `via`. `requires` is an AND gate over declared capability IDs. `via` is an ordered list of `{x,y,z}` control points for visualization. Route kinds are `walk`, `roll`, `jump`, `glide`, `rail`, `door`; they label intent and do not infer speed, collision, jump distance, form or capability requirements. Authors must add the intended requirements explicitly. Node kinds are `checkpoint`, `waypoint`, `landmark`; every node grants its `grants` capabilities on arrival. All grants persist for the rest of that walk. `y` is elevation; `x` and `z` form the ground plane.

IDs start with an ASCII letter, followed by up to 63 letters, digits, underscores or hyphens. Coordinates are finite numbers within +/-1,000,000. Limits are 400 nodes, 1,200 routes, 64 declared capabilities, 300 control points per route and a 2,000,000-character imported JSON file. Limits keep the standalone editor bounded and are not game-engine limits.

Shape-valid graphs with missing references or duplicated IDs can be imported for repair and exported as candidates. Validation reports those problems. Malformed JSON, unknown fields, unsupported versions, invalid enums and nonfinite or out-of-range coordinates cannot be imported or canonically exported.

## Reachability and determinism

Validation explores directed walks from `start`. Each state has a current node and its own acquired capability set. At the same node, a state with a superset of capabilities dominates a subset because this candidate format has only persistent grants and positive AND requirements. A reward acquired on a one-way branch is never pooled into a different walk. Search stops after 50,000 admitted states and emits `ANALYSIS_LIMIT`; that result is inconclusive and cannot be valid.

`reachable` contains the union of nodes reached by feasible walks. `acquired` contains the union of capabilities seen across those walks, not a claim that they can all be held simultaneously. `paths[nodeId]` contains a concrete route-ID walk witnessing first reach of that node, including revisits when needed. `parents` only records discovery connections and is not a capability-proof walk. `blocked` lists required routes that were never traversed; when analysis is incomplete it is provisional.

Unreachable checkpoints are errors. Other unreachable nodes and blocked gates are warnings, with errors for undeclared requirements, missing providers and unreachable prerequisite rewards. `CAPABILITY_LOCK` deliberately reports a possible self-lock, circular dependency or disconnected provider together; it does not claim a geometric cause. A valid graph means no graph errors under this abstraction. It does not mean physical reachability, safe respawns, camera clearance, timed task success or playable acceptance.

Canonical export uses a fixed field order, sorts nodes/routes/capabilities by ID with ordinal comparisons, sorts and deduplicates capability lists, preserves route control-point order, uses two-space JSON and one trailing newline. It has no timestamps, random values or machine paths. Reopening and exporting an unedited candidate produces identical bytes. Candidate export does not write game source or activate a layout.
