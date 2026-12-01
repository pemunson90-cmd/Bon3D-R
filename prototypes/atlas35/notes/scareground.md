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
