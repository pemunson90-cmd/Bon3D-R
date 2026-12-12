// A scripted player for headless end-to-end runs. It only ever sends ordinary inputs to the simulation
// (move, jump, attack, ...). It never sets flags or teleports, so a passing run means the route is
// genuinely playable by the motor and encounter rules.
import { Game } from '../src/sim/game';
import { SimInput, emptyInput } from '../src/sim/player';
import { Boss, Francis, Bat, Lilith } from '../src/sim/bosses';
import { hyp } from '../src/sim/math';

export const DT = 1 / 60;

export interface GoOpts {
  tol?: number; timeout?: number; hold?: Partial<SimInput>;
  jumpIf?: (b: Bot) => boolean;      // press jump on the first step this becomes true (re-arms when false)
  until?: (b: Bot) => boolean;       // stop early
  guard?: boolean;                   // poke nearby pests
  glide?: boolean;                   // hold jump while airborne
  air?: boolean;                     // allow arriving while still airborne
}

export class Bot {
  t = 0; hurt = 0; deaths = 0;
  log: string[] = [];
  private tick = 0;
  constructor(public g: Game) { }
  get p() { return this.g.player; }
  where(): string { const p = this.p.pos; return `(${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}) mode=${this.g.mode} zone=${this.g.zone} form=${this.p.form} hp=${this.p.health} cp=${this.g.checkpointId}`; }

  /** One simulation step. Dialogue, cards and cutscenes are advanced with a normal button press. */
  step(inp: SimInput = emptyInput()) {
    const g = this.g;
    this.tick++;
    const hp0 = g.player.health, dead0 = g.deadT > 0;
    if (g.mode === 'dialogue' || g.mode === 'card' || g.mode === 'cutscene') {
      const i = emptyInput(); i.jump = this.tick % 8 === 0;
      g.step(DT, i);
    } else if (g.mode === 'choice') { g.pickChoice(0); g.step(DT, emptyInput()); }
    else if (g.mode === 'complete') { g.step(DT, emptyInput()); }
    else g.step(DT, inp);
    g.events.length = 0;
    this.t += DT;
    if (g.player.health < hp0) this.hurt++;
    if (!dead0 && g.deadT > 0) this.deaths++;
  }
  idle(sec: number, hold: Partial<SimInput> = {}) { for (let i = 0; i < sec * 60; i++) this.step({ ...emptyInput(), ...hold }); }
  press(key: 'jump' | 'attack' | 'interact' | 'ability' | 'form', hold: Partial<SimInput> = {}) {
    const i = { ...emptyInput(), ...hold }; (i as any)[key] = true; if (key === 'jump') i.jumpHeld = true; this.step(i);
  }
  /** Settle any dialogue/card that is open. */
  settle(maxSec = 30) { let n = 0; while (this.g.mode !== 'play' && this.g.mode !== 'rail' && this.g.mode !== 'complete' && n++ < maxSec * 60) this.step(); }

  private nearestPest(): { x: number; z: number; d: number } | null {
    const p = this.p.pos; let best: { x: number; z: number; d: number } | null = null;
    for (const e of this.g.enemies) {
      if (!e.alive || !this.g.enemyActive(e) || Math.abs(e.pos.y - p.y) > 2.2) continue;
      const d = hyp(e.pos.x - p.x, e.pos.z - p.z);
      if (d < 2.4 && (!best || d < best.d)) best = { x: e.pos.x, z: e.pos.z, d };
    }
    return best;
  }

  /** Walk/roll in a straight line to (x, z). Throws with a position report if it does not get there. */
  go(x: number, z: number, o: GoOpts = {}) {
    const tol = o.tol ?? 0.5, timeout = o.timeout ?? 14;
    let armed = true, n = 0;
    while (n++ < timeout * 60) {
      const p = this.p.pos;
      const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz);
      if (this.g.mode === 'play' && d < tol && (this.p.grounded || o.air)) return;
      if (o.until && o.until(this)) return;
      const inp = { ...emptyInput(), ...o.hold };
      if (this.g.mode === 'play') {
        inp.mx = dx / (d || 1); inp.mz = dz / (d || 1);
        if (d < 1.2) { inp.mx *= Math.max(0.35, d / 1.2); inp.mz *= Math.max(0.35, d / 1.2); }
        if (o.glide && !this.p.grounded) inp.jumpHeld = true;
        if (!this.p.grounded && this.p.vel.y > 0) inp.jumpHeld = true; // full-height jumps
        if (o.jumpIf) { const want = o.jumpIf(this); if (want && armed) { inp.jump = true; inp.jumpHeld = true; armed = false; } else if (!want) armed = true; }
        if (o.guard !== false && this.p.caps.has('thrust')) {
          const e = this.nearestPest();
          if (e) { inp.mx = (e.x - p.x) / (e.d || 1); inp.mz = (e.z - p.z) / (e.d || 1); if (this.p.thrustCd <= 0 && e.d < 2.1) inp.attack = true; }
        }
      }
      this.step(inp);
    }
    throw new Error(`bot could not reach (${x}, ${z}) within ${timeout}s; at ${this.where()}`);
  }

  /** Hold the brake until stopped, then let go before the rev winds up. */
  brake() { let n = 0; while (this.p.speedH() > 0.3 && n++ < 90) this.step({ ...emptyInput(), charge: true }); this.step(); }

  /** Like go(), but returns false instead of throwing. For checking that something is NOT reachable. */
  tryGo(x: number, z: number, o: GoOpts = {}): boolean { try { this.go(x, z, o); return true; } catch { return false; } }

  /** Face a direction, wind up a full Rev Roll and release toward (x, z). */
  rev(x: number, z: number, rollSec = 1.2) {
    const p = this.p.pos; const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz) || 1;
    const hold = { mx: dx / d * 0.3, mz: dz / d * 0.3, charge: true };
    for (let i = 0; i < 55; i++) this.step({ ...emptyInput(), ...hold });
    for (let i = 0; i < rollSec * 60; i++) this.step({ ...emptyInput(), mx: dx / d, mz: dz / d });
  }

  /** Shove a pushable block along one axis until the predicate holds. The bot walks round behind it first. */
  push(blockId: string, axis: 'x' | 'z', dir: 1 | -1, until: (x: number, z: number) => boolean, maxSec = 14) {
    const b = this.g.blocks.find(k => k.def.id === blockId)!; const c = b.col.c;
    const sx = axis === 'x' ? c.x - dir * 1.5 : c.x, sz = axis === 'z' ? c.z - dir * 1.5 : c.z;
    // approach from the side so we do not nudge it the wrong way
    if (axis === 'x') this.go(sx, c.z + (this.p.pos.z > c.z ? 1.7 : -1.7), { tol: 0.4 }); else this.go(c.x + (this.p.pos.x > c.x ? 1.7 : -1.7), sz, { tol: 0.4 });
    this.go(sx, sz, { tol: 0.25 });
    let n = 0;
    while (!until(c.x, c.z)) {
      if (n++ > maxSec * 60) throw new Error(`could not push ${blockId}; block at (${c.x.toFixed(2)}, ${c.z.toFixed(2)}); bot ${this.where()}`);
      const inp = emptyInput(); if (axis === 'x') { inp.mx = dir; inp.mz = (c.z - this.p.pos.z) * 2; } else { inp.mz = dir; inp.mx = (c.x - this.p.pos.x) * 2; }
      this.step(inp);
    }
    this.brake();
  }

  /** Jump (optionally a second time at the apex) and glide to a landing spot. */
  fly(x: number, z: number, o: { second?: boolean; tol?: number; timeout?: number } = {}) {
    const start = this.t; let phase = 0;
    const timeout = o.timeout ?? 12;
    while (this.t - start < timeout) {
      const p = this.p, dx = x - p.pos.x, dz = z - p.pos.z, d = hyp(dx, dz);
      const inp = emptyInput(); inp.mx = dx / (d || 1); inp.mz = dz / (d || 1);
      if (d < 0.7) { inp.mx *= d; inp.mz *= d; }
      if (phase === 0) { inp.jump = true; inp.jumpHeld = true; phase = 1; }
      else if (phase === 1) { inp.jumpHeld = true; if (!p.grounded && p.vel.y < 1.0) { if (o.second !== false && p.caps.has('airjump')) inp.jump = true; phase = 2; } }
      else if (phase === 2) {
        // glide until over the target, then let go and drop
        inp.jumpHeld = d > (o.tol ?? 1.2);
        if (p.grounded) return;
      }
      this.step(inp);
    }
    throw new Error(`bot flight to (${x}, ${z}) timed out; at ${this.where()}`);
  }

  // ───────────────────────── boss tactics ─────────────────────────
  private waveDanger(b: Boss): boolean {
    const p = this.p.pos;
    for (const w of b.waves) { const d = hyp(p.x - w.x, p.z - w.z); if (d > w.r - 0.3 && d - w.r < 1.7) return true; }
    return false;
  }
  private toward(inp: SimInput, x: number, z: number, scale = 1) { const p = this.p.pos; const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz) || 1; inp.mx = dx / d * scale; inp.mz = dz / d * scale; return d; }
  private strafe(inp: SimInput, b: Boss, cx: number, cz: number, maxR: number) {
    // move sideways relative to the boss's facing, biased back toward the arena centre
    const p = this.p.pos; const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    let sx = fz, sz = -fx;
    const side = (p.x - b.pos.x) * sx + (p.z - b.pos.z) * sz;
    if (side < 0) { sx = -sx; sz = -sz; }
    const rc = hyp(p.x - cx, p.z - cz);
    if (rc > maxR) { sx += (cx - p.x) / rc * 1.5; sz += (cz - p.z) / rc * 1.5; }
    const l = hyp(sx, sz) || 1; inp.mx = sx / l; inp.mz = sz / l;
  }
  private attackIfClose(inp: SimInput, b: Boss, reach: number) {
    const d = this.toward(inp, b.pos.x, b.pos.z);
    if (d < reach && this.p.thrustCd <= 0) inp.attack = true;
  }

  /** Fight until the winning blow lands, leaving the victory dialogue open. */
  fightFrancisNoSettle() { this.fightFrancis(240, false); }

  fightFrancis(maxSec = 240, settle = true) {
    const f = this.g.bosses.francis as Francis, start = this.t;
    while (!this.g.defeated.has('francis')) {
      if (this.t - start > maxSec) throw new Error('Francis fight timed out; ' + this.where() + ` boss=${f.state} hits=${f.hits}`);
      const inp = emptyInput();
      if (this.g.mode !== 'play') { this.step(); continue; }
      if (!f.active) { this.toward(inp, f.center.x, f.center.z); this.step(inp); continue; }
      if (this.waveDanger(f) && this.p.grounded) { inp.jump = true; inp.jumpHeld = true; }
      else if (f.vulnerable) this.attackIfClose(inp, f, 2.5);
      else if (f.state === 'teleCharge' || f.state === 'charge') this.strafe(inp, f, f.center.x, f.center.z, 5.5);
      else { const d = hyp(this.p.pos.x - f.pos.x, this.p.pos.z - f.pos.z); if (d < 4.5) { this.toward(inp, f.pos.x, f.pos.z, -1); } else if (hyp(this.p.pos.x - f.center.x, this.p.pos.z - f.center.z) > 5) this.toward(inp, f.center.x, f.center.z, 0.6); }
      if (!this.p.grounded) inp.jumpHeld = true;
      this.step(inp);
    }
    if (settle) this.settle();
  }

  fightBat(maxSec = 300) {
    const b = this.g.bosses.bat as Bat, start = this.t;
    while (!this.g.defeated.has('bat')) {
      if (this.t - start > maxSec) throw new Error('Bat fight timed out; ' + this.where() + ` boss=${b.state} hits=${b.hits}`);
      const inp = emptyInput();
      if (this.g.mode !== 'play') { this.step(); continue; }
      if (!b.active) { this.toward(inp, b.center.x, b.center.z); this.step(inp); continue; }
      const p = this.p.pos;
      let spark: { x: number; z: number } | null = null;
      for (const s of b.sparks) if (hyp(p.x - s.x, p.z - s.z) < s.r + 1.0) spark = s;
      if (this.waveDanger(b) && this.p.grounded) { inp.jump = true; inp.jumpHeld = true; }
      else if (spark) { this.toward(inp, spark.x, spark.z, -1); const rc = hyp(p.x - b.center.x, p.z - b.center.z); if (rc > 7) this.toward(inp, b.center.x, b.center.z); }
      else if (b.vulnerable) this.attackIfClose(inp, b, 2.4);
      else if (b.state === 'sonar' || b.state === 'swoop') {
        // run around the ring so the locked target is somewhere we no longer are
        const rx = p.x - b.center.x, rz = p.z - b.center.z, r = hyp(rx, rz) || 1;
        let tx = -rz / r, tz = rx / r; const pull = (5 - r) * 0.5; tx += rx / r * pull; tz += rz / r * pull;
        const l = hyp(tx, tz) || 1; inp.mx = tx / l; inp.mz = tz / l;
      } else { const rc = hyp(p.x - b.center.x, p.z - b.center.z); if (rc > 6) this.toward(inp, b.center.x, b.center.z, 0.7); else if (rc < 3 && (b.state === 'toCenter' || b.state === 'pulseTele')) this.toward(inp, b.center.x, b.center.z, -1); }
      if (!this.p.grounded) inp.jumpHeld = true;
      this.step(inp);
    }
    this.settle();
  }

  fightLilith(maxSec = 300) {
    const l = this.g.bosses.lilith as Lilith, start = this.t;
    while (!this.g.defeated.has('lilith')) {
      if (this.t - start > maxSec) throw new Error('Lilith fight timed out; ' + this.where() + ` boss=${l.state} hits=${l.hits}`);
      const inp = emptyInput();
      if (this.g.mode !== 'play') { this.step(); continue; }
      if (!l.active) { this.toward(inp, l.center.x, l.center.z); this.step(inp); continue; }
      const p = this.p.pos, dB = hyp(p.x - l.pos.x, p.z - l.pos.z);
      let kiss: { x: number; z: number; d: number } | null = null;
      for (const k of l.kisses) { const d = hyp(p.x - k.x, p.z - k.z); if (!kiss || d < kiss.d) kiss = { x: k.x, z: k.z, d }; }
      const waves = l.waves.length > 0 || l.wave2 > 0;
      if (this.waveDanger(l) && this.p.grounded) { inp.jump = true; inp.jumpHeld = true; }
      else if (!this.p.grounded && waves) { inp.jumpHeld = true; if (this.p.vel.y < 0.5 && this.p.airJumps < 1 && this.p.caps.has('airjump')) inp.jump = true; if (l.vulnerable) this.toward(inp, l.pos.x, l.pos.z, 0.6); }
      else if (kiss && kiss.d < 2.3) { this.toward(inp, kiss.x, kiss.z); if (this.p.thrustCd <= 0) inp.attack = true; }
      else if (l.vulnerable) this.attackIfClose(inp, l, 2.3);
      else if (l.state === 'approach' || l.state === 'sweepTele' || l.state === 'sweep') {
        this.toward(inp, l.pos.x, l.pos.z, -1);
        const rc = hyp(p.x - l.center.x, p.z - l.center.z);
        if (rc > 7.2) this.strafe(inp, l, l.center.x, l.center.z, 6);
      } else if (l.state === 'blinkTele' || l.state === 'dash') this.strafe(inp, l, l.center.x, l.center.z, 6);
      else if (l.state === 'waveTele' || l.state === 'toCenter') { if (dB < 5) this.toward(inp, l.pos.x, l.pos.z, -1); }
      else { const rc = hyp(p.x - l.center.x, p.z - l.center.z); if (rc > 6) this.toward(inp, l.center.x, l.center.z, 0.6); else if (dB < 3.5) this.toward(inp, l.pos.x, l.pos.z, -1); }
      this.step(inp);
    }
    this.settle();
  }

  /** Ride until the cart stops, choosing a side at any fork and hopping barriers. */
  ride(side: 'left' | 'right' | 'none', maxSec = 90) {
    const g = this.g, start = this.t;
    while (g.mode === 'rail') {
      if (this.t - start > maxSec) throw new Error('rail ride timed out; ' + this.where());
      const inp = emptyInput();
      if (side !== 'none') inp.railX = side === 'left' ? -1 : 1;
      const c = g.cart;
      for (const h of g.level.railHops) { if (h.seg === c.seg && !c.hopHit.has(h.id)) { const ahead = (h.s - c.s) * c.dir; if (ahead > 0 && ahead < 2.6 && c.hopY <= 0.001) inp.jump = true; } }
      // hop for pickups that float above the track
      for (const pk of g.pickups) { if (pk.visible && pk.def.rail && pk.pos.y - c.pos.y > 2.0 && Math.hypot(pk.pos.x - c.pos.x, pk.pos.z - c.pos.z) < 2.6 && c.hopY <= 0.001) inp.jump = true; }
      this.step(inp);
    }
  }
}
