# Scareground candidate module

Owned source: `src/worlds/scareground.ts`. Atlas entry 3 only. All names, dialogue,
geometry and numerical tuning are reversible prototype defaults. No canon changes.

## Play loop

Start at `(0,13)` beside the prize booth. Walk north toward a pink launch disc.
There are three parallel lanes at x `-8`, `0`, `8`. Their pins are at z `-5`,
`-7`, `-5`. The discs are at z `4`. Face north and press E / controller X.
Rib Rocket visibly folds the player into torso form and drives the current
direction for 0.8 seconds at 14 m/s. It is a committed burst: aim before launch;
brake cancels it. Use the center lane from z about `2.5` so its longer reach is
within the burst. Side lanes are reachable directly from their discs.

Only an active grounded-height torso burst above 10 m/s strikes a pin. Walking
into it stops against its round footprint and produces a hint. Contact is both horizontal and vertical; jumping above
a pin does not count. A struck pin falls visibly, its eyes and collar disappear,
and a rotating gold ticket appears in its place. Proximity picks up the ticket,
including on the same burst if contact is close enough. The marker reads PAID.
The fallen pieces are decorative and do not obstruct another approach.

Collect all three tickets, return to `(0,15.9)`, and press F / controller B.
The counter and nearby living ringmaster share redemption. Early redemption gives
the real ticket count and a hint; it cannot finish. The hero has no spoken lines.

## Interaction simulation route

Use ordinary input to walk from spawn to x `-8`, z `4`; move north and burst.
Brake after the pin. Move to center x `0`, z `2.5`; move north and burst. Brake.
Move to x `8`, z `4`; move north and burst. Brake. If any ticket was missed,
return to that pin using ordinary movement. Return to x `0`, z `15.9` and
interact. Do not set completion flags or teleport as route evidence.

Minimum bounded questions: empty-counter refusal; walking contact refusal;
actual skill collision earns each ticket; ordinary-input full route completes;
factory reconstruction clears pin/ticket/cooldown state.

## Setting and traversal

Rolling banks give the tiny midway a continuous heightfield rather than detached
platforms. The animated observation wheel, shuttered ghost carousel, striped
lanes, prize counter, festoon flags and bulbs are original primitive geometry.
The carousel and prize booth have matching blocking footprints. The wheel has
support blockers. Lane edging is deliberately low and traversable. It is a
three-lane bite-size attraction, not a full park or a claim of rail gameplay.

World state is per factory instance. There is no campaign/save write, service,
asset import, dialogue API, test hook, or runtime import from the existing game.
Rendering, controller feel, real audio, touch ergonomics and device performance
are unobserved until the parent lane's permitted browser/device acceptance.

## atlas35.3 expansion: After-hours Rehearsal

The world grows from 38 by 40 to 66 by 57 units. The old midway and its three
bowling lanes keep their coordinates and height. New terrain begins outside the
old central footprint: a western bank rises about five units, a northern service
ridge reaches about six, and an eastern ramp descends to the midway. A broad
painted circuit connects both sides, with enough room to line up committed bursts.
The high path has a stitched artificial mountain backdrop and a haunted facade;
the west entrance has a backstage office and living scare actor Milly; the east
return hosts a translucent ghost focus group. These are new candidate scene facts,
not predecessor lore or adopted canon.

The optional goal is separate from the main rosette. Milly hires the player to
perform two directional gong cues, seek the ghost audience's review, and book one
of two shows. Legs choose a quiet Moonlight Matinee with cyan lighting and a slow
observation wheel. Torso chooses a loud Panic Encore with amber lighting, a faster
wheel and livelier ghost motion. Both outcomes complete the same optional goal.
The carousel remains a scenic attraction; SHOW ON does not claim boarding or a
ride controller. No combat, rail riding or new imported assets are implied.

### Exact ordinary-input expanded route

Inputs below are world-space; camera-relative player controls are handled by the
shared input module. Ordinary movement is sufficient between all named waypoints.

1. From spawn or prize counter, go via `(-12,13)` to Milly at `(-24,8)`. Stop and
   press F while grounded within three units. This accepts the rehearsal.
2. Follow the western bank to the first cyan launch pad `(-28,-9)`. Face north
   and press E with movement `(0,-1)`. Continue for 45 fixed ticks, then brake
   for 30 ticks. The burst strikes Understudy gong `(-28,-18)`.
3. Continue to `(-28,-28)`, then travel east along the high ridge to the second
   launch pad `(5,-28)`. Face east and press E with movement `(1,0)`. Continue
   45 ticks and brake for 30. This strikes Encore gong `(14,-28)`.
4. Continue east to `(25,-28)`, then down the eastern ramp to `(26,-13)`. Stop
   and press F by the ghost focus group's review stand. Both cues are required.
5. Return via `(26,9)`, `(18,13)`, `(-12,13)`, then `(-24,8)`. This is a larger
   alternate loop with separate approach and return routes, not a remote menu jump.
6. To choose quiet, switch to upright with Tab if necessary and press F by Milly.
   To choose loud, remain or switch to torso and press F. The choice is final for
   this run; restart reconstructs both gongs, review state, NPC state and show choice.

The full route is safe before or after the main goal. Region skills no longer
check `game.completed`, so root's post-goal exploration can use Rib Rocket. Main
prize redemption still happens only at its counter and does not finish the optional
goal. Optional completion never calls `game.finish`.

### Exact constraints and refusal checks

- Gong contact requires accepted rehearsal, torso, active burst, speed above
  10, horizontal distance below 1.5, feet within 1.1 of local gong terrain, and
  directional dot product above 0.7. Understudy expects north, Encore east.
- Walking into a gong, bursting before acceptance, or a wrong-direction impact
  cannot light its cue. Invalid contact stops the burst and pushes outside the
  gong footprint with an explicit hint; no failure destroys accepted progress.
- Ghost focus group interaction before both cues gives a live remaining count,
  does not grant the review and cannot complete the optional goal.
- Returning to Milly before the review gives the next real step. Airborne or remote
  F cannot accept, collect the review, choose the show or redeem the main prize.
- `optionalGoals()[0]` has stable id `scareground-after-hours`. Its `complete` is
  true only after local return-and-choice. Its progress names the booked show.

This content worker did not run build, tests or browser tools. Root owns the
bounded old-route, expanded-route and branch verification. Physical rendering,
latency, sound, controller and touch observations remain unclaimed here.
