// Bounded B3 play scripts. Only preview fixtures place/grant the player; trials use ordinary motor inputs.
import { Game } from '../src/sim/game';
import { ACTIVITIES, ActivityId, badgeFlag } from '../src/activities/defs';
import { previewActivity } from '../src/activities/prototype';
import { Bot } from './bot';

export function prepareTrial(g: Game, id: ActivityId) {
  previewActivity(g, id);
  const b = new Bot(g); b.idle(0.5);
  b.press('interact');
  if (g.mode !== 'choice') throw new Error(`No trial menu for ${id}: ${b.where()}`);
  b.press('interact');
  if (g.activities?.active?.def.id !== id) throw new Error(`Trial ${id} did not start`);
  return b;
}

export function playTrial(b: Bot, id: ActivityId) {
  const d = ACTIVITIES.find(d => d.id === id)!;
  if (id === 'torso') {
    for (const t of d.targets) b.go(t.pos.x, t.pos.z, { tol: 0.35, guard: false });
    b.brake(); b.idle(0.5);
  } else if (id === 'standing') {
    for (const t of d.targets) {
      b.go(t.pos.x, t.pos.z, { tol: 0.3, guard: false, hold: { jumpHeld: true },
        jumpIf: () => b.p.grounded && b.p.pos.y - b.p.r < t.pos.y - 0.1
          && Math.hypot(b.p.pos.x - t.pos.x, b.p.pos.z - t.pos.z) < 2.5 });
      b.brake(); b.idle(0.1);
    }
  } else {
    b.fly(0, -19.5, { second: false, tol: 0.5 }); b.brake(); b.idle(0.1);
    b.go(0, -19.5, { tol: 0.4, guard: false }); b.brake();
    b.fly(4, -12, { second: false, tol: 0.5 }); b.brake(); b.idle(0.1);
  }
  if (!b.g.flags.has(badgeFlag(id))) throw new Error(`${id} unfinished: target=${b.g.activities?.active?.index} ${b.where()} ${b.g.activities?.message}`);
}
