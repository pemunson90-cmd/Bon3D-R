// Reusable ordered-target trial runner. No terrain, input bindings, motor or route mutations.
import type { Game } from '../sim/game';
import { ActivityDef, ActivityId, ACTIVITIES, badgeFlag } from './defs';
import { dist3 } from '../sim/math';

export class Activities {
  active: { def: ActivityDef; index: number; elapsed: number; hold: number; airborne: boolean; health: number } | null = null;
  message = '';
  reset() { this.active = null; this.message = ''; }
  earned(g: Game, id: ActivityId) { return g.flags.has(badgeFlag(id)); }
  count(g: Game) { return ACTIVITIES.filter(d => this.earned(g, d.id)).length; }
  available(g: Game, d: ActivityDef) { return d.needs.every(n => g.bones.has(n)) && g.player.form === d.form; }
  near(g: Game, d: ActivityDef) {
    const p = g.player;
    return Math.hypot(p.pos.x - d.start.x, p.pos.z - d.start.z) < 1.8 && Math.abs(p.pos.y - p.r - d.start.y) < 0.6;
  }
  cancel(g: Game, reason = 'Trial cancelled. Return to its pennant to retry.') {
    if (!this.active) return;
    this.active = null; this.message = reason; g.toast(reason);
  }
  start(g: Game, d: ActivityDef) {
    if (g.mode !== 'play' || g.activeBoss() || g.deadT > 0 || !g.player.grounded || !this.near(g, d)) return;
    if (!this.available(g, d)) { g.toast(d.locked); g.sfx('deny'); return; }
    this.active = { def: d, index: 0, elapsed: 0, hold: 0, airborne: false, health: g.player.health };
    this.message = ''; g.toast(d.instructions); g.sfx('ui_ok');
  }
  // Shares the baseline nearest-interaction resolver, so activity prompts do not steal nearby signs/NPCs.
  interactions(g: Game, consider: (pos: ActivityDef['start'], range: number, label: string, kind: string, fn: () => void) => void) {
    for (const d of ACTIVITIES) {
      if (!this.near(g, d)) continue;
      const running = this.active?.def.id === d.id;
      consider(d.start, 1.8, running ? 'Cancel trial' : `${this.earned(g, d.id) ? 'Replay' : 'Try'} ${d.name}`, 'activity', () => {
        if (running) this.cancel(g);
        else if (!this.available(g, d)) { g.toast(d.locked); g.sfx('deny'); }
        else {
          this.cancel(g, 'Previous trial ended.');
          g.choice = { title: d.name, description: `${d.instructions} First completion earns the ${d.badge} badge and restores your ribs.`, options: ['Start trial', 'Never mind'], i: 0, cool: 0.3,
            onPick: i => { if (i === 0) this.start(g, d); } };
          g.mode = 'choice';
        }
      });
    }
  }
  step(g: Game, dt: number) {
    const a = this.active; if (!a) return;
    const p = g.player;
    if (g.deadT > 0 || p.health < a.health || g.activeBoss() || g.mode === 'rail') {
      this.cancel(g, 'Trial interrupted. Your earned badges are safe.'); return;
    }
    if (g.mode !== 'play') return; // menus, cards and dialogue never consume trial time
    if (!this.available(g, a.def)) { this.cancel(g, `Trial ended. ${a.def.locked}`); return; }
    a.elapsed += dt;
    if (a.elapsed >= a.def.seconds || dist3(p.pos, a.def.start) > 65) {
      this.cancel(g, 'Trial ended. Return to its pennant for a fresh try.'); return;
    }
    if (!p.grounded) a.airborne = true;
    const t = a.def.targets[a.index];
    const near = Math.hypot(p.pos.x - t.pos.x, p.pos.z - t.pos.z) < t.radius;
    const feet = p.pos.y - p.r;
    const atFloor = p.grounded && Math.abs(feet - t.pos.y) < 0.22;
    let hit = false;
    if (t.action === 'roll') hit = near && atFloor && p.speedH() >= 2;
    if (t.action === 'brake') {
      a.hold = near && atFloor && p.speedH() < 0.8 ? a.hold + dt : 0;
      hit = a.hold >= 0.35;
    }
    if (t.action === 'land') hit = near && atFloor && a.airborne;
    // The ring lies in the XY plane. Match the visible aperture at body centre, with a short crossing depth.
    if (t.action === 'glide') hit = !p.grounded && p.gliding && Math.abs(p.pos.z - t.pos.z) < 0.65
      && Math.hypot(p.pos.x - t.pos.x, p.pos.y + 0.5 - (t.pos.y + 1)) < t.radius - 0.15;
    if (!hit) return;
    a.index++; a.hold = 0; a.airborne = false;
    g.sfx('ui_ok'); g.fx('spark', p.pos.x, p.pos.y + 0.6, p.pos.z);
    if (a.index < a.def.targets.length) return;
    const first = !this.earned(g, a.def.id);
    g.flags.add(badgeFlag(a.def.id));
    if (first) p.health = p.maxHealth;
    this.active = null;
    this.message = `${first ? 'Badge earned' : 'Trial complete'}: ${a.def.badge}. ${a.def.flavor}`;
    g.toast(this.message); g.sfx('acquire'); g.emit({ t: 'rumble', a: 0.25 });
    // Only the namespaced flag is durable. No clock/partial target progress survives a reload.
    g.save();
  }
}
