# Quest expansion contract, 2026-12-01

The pre-expansion source and working HTML are frozen in
`checkpoints/pre-expansion-20261201-v03/`. Do not overwrite any checkpoint or original data file.
New content is draft-only, original, noncanonical, headless and armless physical choices.
Read AUTHORING.md for the existing scene/node/condition format. This amendment extends it.

Each new data file contains `npcs: []`, `scenes: [...]`, `quests: [...]`, and optionally
`npcExtensions: [{id: EXISTING_NPC_ID, barks: [...]}]`. Existing resident drafts are retained.
Additional residents are optional, not a substitute for consequences between existing people.

Quest shape:

```
{
  id, region, title, summary,
  npcs: [NPC_ID, NPC_ID],
  flags: [{id, label, description, kind: "quest" or "relationship", owner: NPC_ID}],
  stages: [{id, title, description, when: [conditions], scenes: [SCENE_ID]}],
  outcomes: [{id, title, text, when: [conditions]}]
}
```

All quest flags are globally declared once and may be read/set by its scenes across its NPCs.
Use uniquely prefixed IDs and keep each quest at 4-7 flags. Relationship flags must have `owner`.
Descriptions should explain what the person now thinks or will do, not score generic goodness.
Outcomes must be mutually exclusive and each have a playable route from a fresh notebook.
Define at least two substantive outcomes per quest. Gate outcomes on the final acknowledgement,
not just a middle-stage choice. Stage conditions must be mutually exclusive and always cover an
unfinished quest. The board shows current tasks, named people and available scenes without
automatically setting flags or abilities.

New scenes add `quest: QUEST_ID` and may set `repeatable: true`. Make offers repeatable while
their accepted flag is false, so declining today never kills tomorrow's route. All state mutations
still happen on explicit choices and commit only on Finish. Stage 1 accepts or negotiates the job;
stage 2 moves to another resident to carry it out with at least two credible approaches; stage 3
returns for material and relational consequences. Each stage should have 5-8 substantive nodes,
distinctive conversational voices and at least two choices at entry. Concrete obligations,
restitution, privacy, who gets credit, invitations, access to help, boundaries and repaired trust
are better consequences than a generic affinity meter.

Use scene priority 90 for offers, 110 for active work and 115 for follow-ups. Scene `when` rules
must prevent completed tasks from being granted again. A completed quest should leave relationship
facts that change its final choices and optional added barks. Body/ability/companion alternatives
must coexist with at least one feasible path in the default torso/no-ability/alone state.
No mandatory new Jank jokes; existing six are retained. Do not promise rendered traversal,
new game rewards or mechanics. Quest events are played through dialogue actions in this preview.

Keep new quests independent: do not require another quest's flags or old favors to start/finish.
You may use your own quest flags to change later speech, invitations or practical support.
No unsupported condition operators, integer rewards, spoken hero lines or skull/arm gestures.
All boolean choices with mutually exclusive meanings should explicitly clear the opposing flag.

Root will integrate a quest board, global-fact persistence and relationship summaries. Root will
verify scene branches and complete quest outcome routes from fresh state with no flag staging.
Write actual JSON early, finish one region at a time, and report when content is final. Do not
modify existing data, runtime, another worker's files, shared code or another workspace.
