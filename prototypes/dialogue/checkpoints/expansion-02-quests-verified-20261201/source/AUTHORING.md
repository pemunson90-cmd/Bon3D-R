# Dialogue fieldbook authoring contract

Everything in this subtree is an independent dialogue draft, not canon or game integration.
Authority: PDD v0.4 amendment section 16 and character briefs in section 2.3. The hero has no
skull or arms and never speaks. Choices describe physical intent in square brackets. Avoid
gestures requiring hands, eyes, a mouth or a head. No established villain identity or new
predecessor plot. Original text only. No em dash characters.

Content files are ordinary JSON objects: `{ "npcs": [], "scenes": [] }`.

NPC: `id`, `region`, `name`, `role`, `voice`, `motif` (one of tree, ghost, bat, monster,
ring, crab, mummy, robot, chef, star), `color` (hex), `flags` (array of objects with
`id`, `label`, `description`), `barks` (array of `{id,text,when?}`). At least four unconditional
repeat-safe barks. Optional state-aware barks must not claim rewards or first meetings.

Scene: `id`, `npc`, `title`, `intent`, `priority` (100 intro, 80 quest, 60 follow-up,
120 for optional jank), `when` (array), `entry` (node ID), `nodes` (object keyed by node ID).
Ordinary scenes are once per notebook run, consumed on reaching an end node, not on opening.
Quest offers may declare `repeatable: true` and must retire through their state conditions.
Each node: `text`, optional `speaker` (literal NPC name or `Stage`), optional `end:true`,
otherwise `choices` array. Each choice: `text`, `to`, optional `when`, optional `effects`.
Provide at least two meaningful choices at the entry; use 4-8 nodes per scene with concise
spoken prose. A node has one speaker; use another node for a second speaker.

Condition: `{ "path":"wing", "op":"eq", "value":true }`. Supported paths:
`form` (torso/standing), `wing`, `heart`, `companion` (none/francis/nose/lilith),
`jank.enabled`, `jank.closeHeroPop`, `jank.looseCartWheels`, `flags.YOUR_FLAG_ID`.
Use only `eq` or `ne` initially. Conditions in an array are AND. Missing flags read false.
Effect: `{ "path":"flags.YOUR_FLAG_ID", "value":true }` (set only).
Ordinary favor flags are declared by their NPC. The additive quest format declares shared flags
once per quest; see [EXPANSION-CONTRACT.md](EXPANSION-CONTRACT.md). Flags are notebook-local boolean facts,
inspectable and editable in the preview. Never award actual game collectibles or abilities.

Regions: mourning-wood, necropolis, scareground, dead-sea, heights, de-nile,
industrial, bone-appetit, great-beyond. All nine are accessible preview destinations,
not assertions about game unlock order. Suggested content per region: 3 NPCs, 6 scenes
(two per NPC), at least one state-gated action, one optional local favor with a persistent
flag and follow-up, one sincere moment. Mix practical, comic, quiet and relational scenes.

Legacy jokes use ONLY observed registry effects: closeHeroPop and looseCartWheels.
Require BOTH `jank.enabled == true` and the individual effect == true. These are cosmetic
approximations in the game. Do not invent shipped bugs, broken saves or collision failures.
Modern-state barks can affirm ordinary functioning without repeatedly making graphics jokes.
Most writing should concern people and places. Content may refer to preview outcomes only
where the chosen action actually changes a flag and UI status. Do not promise a rendered
level, quest, reward or mechanic that this dialogue preview does not implement.

Root builds offline HTML by embedding JSON, engine, CSS and UI without external dependencies.
Runtime choices evaluate current state; settings cannot change during a conversation.
Scenes select by priority then ID among eligible unread scenes and repeatable quest offers; barks rotate without
immediate repetition. Abort keeps authored scenes unread. Explicit rereading is separate.
