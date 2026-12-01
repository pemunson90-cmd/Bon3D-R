# Bon3D/R: design baseline of the built slice

## Separate B2 candidate, 2026-12-01

The accepted slice description below is preserved. The unintegrated `codex/bon3d-interiors-20261201` candidate adds `?interiors=1`: Stiff Upper Lip's three-bell torso lane and House Tab (rib refills plus Yard Road exit), and The Borrowed Room's ramp, standing jump and attic Latchkey (Pub Lane exit). Both have an unconditional front return door. Rooms are separate cached scenes with local coordinates and larger footprints than their existing exterior buildings. Ordinary inputs drive them. The old outdoor cellar and its fifth rib stay intact; 40 fragments, 3 Funny Bones and 2 mementos stay intact.

Room location is an optional v1 save extension; durable rewards are namespaced flags. An isolated candidate save slot imports an existing valid save once. Returning through a door uses its authored destination, while death or Restart Checkpoint uses the unchanged outdoor checkpoint. See [B2_INTERIORS_CANDIDATE.md](docs/B2_INTERIORS_CANDIDATE.md) for actual evidence and limitations. No owner acceptance, integration or deployment is claimed.

Condensed from [`docs/Bon3D-R_PDD_v0.3.md`](docs/Bon3D-R_PDD_v0.3.md). This describes what the slice
actually contains. Labels follow the PDD: **P** = Pat's binding decisions, **D** = defaults taken
during the build (all logged in [`DECISIONS.md`](DECISIONS.md) and reversible).

## Scope

The full three-boss opening act (PDD §1.3, §9.3 "Must"): title, opening defeat, torso tutorial,
Francis, the Franken Line with a fork, Belfry Works, Nose Fur Alpha 2, the Bone Wing, wing routes and a
return shortcut, Lilith, her reward, a physically opened world gate and a slice-complete state, then
free exploration. Platform: HTML + three.js 0.187.0 with a WebGPU backend, WebGL2 fallback (P13, P24).
All content generated in code (P13).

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
ground accel 18, decel 22, air accel 8; torso bounce 6 m/s (0.82 m), standing jump 8 m/s (1.45 m),
extra jump 7.5 m/s; coyote 0.10 s, jump buffer 0.12 s; rev 0.7 s wind-up, 7.5 to 11.5 m/s launch; glide
1.5 m/s fall, 6 m/s forward, 3 s; walkable slope 48°; camera distance 5 m (3 to 7).

Health: four Spare Ribs (five with the cellar upgrade), one lost per hit, one second of
invulnerability. Zero ribs or a fall returns to the last checkpoint at full health with everything
permanent kept and the current encounter reset.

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

## Continuity

Predecessor lore is written only as scenes need it and recorded in
[`docs/CONTINUITY.md`](docs/CONTINUITY.md) (P23). The villain has no name, face or motive (P/Q).
