import type { Collider } from './colliders';
import type { Player, SimInput } from './player';
import { clamp, hyp, type V3, v3, yawOf } from './math';

/** Optional contextual haul points. Completion uses an existing schema-1 flag. */
export interface GripTarget {
  id: string; label: string; start: V3; axis: V3; length: number;
  flag: string; reward: string; solid?: Collider;
  /** Maximum body-center distance while hauling equipment with handholds on its outer face. */
  maxHoldDistance?: number;
}
export interface GripHold { id: string; offset: V3; before: V3 }

export class GripSystem {
  hold: GripHold | null = null;
  readonly amounts = new Map<string, number>();
  consumedInteract = false;
  private creak = 0;
  constructor(readonly targets: GripTarget[]) {}
  reset(flags: ReadonlySet<string>) {
    this.hold = null; this.creak = 0;
    for (const t of this.targets) { this.amounts.set(t.id, flags.has(t.flag) ? t.length : 0); this.syncSolid(t); }
  }
  private syncSolid(t:GripTarget) {
    if (!t.solid) return;
    const amount=this.amount(t);
    t.solid.c.x=t.start.x+t.axis.x*amount;t.solid.c.z=t.start.z+t.axis.z*amount;
  }
  amount(t: GripTarget) { return this.amounts.get(t.id) ?? 0; }
  handle(t: GripTarget): V3 {
    const a = this.amount(t);
    return v3(t.start.x + t.axis.x * a, t.start.y + 1.15, t.start.z + t.axis.z * a);
  }
  /** How far from the handle a standing body may take hold. A deep solid (the seat jig) keeps the body further
   *  from its centre, so the reach extends past its face. The prompt uses the same distance. */
  reach(t: GripTarget) {
    const depth = t.solid ? Math.abs(t.axis.x) * t.solid.h.x + Math.abs(t.axis.z) * t.solid.h.z : 0;
    return Math.max(.95, depth + .7);
  }
  release() { this.hold = null; }
  take(t: GripTarget, p: Player, flags: ReadonlySet<string>): string | null {
    if (flags.has(t.flag)) return t.reward;
    if (!p.caps.has('ac_grip')) return 'Two handholds. Your original arms are still missing.';
    if (p.form !== 'upright') return 'Stand to attach your arms and take both handholds.';
    if (!p.grounded || p.knockT > 0 || p.frozen) return 'Put both feet on the ground before taking hold.';
    const h = this.handle(t);
    if (hyp(h.x - p.pos.x, h.z - p.pos.z) > this.reach(t) || Math.abs(p.pos.y - p.r - t.start.y) > .4) return 'Move closer to the handholds.';
    if ((p.pos.x-h.x)*t.axis.x+(p.pos.z-h.z)*t.axis.z < .45) return 'Take the handholds from the arrow-marked side of the runners.';
    p.cancelPendingPoke();
    this.hold = {id:t.id, offset:v3(p.pos.x-h.x,0,p.pos.z-h.z), before:{...p.pos}};
    // Taking a fixed handle projects existing movement onto its physical track.
    const speed = p.vel.x*t.axis.x+p.vel.z*t.axis.z;
    p.vel.x=t.axis.x*speed; p.vel.z=t.axis.z*speed;
    return null;
  }
  input(p: Player, inp: SimInput): SimInput {
    this.consumedInteract = false;
    if (!this.hold) return inp;
    if (inp.interact || inp.form || inp.jump || inp.attack || inp.ability || p.form !== 'upright'
      || !p.caps.has('ac_grip') || !p.grounded || p.knockT > 0 || p.frozen || p.health <= 0) {
      this.release(); this.consumedInteract = inp.interact;
      return this.consumedInteract ? {...inp, interact:false} : inp;
    }
    const t = this.targets.find(t=>t.id===this.hold!.id)!;
    this.hold.before = {...p.pos};
    const along = clamp(inp.mx*t.axis.x+inp.mz*t.axis.z,-1,1)*.45;
    return {...inp,mx:t.axis.x*along,mz:t.axis.z*along};
  }
  step(p: Player, dt: number, flags: Set<string>, sound:(id:string)=>void): GripTarget | null {
    if (!this.hold) return null;
    const t = this.targets.find(t=>t.id===this.hold!.id)!;
    const before = this.amount(t);
    const delta = (p.pos.x-this.hold.before.x)*t.axis.x+(p.pos.z-this.hold.before.z)*t.axis.z;
    const next = clamp(before+delta,0,t.length);
    // Motor contacts decide actual movement. At a track end only the excess is removed.
    p.pos.x += t.axis.x*(next-before-delta); p.pos.z += t.axis.z*(next-before-delta);
    if (next===0 && delta<0) { p.vel.x=0; p.vel.z=0; }
    this.amounts.set(t.id,next); this.syncSolid(t);
    const h=this.handle(t);
    p.yaw=yawOf(h.x-p.pos.x,h.z-p.pos.z);
    if (hyp(h.x-p.pos.x,h.z-p.pos.z)>(t.maxHoldDistance ?? 1.65) || Math.abs(p.pos.y-p.r-t.start.y)>.55) { this.release(); return null; }
    this.creak-=dt;
    if (Math.abs(next-before)>.001 && this.creak<=0) { sound('ac_haul'); this.creak=.34; }
    if (next<t.length-.025) return null;
    this.amounts.set(t.id,t.length); this.syncSolid(t); flags.add(t.flag); this.release();
    sound('unlock'); return t;
  }
}
