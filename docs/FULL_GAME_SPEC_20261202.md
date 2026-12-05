# Bon3D/R full-game working specification | 2 December 2026

**Production scope, first checkpoint. Not a finished game or measured duration.**
Authority: P01-P59 in the [full PDD](Bon3D-R_PDD_v0.4.md), full-game authority recorded in
`Sentinel_08b422480fc0819193d98661a09559f2` and current P58/P59 instructions, [master map](MASTER_WORLD_MAP_20261202.md),
[decisions](../DECISIONS.md), [continuity](CONTINUITY.md) and
[current master board](MASTER_TEAM_BOARD.md). P50 authorizes the full local
production assignment and parallel workers. Earlier no-worker and planning-only
text is historical. The board alone owns mutable status and exact candidate IDs.

This file specifies one game. **P** requirements remain binding; **D** choices
below are reversible implementation defaults under P50, not claims of Pat's
artistic approval. The original PDD's brainstorm pool is preserved, not silently
converted into a requirement to implement every reference mechanic. Changes to
direction are recorded explicitly and relayed through Lilith. Actual scene lore
enters CONTINUITY only when implemented, not because it appears in this spec.

P55 sets the immediate production order: connect New Game, the real finale and
epilogue with the current systems, then keep increasing regional depth in parallel.
P56 preserves usable and mostly completed components at the current usage boundary.
Neither direction reduces the content or acceptance criteria below. The board's
compact resume checkpoint is the starting point after any interruption; reuse its
current evidence and immutable packages instead of broad retesting or rebuilding.

## 1. Player promise, audience and completion

An adult nostalgic for N64 platform adventures can start offline, understand the
torso through play, recover the original body, remember friends, explore a
working monster society and finish the conflict that opened at The Big Finish.
A newcomer needs no nonexistent earlier games. Cartoon surfaces, non-graphic
skeletal violence, adult double meanings and physical jokes carry the tone.
Innuendo belongs to situations and character relationships, not a stream of
arbitrary renamed buttons. Headless expression precedes speech. The sword stays
hilt-first in the pelvis; arm acquisition does not erase that identity.

The game serves Pat and friends privately. It needs no account, network service,
external art/audio request, public host or release pipeline. Desktop keyboard/
mouse and Xbox controller are complete control paths; unfolded Fold7 touch is
the preferred handheld path. D: folded touch retains all progression actions
with a readable compact layout until Pat chooses a narrower expectation.
Accessibility includes readable text, remapping/help, independent audio controls,
pause, camera control, low-input-pressure alternatives where appropriate and
safe retry. No progression requires precise timed dialogue input or menu dexterity.

**Finished means all of the following together:** coherent opening-to-ending
offline playable, every mandatory acquisition usable before its dependent gate,
all counted optional work attainable after the ending, meaningful normal first
100% play of at least 30 hours without padding, stable saves and required input
paths, original cohesive art/audio, minimal actual play evidence, and honest
remaining hardware/owner acceptance reporting. A source patch, spec, many checks,
long coordinate distance or a displayed timer cannot satisfy this contract.

P53/P54 make **full console-release quality** the breadth/depth/polish bar for
this private offline game. They do not authorize public release or a console
port. Focused tests do not imply a small game. A sparse prototype, one upgraded
region or several beta levels are usable checkpoints, never final delivery.
Only Pat can accept the full game. The board compares current content against
the actual reference games by category and names each gap's production owner.
Use existing documented mechanics and witnessed footage with exact timestamps
and edition limits; a chapter label is not watched play and short samples do
not establish a whole-game or duration comparison.

## 2. Whole-game route and unlock graph

Existing opening order remains The Big Finish -> Causeway -> Dead End -> Francis
and railway -> Belfry/Nose Fur Alpha 2 and Wing -> Old Flame/Lilith and Heart On
-> World's Edge. World's Edge ends the opening act, never the whole game.
Necropolis/Financial Crypt and the timber expedition make the larger society
reachable. The forest, city and the later paired regions remain revisitable.

```text
Big Finish <-> Causeway <-> Dead End / interiors / Plot Twist
                               | Francis / legs / railway
                               +-> Works / bat / Wing -> Lilith / Heart -> World's Edge
                               +-> Necropolis <-> Financial Crypt <-> Mourning Wood
                                      |                    |              |
                                      |                    |         original arms
                                      |                    |         and haul return
                                      +-> Scareground <-> Industrial production region
                                      +-> Dead Sea Resort <-> Bone Appetit
                                      +-> Bone Chilling Heights <-> De Nile
                                                        |
                                      resolved regional routes and companions
                                                        |
                                              The Great Beyond
                                                        |
                                        original antagonist / final skull
                                                        |
                                          Big Finish return and free play
```

D: all three later pairs can be entered after the greater-world route is open
and their immediate stated capability is available. Within a pair, either
ordinary entrance remains usable. Completion of one region can change a
neighbor, but cannot retrospectively lock its first route. The finale has an
explicit dependency record; no hidden score threshold or arbitrary collectible
quota replaces understanding the world. Door transitions may bridge authored
regions, as in the existing interior contract, with a visible departure,
recognizable arrival, safe facing and return. They are not unexplained menu jumps.

The three proposed exact pairings are D: Scareground/Industrial,
Resort/Appetit, Heights/De Nile. The first pairing already has Pat's specific
direction. Its denied old artifact stays quarantined. No worker opens, rehosts,
copies, derives from or reroutes it. New Scareground production requires an
independent source implementation under this assignment and a permitted preview
target; resemblance cannot be used to disguise the denied artifact. Preserve
the old source/receipt as history, never claim its missing visual acceptance.

## 3. Complete destination specification

Budgets retain the master map: **31.25 planned hours at normal first 100%**,
composed of 12.50 direct, 8.00 additional exploration and 10.75 additional
completion work. Only 30-hour minimum is binding. These are allocations for
distinct designed play, not measured delivery. Each activity needs a route,
interaction, feedback, consequence and a reason to return. Discovery and ordinary
attempts count; idle time, forced waits, grind, repeated solved travel and retries
counted as new content do not. If real play is short, add depth and distinct
activities, never lengthen corridors or require duplicates.

### Opening and Dead End | 3.25 planned hours

Retain the visible lost final fight, torso escape, lumbar/Rev and pelvis-sword
acquisition, Francis catch/reunion, rail choice, bat fight and Wing, Lilith's
double-wave lesson and useful Heart reward. Familiar friends become persistent
characters. The player must use each restored action physically before being
asked to combine it with another. Current C0 is a bounded opening, not the full
allocated experience.

- Extend the town as a compact playground around the public square, rail yard,
  pub, residence, well, roofs and Plot Twist. Keep recognizable silhouettes and
  sightlines; do not add acreage merely to lengthen walks.
- Pub work uses actual rooms, stock/serving objects and a short service route;
  the body-sized hatch becomes an earned alley return. Preserve existing favor
  identity. A later arms interaction must add a changed physical task, not rerun
  the same count with a new label.
- Residence shelves/attic and chimney/parcel routes form different first and
  Wing-return paths. A hidden room or resident response supplies a finite payoff.
- Plot Twist retains the useful sculpted common and body-shape play while the
  rejected Bell Gardens identity stays retired. Develop actual plot-inspection
  interactions from existing social purpose; no new bell mechanics or disguised
  reskin. Any legacy internal save keys stay compatible.
- Arena overlook, rail scenic/working choices and post-friend conversations
  reward a return. Late restored anatomy can reach an earlier visible perch or
  manipulate an object with a concrete payoff, without making the first exit
  require future abilities.

Opening exits: postal route to Necropolis after Francis, Works railway and
World's Edge after Lilith. Every exit has a safe local return; defeating a friend
cannot trap the player behind the arena gate. Opening completion remains a
distinct saved milestone after the full ending is introduced.

### Necropolis and Financial Crypt | 4.25 planned hours

The full-game social hub grows around working postal, receiving, bank and rail
spaces. Canal order, roof order, Mabel's permit, Counting Room lift, ledger stair,
Wing bookrest and forest root return retain their existing meanings. WP-NR1 adds
the exterior book-hoist cues and separate Heart On parcel reward. That exact
assignment belongs to C; no other lane duplicates its two components.

New hub work must give residents concrete needs: a damaged connection to reopen,
an object to return through different body-sized paths, a public interior whose
roof/side exit changes later travel. D: organize additional work around station
concourse, residence courts and an inhabited archive connected to existing
streets. Their mechanical purpose must differ from the existing two postal
orders. Do not create another permit collection quest or counters to check off.

First visit teaches landmarks and exposes upper routes. Wing reaches Receiving;
Heart opens the parcel nook and timber expedition; forest roots make the return
geometrically different; arms later allow one handling shortcut or interior
rearrangement. A companion can change one service route without becoming a
universal key. Public paving remains navigable during all progression states.

Hub entries to new pairs are independently readable and leave existing doorway
interaction priority intact. Reserved initial seams: CK near `(134,0,-61)`, HN
near `(190,0,-61)`. Source-side regional workers and receiving assembly owner M
must acknowledge the exact endpoints and their recorded evidence state. Do not overlap Quay parcel, bank
hoist, old forest entrance or the old pair's reserved city approach.

### Mourning Wood | 4.00 planned hours

Preserve the permit + Heart timber door, lower water/root work, crown route,
Wing-supported high paths and persistent city return. Expand from a known
landing through distinct water, root and canopy spaces with inhabited purpose.
Local work concerns living-with-the-forest and physical transport, not an
unrelated ancient ruin or generic glowing forest cure.

Native forest inhabitants are required content under P53. AC owns this world/
forest continuation after the usable arms/combat checkpoint. The cast has
different physical roles in nursery, water/root transport, canopy and inhabited
root spaces; the approved atlas's sentient trees, mushrooms, woodpecker and
woodland society are source directions, not a fixed final cast. Each substantial
character connects to an actual local problem, usable reward/route and visible
or conversational change after the player acts. Later arms, Wing or a shared
specialty should reframe a remembered problem or reveal a distinct return,
without undoing first-visit progress. A line dispenser is not a completed
character. Existing Dead End dialogue remains its current owner's work and
does not substitute for forest society. New names and plot choices remain
reversible until Pat accepts them.

D: original arms are found in the deeper forest. AC owns a separable source
placement, visible arms, `ac_grip` capability/Muscle Memory and first haul use.
An earlier visible crossing becomes a direct route after a real hauled object
changes position. Grounded grip is the first implementation; swing is not
advertised before it exists. The original crown/city routes stay available.

Further authored work: low torso route under a working root structure; optional
canopy journey with a different exit; an inhabited pocket reachable from below
after the upper discovery; a companion-assisted transport choice with its own
payoff; a late equipment return that changes movement through known terrain.
These are distinct objectives with persisted outcomes, not repeated seed orders.
No mandatory grip gate may precede the arms source. Pat may move recovery to
Industrial without forcing a rewrite of the common arm capability.

### Scareground | 3.00 planned hours

An operating amusement place with workers, visitors and machinery, not a parade
of combat rooms. Independent new production should connect an ordinary public
first visit to a working-side return using genuine player motion and authored
ride/service routes. The player understands how routes join before optimizing
them. Reuse the shared cart motor and available choices, never a second movement
engine or a menu that pretends to be a ride.

Core work: an attraction with physically distinct routes and safe unloading;
public access to a local practical problem; torso speed route with a readable
recovery lane; vertical Wing or arms return around operating equipment; a
maintenance connection to Industrial that changes work on both ends; finite
discoveries about the place and its inhabitants. Rewards change access or play,
not a ticket grind. First passage cannot require the later factory improvement.

The prior C1 candidate is not the starting source or preview for this production.
Its exact scope/receipt remains recorded separately. The independent source boundary
for Campaign04 is the five-file fresh recovery `2a8444f9d9ebf3158aa3272e13b127a60c50796e`.
Its selective reception and corrections are recorded in the [Campaign04 receipt](checkpoints/connected-campaign-04-20261205.md).
The denied C1 source/artifact was not inspected or used. The bounded attraction,
seat-dispatch problem and earned returns satisfy part of this regional contract;
the full scope and planned duration above remain unfinished.

### Industrial Reanimation | 3.00 planned hours

Retain the actual fitting line, torso hood/rotor, standing release, magnetic
clutch, optional Yard freight, maintenance rediscovery and Wing fan inspection.
Extend into a production floor with workers and actual machines whose roles are
readable from geometry and movement. The original pocket is not repeated as a
new prerequisite.

Different tasks use material transport, body configuration, a handled object,
power/drive routing and inspection from another height. A resolved machine
changes a public/working route and the Scareground connection. An optional
specialization extends an existing capability rather than selling the same
upgrade twice. D: later clutch handling can improve traction on explicitly
authored compatible surfaces; global magnetism is not implied. If arms move
here by Pat's choice, this floor supplies the safe source/tutorial and the
forest receives the early return payoff instead.

### Dead Sea Resort | 3.00 planned hours

CK owns the paired first section now: recognizable shore arrival, cliff path,
service court and connected kitchen route. The larger region combines coast,
caves, submerged routes and inhabited leisure/service spaces. The skeleton does
not need a breath meter; entering water must still give controllable depth and
an obvious return route.

D for later shared implementation: a removable ballast/propulsion specialty
changes sink/rise behavior through existing movement/jump context. It has a
safe shallow lesson, visible attachment/HUD state, explicit reset at exits and
an early seabed vista that becomes reachable later. No underwater mandatory
content ships before real controls, camera, recovery and saves work. CK's first
section remains playable using existing abilities meanwhile.

Other distinct work includes shore salvage with a practical destination, a
cliff/cave loop approached differently with Wing, a service delivery that opens
the Appetit route, an inhabited interior with a second exit and a changed return
from the kitchen. No repeated fetch cargo on the same solved route. Water depth,
hazards and safe surfaces must be visually distinguishable on touch screens.

### Bone Appetit | 2.50 planned hours

Connected with Resort through supply/service spaces. Oversize kitchens create
different body-scale paths: small torso service gap, standing prep surfaces,
Wing crossings over heat and handled equipment after arms. The player works on
physical ingredients/equipment and routing; no detached cooking minigame or
recipe spreadsheet becomes the main game.

Distinct objectives: reopen a service passage from its working side; move an
obstructing useful object to create a route; cross a changing heat/work cycle
with clear safe rest points; reach a tucked pantry/interior from a later tool
approach; resolve a local worker problem that changes the return to Resort.
Humor follows chefs' actual interest in skeleton stock and the hero's lack of
flesh. Keep a normal safe entrance/exit even before the supply shortcut opens.

### Bone Chilling Heights | 2.75 planned hours

HN owns the first sculpted ascent/downhill/channel connection. The larger region
contrasts uphill observation, high sheltered routes, momentum descent and a
different lower return. Snow, ice and steepness must have truthful movement and
feedback; white materials alone do not prove ice physics. Any traction change
belongs to the shared runtime owner and explicit authored surfaces.

Core work: legible approach to a summit/work site, alternative sheltered route,
a controlled downhill chain with recoverable mistakes, a cave/ridge visible
earlier but reached from the descent, and a changed meltwater path that becomes
the meaningful De Nile connection. Wind/Wing and grip may add optional lines;
no mandatory unknown ability. The return should avoid repeating the full climb.

### De Nile | 2.75 planned hours

HN pairs the tomb/daylight route with the Heights channel. Changing a physical
path must be visible in both render and collision and persist through exits and
reloads. Public burial work and inhabitants give the place purpose beyond an
unexplained tomb puzzle. Do not default to light-beam/resonance/crystal keys.

Core work: a readable first chamber with a safe route back to daylight; different
body-scale passages, one useful shifted structure/water route, an upper revisit
entered from Heights, a second exit that makes a previous obstruction meaningful,
and an optional occupied chamber with its own payoff. Solved states remain
solved. Quick conditions or sand movement require actual physical rules and
recovery, never decorative hazard textures. An alternate solution is welcome
when it follows an existing capability rather than a one-off exception.

### The Great Beyond and ending | 2.75 planned hours

D: the final approach is in The Great Beyond; the epilogue returns to The Big
Finish. Alternative sent asynchronously: finale at The Big Finish itself.
The existing tall cloaked antagonist stays unnamed until Pat selects identity
or the authored scenes justify a provisional one. No new predecessor plot,
secret family relation or abstract world-ending force is invented to fill space.

The final region uses observable gravity/trajectory changes and functional
observatory machinery to recombine known moves. No free-form planetary engine
is required: local bounded launch/float surfaces with predictable landings are
enough if they really change control and route reading. A safe lesson precedes
any mandatory traversal. All exits restore normal movement state.

Final sequence: reach the antagonist through regional consequences and companions;
use torso momentum, standing/arms handling, Wing and Heart in authored encounter
phases with distinct physical opportunities; overcome the character who took
the hero apart; recover the skull **last**; show visible reassembly and earned
speech; resolve the present conflict and the Lilith/friend thread without
requiring knowledge of older games. Do not replace a last encounter with a
flag-check gate or a long health bar.

Save ordering must make defeat/reward/reconciliation/credits repeat-safe.
Reload during the sequence repairs missing reward state or resumes safely.
Credits can be replayed, Continue returns to free exploration, all completed
regional changes persist, and remaining counted content is reachable. D:
return to the original lost arena demonstrates the transformed hero and gives
friends a current scene; no second postgame continent or mandatory grind.

## 4. Abilities, anatomy and combat contract

| Acquisition/state | Source and first real use | Return/application | Disposition |
|---|---|---|---|
| Ribcage/pelvis, roll/bounce | Start at lost arena; escape with visible rolling body | Low service routes, momentum and configuration puzzles stay useful | Existing, preserve |
| Lumbar/Rev | Opening rubble and taught charge/release | Slopes, obstacles, speed routes with controlled recovery | Existing, preserve |
| Pelvis sword/Poke | Causeway; real hit and readable cooldown/aim | Progressive handling and contextual followups; pelvis identity retained | Existing plus required evolution |
| Legs/stand-collapse | Francis reward, safe high/low route | Standing reach versus torso speed/clearance, midair transitions | Existing, smooth across devices |
| Railway | Francis reunion, distinct route/fork and safe unload | Settlements and earned travel returns | Existing motor, extend graph deliberately |
| Wing | Bat reunion; second jump/glide then necessary use | Roofs, inspection, canopy, cliffs, high optional routes | Existing, preserve legal buffered actions |
| Heart On | Lilith; two real world gates and useful attraction | Parcel latch, forest objects and region-specific physical interactions | Existing, one shared action/vocabulary |
| Magnetic clutch | Industrial fitting, resist moving belt while folded | Existing freight and maintenance; later compatible surfaces | Existing; extensions explicitly scoped |
| Original arms, `ac_grip` | D forest source; AC safe visible haul lesson | Changed crossing, handling and later contextual combat | Source placement separable; actual candidate/evidence in board |
| Ballast/underwater specialty | D Resort shallow course after shared control implementation | Seabed/salvage and flooded kitchen service route | Specified default, not yet implemented |
| Companion cooperation | Post-opening story arrivals, contextual command lesson | Different regional physical opportunities, companions retain independent lives | Required later full-game feature, unimplemented |
| Final skull/speech | Final antagonist resolution after other core body | Epilogue/free-play responses; no earlier skull-only gate | Implemented GB02 candidate in Campaign01; connected simulation proof, native whole-ending and Pat acceptance open |

D combat progression: keep responsive starter Poke, add an arms-enabled short
followup chain and a directional/contextual handling attack, then use these in
distinct enemies/encounters. Existing Attack remains the primary action; no
move is shown in help until simulation, geometry/hit, animation, feedback and
usable inputs exist. A held charge or airborne variant must not steal Jump,
Heart, Form or Interact unexpectedly. Cooldowns/queues survive input-device
switches correctly and clear on interrupted play. Avoid replacing all gameplay
with combat, and keep torso-specific attacks useful after arms.

Core ownership persists when pieces detach or form changes. A low ceiling
rejects unsafe assembly with honest feedback; no invisible upright collision
inside a torso render. Animation can ease between forms while the actual
collision and capabilities change at a defined legal point. Momentum retention
is deliberate and clamped to safe existing behavior. Falls, doors, rails, pause,
viewport changes, death and Continue clear transient interaction state without
losing durable bones or rewards. No damage-disassembly default is selected yet;
current ribs-health recovery remains until a coherent optional design is proven.

## 5. Companions, society, narrative and audiovisual production

D companion foundation: one active companion selected through an existing-style
accessible conversation/menu; one contextual command using Interact near an
eligible object. Francis handles power/heavy transport, the bat offers aerial
recon/carry opportunities, Lilith extends attraction/supernatural interaction.
Each first command produces a real visible environmental consequence and has
clear limits. They travel through doors safely, do not block collision/camera,
have a supported wait/recall behavior and keep their existing home interactions.
No silent replacement of Heart On or globally required unseen follower.

Dialogue serves the current place, task, relationship or change. NPCs react to
restored body and resolved local needs. Signs reinforce a physically legible
route, never compensate for an inaccessible target. Keep headless hero expressive
but silent until the final skull. Write only necessary predecessor references
and record their actual on-screen implication in CONTINUITY. Required final
story resolution is not an excuse to canonize unapproved names or personal data.

All art and audio are code-generated, original and coherent with existing
characters. Each destination needs a distant landmark, an entrance silhouette,
materials readable as physical behavior, inhabited details and changing-state
animation. Avoid identical boxes with different colors, default repeated ruins
or ornament with no route purpose. Compare actual play views at normal cameras,
wide/compact touch sizes, and during movement. A beautiful mockup is not evidence.
Retain melodic region identity and encounter/friend motifs; add music/ambience
that changes with actual state without masking cues. Listening/physical feel
cannot be signed off through a mocked audio clock.

## 6. Shared engine, input, save and connection contracts

One Vite/TypeScript/Three.js engine with actual WebGPU and supported WebGL2
fallback, one Game, one Player motor, one action layer and schema-1 persistence.
The C0 source is the baseline, not a version-label guess. No worker installs a
parallel scene engine, save library or build framework. New domain modules may
use small additive integration hooks with explicit owners; shared refactors
must preserve all consumers and be justified by observed gameplay.

| Intent | Keyboard | Xbox | Touch | Rule |
|---|---|---|---|---|
| Move/look | Existing keys/mouse | Sticks | Stick plus look area | Camera relative, simultaneous input retained |
| Jump/Wing | Space/hold | A/hold | JUMP/hold | State determines bounce/airjump/glide, no ghost queue |
| Attack | F / existing mouse action | X | POKE/current attack | Same accepted edge and feedback across devices |
| Charge/brake | Shift | RT | REV | Current form and compatible surface determine effect |
| Interact/grip/companion context | E | B | Existing context control | Readable priority and label; no duplicate hidden button |
| Heart | Q | Y | HEART | One actual capability, common cooldown and effect contract |
| Form | C | LB | FORM | Legal clearance, visible anatomy and durable ownership |
| Lock / recenter / pause | Tab / V / Esc or P | LT / R3 / Menu | LOCK / CAM / pause | Existing binding/remapping preserved |

Menu focus, confirmation, device switching and touch pointer cancellation are
part of play. Fold/unfold, blur and orientation changes must release stale held
state without dropping current progress. Fold7 and physical controller results
are recorded as observed or unverified, never inferred from browser key events.

Schema 1 retains checkpoint, bones/skills, friends/stations, collected/lore/
tutorial IDs, flags, completion, form, health and play time. New progress uses
stable namespaced IDs in existing collections. Keep `complete`'s existing
opening meaning; a future full-game final flag and completion register are
separate, explicitly integrated concepts. Do not reinterpret old saves as a
finished full campaign or renumber collectibles.

Candidate packages use isolated profiles and one validated primary/backup source
pair, preferring valid local state. Corrupt bytes are preserved; independent
lane progress is never unioned. Original C0 and personal saves stay untouched.
AC uses bone `arms`, capability/skill `ac_grip`; other AC flags/content use `ac_`.
CK uses `ck_`, HN uses `hn_`; Quay's two approved existing IDs remain unchanged.
Final combined profile/identity belongs to assembly owner M and is pinned at
packaging, not guessed from component filenames. Ending reward transactions and
optional reward collection are repeat-safe through interruption/reload.

Every region receipt declares both endpoint owners; entrance prerequisites,
positions, facing, checkpoint and input state; first route; earned return;
persistent IDs; failure/exit path; source/package identity; exact evidence and
unverified acceptance. Current cross-team ownership and reserved coordinates
live only in the master board. A parked branch is not an active worker.

## 7. Completion register and duration evidence

Register unique story resolutions, regional work with persistent consequences,
major anatomy/equipment, finite pickups, intended discoveries and approved
challenge completions. Count each once. Existing finite IDs remain; totals are
derived from registered content, not hand-typed marketing numbers. Show regional
progress without spoiling secrets. Currency grind, all dialogue variants,
repeated challenges, Legacy Jank toggles and retired material do not add 100%.

Each region needs a small authored inventory tied to actual implementation IDs,
estimated unique player actions and observed route receipts. Budget reductions
or gaps are explicit. Human normal first-play evidence is needed to establish
the 30-hour floor; a fast expert replay is useful for reachability, not duration.
Keep direct, exploratory and 100% clocks distinct. No component currently proves
its multi-hour allocation. Do not stop at an opening-to-ending short skeleton
and label it the complete required game.

## 8. Production sequence, evidence and independent selection

Current consolidation update, 5 December: Campaign04 retains the Campaign03
assembly and receives the independently recovered Scareground/Industrial component.
The [original ledger](BRANCH_CONSOLIDATION_20261204.md) and [recovery ledger](BRANCH_RECOVERY_INTEGRATION_20261205.md)
account for all 66 remote refs observed before package reception. The board owns
current receiving state and unfinished product work. The first-wave assignments
below describe production history, not live sessions or missing delivered parts.
P58 requires approval before any new testing; prior evidence retains its original
scope. P59 and Pat's instruction to finish govern this integration and doc update.

The first parallel wave is WP-NR1 (owned by C), CK, HN and AC. C integrates only
the approved Quay components. M owns master specification, contract decisions,
receipt consolidation and eventual full-game assembly; it does not duplicate
the workers' feature implementation. Workers create supported isolated local
worktrees/branches and commit independently. Their first useful delivery is a
playable piece with its source, evidence and remaining work, then they continue
within the full assignment. Later waves complete the city/forest depth,
independent Scareground/Industrial production, underwater/companions/combat,
Great Beyond/finale, art/audio and real integration gaps.

Use one source commit per selectable component and separate packaging/receipt
where useful. Preserve the previous candidate and exact baseline as recovery
points. State include/exclude hunks, dependent APIs and unresolved integration.
No whole branch copy that overwrites newer shared behavior. All commits use the
repository's GitHub noreply identity. No automatic test hooks or unauthorized
public push, default-branch merge or deployment. Pat's current approval covers
this consolidation's integration branch and development master GitHub update;
it does not cover main integration, deployment or testing.

Package only when the requested artifact needs packaging. Type diagnostics are
optional, never an integration or commit gate. Any tests, replay or native play
used as delivery verification require Pat's explicit prior approval of the exact
scope. Choose the smallest current unresolved delivery question, reuse applicable
evidence and stop when it is answered. Source changes alone do not require reruns.
Keep design documents and actual gameplay visuals beside implementation evidence.
Do not manufacture screenshots with image generation or label teleports/flag
injection an end-to-end playthrough. An approved synthetic-progress check can
isolate a return state when labeled honestly.

The harmless sample receipt proves a supported private loopback browser method
on new authorized content, not a game's renderer or the denied artifact. Any
new artifact uses its own permitted target. When approved for that delivery, bounded play evidence can cover
first entry, changed return, exit, reload and visible outcome. Owner/hardware
acceptance, art judgment, listening and 30-hour measurement stay distinct from
component checks. Useful independent production continues while those questions
are unresolved; no fake finished state is substituted for the missing evidence.

## 9. Reversible choices sent through Lilith

| Choice | Working default and why | Concrete alternative | Effect of later change |
|---|---|---|---|
| Arms source | Deeper Mourning Wood, making early roots/canopy worth revisiting | Industrial recovery and practical tool handling | Move source/tutorial data; keep shared arms/grip capability and relocate the return payoff |
| Finale site | Great Beyond confrontation, Big Finish epilogue | Big Finish confrontation after Great Beyond approach | Retarget final encounter/arrival; preserve final skull order, transactions and free exploration |
| Later pair order | Hub choice among available paired routes | Stronger authored teaching order | Change declared entrances/prerequisites, not saved accomplishments or force repeated quests |
| Folded Fold7 | All actions usable in compact layout | Safe basic folded operation, unfolded primary | Adjust layout/acceptance envelope; no silent loss of a progression action |
| Side-content accounting | Unique finite meaningful work and discoveries once | Pat may edit specific counted categories | Change register explicitly with save migration notes, never inflate time with grind |

No response is claimed as approval of a particular creative choice. P50 permits
these logged defaults while the questions remain asynchronous. Decisions arrive
through teams -> M -> Lilith -> Pat and return to the board/PDD with provenance.
