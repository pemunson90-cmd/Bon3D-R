## Local recovery and legibility candidate

Boot failure/device loss now expose native retry and WebGL2 recovery choices. Lilith double-wave charges reflect the existing authored timers. Footer hints have a 12px minimum and full-opacity text. Attack timing, abilities, controls and saves unchanged. [Static verification limits](docs/checkpoints/recovery-lilith-20261202.md).

## Local hardening, 2026-12-02

Dead/frozen/knocked players discard queued jumps. Viewport interruption clears gestures and edges; held controllers resume after neutral. Stale save sessions reject writes after detecting another session changed either slot, with explicit reload feedback. Campaign/factory content unchanged. [Local evidence](docs/checkpoints/input-save-hardening-20261202.md).

## Industrial readability, 2026-12-02

Existing factory arrival previews three permanent inspection frames with floor projections. Earned airflow raises animated cream/navy vanes toward matching upper-belt landing marks. Footprint, progression and controls unchanged. [Checkpoint](docs/checkpoints/industrial-readability.md).

# Bon3D/R: design baseline of the built slice

## Industrial second payoff, 2026-12-02

Industrial Air 03 adds a Bone Wing revisit to the existing catch bay. Three consecutive airborne inspection markers permanently enable a grated extraction fan, its animation and updraft. Landing or timing out cancels only the attempt. The lower recovery floor now launches the player onto the upper conveyor, including after reload. This inspection is excluded from town favor and guest-badge counts. All existing updrafts retain their prior behavior; only the new fan has a saved activation requirement. [Checkpoint](docs/checkpoints/industrial-second-payoff.md).

## Local industrial region, 2026-12-02

Industrial Region 09 adds the atlas's Industrial Reanimation fitting line after Francis. The 4 m/s sizing belt has 1.3 m clearance; the body drive requires torso and the upper release requires standing. The persistent magnetic clutch reduces opposing belt transport to 12 percent while folded. The 8 m/s upper return and optional material-return duct demonstrate its use. A shallow catch floor and return ramp provide failure recovery. The earned Yard winch connects to the existing Works station in both directions. An optional inside catch opens a two-way maintenance passage. Travel uses the existing fade/door transition, not an animated lift or rail ride. [Current playable and verification limits](docs/checkpoints/industrial-region-20261202.md).

No quay framing, existing atlas destination, opening boss sequence, old collectible total or core-bone progression changed. The clutch is provisional equipment, not a recovered core bone. Existing controls supply move, form and Interact. The title, equipment log, visible attachment, machine state, gates, sound events and save flags describe the same progression.

## Provisional forest expedition

The tributary uses the existing Heart On action to grow two persistent, walkable connections, first at the forest creek and then between the Financial Crypt bank and Receiving roof. [Playable scope](docs/checkpoints/mourning-wood-20261202.md)

## Plot Twist local build, 2026-12-02

The Repossession Grounds use the existing timed form course. Plot Inspection has an 85-second limit, a health refill, a favor and a return draft. The locked draft names the inspection. The separate local HTML includes the inspector, markers, mast and calipers. The branch retains the terrain, checkpoint, save IDs and the cylindrical caliper collider. The [continuation note](docs/checkpoints/dot-plot-twist-20261202.md) gives the measured geometry and playable evidence.

## Historical Preview 4 baseline

Current implementation: **v0.2B preview 4**, 2026-12-01, governed by the amendment in
[`docs/Bon3D-R_PDD_v0.4.md`](docs/Bon3D-R_PDD_v0.4.md) and its preserved v0.3 baseline. This describes what the slice
actually contains. Labels follow the PDD: **P** = Pat's binding decisions, **D** = defaults taken
during the build (all logged in [`DECISIONS.md`](DECISIONS.md) and reversible).

## Scope

The full three-boss opening act (PDD §1.3, §9.3 "Must"): title, opening defeat, torso tutorial,
Francis, the Franken Line with a fork, Belfry Works, Nose Fur Alpha 2, the Bone Wing, wing routes and a
return shortcut, Lilith, her reward, a physically opened world gate and a slice-complete state, then
free exploration. Platform: HTML + three.js 0.187.0 with a WebGPU backend, WebGL2 fallback (P13, P24).
All content generated in code (P13).

The preview integrates v0.2A refinements and a bounded v0.2B expansion. Preview 1 was committed by
Dot at `07f9a86`, preview 2 at `f3363cf` and preview 3 at `64a5dd0`. Preview 4 grows an existing route
under Pat's direct expansion instruction, then addresses rail turnout roots. There are 18 passing
current checks across terrain, additions and one completionist campaign path. Prior evidence is
reused for unchanged areas. Browser and owner acceptance remain pending. The public deployment was
not changed. Evidence is in `QA_REPORT.md`.

Preview 3 keeps the existing cart model and travel rules, sharing one transform for simulation and
rendering, adding parked tub/wheel collision, and grounding arrivals at both stations. Controls help
can show all supported devices; keyboard menus expose focus and values, and rebinding reports swaps
or cancellation. Existing actions, settings defaults, save schema and identities remain unchanged.
Music keeps its existing compositions and cue priority, with separate scene, duck and user gains,
echo through the music mute, continuous crossfades and audio-clock handling of rail clacks/suspension.
These are functional integration results, not a claim of observed rendering or listening quality.

Preview 4 expands the Common footprint from 1,502.5 to 3,770.5 square metres. Bell Gardens connects
the existing copper-bell ridge and Quiet Corner with a 112.68 m scenic ridge route and a 44.29 m
meadow alternative, plus a crosswalk. Both body forms can traverse the paths without a Wing. The
Bell Tender's Round uses recovered Legs to alternate rolling and standing; completion restores
health, earns a fifth available local favor and opens a return draft to Dead End. The old three-favor
guest badge threshold stays unchanged. A new checkpoint, wind harp, bell flowers and mechanical
keeper route card make this a place to use, not an atlas or separate transit prototype.

At the existing rail fork and merge, compact 0.45 m swept steel throats connect the independently
oriented rail ends. Their graded surfaces preserve the authored graph and avoid a large flat deck
through the lower express route. Simulated wheel paths are supported; real rendered appearance
still needs acceptance. No rail controls, routes, speeds, station IDs or pickups changed.

## Dead End expansion

| Place or activity | Availability | Result |
|---|---|---|
| Stiff Upper Lip interior: A Short Shift | Torso, before Francis | Timed service-hatch stock count; alley loading hatch shortcut |
| The Longest Attic: High Shelf Inventory | Legs; room and normal exit accessible earlier | Shelf jumps and catwalk; parcel chute shortcut |
| Last Orders Green: Rib Rally | Torso, before Francis | Low circuit around the Bone Dial landmark; lift to the crest |
| Last Orders Green: Last Flight | Bone Wing, standing | Double jump, glide rings and a landing on an isolated perch; return draft |
| Bell Gardens: Bell Tender's Round | Legs; both walking paths accessible earlier | Alternate torso and standing, restore ribs, unlock a return draft to Dead End |
| Guest badge | Any three of the five favors | Pause-menu return to Dead End outside fights, rail rides and death |

Two interior rooms, nine explicit travel links, five activities and five expansion checkpoints are
authored. The commons has a lower rolling circuit and a hillside climb with a separate descent.
Rings show the current and next target, the HUD states the required action, and the log records
permanent rewards. Completed activities can be replayed and restore ribs; they add no duplicate
collectible count. Death, Continue and doorway travel clear an unfinished run. Existing save schema
1 stores the new completion flags and checkpoint IDs without changing old collectible IDs.

Last Bell Common and Bell Gardens form a southeast district at x55..147, z5..72. Continuous sculpted ground
forms a low bowl, ridge loop, quiet rear path and two flush town connections. Rendered triangles,
sphere collision and ground normals come from one closed mesh. A copper bell is the landmark; the
area uses Dead End's existing ambience and save model. A visible retaining fence preserves the
station gate. Bell Gardens adds one optional activity, checkpoint and completion flag, with no new
collectible IDs or changes to mandatory progression.
Last Orders Green remains intact to the southwest.

The existing interior layouts now have windows, timber trim, a bottle shelf and attic bedding.
Tapster and The Lodger use the existing interaction/dialogue system and react to the existing
pub/attic completion flags. Their bodies sit outside the activity and doorway approaches.

## Flow

| # | Place | What happens |
|---|---|---|
| 0 | Title, opening | New Game / Continue / Options / Controls. In-engine opening: the obscured villain, the hero's bones flung over the horizon, the torso dropping into a crater. Skippable. |
| 1 | **The Big Finish** (ruined final-boss arena, P25) | Roll, steer, brake, bounce a 2 m gap. First bone (Lumbar Support) restores **Rev Roll**. Rev through rubble, ring the "ring for final boss" bell to open the east gate. Optional: a five-stump climb round the Finale Spire; a block-and-plate vault with a Funny Bone. A high ledge is visible but out of reach. |
| 2 | Causeway | The sword lodges **hilt-first** in the pelvis (P05): **Pelvic Thrust**. Brambles need it. |
| 3 | **Dead End** (town) | Townsfolk with ordinary jobs, shops, the single ray-traced puddle, ankle biters on the road, a Funny Bone turnstile on the pub cellar, a heart-locked cage. |
| 4 | Francis's yard | Boss 1. Reward: legs (**Stand-Up Routine / Fall to Pieces**) and the Franken Line. |
| 5 | **Franken Line** | Ride from Dead End to Belfry Works. Fork: Belfry Express (short, fragments) or Scenic Skull Loop (longer, hop barriers, a Funny Bone). Return trips and quick travel after the first ride. |
| 6 | **Belfry Works** | A pipe only a torso fits, steam jets, a step only legs clear, a lever only someone tall can pull, crushers, ramps up the tower. Optional pen puzzle with two solutions. |
| 7 | The Belfry | Boss 2. Reward: **Bone Wing** (extra jump; glide when standing). |
| 8 | Wingding Terraces | Extra-jump step, two glides, an optional updraft to a perch. From the works overlook the wing reaches the arena's north ledge (third Funny Bone). |
| 9 | **The Old Flame** | Boss 3. Reward: **Heart On**. A lever opens a shortcut back into the arena. |
| 10 | World's Edge | Heart On trips the heart locks, then drags a caged block onto a button. Stepping onto the overlook completes the slice. |

## The body (P02, P11, P14)

| Bone | Kind | Gives |
|---|---|---|
| Ribcage, pelvis | core, from the start | Roll, bounce, brake |
| Lumbar Support | core | Rev Roll (torso only): wind up, launch, smash, ram |
| The Heirloom | attachment (pelvis) | Pelvic Thrust (any shape) |
| Legs | core | Stand up: higher jump, levers, glide posture. Fall to pieces: roll, rev, fit low gaps |
| Bone Wing | attachment (back) | One extra jump in any shape; glide and updrafts when standing |
| Lilith's Kiss Mark | attachment (sternum) | Heart On: pulls loose objects, pickups and pests; trips heart locks |

No skull, no arms. He does not speak (P19). Ownership and remembered skills persist when a part is set
down; using a skill needs the right shape. Standing up is refused where there is no headroom.

Tuning in use (`src/sim/player.ts`, `TUNE`): gravity 22; torso roll 6.5 m/s, standing walk 5 m/s;
torso accel/decel/steer/drag/brake 18/22/32/11/24; standing 34/42/42/34/48; air accel 8;
torso bounce 6 m/s (0.82 m), standing jump 8 m/s (1.45 m),
extra jump 7.5 m/s; coyote 0.10 s, jump buffer 0.12 s; rev 0.7 s wind-up, 7.5 to 11.5 m/s launch; glide
1.5 m/s fall, 6 m/s forward, 3 s; walkable slope 48°; camera distance 5 m (3 to 7).

A moving standing jump can chain into Fall to Pieces and a landing roll, capped at the normal
6.5 m/s torso speed without ram damage. Poke lasts 0.28 s with a 0.5 s cooldown. Optional aim help
considers visible valid targets within 3.5 m and a 35-degree cone, correcting yaw at most 12 degrees
once at attack start. It respects walls and boss vulnerability.

Health: four Spare Ribs (five with the cellar upgrade), one lost per hit, one second of
invulnerability. Zero ribs or a fall returns to the last checkpoint at full health with everything
permanent kept and the current encounter reset.

Checkpoint activation uses a 2.5 m grounded radius, feet-height and traversable-path checks. The
active post remains selected in overlaps, excludes attacking pests from its 2.6 m shelter and gives
1.5 s grace on recovery. All thirteen original checkpoint IDs remain. Station landings and the
World's Edge post were moved within their existing areas; old saves at a gated post without its
prerequisite recover at an earlier safe post.

## Encounters

- **Francis** (3 hits): telegraphed charge that stuns him on a wall or a coil; stomp shockwave to
  bounce over, after which he is winded. Later: both, with a double shockwave. Winnable as a bare torso.
- **Nose Fur Alpha 2** (4 hits): sonar lock then a swoop that leaves him stalled on the floor; later
  falling sparks and two passes; finally a radial pulse from the centre and an overheat.
- **Lilith** (4 hits): closes in for a tail sweep; floats to the centre for two heart-break waves; then
  homing kisses you can pop with the sword, and a blink-and-dash.

Each has an intro (skipped on retry), a closed arena, hit pips, a clearly marked open window (pose,
circling stars, sound and the words "OPEN! HIT NOW"), a reconciliation scene and a friendly state
afterwards. Nobody dies.

## Collecting (P21, P22, P28)

40 bone fragments (exploration counter), 3 Funny Bones (vault puzzle, scenic rail branch, wing
revisit), 2 pieces of memorabilia (lore in the log), 1 upgrade. Two Funny Bones open the pub cellar,
which holds the Spare Spare Rib (maximum health 4 to 5). Nothing on the critical path needs a
collectible.

## Presentation

The target is a late-1990s console platformer (PDD §7.1; Pat's bar: Banjo-Tooie, Ocarina of Time).
The world is chunky geometry with 128-pixel painted textures and **lighting baked into vertex colours
at load**: moonlight with shadows, a coloured pool round every lamp and lit window, darker corners.
Floating islands with rock undersides, timber houses, arches, foliage billboards, fog, a painted sky
over a sea of mist. Four palettes: moss and stone (arena), warm lamplight (town), steel violet
(works), wine and amber (The Old Flame).

Characters are built from lathed and swept shapes with a painted texture sheet each. Francis,
Nose Fur Alpha 2, Lilith and the townsfolk have faces that change expression and mouths that move
while their text types out; the dialogue box shows a matching painted portrait, and the camera turns
to the speaker. The hero has no head, so he talks by rattling. Nose Fur Alpha 2 is a mechanical bat
drawn as Nosferatu: bald dome, tall ears, two front fangs, high collar, and visible nose fur.

Music and effects are synthesised in the browser; each speaker has their own dialogue blip.

Static surface grids now share vertices within each face, preserving hard edges, UV seams, triangle
order and baked colors. Particle records recycle within the existing layer capacities while retaining
their order and displayed transforms. The measured box/cylinder, skirt and wall-dressing subset uses
55.4% less geometry storage; particle records fell 80.3% in the fixed burst check. These are storage
and allocation measurements, not live frame-rate results. The separate opt-in atmosphere candidate
is preserved outside this preview because its menu integration overlaps the active UI lane.

The level-angle camera uses swept near-plane clearance against both collision and opaque decorative
architecture, tests dialogue views of both participants and fades the close hero gradually. The
overhead option remains. The cart's wheel gauge, rider pose and rail joints were aligned. Interiors
have separate fog and ambient palettes; their geometry and activity markers are constructed once.
They reuse the existing town and hollow music; no new music composition is claimed.

Legacy Jank is off by default with separately saved close-up hero pop and loose cart wheel options.
Both are bounded cosmetic approximations with actual source provenance in `src/data/legacy-jank.ts`.
The Custodian and Gourdon comment when their corresponding effect is enabled. Reset to modern
turns the effects off without changing other settings or progress.

## Continuity

Predecessor lore is written only as scenes need it and recorded in
[`docs/CONTINUITY.md`](docs/CONTINUITY.md) (P23). The villain has no name, face or motive (P/Q).

## Connected campaign candidate | 2 December 2026

The local candidate adds the Necropolis postal route and office-to-attic parcel run to the opening campaign. An earned Wing now pays off at a site the player can visit before the bat fight. Reassembling forward carries torso speed into the next move. The six-tick Poke buffer and clearance checks use the original controls. [Candidate and evidence](docs/checkpoints/campaign-wave-20261202.md)

## Local five-feature review candidate

The separate review artifact combines proportional airborne torso steering, Counting Room trolley/wicket/lift, Timber Run destination loads, root-seating feedback and continuous Francis charge geometry. Existing progression, root routes and schema 1 remain. [Current candidate and limits](docs/checkpoints/feature-review-20261202.md). This does not redefine the public baseline or assert owner acceptance.
