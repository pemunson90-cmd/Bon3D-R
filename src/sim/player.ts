// Character motor: deterministic kinematic sphere(s) against the level colliders (PDD §4.3).
// Torso = one rolling sphere. Upright = feet sphere + head sphere (so low pipes block it).
import { Collider, Contact, sphereVs, sphereBlocked, surfaceBelow } from './colliders';
import { AC_BACKHAND, backhandStrike } from './arms-combat';
import { boundDiveDepth, DiveMotor, type DiveAdapter, type DiveState } from './dive';
import { V3, v3, hyp, angleApproach, yawOf, lerp, approach, clamp, smooth } from './math';
import { carve, Motion } from './locomotion';
import { braceLanding, cornerForce, reversalBrake, rollDownSlope, wingTrim } from './anatomy-motion';
import {
  BACKHAND_GESTURE, HEEL_DROP, POKE_CONTACT, heelDropContact, pokeContact, pokeOrigin,
  type PokeAim, type PokeReceiver, type StrikeContact, type StrikeKind, type StrikeSide,
} from './strike-motor';

export interface SimInput {
  mx: number; mz: number;        // desired move direction in world space (camera-relative already applied)
  jump: boolean; jumpHeld: boolean;
  attack: boolean; charge: boolean; interact: boolean; ability: boolean; form: boolean;
  railX: number;                 // raw left/right for rail forks and menus
  menuY: number;                 // raw up/down for menus
  skip: boolean;
}
export const emptyInput = (): SimInput => ({
  mx: 0, mz: 0, jump: false, jumpHeld: false, attack: false, charge: false, interact: false,
  ability: false, form: false, railX: 0, menuY: 0, skip: false,
});

export type Form = 'torso' | 'upright';

type AttackChoice = { kind: 'poke' } | { kind: 'backhand'; side: StrikeSide } | { kind: 'heel_drop' };
type SideGesture = { side: StrikeSide; x: number; z: number; time: number };

const attackNames: Record<StrikeKind, string> = { poke: 'POKE', backhand: 'BACKHAND', heel_drop: 'HEEL DROP' };

export const TUNE = {
  gravity: 22,
  torsoSpeed: 6.5, uprightSpeed: 5,
  torsoAccel: 18, torsoDecel: 22, torsoSteer: 32, torsoDrag: 11, torsoBrake: 24,
  uprightAccel: 34, uprightDecel: 42, uprightSteer: 42, uprightDrag: 34, uprightBrake: 48,
  torsoPivot: 29, uprightPivot: 55,
  uprightAirSteer: 13, torsoAirSteer: 9, glideSteer: 13,
  airAccel: 8,
  torsoJump: 6, uprightJump: 8, airJump: 7.5,
  coyote: 0.10, buffer: 0.12,
  chargeTime: 0.7, chargeMin: 7.5, chargeMax: 14,
  thrustDuration: 0.28, thrustCooldown: 0.5, thrustBufferTicks: 6,
  glideFall: 1.5, glideSpeed: 6, glideTime: 3,
  torsoR: 0.5, uprightR: 0.4, headUp: 1.0,
  walkNy: 0.67,                  // cos(48°)
  stepUp: 0.3,                   // tallest lip a grounded body steps onto without jumping
  ramSpeed: 7.0,
};

const _c: Contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
const _n = { x: 0, y: 1, z: 0 };

/** A grounded contact steeper than the walk limit is a lip only when a walkable top lies just past it within
 *  step height. A steep slope or wall has no such top, so it must not be climbed like a stair. */
function isLip(cols: Collider[], x: number, y: number, z: number, r: number, c: Contact): boolean {
  const hl = Math.hypot(c.nx, c.nz);
  if (hl < 1e-6) return true;
  const reach = r - c.depth;
  const qx = x - c.nx * reach - c.nx / hl * 0.05, qz = z - c.nz * reach - c.nz / hl * 0.05;
  const top = surfaceBelow(cols, qx, y - c.ny * reach + 0.05, qz, TUNE.stepUp + 0.1, _n);
  return top !== null && _n.y > TUNE.walkNy && top - (y - r) <= TUNE.stepUp;
}

export class Player {
  pos: V3 = v3(); prev: V3 = v3(); vel: V3 = v3();
  readonly motion = new Motion();
  yaw = 0;
  form: Form = 'torso';
  r = TUNE.torsoR;
  diveAdapter?: DiveAdapter;
  private readonly dive = new DiveMotor();
  get diveState(): DiveState | null { return this.dive.state; }
  grounded = false; gnx = 0; gny = 1; gnz = 0;
  coyote = 0; jumpBuf = 0; airJumps = 0;
  landedGliding = false;
  gliding = false; glideT = 0; inUpdraft = false;
  charge = 0; charging = false; boostT = 0;
  thrustT = 0; thrustCd = 0; thrustHit = new Set<string>();
  strikeKind: StrikeKind = 'poke';
  strikeYaw = 0;
  strikeSide: StrikeSide = 1;
  heelDescentT = 0;
  heelImpactT = 0;
  private heelLanding: V3 | null = null;
  private wingReleaseT = 0;
  private backhandWindow = 0;
  private backhandGesture: SideGesture | null = null;
  private bufferedStrike: AttackChoice | null = null;
  private pokeTicks = 0;
  get pokeQueued() { return this.pokeTicks > 0; }
  classicStrikeChain = false;
  get backhandReady() {
    return this.backhandWindow > 0 && this.grounded && this.form === 'upright' && this.caps.has('ac_backhand') && !this.dive.state;
  }
  get attackLabel() {
    if (this.bufferedStrike) return attackNames[this.bufferedStrike.kind];
    if (this.thrustT > 0 || this.heelDescentT > 0 || this.heelImpactT > 0) return attackNames[this.strikeKind];
    return this.backhandReady && (this.classicStrikeChain || this.backhandGesture) ? attackNames.backhand : attackNames.poke;
  }

  private clearBufferedStrike() {
    this.pokeTicks = 0;
    this.bufferedStrike = null;
  }

  private clearAdvancedStrike() {
    this.backhandWindow = 0;
    this.backhandGesture = null;
    this.wingReleaseT = 0;
    this.heelDescentT = 0;
    this.heelImpactT = 0;
    this.heelLanding = null;
    if (this.bufferedStrike && this.bufferedStrike.kind !== 'poke') this.clearBufferedStrike();
    if (this.strikeKind !== 'poke') {
      this.strikeKind = 'poke';
      this.thrustT = 0;
    }
  }

  cancelPendingPoke() {
    this.clearBufferedStrike();
    this.clearAdvancedStrike();
    this.thrustT = 0;
  }

  /** Current contact is independent of the HUD label and of recovery. */
  strikeContact(): StrikeContact | null {
    if (this.strikeKind === 'heel_drop') {
      return this.heelImpactT > 0 && this.heelLanding ? heelDropContact(this.heelLanding, this.strikeYaw) : null;
    }
    if (this.thrustT <= 0) return null;
    if (this.strikeKind === 'poke') return pokeContact(this.pos, this.form === 'upright', this.strikeYaw);
    const sweep = backhandStrike(this.pos, this.strikeYaw, this.thrustT, this.strikeSide);
    return sweep.active ? sweep : null;
  }

  /** Clean hits shave only some speed into the receiver. The tangent and vertical motion remain steerable. */
  preserveStrikeExit(receiver: V3, kind: StrikeKind) {
    if (this.strikeKind !== kind || this.knockT > 0) return;
    const dx = receiver.x - this.pos.x, dz = receiver.z - this.pos.z;
    const distance = hyp(dx, dz);
    if (distance < .001) return;
    const nx = dx / distance, nz = dz / distance;
    const inward = this.vel.x * nx + this.vel.z * nz;
    const amount = Math.max(0, inward) * (kind === 'poke' ? .2 : .12);
    this.vel.x -= nx * amount;
    this.vel.z -= nz * amount;
  }

  private trackBackhandGesture(dirX: number, dirZ: number, magnitude: number, dt: number) {
    const gesture = this.backhandGesture;
    if (!this.backhandReady || magnitude < BACKHAND_GESTURE.stickMin) {
      this.backhandGesture = null;
      return;
    }
    if (gesture && gesture.x * dirX + gesture.z * dirZ > .89 && gesture.time > dt) {
      gesture.time -= dt;
      return;
    }
    this.backhandGesture = null;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const lateral = dirX * c - dirZ * s, forward = dirX * s + dirZ * c;
    if (Math.abs(lateral) >= BACKHAND_GESTURE.sideMin && Math.abs(forward) <= BACKHAND_GESTURE.forwardMax) {
      this.backhandGesture = { side: lateral < 0 ? -1 : 1, x: dirX, z: dirZ, time: BACKHAND_GESTURE.grace };
    }
  }

  private canHeelDrop(cols: Collider[], dry: boolean, jumpHeld: boolean) {
    if (!dry || jumpHeld || this.form !== 'upright' || !this.caps.has('glide') || this.grounded || this.inUpdraft
      || this.vel.y > -HEEL_DROP.minFall || this.wingReleaseT <= 0) return false;
    const feet = this.pos.y - this.r;
    const floor = surfaceBelow(cols, this.pos.x, feet, this.pos.z, HEEL_DROP.nearFloor, _n);
    return floor !== null && feet - floor > .17 && _n.y >= TUNE.walkNy;
  }

  private startStrike(choice: AttackChoice, water: boolean, approachSpeed: number, emit: (id: string) => void, aim?: PokeAim) {
    const v = this.vel;
    this.thrustHit.clear();
    this.strikeKind = choice.kind;
    this.strikeYaw = this.yaw;
    this.backhandWindow = 0;
    this.backhandGesture = null;
    this.wingReleaseT = 0;
    this.thrustT = 0;
    this.heelDescentT = 0;
    this.heelImpactT = 0;
    this.heelLanding = null;
    if (choice.kind === 'backhand') {
      this.strikeSide = choice.side;
      this.thrustT = AC_BACKHAND.duration;
      this.thrustCd = AC_BACKHAND.cooldown;
      emit('ac_backhand');
      return;
    }
    if (choice.kind === 'heel_drop') {
      this.heelDescentT = HEEL_DROP.descendTime;
      this.thrustCd = HEEL_DROP.cooldown;
      v.y = Math.min(v.y, -HEEL_DROP.initialFall);
      emit('heel_drop');
      return;
    }
    const upright = this.form === 'upright';
    const manualYaw = this.yaw;
    const aimed = aim?.(manualYaw, { manualYaw, origin: pokeOrigin(this.pos, upright) });
    if (aimed !== undefined && Number.isFinite(aimed)) this.yaw = angleApproach(manualYaw, aimed, POKE_CONTACT.correction);
    this.strikeYaw = this.yaw;
    this.thrustT = TUNE.thrustDuration;
    this.thrustCd = TUNE.thrustCooldown;
    if (upright && this.grounded && !water && this.caps.has('ac_backhand')) this.backhandWindow = AC_BACKHAND.window;

    // Keep the existing launch-speed budget. Carry some transverse approach into the same strike line.
    const fx = Math.sin(this.strikeYaw), fz = Math.cos(this.strikeYaw);
    const budget = water ? 4.5 : Math.max(approachSpeed, this.grounded ? (upright ? 7 : 8) : approachSpeed + 1.5);
    const cross = water ? 0 : clamp((v.x * fz - v.z * fx) * .7, -budget * .45, budget * .45);
    const along = Math.sqrt(budget * budget - cross * cross);
    v.x = fx * along + fz * cross;
    v.z = fz * along - fx * cross;
    emit('thrust');
  }
  invuln = 0; knockT = 0;
  health = 4; maxHealth = 4;
  caps = new Set<string>(['roll', 'bounce']);
  rollPhase = 0;            // radians of visual rolling, driven by distance travelled
  private rollOnLanding = false;
  private carryingRoll = false;
  airTime = 0;
  frozen = false;
  heartCd = 0;
  hurtFlash = 0;
  landSquash = 0;

  /** Clear everything that only makes sense in the middle of play. A new or loaded game starts clean: dying,
   *  quitting to the title inside the death timer and coming back used to leave the hero frozen for good. */
  resetTransient() {
    this.motion.reset();
    this.dive.reset();
    this.carryingRoll = false;
    this.cancelPendingPoke();
    this.frozen = false; this.invuln = 0; this.knockT = 0; this.charging = false; this.charge = 0; this.boostT = 0;
    this.thrustT = 0; this.thrustCd = 0; this.thrustHit.clear(); this.gliding = false; this.glideT = 0; this.inUpdraft = false;
    this.airJumps = 0; this.coyote = 0; this.jumpBuf = 0; this.heartCd = 0; this.hurtFlash = 0; this.landSquash = 0; this.airTime = 0;
    this.rollOnLanding = false;
    this.vel.x = this.vel.y = this.vel.z = 0;
  }

  speedH(): number { return hyp(this.vel.x, this.vel.z); }
  isRamming(): boolean { return this.form === 'torso' && (this.boostT > 0 || this.speedH() >= TUNE.ramSpeed); }
  headY(): number { return this.pos.y + TUNE.headUp; }

  teleport(x: number, y: number, z: number, yaw?: number) {
    // A held ascent must be released before it can become a dry glide after transfer.
    this.dive.exit(true);
    this.motion.reset();
    this.coyote = this.jumpBuf = this.airTime = this.landSquash = 0;
    this.carryingRoll = false;
    this.cancelPendingPoke();
    this.pos.x = x; this.pos.y = y; this.pos.z = z;
    this.prev.x = x; this.prev.y = y; this.prev.z = z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    if (yaw !== undefined) this.yaw = yaw;
    this.grounded = false; this.charging = false; this.charge = 0; this.boostT = 0;
    this.gliding = false; this.glideT = 0; this.airJumps = 0; this.knockT = 0; this.thrustT = 0;
    this.rollOnLanding = false;
  }

  /** Change body configuration. Returns false (and changes nothing) if there is no room to stand. */
  setForm(form: Form, cols: Collider[], force = false): boolean {
    if (form === this.form) return true;
    const bottom = this.pos.y - this.r;
    if (form === 'upright') {
      const ny = bottom + TUNE.uprightR;
      if (!force) {
        // Overlapping spheres along the extension catch shelves between the folded and standing heads.
        const head = ny + TUNE.headUp + 0.05;
        for (let sample = 1; sample <= 4; sample++) {
          const y = lerp(this.pos.y, head, sample / 4);
          if (sphereBlocked(cols, this.pos.x, y, this.pos.z, TUNE.uprightR - 0.06)) return false;
        }
      }
      this.form = 'upright'; this.r = TUNE.uprightR; this.pos.y = ny;
      this.charging = false; this.charge = 0; this.boostT = 0;
      this.rollOnLanding = false;
    } else {
      this.form = 'torso'; this.r = TUNE.torsoR; this.pos.y = bottom + TUNE.torsoR;
      this.gliding = false;
      this.rollOnLanding = !this.grounded && this.airTime > 0;
    }
    this.clearAdvancedStrike();
    this.carryingRoll = form === 'upright' && this.speedH() > TUNE.uprightSpeed;
    return true;
  }

  knock(fromX: number, fromZ: number, power = 6) {
    this.jumpBuf = this.coyote = 0;
    if (this.health <= 0) this.dive.reset();
    this.carryingRoll = false;
    this.cancelPendingPoke();
    let dx = this.pos.x - fromX, dz = this.pos.z - fromZ;
    const l = hyp(dx, dz);
    if (l < 1e-4) { dx = -Math.sin(this.yaw); dz = -Math.cos(this.yaw); } else { dx /= l; dz /= l; }
    this.vel.x = dx * power; this.vel.z = dz * power; this.vel.y = 5;
    this.grounded = false; this.knockT = 0.3; this.charging = false; this.charge = 0; this.boostT = 0; this.gliding = false;
    this.rollOnLanding = false;
  }

  step(dt: number, inp: SimInput, cols: Collider[], emit: (id: string) => void,
    aim?: PokeAim, receivesPoke?: PokeReceiver) {
    const T = TUNE;
    this.landedGliding = false;
    this.prev.x = this.pos.x; this.prev.y = this.pos.y; this.prev.z = this.pos.z;
    const upright = this.form === 'upright';
    if (this.invuln > 0) this.invuln -= dt;
    if (this.knockT > 0) this.knockT -= dt;
    if (this.boostT > 0) this.boostT -= dt;
    if (this.thrustT > 0) this.thrustT = Math.max(0, this.thrustT - dt);
    if (this.thrustCd > 0) this.thrustCd = Math.max(0, this.thrustCd - dt);
    if (this.backhandWindow > 0) this.backhandWindow = Math.max(0, this.backhandWindow - dt);
    if (this.wingReleaseT > 0) this.wingReleaseT = Math.max(0, this.wingReleaseT - dt);
    if (this.heelDescentT > 0) this.heelDescentT = Math.max(0, this.heelDescentT - dt);
    if (this.heelImpactT > 0) this.heelImpactT = Math.max(0, this.heelImpactT - dt);
    if (this.heartCd > 0) this.heartCd -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.landSquash > 0) this.landSquash = Math.max(0, this.landSquash - dt * 4);
    if (this.jumpBuf > 0) this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (this.coyote > 0) this.coyote = Math.max(0, this.coyote - dt);

    const previousDive = this.dive.state;
    const water = this.health > 0
      ? this.dive.updateVolume(this.diveAdapter, this.pos, this.r, !this.frozen, inp.jumpHeld || this.frozen)
      : undefined;
    if (water && previousDive?.volumeId !== water.id) {
      if (this.gliding) emit('glide_end');
      this.gliding = false; this.glideT = 0; this.inUpdraft = false;
      this.airJumps = 0; this.coyote = 0; this.jumpBuf = 0;
      this.charging = false; this.charge = 0; this.boostT = 0; this.carryingRoll = false;
      this.clearAdvancedStrike();
    }
    const dryJump = !water && !this.dive.suppressDryJump(inp.jumpHeld, !this.frozen);
    const jumpHeld = dryJump && inp.jumpHeld;
    const canAttack = this.health > 0 && this.caps.has('thrust') && this.knockT <= 0 && !this.frozen;
    if (!canAttack) this.cancelPendingPoke();
    if (water || !upright || this.grounded || inp.jumpHeld || this.inUpdraft) this.wingReleaseT = 0;
    else if (canAttack && this.gliding && !jumpHeld) this.wingReleaseT = HEEL_DROP.releaseGrace;

    let ix = inp.mx, iz = inp.mz;
    let im = hyp(ix, iz);
    if (im > 1) { ix /= im; iz /= im; im = 1; }
    if (this.knockT > 0 || this.frozen) { ix = 0; iz = 0; im = 0; }
    // The touch and gamepad inputs have already applied their own dead zones.
    const moving = im > 1e-5;
    const dirx = moving ? ix / im : 0, dirz = moving ? iz / im : 0;
    const v = this.vel;
    const initialX = v.x, initialZ = v.z;
    const sp = hyp(v.x, v.z);
    const forwardSpeed = v.x * dirx + v.z * dirz;
    if (this.carryingRoll && (sp <= T.uprightSpeed || inp.charge || im < 0.5 || forwardSpeed < sp * 0.75)) {
      this.carryingRoll = false;
    }
    const maxSp = upright ? T.uprightSpeed : T.torsoSpeed;

    // Preserve raw gesture thresholds. Shape only the requested dry travel speed,
    // leaving the last quarter of stick travel available for full run and roll.
    const demand = im * (.73 + .27 * smooth(im / .75));
    const light = smooth(im / .44);
    const steerAmount = water ? 1 : upright ? .55 + .45 * light : this.grounded ? .42 + .58 * light : im;
    const pivot = sp > .01 ? smooth(-forwardSpeed / sp) : 0;
    // Keep authored movement, water, knockback and committed actions on their
    // own rules. A queued strike must also sample the original approach.
    const freeTravel = !water && !this.frozen && this.health > 0 && this.knockT <= 0
      && !inp.attack && !this.bufferedStrike && this.thrustT <= 0 && this.heelDescentT <= 0 && this.heelImpactT <= 0;
    this.trackBackhandGesture(dirx, dirz, im, dt);
    // The committed arm/sword keeps its bearing while movement can still steer.
    if (this.thrustT > 0) this.yaw = this.strikeYaw;
    else if (moving) {
      const rate = this.charging ? 14 : upright ? 16 + 6 * pivot : 9 + 3 * pivot;
      this.yaw = angleApproach(this.yaw, yawOf(ix, iz), rate * dt * steerAmount);
    }

    // ── rev / brake ──
    const braking = !water && inp.charge && this.grounded && this.knockT <= 0 && !this.frozen;
    // braking comes first: the wind-up only starts once the torso has nearly stopped
    const canCharge = braking && !upright && this.caps.has('charge') && (this.charging || sp < 1.5);
    if (canCharge) {
      if (!this.charging) { this.charging = true; emit('rev_start'); }
      this.charge = Math.min(1, this.charge + dt / T.chargeTime);
    } else if (this.charging) {
      this.charging = false;
      if (this.charge > 0.25 && !upright && !this.frozen) {
        const s = lerp(T.chargeMin, T.chargeMax, this.charge);
        v.x = Math.sin(this.yaw) * s; v.z = Math.cos(this.yaw) * s;
        this.boostT = 0.5 + 0.8 * this.charge;
        emit('rev_go');
      }
      this.charge = 0;
    }

    // ── horizontal control ──
    if (water) {
      if (this.knockT <= 0) {
        const speed = inp.charge ? 0 : 3.6;
        const dx = ix * speed - v.x, dz = iz * speed - v.z;
        const distance = hyp(dx, dz);
        const amount = distance ? Math.min(1, 12 * dt / distance) : 0;
        v.x += dx * amount; v.z += dz * amount;
      }
    } else if (this.grounded) {
      const speed = hyp(v.x, v.z);
      if (braking || !moving) {
        const drag = braking ? (upright ? T.uprightBrake : T.torsoBrake)
          : upright ? T.uprightDrag : this.boostT > 0 ? 1.5 : T.torsoDrag;
        if (speed > 1e-5) {
          const carry = Math.max(0, speed - drag * dt) / speed;
          v.x *= carry; v.z *= carry;
        }
      } else {
        // A rev keeps its carry after release. Less stick asks to slow a regular roll down.
        const overspeedDrag = this.boostT > 0 ? 1.5 : upright && !this.carryingRoll ? 14 : 4;
        const excess = Math.max(0, speed - maxSp - overspeedDrag * dt);
        const target = excess > 0 && this.boostT > 0 ? maxSp + excess : maxSp * demand + excess * demand * demand;
        const side = (v.z * dirx - v.x * dirz) / Math.max(speed, .01);
        const steer = (upright ? T.uprightSteer : T.torsoSteer)
          + (freeTravel ? cornerForce(this, speed, side, im) : 0);
        const slow = (upright ? lerp(T.uprightDecel, T.uprightPivot, pivot) : lerp(T.torsoDecel, T.torsoPivot, pivot))
          + (freeTravel ? reversalBrake(this, pivot, speed, im) : 0);
        // Legs bite immediately on the first push. The rolling torso builds speed on its old curve.
        const push = upright ? T.uprightAccel * (1 + .35 * (1 - smooth(speed / 3))) : T.torsoAccel;
        carve(v, dirx, dirz, speed, target, push, slow, steer * steerAmount, dt);
      }
      // rolling torsos pick up speed on slopes
      if (!upright && this.gny < 0.999 && !braking) {
        const balance = freeTravel && this.caps.has('thrust') ? light : 0;
        rollDownSlope(v, this.gnx, this.gnz, T.gravity * this.gny * dt, dirx, dirz, balance);
      }
    } else if (!this.gliding && moving) {
      // Air steering redirects the launch. Pushing back spends speed, neutral coasts.
      // Standing legs have a little more authority on descent for landing corrections.
      const steer = upright ? T.uprightAirSteer + 3 * smooth(-v.y / 5) : T.torsoAirSteer;
      const trim = freeTravel ? wingTrim(this, false, im) : 0;
      const authority = upright ? light : im;
      carve(v, dirx, dirz, sp, Math.max(maxSp * demand, sp), T.airAccel * authority,
        steer * authority, (steer + trim) * authority, dt);
    }

    // ── jump / extra jump ──
    let jumped = false;
    const canJump = this.health > 0 && !this.frozen && this.knockT <= 0;
    if (!canJump || !dryJump || this.heelDescentT > 0) this.jumpBuf = 0;
    else if (inp.jump) this.jumpBuf = T.buffer;
    if (this.jumpBuf > 0) {
      if (this.grounded || this.coyote > 0) {
        v.y = upright ? T.uprightJump : T.torsoJump;
        this.grounded = false; this.coyote = 0; this.jumpBuf = 0; jumped = true;
        this.charging = false; this.charge = 0;
        emit('jump');
      } else if (this.caps.has('airjump') && this.airJumps < 1) {
        v.y = T.airJump; this.airJumps++; this.jumpBuf = 0; this.gliding = false; jumped = true;
        this.rollOnLanding = false;
        emit('flap');
      }
    }
    if (!water && !jumpHeld && v.y > 2.5 && !this.grounded) v.y -= 26 * dt; // short hop when released early

    // Remember the press's selection. Poke still samples current facing and aim when it starts.
    const fresh = canAttack && inp.attack && this.thrustCd <= T.thrustBufferTicks * dt;
    let pressed: AttackChoice | null = null;
    if (fresh) {
      if (this.backhandReady && (this.classicStrikeChain || this.backhandGesture)) {
        pressed = { kind: 'backhand', side: this.backhandGesture?.side ?? 1 };
      }
      else if (im <= HEEL_DROP.neutralMax && this.canHeelDrop(cols, dryJump, jumpHeld)) pressed = { kind: 'heel_drop' };
      else pressed = { kind: 'poke' };
    }
    let attack = canAttack && this.thrustCd <= 0 ? pressed ?? this.bufferedStrike : null;
    if (attack) {
      this.clearBufferedStrike();
      if (attack.kind !== 'poke' && receivesPoke?.({
        candidate: attack.kind, manualYaw: this.yaw, origin: pokeOrigin(this.pos, upright),
      })) attack = { kind: 'poke' };
      const stillFits = attack.kind === 'poke'
        || (attack.kind === 'backhand' && this.backhandReady)
        || (attack.kind === 'heel_drop' && this.canHeelDrop(cols, dryJump, jumpHeld));
      if (stillFits) {
        this.carryingRoll = false;
        this.startStrike(attack, !!water, sp, emit, aim);
      }
    } else if (pressed) {
      this.bufferedStrike = pressed;
      this.pokeTicks = T.thrustBufferTicks;
    } else if (this.pokeTicks > 0 && --this.pokeTicks === 0) {
      this.clearBufferedStrike();
    }

    // ── glide ──
    // an updraft may push a glider upward, so rising is only disallowed outside one
    const canGlide = upright && this.caps.has('glide') && !this.grounded && jumpHeld && (v.y <= 0 || (this.gliding && this.inUpdraft))
      && (this.glideT < T.glideTime || this.inUpdraft) && this.knockT <= 0 && !jumped && this.heelDescentT <= 0;
    if (water) {
      this.rollOnLanding = false;
      v.y = this.dive.verticalSpeed(v.y, canJump && previousDive?.volumeId === water.id && inp.jump, canJump && inp.jumpHeld, dt);
    } else if (canGlide) {
      if (!this.gliding) { this.gliding = true; emit('glide'); }
      if (!this.inUpdraft) this.glideT += dt;
      const gx = im > 0.05 ? dirx : Math.sin(this.yaw), gz = im > 0.05 ? dirz : Math.cos(this.yaw);
      // Keep only velocity already travelling down the chosen line; banking or braking sheds it.
      const glideSpeed = this.carryingRoll ? Math.max(T.glideSpeed, forwardSpeed - 4 * dt) : T.glideSpeed;
      const trim = freeTravel ? wingTrim(this, true, im) : 0;
      carve(v, gx, gz, hyp(v.x, v.z), glideSpeed, 10, 10, T.glideSteer + trim, dt);
      if (this.inUpdraft) v.y = approach(v.y, 6, 30 * dt);
      else v.y = Math.max(v.y - T.gravity * 0.3 * dt, -T.glideFall);
    } else {
      if (this.gliding) { this.gliding = false; emit('glide_end'); }
      v.y -= T.gravity * dt;
      const terminal = this.heelDescentT > 0 ? -HEEL_DROP.maxFall : -30;
      if (v.y < terminal) v.y = terminal;
    }

    // ── integrate + collide (two substeps) ──
    const wasGrounded = this.grounded;
    const stick = !water && wasGrounded && !jumped && v.y <= 0;
    if (stick) v.y = -(hyp(v.x, v.z) * 0.9 + 2);
    const fallSpeed = -v.y;
    let ground = false, gnx = 0, gny = 1, gnz = 0;
    // while walking/rolling, small lips (up to roughly a quarter of a metre) are stepped over instead of
    // acting as walls; in the air the strict slope limit applies so ledges still need a real jump
    const walkNy = wasGrounded && !jumped ? 0.35 : T.walkNy;
    const sub = 2, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      const previousY = this.pos.y;
      this.pos.x += v.x * h; this.pos.y += v.y * h; this.pos.z += v.z * h;
      if (water && this.diveAdapter?.volumeAt(this.pos.x, this.pos.z)?.id === water.id
        && boundDiveDepth(water, previousY, this.pos, v, this.r)) ground = true;
      for (let it = 0; it < 2; it++) {
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          if (!c.on) continue;
          if (sphereVs(c, this.pos.x, this.pos.y, this.pos.z, this.r, _c)) {
            if (_c.ny > T.walkNy || _c.ny > walkNy && isLip(cols, this.pos.x, this.pos.y, this.pos.z, this.r, _c)) {
              this.pos.y += _c.depth / _c.ny;
              if (v.y < 0) v.y = 0;
              ground = true; gnx = _c.nx; gny = _c.ny; gnz = _c.nz;
            } else {
              this.pos.x += _c.nx * _c.depth; this.pos.y += _c.ny * _c.depth; this.pos.z += _c.nz * _c.depth;
              const vn = v.x * _c.nx + v.y * _c.ny + v.z * _c.nz;
              if (vn < 0) { v.x -= _c.nx * vn; v.y -= _c.ny * vn; v.z -= _c.nz * vn; }
            }
          }
          if (upright && sphereVs(c, this.pos.x, this.pos.y + T.headUp, this.pos.z, this.r, _c)) {
            // the head only blocks sideways and against ceilings; it never lifts the body
            const ny = Math.min(_c.ny, 0);
            this.pos.x += _c.nx * _c.depth; this.pos.y += ny * _c.depth; this.pos.z += _c.nz * _c.depth;
            const vn = v.x * _c.nx + v.y * ny + v.z * _c.nz;
            if (vn < 0) { v.x -= _c.nx * vn; v.y -= ny * vn; v.z -= _c.nz * vn; }
          }
        }
      }
    }
    if (stick && !ground && v.y <= 0) {
      // Follow a shallow descending seam only while the foot centre still has a
      // walkable support. Never magnetize a jump to a lip or reach across a gap.
      const feet = this.pos.y - this.r;
      const floor = surfaceBelow(cols, this.pos.x, feet, this.pos.z, T.stepUp, _n);
      if (floor !== null && _n.y > T.walkNy) {
        const center = floor + this.r / _n.y;
        const drop = this.pos.y - center;
        if (drop >= 0 && drop <= .09 && this.prev.y - center <= T.stepUp
          && !sphereBlocked(cols, this.pos.x, center, this.pos.z, this.r - .002)
          && (!upright || !sphereBlocked(cols, this.pos.x, center + T.headUp, this.pos.z, this.r - .002))) {
          this.pos.y = center;
          v.y = 0;
          ground = true; gnx = _n.x; gny = _n.y; gnz = _n.z;
        }
      }
    }
    if (ground) {
      this.coyote = 0;
      if (!wasGrounded && !water && this.heelDescentT > 0) {
        // Resolve only on the first dry landing. A drop that runs past the floor is an ordinary fall.
        const volume = this.diveAdapter?.volumeAt(this.pos.x, this.pos.z);
        const submerged = volume && this.pos.y >= volume.bottomY && this.pos.y <= volume.surfaceY;
        this.heelDescentT = 0;
        if (!submerged) {
          this.strikeYaw = this.yaw;
          this.heelLanding = v3(this.pos.x, this.pos.y - this.r, this.pos.z);
          this.heelImpactT = HEEL_DROP.impactTime;
          this.landSquash = 1;
          emit('heel_land');
        }
      }
      if (!wasGrounded) {
        // The last buffered tick may coincide with touchdown. Keep that press for
        // the next motor step so the real landing, pads and triggers resolve first.
        if (this.jumpBuf > 0 && dryJump && canJump) this.jumpBuf = Math.max(this.jumpBuf, dt * 2);
        this.landedGliding = this.gliding;
        if (freeTravel && inp.charge && this.airTime > .15 && this.jumpBuf <= 0) {
          braceLanding(this, v, fallSpeed, this.gliding);
        }
        if (!water && fallSpeed > 5 && this.airTime > 0.15) {
          if (this.rollOnLanding && !inp.charge && im >= 0.5) {
            // A moving jump can land in a roll. Use the post-collision direction and cap at normal roll speed.
            const speed = hyp(v.x, v.z);
            if (speed > 2 && speed < T.torsoSpeed && v.x * dirx + v.z * dirz > speed * 0.75) {
              const carry = Math.min(T.torsoSpeed, speed + fallSpeed * 0.2) / speed;
              v.x *= carry; v.z *= carry;
            }
          }
          if (this.heelImpactT <= 0) emit('land');
          this.landSquash = 1;
        }
        this.airJumps = 0; this.glideT = 0;
        if (this.gliding) { this.gliding = false; emit('glide_end'); }
      }
      this.rollOnLanding = false;
      this.grounded = true; this.gnx = gnx; this.gny = gny; this.gnz = gnz;
      this.airTime = 0;
    } else {
      if (wasGrounded && !water) {
        if (!jumped) {
          // Ground adhesion should not spend jump height on the first frame over a gap.
          // Restore only a free pose. Low exits still obey the standing head clearance.
          if (stick && v.y < 0 && this.pos.y < this.prev.y
            && !sphereBlocked(cols, this.pos.x, this.prev.y, this.pos.z, this.r - .002)
            && (!upright || !sphereBlocked(cols, this.pos.x, this.prev.y + T.headUp, this.pos.z, this.r - .002))) {
            this.pos.y = this.prev.y;
          }
          v.y = 0; this.coyote = T.coyote;
        }
      }
      this.grounded = false; this.gnx = 0; this.gny = 1; this.gnz = 0;
      this.airTime += dt;
    }
    if (water) this.dive.updateVolume(this.diveAdapter, this.pos, this.r, false, inp.jumpHeld || this.frozen);
    const travel = hyp(this.pos.x - this.prev.x, this.pos.z - this.prev.z);
    if (!upright) this.rollPhase += travel / this.r;
    const walking = upright && wasGrounded && ground && !water && canJump && !braking
      && this.thrustT <= 0 && this.heelImpactT <= 0;
    this.motion.resolve(dt, initialX, initialZ, v, travel, walking,
      ground && !wasGrounded && !water && canJump ? fallSpeed : 0, emit);
  }
}
