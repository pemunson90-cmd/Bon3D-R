// Three reunion bosses as explicit state machines (PDD §5). Each has telegraph / active / recovery
// states, phase escalation, and a friendly state after the fight. None of them die.
import { V3, v3, hyp, angleApproach, yawOf, approach, dist3, wrapAngle } from './math';
import { clearThrustPath } from './combat';
import type { Collider } from './colliders';
import { Player } from './player';
import { YARD, BELFRY, HOLLOW } from './level';
import { BARKS } from '../data/defs';

// Authored double-wave schedule, also used by its visual countdown.
export const LILITH_WAVE = { windup: 1.05, followup: 0.65, floorY: 8 } as const;
export const LILITH_SWEEP = { reach: 3.8, halfAngle: 1.9, clearance: 1.3, duration: 0.32 } as const;

function arenaExitDistance(pos: V3, center: V3, radius: number, dx: number, dz: number) {
  const x = pos.x - center.x, z = pos.z - center.z;
  const along = x * dx + z * dz, side = x * dz - z * dx;
  return Math.max(0, Math.sqrt(Math.max(0, radius ** 2 - side ** 2)) - along);
}

export interface Wave { x: number; y: number; z: number; r: number; speed: number; max: number }
export interface Spark { x: number; z: number; t: number; r: number }
export interface Kiss { x: number; y: number; z: number; vx: number; vz: number; life: number; opensGuard?: boolean }

export interface BossHost {
  player: Player;
  cols?: Collider[];
  hurtPlayer(fromX: number, fromZ: number, power?: number): boolean;
  sfx(id: string, x?: number, y?: number, z?: number): void;
  fx(id: string, x: number, y: number, z: number, a?: number): void;
  bark(who: string, text: string): void;
  shake(amt: number): void;
  bossDefeated(id: string): void;
  rand(): number;
}

export abstract class Boss {
  abstract id: string;
  abstract name: string;
  abstract maxHits: number;
  abstract floorY: number;
  abstract center: V3;
  abstract arenaR: number;       // clear radius inside the arena's ring wall (the camera stays within it during the fight)
  pos: V3 = v3();
  prev: V3 = v3();               // position one step ago (the renderer draws between the two)
  yaw = 0;
  state = 'dormant';
  t = 0;
  hits = 0;
  vulnerable = false;
  waves: Wave[] = [];
  bodyR = 1.1;
  hitR = 1.4;
  flip = false;
  animT = 0;
  wave2 = 0;                     // delay before a follow-up shockwave (Francis, Lilith)

  get active(): boolean { return this.state !== 'dormant' && this.state !== 'defeated' && this.state !== 'friend'; }
  get friendly(): boolean { return this.state === 'friend' || this.state === 'defeated'; }

  abstract home(): void;         // dormant placement
  abstract friendPlace(): void;  // friendly placement

  // (the pending second shockwave is cleared too: it used to go off from a boss that had gone back to sleep)
  start() { this.hits = 0; this.state = 'idle'; this.t = 1.2; this.vulnerable = false; this.waves.length = 0; this.wave2 = 0; this.flip = false; }
  reset() { this.state = 'dormant'; this.hits = 0; this.vulnerable = false; this.waves.length = 0; this.wave2 = 0; this.home(); }
  makeFriend() { this.state = 'friend'; this.vulnerable = false; this.waves.length = 0; this.wave2 = 0; this.friendPlace(); }

  /** Player attack landed on the body. */
  takeHit(g: BossHost): 'hit' | 'block' {
    if (!this.vulnerable) { g.sfx('clang', this.pos.x, this.pos.y, this.pos.z); return 'block'; }
    this.hits++;
    this.vulnerable = false;
    this.state = 'hurt'; this.t = 0.9;
    g.sfx('boss_hit', this.pos.x, this.pos.y, this.pos.z);
    g.fx('hit', this.pos.x, this.pos.y + 1.2, this.pos.z);
    g.shake(0.5);
    const barks = BARKS[this.id + '_hit'];
    if (barks && this.hits < this.maxHits) g.bark(this.name, barks[(this.hits - 1) % barks.length]);
    return 'hit';
  }

  protected face(tx: number, tz: number, rate: number, dt: number) {
    this.yaw = angleApproach(this.yaw, yawOf(tx - this.pos.x, tz - this.pos.z), rate * dt);
  }

  protected updateWaves(dt: number, g: BossHost) {
    const p = g.player;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.r += w.speed * dt;
      const d = hyp(p.pos.x - w.x, p.pos.z - w.z);
      const bottom = p.pos.y - p.r;
      // forgiving: any real hop clears it (the visible band is taller than the part that hurts)
      if (Math.abs(d - w.r) < 0.45 && bottom < w.y + 0.3 && bottom > w.y - 1.5) g.hurtPlayer(w.x, w.z, 6);
      if (w.r > w.max) this.waves.splice(i, 1);
    }
  }

  protected hurtDone(dt: number, g: BossHost, next: string, nextT: number): boolean {
    this.t -= dt;
    if (this.t > 0) return false;
    if (this.hits >= this.maxHits) {
      this.state = 'defeated'; this.vulnerable = false; this.waves.length = 0;
      g.bossDefeated(this.id);
    } else { this.state = next; this.t = nextT; }
    return true;
  }

  abstract update(dt: number, g: BossHost): void;
}

// ───────────────────────── Francis ─────────────────────────
export class Francis extends Boss {
  id = 'francis'; name = 'Francis'; maxHits = 3; floorY = 0; center = YARD; arenaR = 9.3;
  dirX = 0; dirZ = 1;
  readonly chargeReach = 1.7;
  private readonly chargeSpeed = 11;
  private readonly rimRadius = 8.3;
  chargeTravel = 0;
  chargeStop = v3();
  chargeRecovery = v3();
  chargeCoil: V3 | null = null;
  private chargeDistance = 0;
  get aimLocked() { return this.state === 'teleCharge' && this.t <= 0.3; }

  coils: V3[] = [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6].map(a => v3(YARD.x + Math.cos(a) * 6.5, 0, YARD.z + Math.sin(a) * 6.5));

  private previewCharge() {
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    let distance = arenaExitDistance(this.pos, YARD, this.rimRadius, dx, dz);
    this.chargeCoil = null;
    for (const coil of this.coils) {
      const cx = coil.x - this.pos.x, cz = coil.z - this.pos.z;
      const ahead = cx * dx + cz * dz, gap = cx * dz - cz * dx;
      if (ahead <= 0 || Math.abs(gap) >= 1.9) continue;
      const contact = Math.max(0, ahead - Math.sqrt(1.9 ** 2 - gap ** 2));
      if (contact >= distance) continue;
      distance = contact;
      this.chargeCoil = coil;
    }
    this.chargeTravel = Math.max(0, distance);
    this.chargeStop = v3(this.pos.x + dx * this.chargeTravel, this.floorY, this.pos.z + dz * this.chargeTravel);
    const coil = this.chargeCoil;
    this.chargeRecovery = coil
      ? v3(this.chargeStop.x - dx * 0.65 + (YARD.x - coil.x) * 0.17, this.floorY,
        this.chargeStop.z - dz * 0.65 + (YARD.z - coil.z) * 0.17)
      : this.chargeStop;
  }

  // Francis takes a coil squarely when baited down its approach. Baiting a rim lane still works.
  private trackCharge(p: Player, dt: number) {
    const aim = yawOf(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    const coil = this.coils.find(point => {
      const dx = point.x - this.pos.x, dz = point.z - this.pos.z;
      return hyp(dx, dz) > 2.6 && Math.abs(wrapAngle(yawOf(dx, dz) - aim)) < 0.22;
    });
    const yaw = coil ? yawOf(coil.x - this.pos.x, coil.z - this.pos.z) : aim;
    this.yaw = angleApproach(this.yaw, yaw, 6 * dt);
    this.previewCharge();
  }

  constructor() { super(); this.bodyR = 1.2; this.hitR = 1.6; this.home(); }
  home() { this.pos = v3(YARD.x, 0, YARD.z + 3); this.yaw = Math.PI; }
  friendPlace() { this.pos = v3(YARD.x - 3, 0, YARD.z + 5.5); this.yaw = Math.PI * 0.85; }

  update(dt: number, g: BossHost) {
    this.animT += dt;
    this.updateWaves(dt, g);
    const p = g.player;
    if (this.wave2 > 0 && this.active) {
      this.wave2 -= dt;
      if (this.wave2 <= 0) { this.waves.push({ x: this.pos.x, y: 0, z: this.pos.z, r: 0.6, speed: 7, max: 21 }); g.sfx('stomp', this.pos.x, 0, this.pos.z); g.shake(0.5); }
    }
    switch (this.state) {
      case 'idle': {
        this.face(p.pos.x, p.pos.z, 4, dt);
        this.t -= dt;
        if (this.t <= 0) {
          let atk = 'charge';
          if (this.hits >= 1) { this.flip = !this.flip; atk = this.flip ? 'stomp' : 'charge'; }
          if (atk === 'charge') { this.state = 'teleCharge'; this.t = this.hits >= 2 ? 0.85 : 1.1; this.trackCharge(p, dt); g.sfx('tele_charge', this.pos.x, 0, this.pos.z); }
          else { this.state = 'teleStomp'; this.t = this.hits >= 2 ? 0.85 : 1.1; g.sfx('tele_stomp', this.pos.x, 0, this.pos.z); }
        }
        break;
      }
      case 'teleCharge': {
        if (!this.aimLocked) this.trackCharge(p, dt);
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'charge'; this.chargeDistance = 0;
          this.dirX = Math.sin(this.yaw); this.dirZ = Math.cos(this.yaw);
          g.sfx('charge', this.pos.x, 0, this.pos.z);
        }
        break;
      }
      case 'charge': {
        this.chargeDistance = Math.min(this.chargeDistance + this.chargeSpeed * dt, this.chargeTravel);
        const remaining = this.chargeTravel - this.chargeDistance;
        this.pos.x = this.chargeStop.x - this.dirX * remaining;
        this.pos.z = this.chargeStop.z - this.dirZ * remaining;
        if (hyp(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < this.chargeReach && p.pos.y < 2.6) g.hurtPlayer(this.pos.x - this.dirX, this.pos.z - this.dirZ, 8);
        if (remaining > 0) break;
        const coil = this.chargeCoil;
        if (coil) {
          // Recoil away from the post, exposing his inboard shoulder to a thrust or a rolling cut.
          this.pos.x = this.chargeRecovery.x; this.pos.z = this.chargeRecovery.z;
          g.sfx('zap', coil.x, 1.5, coil.z); g.fx('zap', coil.x, 2.2, coil.z);
        } else {
          g.sfx('crash', this.pos.x, 1, this.pos.z); g.fx('dust', this.pos.x, 0.3, this.pos.z);
        }
        this.state = 'stunned'; this.t = coil ? 3.3 : 2.7; this.vulnerable = true;
        g.shake(0.7); g.sfx('vuln', this.pos.x, 1, this.pos.z);
        break;
      }
      case 'teleStomp': {
        this.t -= dt;
        if (this.t <= 0) {
          this.waves.push({ x: this.pos.x, y: 0, z: this.pos.z, r: 0.6, speed: 7, max: 21 });
          if (this.hits >= 2) this.wave2 = 0.6;
          g.sfx('stomp', this.pos.x, 0, this.pos.z); g.shake(0.8); g.fx('dust', this.pos.x, 0.2, this.pos.z);
          this.state = 'tired'; this.t = this.hits >= 2 ? 2.9 : 2.7; this.vulnerable = true; g.sfx('vuln', this.pos.x, 1, this.pos.z);
        }
        break;
      }
      case 'stunned':
      case 'tired': {
        this.t -= dt;
        if (this.t <= 0) { this.vulnerable = false; this.state = 'idle'; this.t = 0.9; }
        break;
      }
      case 'hurt': this.hurtDone(dt, g, 'idle', 1.0); break;
      case 'friend': this.face(p.pos.x, p.pos.z, 3, dt); break;
    }
  }
}

// ───────────────────────── Nose Fur Alpha 2 ─────────────────────────
export class Bat extends Boss {
  id = 'bat'; name = 'Nose Fur Alpha 2'; maxHits = 4; floorY = 20; center = BELFRY; arenaR = 9.4;
  ang = 0; target: V3 = v3(); recoveryMark: V3 | null = null; passes = 1; sparks: Spark[] = []; cycle = 0; after = 'hover'; sonarT = 0;
  constructor() { super(); this.bodyR = 1.0; this.hitR = 1.5; this.home(); }
  home() { this.pos = v3(BELFRY.x, 25.5, BELFRY.z); this.yaw = 0; this.sparks.length = 0; }
  friendPlace() { this.pos = v3(BELFRY.x + 3.5, 20.9, BELFRY.z + 2.5); this.yaw = -2.2; this.sparks.length = 0; }
  start() { super.start(); this.state = 'hover'; this.t = 1.6; this.cycle = 0; this.sparks.length = 0; this.recoveryMark = null; }

  private lockTarget(p: Player) {
    let dx = p.pos.x - BELFRY.x, dz = p.pos.z - BELFRY.z;
    const d = hyp(dx, dz);
    if (d > 8.3) { dx *= 8.3 / d; dz *= 8.3 / d; }
    this.target.x = BELFRY.x + dx; this.target.z = BELFRY.z + dz; this.target.y = this.floorY + 0.9;
    if (this.passes !== 1) { this.recoveryMark = null; return; }

    // Peel across the middle instead of waiting at the hit marker. Alternating the bank keeps either flank useful.
    const inward = d > 2 ? yawOf(-dx, -dz) : this.ang;
    const bank = inward + (this.cycle % 2 === 0 ? 0.85 : -0.85);
    this.recoveryMark = v3(this.target.x + Math.sin(bank) * 2.6, this.target.y, this.target.z + Math.cos(bank) * 2.6);
  }

  private skidTowardMark(dt: number) {
    if (!this.recoveryMark) return;
    const dx = this.recoveryMark.x - this.pos.x, dz = this.recoveryMark.z - this.pos.z;
    const d = hyp(dx, dz);
    if (d === 0) return;
    const step = Math.min(d, 9 * dt);
    this.pos.x += dx * step / d;
    this.pos.z += dz * step / d;
  }

  update(dt: number, g: BossHost) {
    this.animT += dt;
    this.updateWaves(dt, g);
    const p = g.player;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.t -= dt;
      if (s.t <= 0) {
        g.fx('spark', s.x, this.floorY + 0.2, s.z); g.sfx('spark', s.x, this.floorY, s.z);
        if (hyp(p.pos.x - s.x, p.pos.z - s.z) < s.r && p.pos.y - p.r < this.floorY + 1.6) g.hurtPlayer(s.x, s.z, 5);
        this.sparks.splice(i, 1);
      }
    }
    const hoverY = this.floorY + 5.5;
    switch (this.state) {
      case 'hover': {
        this.ang += dt * 0.8;
        const hx = BELFRY.x + Math.cos(this.ang) * 6, hz = BELFRY.z + Math.sin(this.ang) * 6;
        this.pos.x = approach(this.pos.x, hx, 7 * dt); this.pos.z = approach(this.pos.z, hz, 7 * dt);
        this.pos.y = approach(this.pos.y, hoverY, 6 * dt);
        this.face(p.pos.x, p.pos.z, 4, dt);
        this.t -= dt;
        if (this.t <= 0) {
          this.cycle++;
          if (this.hits >= 3 && this.cycle % 2 === 0) { this.state = 'toCenter'; }
          else {
            if (this.hits >= 1) {
              this.sparks.push({ x: p.pos.x, z: p.pos.z, t: 1.15, r: 1.6 });
              for (let i = 0; i < 3; i++) {
                const a = g.rand() * Math.PI * 2, r = 2 + g.rand() * 5.5;
                this.sparks.push({ x: BELFRY.x + Math.cos(a) * r, z: BELFRY.z + Math.sin(a) * r, t: 1.3 + i * 0.2, r: 1.6 });
              }
              g.sfx('tele_spark', this.pos.x, this.pos.y, this.pos.z);
            }
            this.passes = this.hits >= 1 ? 2 : 1;
            this.state = 'sonar'; this.t = this.hits >= 3 ? 0.95 : 1.15; this.sonarT = this.t; this.lockTarget(p);
            g.sfx('sonar', this.pos.x, this.pos.y, this.pos.z);
          }
        }
        break;
      }
      case 'sonar': {
        this.t -= dt;
        if (this.t > 0.35) this.lockTarget(p);
        this.face(this.target.x, this.target.z, 8, dt);
        if (this.t <= 0) { this.state = 'swoop'; g.sfx('swoop', this.pos.x, this.pos.y, this.pos.z); }
        break;
      }
      case 'swoop': {
        const dx = this.target.x - this.pos.x, dy = this.target.y - this.pos.y, dz = this.target.z - this.pos.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const step = 15 * dt;
        if (dist3(p.pos, this.pos) < 1.5) g.hurtPlayer(this.pos.x - dx, this.pos.z - dz, 7);
        if (d <= step) {
          this.pos.x = this.target.x; this.pos.y = this.target.y; this.pos.z = this.target.z;
          this.passes--;
          if (this.passes > 0) { this.state = 'rise'; this.t = 0.7; this.after = 'sonar'; }
          else { this.state = 'stall'; this.t = 2.3; this.vulnerable = true; g.sfx('vuln', this.pos.x, this.pos.y, this.pos.z); g.fx('dust', this.pos.x, this.floorY + 0.2, this.pos.z); }
        } else { this.pos.x += dx / d * step; this.pos.y += dy / d * step; this.pos.z += dz / d * step; }
        break;
      }
      case 'stall':
      case 'overheat': {
        if (this.state === 'stall') this.skidTowardMark(dt);
        this.t -= dt;
        if (this.t <= 0) { this.vulnerable = false; this.state = 'rise'; this.t = 0.9; this.after = 'hover'; }
        break;
      }
      case 'rise': {
        this.pos.y = approach(this.pos.y, hoverY, 8 * dt);
        this.t -= dt;
        if (this.t <= 0) {
          if (this.after === 'sonar') { this.state = 'sonar'; this.t = 0.9; this.sonarT = 0.9; this.lockTarget(p); g.sfx('sonar', this.pos.x, this.pos.y, this.pos.z); }
          else { this.state = 'hover'; this.t = 1.4; }
        }
        break;
      }
      case 'toCenter': {
        const tx = BELFRY.x, ty = this.floorY + 0.9, tz = BELFRY.z;
        this.pos.x = approach(this.pos.x, tx, 9 * dt); this.pos.y = approach(this.pos.y, ty, 9 * dt); this.pos.z = approach(this.pos.z, tz, 9 * dt);
        if (Math.abs(this.pos.x - tx) + Math.abs(this.pos.y - ty) + Math.abs(this.pos.z - tz) < 0.05) { this.state = 'pulseTele'; this.t = 1.05; g.sfx('tele_stomp', tx, ty, tz); }
        break;
      }
      case 'pulseTele': {
        this.t -= dt;
        if (this.t <= 0) {
          this.waves.push({ x: this.pos.x, y: this.floorY, z: this.pos.z, r: 0.8, speed: 7.5, max: 11 });
          g.sfx('pulse', this.pos.x, this.pos.y, this.pos.z); g.shake(0.6);
          this.state = 'overheat'; this.t = 2.6; this.vulnerable = true; g.sfx('vuln', this.pos.x, this.pos.y, this.pos.z);
        }
        break;
      }
      case 'hurt': if (this.hurtDone(dt, g, 'rise', 0.8)) this.after = 'hover'; break;
      case 'friend': this.face(p.pos.x, p.pos.z, 3, dt); break;
    }
  }
}

// ───────────────────────── Lilith ─────────────────────────
export class Lilith extends Boss {
  id = 'lilith'; name = 'Lilith'; maxHits = 4; floorY = 8; center = HOLLOW; arenaR = 9.0;
  kisses: Kiss[] = []; dirX = 0; dirZ = 1; step3 = 0; hidden = false; sweepArc = 0;
  /** Blink dash: half-width of the hit lane, and how far the coming dash will carry her (drawn as its warning). */
  readonly dashReach = 1.4;
  private readonly dashSpeed = 12;
  private readonly dashTime = 1.25;
  private readonly dashRim = 8.4;
  dashTravel = 0;
  blinkArrival: V3 | null = null;
  blinkYaw = 0;
  private dashDistance = 0;

  private previewDash() {
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    this.dashTravel = Math.min(this.dashSpeed * this.dashTime, arenaExitDistance(this.pos, HOLLOW, this.dashRim, dx, dz));
  }
  constructor() { super(); this.bodyR = 0.8; this.hitR = 1.3; this.home(); }
  home() { this.pos = v3(HOLLOW.x - 3, 8, HOLLOW.z + 1); this.yaw = 1.2; this.kisses.length = 0; this.hidden = false; }
  friendPlace() { this.pos = v3(HOLLOW.x - 6.2, 8, HOLLOW.z - 3.2); this.yaw = 1.3; this.kisses.length = 0; this.hidden = false; }
  start() { super.start(); this.kisses.length = 0; this.step3 = 0; this.hidden = false; }

  /** Both strikes use their real origin, sampled contact sphere and an unobstructed path. */
  popKisses(x: number, y: number, z: number, r: number, g: BossHost, origin?: V3) {
    const p = g.player;
    const from = origin ?? v3(p.pos.x, p.pos.y + (p.form === 'upright' ? 0.5 : 0.1), p.pos.z);
    for (let i = this.kisses.length - 1; i >= 0; i--) {
      const k = this.kisses[i];
      if (Math.hypot(k.x - x, k.y - y, k.z - z) >= r + 0.5) continue;
      if (g.cols && (!clearThrustPath(g.cols, from, k) || !clearThrustPath(g.cols, v3(x,y,z), k))) continue;
      g.fx('heartpop', k.x, k.y, k.z); g.sfx('pop', k.x, k.y, k.z); this.kisses.splice(i, 1);
      if (k.opensGuard && this.state === 'idle') {
        this.state = 'recover'; this.t = 1.8; this.vulnerable = true;
        g.sfx('vuln', this.pos.x, 9, this.pos.z);
      }
    }
  }

  private isBehind(p: Player) {
    return Math.abs(wrapAngle(yawOf(p.pos.x - this.pos.x, p.pos.z - this.pos.z) - this.yaw)) >= LILITH_SWEEP.halfAngle;
  }

  takeHit(g: BossHost): 'hit' | 'block' {
    if (this.state === 'sweep') this.vulnerable = this.isBehind(g.player);
    return super.takeHit(g);
  }

  private planBlink(p: Player) {
    let x = p.pos.x - HOLLOW.x, z = p.pos.z - HOLLOW.z;
    const d = hyp(x, z);
    if (d < 0.5) { x = 1; z = 0; } else { x /= d; z /= d; }
    let radius = Math.min(8, d + 5.5);
    if (radius - d < 4) radius = -7;
    this.blinkArrival = v3(HOLLOW.x + x * radius, this.floorY, HOLLOW.z + z * radius);
    this.blinkYaw = yawOf(p.pos.x - this.blinkArrival.x, p.pos.z - this.blinkArrival.z);
    return this.blinkArrival;
  }

  update(dt: number, g: BossHost) {
    this.animT += dt;
    this.updateWaves(dt, g);
    const p = g.player;
    if (this.wave2 > 0 && this.active) {
      this.wave2 -= dt;
      if (this.wave2 <= 0) { this.waves.push({ x: this.pos.x, y: LILITH_WAVE.floorY, z: this.pos.z, r: 0.6, speed: 6.5, max: 11 }); g.sfx('pulse', this.pos.x, 9, this.pos.z); }
    }
    for (let i = this.kisses.length - 1; i >= 0; i--) {
      const k = this.kisses[i];
      k.life -= dt;
      if (k.life <= 0 || !this.active) {
        g.fx('heartpop', k.x, k.y, k.z); this.kisses.splice(i, 1); continue;
      }
      const dx = p.pos.x - k.x, dz = p.pos.z - k.z; const d = hyp(dx, dz) || 1;
      k.vx = approach(k.vx, dx / d * 3.8, 6 * dt); k.vz = approach(k.vz, dz / d * 3.8, 6 * dt);
      k.x += k.vx * dt; k.z += k.vz * dt; k.y = approach(k.y, p.pos.y + 0.3, 2 * dt);
      if (dist3(p.pos, k) < 0.95 && (!g.cols || clearThrustPath(g.cols, k, p.pos))) {
        g.hurtPlayer(k.x, k.z, 4); g.fx('heartpop', k.x, k.y, k.z); this.kisses.splice(i, 1);
      }
    }
    const dP = hyp(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    switch (this.state) {
      case 'idle': {
        this.face(p.pos.x, p.pos.z, 5, dt);
        this.t -= dt;
        if (this.t <= 0) {
          if (this.hits === 0) { this.state = 'approach'; this.t = 0; }
          else if (this.hits < 3) { this.flip = !this.flip; if (this.flip) this.state = 'toCenter'; else { this.state = 'approach'; this.t = 0; } }
          else {
            const s = this.step3++ % 3;
            if (s === 0) { this.state = 'kissTele'; this.t = 0.7; g.sfx('tele_kiss', this.pos.x, 9, this.pos.z); }
            else if (s === 1) {
              const arrival = this.planBlink(p);
              this.state = 'blinkOut'; this.t = 0.45; this.hidden = true;
              g.sfx('blink', arrival.x, 9, arrival.z);
              g.fx('poof', this.pos.x, 9, this.pos.z); g.fx('poof', arrival.x, 9, arrival.z);
            }
            else this.state = 'toCenter';
          }
        }
        break;
      }
      case 'approach': {
        this.t += dt;
        this.face(p.pos.x, p.pos.z, 7, dt);
        if (dP > 2.7 && this.t < 2.6) {
          this.pos.x += Math.sin(this.yaw) * 5.6 * dt; this.pos.z += Math.cos(this.yaw) * 5.6 * dt;
        } else { this.state = 'sweepTele'; this.t = this.hits >= 1 ? 0.6 : 0.75; g.sfx('tele_sweep', this.pos.x, 9, this.pos.z); }
        break;
      }
      case 'sweepTele': {
        this.t -= dt;
        if (this.t > 0.25) this.face(p.pos.x, p.pos.z, 5, dt);
        if (this.t <= 0) {
          this.state = 'sweep'; this.t = LILITH_SWEEP.duration; this.sweepArc = 0;
          this.vulnerable = this.isBehind(p);
          g.sfx('sweep', this.pos.x, 9, this.pos.z);
          if (dP < LILITH_SWEEP.reach && !this.vulnerable && p.pos.y - p.r < this.floorY + LILITH_SWEEP.clearance) g.hurtPlayer(this.pos.x, this.pos.z, 7);
        }
        break;
      }
      case 'sweep': {
        this.t -= dt; this.sweepArc += dt / LILITH_SWEEP.duration; this.vulnerable = this.isBehind(p);
        if (this.t <= 0) { this.state = 'recover'; this.t = 1.9; this.vulnerable = true; g.sfx('vuln', this.pos.x, 9, this.pos.z); }
        break;
      }
      case 'toCenter': {
        this.pos.x = approach(this.pos.x, HOLLOW.x, 9 * dt); this.pos.z = approach(this.pos.z, HOLLOW.z, 9 * dt);
        this.face(p.pos.x, p.pos.z, 6, dt);
        if (Math.abs(this.pos.x - HOLLOW.x) + Math.abs(this.pos.z - HOLLOW.z) < 0.05) { this.state = 'waveTele'; this.t = LILITH_WAVE.windup; g.sfx('tele_stomp', this.pos.x, 9, this.pos.z); }
        break;
      }
      case 'waveTele': {
        this.t -= dt;
        if (this.t <= 0) {
          this.waves.push({ x: this.pos.x, y: LILITH_WAVE.floorY, z: this.pos.z, r: 0.6, speed: 6.5, max: 11 });
          this.wave2 = LILITH_WAVE.followup;
          g.sfx('pulse', this.pos.x, 9, this.pos.z); g.shake(0.5);
          this.state = 'recover'; this.t = 2.8; this.vulnerable = true; g.sfx('vuln', this.pos.x, 9, this.pos.z);
        }
        break;
      }
      case 'kissTele': {
        this.t -= dt; this.face(p.pos.x, p.pos.z, 6, dt);
        if (this.t <= 0) {
          for (const k of this.kisses) k.opensGuard = false;
          for (let i = -1; i <= 1; i++) {
            const a = this.yaw + i * 0.7;
            this.kisses.push({ x: this.pos.x + Math.sin(a) * 1.2, y: 9.4, z: this.pos.z + Math.cos(a) * 1.2, vx: Math.sin(a) * 4, vz: Math.cos(a) * 4, life: 5.5, opensGuard: i === 0 });
          }
          g.sfx('kiss', this.pos.x, 9, this.pos.z);
          this.state = 'idle'; this.t = 1.6;
        }
        break;
      }
      case 'blinkOut': {
        this.t -= dt; this.hidden = true;
        if (this.t <= 0 && this.blinkArrival) {
          const target = this.blinkArrival;
          this.pos.x = target.x; this.pos.z = target.z;
          this.prev.x = target.x; this.prev.z = target.z; this.hidden = false;
          this.yaw = this.blinkYaw;
          g.fx('poof', target.x, 9, target.z); g.sfx('blink', target.x, 9, target.z);
          this.state = 'blinkTele'; this.t = 0.8; this.previewDash();
        }
        break;
      }
      case 'blinkTele': {
        this.t -= dt;
        if (this.t <= 0) { this.state = 'dash'; this.t = 0; this.dashDistance = 0; this.dirX = Math.sin(this.yaw); this.dirZ = Math.cos(this.yaw); g.sfx('charge', this.pos.x, 9, this.pos.z); }
        break;
      }
      case 'dash': {
        const distance = Math.min(this.dashDistance + this.dashSpeed * dt, this.dashTravel);
        const step = distance - this.dashDistance;
        this.dashDistance = distance;
        this.pos.x += this.dirX * step; this.pos.z += this.dirZ * step;
        if (hyp(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < this.dashReach && p.pos.y - p.r < 9.6) {
          g.hurtPlayer(this.pos.x - this.dirX, this.pos.z - this.dirZ, 7);
        }
        if (distance >= this.dashTravel) {
          this.state = 'recover'; this.t = 1.9; this.vulnerable = true; g.sfx('vuln', this.pos.x, 9, this.pos.z); g.fx('dust', this.pos.x, 8.2, this.pos.z);
        }
        break;
      }
      case 'recover': {
        this.t -= dt;
        if (this.t <= 0) { this.vulnerable = false; this.state = 'idle'; this.t = 0.8; }
        break;
      }
      case 'hurt': this.hurtDone(dt, g, 'idle', 0.9); break;
      case 'friend': this.face(p.pos.x, p.pos.z, 3, dt); break;
    }
    // keep her inside the ring
    const dc = hyp(this.pos.x - HOLLOW.x, this.pos.z - HOLLOW.z);
    if (this.active && dc > 8.6) { this.pos.x = HOLLOW.x + (this.pos.x - HOLLOW.x) / dc * 8.6; this.pos.z = HOLLOW.z + (this.pos.z - HOLLOW.z) / dc * 8.6; }
  }
}
