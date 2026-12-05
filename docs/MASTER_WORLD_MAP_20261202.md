# Bon3D/R master world map | 2026-12-02

**Status: full-game production authorized by P50; this map is design, not a new playable.**
The [full-game working specification](FULL_GAME_SPEC_20261202.md) gives each
destination, ability, return, input and ending a production contract. The
[master board](MASTER_TEAM_BOARD.md) owns current assignments and actual builds.
Pat's approval of the full assignment supersedes the earlier planning-only
limit. Unresolved creative selections remain logged reversible defaults.
**Historical baseline source:** connected playtest source 4fef99ab100fd40d75b0fb245b950cdc72364bf8;
handoff c87b2c937390965332be4193f11a4b2df3a5cc03. The playable reaches the opening-act
results and contains bounded districts beyond them. It does not contain a full campaign.
See [connected evidence](checkpoints/connected-review-20261202.md),
[continuity](CONTINUITY.md), and the [PDD](Bon3D-R_PDD_v0.4.md).

## Current assembly and route history

Campaign04 retains Campaign03's ending, native forest/Root Ward, CK4/CK5,
collider repairs and access controls, and adds the independently recovered
Scareground/Industrial component. The [current assembly receipt](checkpoints/connected-campaign-04-20261205.md)
records source and artifact membership. Public park/factory connections and
earned service/overhead returns are now assembled. Broader regional depth,
companion, underwater and gravity systems remain unfinished on the board.
The earlier diagrams below are dated layers; absence claims about those named
candidates are not current Campaign04 status.

## Route diagram

Reading key: the first graph preserves the C0 route baseline; dotted arrows show
the original planning proposal. Current assembled additions follow immediately
after it. This is a route map, not a scale drawing. Later region order is still
a reversible default. Exact packages and source-ahead state belong to the board.

```text
The Big Finish -> Causeway -> Dead End -> Francis's Yard (legs + railway)
                              |                 |
                              |                 +-> Industrial fitting line
                              |                     (clutch -> optional freight to Works)
                              |
                              +-> Belfry Works (Wing) -> The Old Flame (Heart On)
                              |                          -> World's Edge (opening results)
                              |
                              +-> Necropolis / Last Stop Central <-> Financial Crypt
                                  |          |                               |
                     attic <------+          +-> roof / receiving            +-> Timber Landing
                         parcel return           (Well + Wing also works)        / Mourning Wood
                                                   |                             (Heart
                                             ledger stair return                  + civic permit)
                                                                                           |
                                                      Forest crown -> roots back to Crypt <-+

Proposed campaign beyond the opening:
World's Edge is the end of the opening, not the credits.
Necropolis ...> Mourning Wood ...> Scareground / Industrial full region
                                ...> Dead Sea Resort / Bone Appetit
                                ...> Bone Chilling Heights / De Nile
                                ...> The Great Beyond ...> original antagonist / skull resolution
```

Historical Regions01 `50e4044` additions, with separate source receipts in the board:

```text
Necropolis guest launch <-> Resort shore <-> cliff/service court <-> Appetit kitchen
                              |                         |
                         tide cold store <-> earned receiving hatch
                              +-> earned roof/service-road return
Financial Crypt thaw sled <-> Heights ridge/descent <-> De Nile lower inlet
                                      ^                  |
                                      +-- earned upper --+
Mourning Wood crown <-> deeper graft beds -> original arms -> hauled return crossing
```

HN2 guest-room/linen/drying-loft and mid-chute return source is now composed
beyond Regions01, with a separate exact candidate/evidence receipt. These
bounded areas are not full regions or accepted console-release quality.
P53 requires a native forest cast and full regional depth; P54 reserves full
game acceptance to Pat. The board assigns those actual content gaps.

Regions02 adds the guest rooms, CK luggage-ferry cave with far shore exit and
optional arms towpath, and the GB night observatory. The latter departs public
Necropolis at `(154,0,-60.5)` and arrives at `(2015,0,230)`; its form/haul/Heart/Wing
route earns an upper receiving return. The final encounter and Big Finish
epilogue are not in Regions02. J's progress view and N's existing town greetings
share this same candidate. Current evidence remains in the master board.

Campaign01 `b2a86c8` additionally connects the actual GB encounter, explicit skull,
reconciliation/credits and Big Finish epilogue, plus Forest Society/Root Ward and
the occupied hotel. One normal-input simulation route from New Game reached the
ending; native complete-route and duration acceptance remain open. Dec3 CK5 is
a separately received source component included in Campaign02 and Campaign03, with exact package membership on the board:

```text
Resort veranda <-> occupied hotel: lowered-bed maintenance / Wing laundry loft
                         \-> repaired service hatch <-> Appetit kitchen
Appetit kitchen <-> proofing cellar entrance <-> Mother Starter / quiet refuge
                                                  |           |
                                     low flour route     broad bench approach
                                                  \           /
                                                   three bins
                                                       |
                              report -> physical flour rack -> high receiving
                                                   <-> Appetit kitchen
```

The ordinary cellar exit stays available before accepting or completing work.
Two body-scale approaches and the earned kitchen loop are a component of the
pair, not complete major regions. The early kitchen junction advertises both
cellar entry and locked receiving destination; actual clearance changes the
resident, bins, rack, journal and return together. P57 compares the usefulness
of these choices with actual reference layouts, never their count or acreage.

### Campaign04 Scareground and Industrial routes

Financial Crypt's public entrance reaches the park; the original fitting floor
also leads to seat dispatch. Both ride branches share an unloading shelter. The
ordinary footpath and public factory doors remain available before repair.

```mermaid
flowchart TD
    Crypt["Financial Crypt"] <-->|"Public entrance"| Entry["Park entrance"]
    Entry --> Covered["Covered fright route"]
    Entry --> Drop["Exposed drop"]
    Covered --> Unload["Unloading shelter"]
    Drop --> Unload
    Entry <-->|"Public footpath"| Unload
    Unload <-->|"Public door"| Dispatch["Seat dispatch"]
    Fitting["Original fitting floor"] <-->|"Public door"| Dispatch
    Dispatch -->|"Repair, then Wing"| Inspection["Inspection walk"]
    Inspection <-->|"Earned overhead return"| Entry
```

Original arms haul the jig; the fitted clutch and torso form reach the inside
drive catch. Repair restores the loading bridge, extraction draft and a second,
earned two-way service corridor between dispatch and unloading. Reaching the
inspection walk earns the overhead connection above the park entrance. The
optional baggage run uses the shared torso controls and a ground recovery route.

The journal counts ride completion, baggage activity, dispatch restoration and
inspection return once, along with three fragments and one Funny Bone. Jig and
catch configuration are not separate quests. These bounded routes do not prove
complete regions or the planned duration. Resort/Appetit and Heights/De Nile
retain their earlier paired links. Further cross-links should change a meaningful
return; the campaign remains broader than a fixed sequence of boss rooms.

## First visit, return, and what fills the time

**Profile budgets below are hours of meaningful first-time play, not run measurements,
area size targets, hard locks, or quotas.** Direct is cumulative; Explore and Complete
columns show additional unique time above the previous column. Hub trips and shared
routes count once, credited to the reward they serve. The names already present in
the world atlas can remain working labels without ratifying final names or dressing.

| Destination | First visit and purpose | Earned return and discoveries | Direct | Explore + | Complete + |
|---|---|---|---:|---:|---:|
| Opening / Dead End | Existing: escape The Big Finish as torso; earn Rev and Poke; reunite with Francis for legs/rail, Nose Fur Alpha 2 for Wing, and Lilith for Heart On; open World's Edge. Town, Yard, Works and Old Flame teach different uses, not four tutorials with the same structure. | Existing: re-enter arena overlook with Wing, use well-to-receiving and parcel-to-attic paths, revisit interiors, complete local favors. Keep Plot Twist candidate separate from the rejected Bell Gardens identity. | 1.50 | 0.75 | 1.00 |
| Necropolis | Existing pockets: night post, canal and roof orders, Mabel, bank/quay and Counting Room; earn the civic permit and learn the hub by landmark. Proposed expansion: hub branches offer next routes and distinct neighborhoods without making a player check every counter. | Existing roots and lift to Receiving, ledger stair and Wing bookrest. Proposed additional interiors and residents change when they have a reason to, with rewards worth revisiting. Don't repeat the civic permit quest. | 1.50 | 1.25 | 1.50 |
| Mourning Wood | Existing bounded tributary: from Crypt, enter with permit and Heart; Wing matters to the high routes; seat roots with Heart and restore Forest crown/return. Proposed wider region: branch off a known landing by water, roots and elevated routes with legible landmarks. Budget a settlement problem and a distinct root/canopy expedition rather than lengthening the current puzzle. | Existing roots return to the city; later proposed arms route through an earlier visible obstruction, canopy movement and a hidden inhabited pocket. A second trip changes how you move, not just what you collect. | 1.50 | 1.25 | 1.25 |
| Scareground | Implemented bounded attraction: shared branching ride, living fright worker, public foot return and torso baggage run. Broader inhabited attractions remain planned. | Dispatch repair opens the service corridor; Wing inspection earns the overhead return. Full regional scope and duration remain open. | 1.00 | 0.75 | 1.25 |
| Industrial Reanimation | Existing fitting line and freight alternative remain. The new seat-dispatch floor uses original arms, torso and the fitted clutch to resolve its machinery and change the waiting seats. Wider production tasks remain planned. | Existing maintenance and airflow remain. Dispatch adds a loading bridge, park service corridor and Wing inspection return; broader specialization and regional depth remain open. | 1.25 | 0.75 | 1.00 |
| Dead Sea Resort | Proposal: refuge with coast, caves and submerged routes; the skeleton can stay underwater but needs a way to control depth. Reveal a route from shore before asking players to master it. | A buoyancy/propulsion specialty, if approved, makes seabed and salvage routes feel different; borrow known Wing/Heart without making every challenge the same. Cliffs or a wreck can hide a connected interior. | 1.25 | 0.75 | 1.00 |
| Bone Chilling Heights | Proposal: distinguish snow speed, ice steering and altitude through a route up and a very different route down. Let players read runoff and slopes before committing. | Recover an optional ridge or cave from the downhill side with an earned movement chain; a permanent return path avoids a duplicate summit climb. | 1.00 | 0.75 | 1.00 |
| De Nile | Proposal: find a readable tomb route where changing the physical path matters. Make the first return to daylight navigable without a minimap. | Open a second exit and revisit earlier chambers from their upper level; use the same tomb state consistently through exits and reloads. No forced repeat of solved shifts. | 1.00 | 0.75 | 1.00 |
| Bone Appetit | Proposal: oversize kitchens and routes that move ingredients or equipment. First visit teaches the physical consequence of the layout rather than opening a standalone cooking game. | Optional service routes, meals or device combinations unlock an original payoff. Shortcut proposal back into Resort makes its first dead end meaningful. | 1.00 | 0.50 | 1.00 |
| The Great Beyond / finale | Proposal: space and gravity change the reading of familiar actions. Final encounter resolves the opening defeat; recover the skull last. Budget an approach that combines learned moves and a confrontation, not a longer health bar. Exact antagonist and how the skull is recovered are open. | Use restored abilities in free exploration and wrap outstanding threads without a missable save or forced replay. No separate postgame zone required just to fill time. | 1.50 | 0.50 | 0.75 |
| **Total hours** | **12.50 direct** | **20.50 exploratory; 31.25 at 100%** | **12.50** | **8.00** | **10.75** |

**Proposed targets:** about 12 to 13 hours direct, about 20 to 21 hours with meaningful
exploration, and about 30 to 32 hours completionist, with 30 as Pat's minimum.
The 31.25-hour budget leaves a modest buffer. The 12.50 and 20.50 targets are not approved.
The opening's old results clock is not evidence for any of these targets.
Direct means first clear without optional objectives, glitches, external guides, or
prior route knowledge. Exploratory means clear with several substantial return loops and
side objectives, not full collection. Completionist means full checklist in one save,
with normal discovery and no guide. Measure engaged play: include ordinary traversal,
readable scenes and reasonable attempts; exclude pauses, menus left open, idle travel,
repeat grinding and artificial waits. Fast repeat runs are not the content benchmark.
If normal completion comes in short, deepen purposeful activities and their payoffs;
do not stretch routes, lower drop rates, or count retries as new content.

## Required capability ledger

| Capability | Source | First meaningful use / dependency and payoff |
|---|---|---|
| Torso roll and bounce | Existing starting ribcage | Big Finish escape and gap. Remains needed for low routes after standing. |
| Rev / charge | Existing Lumbar Support on arena rubble route | Clear arena obstruction and use its switch. Later momentum and slope challenges retain an optional faster line. |
| Thrust / Poke | Existing Heirloom on Causeway | Cut brambles, affect props and give a starter attack. Later contextual combat builds on it, not a random damage key. |
| Stand / collapse | Existing legs from Francis | Belfry pipe and step teach both forms; Industrial hood and clutch reuse them. Movement chaining retains intentional momentum. |
| Franken Line access | Existing Francis reunion | Dead End to Works, then civic destinations. Optional freight shortcut is not required to complete the opening. |
| Airjump and glide | Existing Bone Wing from Nose Fur Alpha 2 | Terraces and Lilith's double wave. Well/Receiving and Industrial fan make early vistas meaningful later. |
| Heart On | Existing mark from Lilith | Open the two World's Edge gates; later physically move forest objects. Permit alone is not enough to enter the existing timber expedition. |
| Civic permit | Existing both orders filed with Mabel | Together with Heart opens the timber run. Wing supports the high paths but is not checked by the door. Alternate roof ingress is not an alternate permit requirement. |
| Core arms / hand interaction | Implemented original arms in deeper Mourning Wood, shared bone `arms` and capability/skill `ac_grip`. Region placement remains a reversible default; grounded haul is delivered, swing is not. | Safe acquisition teaches the shared grip; timber/root returns, Root Ward and later observatory/region tasks reuse it. Preserve the earned source before dependent gates. |
| Final skull and speech | Implemented Great Beyond phased encounter and explicit final `skull` pickup. Skull last is owner direction; finale placement remains a reversible default. | Earned speech/reconciliation, credits and Big Finish epilogue, then free return. No skull-only ability is required before its acquisition. |
| Companion commands, underwater travel and local gravity | Required foundations in the P50 full-game working spec, still undelivered. Exact implementations and reward sources need their bounded production work. | Do not describe these as optional omissions or let a current critical path depend on abilities that have not been implemented and earned. Other unspecified equipment remains a design candidate. |

## Completion register and acceptance

One permanent record per unique completed thing. Completion should count the final
story, registered regional quests and challenges, major pickups and equipment, finite
collectibles and authored discoveries intended for the checklist. Decide which companions,
secrets and route rewards explicitly count before authors add them. Count a repeatable
challenge once at the approved threshold. Do not count currency grinds, all dialogue
variants, debug flags, Legacy Jank toggles, retired material, alternate endings in the
same save, or the same unlock under two names. Entries are credited once, visible per
region without spoiling a secret, and possible after the credits; record any exception
only with Pat's explicit sign-off. Totals, gold thresholds and any post-credits reward
remain open; do not derive the final total from current opening fragments.

Full-game acceptance eventually needs evidence that the assembled standalone
starts offline, reaches its ending on ordinary inputs, can continue and permits
every counted goal without a progression trap. This is an acceptance target,
not permission to run tests at every integration. Before any runtime, replay or
device verification, obtain Pat's approval for the exact unresolved delivery scope
and reuse applicable historical evidence. Physical first-arrival/return, compact
and unfolded touch, Xbox and desktop acceptance remain separately recorded. Look for lost movement, failed configuration changes, unrecoverable
saves, obscured routes and missing feedback before asking Pat to judge the feel. Legacy
Jank may reproduce safe intentional effects, off by default. It is not a way to label
an accidental defect as acceptable. Zero known unintended release defects is an
acceptance rule, not a claim that testing proves the absence of all bugs.

## Pat's design choices, in dependency order

1. **World order resolved (P49):** Pat approved co-designed destination pairs. The original alternatives were a fixed teaching opening, then hub with pairs of destinations that feed
   one another, or hub with most destinations accessible after the forest and order
   chosen by the player? The map sketches the first; the second costs more alternate
   gate/dialogue coverage and lets discovery set the pace.
2. **Arms:** forest retrieval and expressive grip/swing vs industrial recovery and
   contextual tools. These propose different first reasons to want arms, not character
   names or final mechanics. The other region can extend the chosen ability later.
3. **Finale:** return to the actual Big Finish with learned moves, or confront the
   antagonist in the Great Beyond and use an altered return to the ruined arena as an
   epilogue? The current reversible implementation uses the Great Beyond phased
   encounter, explicit skull pickup and Big Finish epilogue. This does not settle
   the antagonist identity or give final creative acceptance to the implemented choice.
4. **Private target and controls:** PDD carries offline standalone, WebGPU and WebGL2,
   Fold7 touch and Xbox/desktop. Confirm whether folded Fold7 needs full-play parity
   or safe, readable basic operation while unfolded remains primary. Windows exe
   is optional, not required for offline shipping.
5. **Time and accounting:** approve or change direct/exploratory targets and the
   checklist categories above. The 30-hour completionist floor is already approved.

## Branching under P50 approval

The master branch owns route graph, PDD and common interface definitions. Future
approved lanes own one region or one shared system, not both. Each reads the exact
PDD revision and declares entrance, exit, progression IDs, any required shared API,
and what local evidence or repeatable play route shows done. Keep simulation, content
definitions, renderer, input, UI and audio separated as in the existing tree; keep
geometry and collision bound to the same authored definitions. One shared runtime
owner decides changes to saves, ability inputs and shared rule interfaces after
consulting dependent lanes. Adjacent region owners confirm boundary changes in the
handoff before integrating; questions of design go to Pat. A region cannot silently
alter a shared interface, renumber a save ID, or add a global mechanic. Keep only
runtime data and reproducible receipts, not repeated trace dumps or duplicate vendors.
No build package, push, merge, deployment, new session or runtime change was part
of the original planning checkpoint. P50 subsequently authorized local workers
and full-game production; the board distinguishes their actual work from this
map. Pat has now approved this consolidation update to the GitHub integration
branch and development master. Main merge, deployment, permanent deletion and
denied C1 reuse remain unauthorized. Testing still requires its own prior approval.
