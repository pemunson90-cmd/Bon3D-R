# Save lab contract provenance

Candidate prototype only. Source baseline: `07f9a863bb56c8155aa5f7c257e669888c6e9634`, branch `codex/bon3d-save-lab-20261201`. The lab does not edit the campaign, region loading, preview, or existing save implementation.

## Actual contracts

- `src/sim/save.ts` defines schema 1, the KV interface, and logical identifiers `bon3dr.save.v1`, `bon3dr.save.bak`, and `bon3dr.save.corrupt`. The lab storage adapter prefixes every physical operation with its prototype namespace. A logical identifier is never permission to access its unprefixed production equivalent.
- `Game.serialize()` stores checkpoint, bones, skills, defeated bosses, unlocked stations, collected item IDs, lore, tutorials, flags, slice completion, form, maximum health, and rounded elapsed play time. It does not store position, velocity, current health, camera, enemy runtime, active dialogue, an unfinished favor, or a rail car's current position.
- `Game.continueGame()` restores the normal checkpoint, derives rewards, refreshes gates and pickups, restores an available form, and supplies respawn grace. Unknown checkpoints use `cp_spawn`. Gated checkpoints can choose a safe existing fallback, including pre-latch World's Edge saves.
- `Game.repairDerived()` grants Legs and station A from Francis, Bone Wing from Bat, and Kiss Mark from Lilith. It restores skills from owned bones and removes skills with no owned supporting bone. Collected `bone_lumbar`, `bone_sword`, and `upgrade_rib` restore their associated upgrades.
- The optional areas use schema 1 flags: `pub_shift_done`, `attic_inventory_done`, `commons_roll_done`, and `commons_wing_done`. Three completed favors derive the guest badge. The badge is not a separate stored identifier.
- Official schema 2 does not exist in this baseline. A version 2 lab envelope is a candidate storage wrapper whose payload remains the unmodified schema 1 game contract. It is not a proposed campaign content schema or an automatically authorized migration for production.

## Synthetic fixtures

`makeFixture(Game, id)` creates a real `Game` with a private in-memory KV, calls `newGame()`, arranges the selected milestone, calls the game's own reward derivation, and returns its serializer output. These are synthetic arranged states, not evidence that a human or replay completed those routes. All IDs come from the current game's definitions.

| Fixture | Checkpoint | Progression |
| --- | --- | --- |
| `fresh` | `cp_spawn` | Ribcage, pelvis, torso, four ribs, no completed encounters. |
| `francis` | `cp_stationA` | Lumbar, sword, Legs, Francis, station A, 12 fragments, lunchbox lore. |
| `wing` | `cp_terrace` | Francis plus Bat, Bone Wing, both stations, tower lever, 24 fragments. |
| `completed` | `cp_threshold` | All three friends, all permanent collectibles, five ribs, both lore IDs, Heart gates, opening complete. |
| `interior` | `cp_pub` | Completed opening plus all four favors, torso form inside Stiff Upper Lip. |

The full collectible fixture selects authored entries from `Game.level.collectibles`, excluding temporary rib healing pickups. The current baseline preserves 40 fragments, 3 Funny Bones, and 2 memorabilia. The fixture's declared play time is synthetic, not measured completion time.

## Focused failure questions

1. Baseline `writeSave()` does not validate its incoming object. Invalid JSON-compatible data can replace a valid primary and be reported as a successful write. Does the candidate reject it before any mutation?
2. Baseline `loadSave()` treats storage read exceptions as `none`. Can the candidate report inaccessible storage distinctly from an absent save, without silently offering a destructive fresh start?
3. Baseline unknown versions are treated as corrupt and can fall back to an older backup. Does the candidate preserve unsupported main or backup bytes and decline a downgrade?
4. A thrown write can occur before a mutation or after its durable effect. Does interrupted save/restore keep a usable old or new state, and does feedback reflect what can actually be read back?
5. Baseline corruption fallback does not preserve a broken primary when a valid backup exists. Its single corrupt slot can overwrite earlier evidence. Does explicit candidate repair retain the damaged bytes before replacement, and stop safely if evidence cannot be retained?
6. Does restore/rollback retain normal checkpoint, inventory, flags, station, lore and tutorial identifiers when loaded into the actual `Game`, including derived boss rewards and optional-area shortcuts?

Storage faults are injected experiments. They do not establish that browser `localStorage` tears individual `setItem` calls. Real browser/device rendering, input feel, persistence behavior and owner acceptance require separate observation.
