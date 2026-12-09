// Character motor: deterministic kinematic sphere(s) against the level colliders (PDD §4.3).
// Torso = one rolling sphere. Upright = feet sphere + head sphere (so low pipes block it).
import { Collider, Contact, sphereVs, sphereBlocked, surfaceBelow } from './colliders';
import { AC_BACKHAND } from './arms-combat';
import { V3, v3, hyp, angleApproach, yawOf, lerp, approach } from './math';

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

export const TUNE = {
  gravity: 22,
  torsoSpeed: 6.5, uprightSpeed: 5,
  torsoAccel: 18, torsoDecel: 22, torsoSteer: 32, torsoDrag: 11, torsoBrake: 24,
  uprightAccel: 34, uprightDecel: 42, uprightSteer: 42, uprightDrag: 34, uprightBrake: 48,
  airAccel: 8,
  torsoJump: 6, uprightJump: 8, airJump: 7.5,
  coyote: 0.10, buffer: 0.12,
  chargeTime: 0.7, chargeMin: 7.5, chargeMax: 11.5,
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
  yaw = 0;
  form: Form = 'torso';
  r = TUNE.torsoR;
  grounded = false; gnx = 0; gny = 1; gnz = 0;
  coyote = 0; jumpBuf = 0; airJumps = 0;
  gliding = false; glideT = 0; inUpdraft = false;
  charge = 0; charging = false; boostT = 0;
  thrustT = 0; thrustCd = 0; thrustHit = new Set<string>();
  strikeKind: 'poke' | 'backhand' = 'poke';
  private backhandWindow = 0;
  private pokeTicks = 0;
  get pokeQueued() { return this.pokeTicks > 0; }
  get backhandReady() { return this.backhandWindow > 0 && this.form === 'upright' && this.caps.has('ac_backhand'); }
  get attackLabel() {
    return this.backhandReady || !this.pokeQueued && this.strikeKind === 'backhand' && this.thrustCd > 0 ? 'BACKHAND' : 'POKE';
  }
  cancelPendingPoke() {
    this.pokeTicks = 0; this.backhandWindow = 0;
    if (this.strikeKind === 'backhand') { this.thrustT = 0; this.strikeKind = 'poke'; }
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
    if (this.backhandWindow > 0 || this.strikeKind === 'backhand') this.cancelPendingPoke();
    this.carryingRoll = form === 'upright' && this.speedH() > TUNE.uprightSpeed;
    return true;
  }

  knock(fromX: number, fromZ: number, power = 6) {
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
    aim?: (manualYaw: number) => number | undefined) {
    const T = TUNE;
    this.prev.x = this.pos.x; this.prev.y = this.pos.y; this.prev.z = this.pos.z;
    const upright = this.form === 'upright';
    if (this.invuln > 0) this.invuln -= dt;
    if (this.knockT > 0) this.knockT -= dt;
    if (this.boostT > 0) this.boostT -= dt;
    if (this.thrustT > 0) this.thrustT -= dt;
    if (this.thrustCd > 0) this.thrustCd -= dt;
    if (this.backhandWindow > 0) this.backhandWindow = Math.max(0, this.backhandWindow - dt);
    if (!upright || !this.caps.has('ac_backhand')) this.backhandWindow = 0;
    if (this.heartCd > 0) this.heartCd -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.landSquash > 0) this.landSquash -= dt * 4;
    if (this.jumpBuf > 0) this.jumpBuf -= dt;
    if (this.coyote > 0) this.coyote -= dt;

    let ix = inp.mx, iz = inp.mz;
    let im = hyp(ix, iz);
    if (im > 1) { ix /= im; iz /= im; im = 1; }
    if (this.knockT > 0 || this.frozen) { ix = 0; iz = 0; im = 0; }
    // The touch and gamepad inputs have already applied their own dead zones.
    const moving = im > 1e-5;
    const dirx = moving ? ix / im : 0, dirz = moving ? iz / im : 0;
    const v = this.vel;
    const sp = hyp(v.x, v.z);
    const forwardSpeed = v.x * dirx + v.z * dirz;
    if (this.carryingRoll && (sp <= T.uprightSpeed || inp.charge || im < 0.5 || forwardSpeed < sp * 0.75)) {
      this.carryingRoll = false;
    }
    const maxSp = upright ? T.uprightSpeed : T.torsoSpeed;

    // Once airborne, a light torso correction turns both the body and its momentum gently.
    const airRoll = !upright && !this.grounded;
    const steerAmount = airRoll ? im : 1;
    if (moving) this.yaw = angleApproach(this.yaw, yawOf(ix, iz), (this.charging ? 14 : upright ? 16 : 9) * dt * steerAmount);

    // ── rev / brake ──
    const braking = inp.charge && this.grounded && this.knockT <= 0 && !this.frozen;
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
        this.boostT = 0.5 + 0.6 * this.charge;
        emit('rev_go');
      }
      this.charge = 0;
    }

    // ── horizontal control ──
    if (this.grounded) {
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
        const target = excess > 0 && this.boostT > 0 ? maxSp + excess : maxSp * im + excess * im * im;
        const along = v.x * dirx + v.z * dirz;
        const across = v.x * dirz - v.z * dirx;
        const speedRate = along < 0 || along > target
          ? (upright ? T.uprightDecel : T.torsoDecel)
          : (upright ? T.uprightAccel : T.torsoAccel);
        const forward = approach(along, target, speedRate * dt);
        const lateral = approach(across, 0, (upright ? T.uprightSteer : T.torsoSteer) * dt);
        // Simultaneous acceleration and turning must never add speed above the current roll or stick target.
        const next = hyp(forward, lateral);
        const carry = next > 0 ? Math.min(1, Math.max(speed, target) / next) : 1;
        v.x = (dirx * forward + dirz * lateral) * carry;
        v.z = (dirz * forward - dirx * lateral) * carry;
      }
      // rolling torsos pick up speed on slopes
      if (!upright && this.gny < 0.999 && !braking) {
        v.x += T.gravity * this.gny * this.gnx * dt;
        v.z += T.gravity * this.gny * this.gnz * dt;
      }
    } else if (!this.gliding && (airRoll ? moving : im > 0.05)) {
      const cap = Math.max(maxSp * im, sp);
      const tx = dirx * cap, tz = dirz * cap;
      const a = T.airAccel * dt * steerAmount;
      const ddx = tx - v.x, ddz = tz - v.z;
      const dl = hyp(ddx, ddz);
      if (dl <= a) { v.x = tx; v.z = tz; } else { v.x += ddx / dl * a; v.z += ddz / dl * a; }
    }

    // ── jump / extra jump ──
    let jumped = false;
    const canJump = this.health > 0 && !this.frozen && this.knockT <= 0;
    if (!canJump) this.jumpBuf = 0;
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
    if (!inp.jumpHeld && v.y > 2.5 && !this.grounded) v.y -= 26 * dt; // short hop when released early

    // ── thrust ──
    const canPoke = this.caps.has('thrust') && this.knockT <= 0 && !this.frozen;
    const startPoke = canPoke && this.thrustCd <= 0 && (inp.attack || this.pokeTicks > 0);
    // Remember only a press. Facing, form, targets and occlusion are sampled when the strike starts.
    if (!canPoke) this.cancelPendingPoke();
    else if (startPoke) this.pokeTicks = 0;
    else if (inp.attack && this.thrustCd <= T.thrustBufferTicks * dt) this.pokeTicks = T.thrustBufferTicks;
    else if (this.pokeTicks > 0) this.pokeTicks--;
    if (startPoke) {
      this.carryingRoll = false;
      this.strikeKind = this.backhandReady ? 'backhand' : 'poke';
      this.thrustHit.clear();
      if (this.strikeKind === 'backhand') {
        this.backhandWindow = 0;
        this.thrustT = AC_BACKHAND.duration; this.thrustCd = AC_BACKHAND.cooldown;
        emit('ac_backhand');
      } else {
        const aimed = aim?.(this.yaw);
        if (aimed !== undefined) this.yaw = aimed;
        this.thrustT = T.thrustDuration; this.thrustCd = T.thrustCooldown;
        this.backhandWindow = upright && this.caps.has('ac_backhand') ? AC_BACKHAND.window : 0;
        const s = Math.max(sp, this.grounded ? (upright ? 7 : 8) : sp + 1.5);
        v.x = Math.sin(this.yaw) * s; v.z = Math.cos(this.yaw) * s;
        emit('thrust');
      }
    }

    // ── glide ──
    // an updraft may push a glider upward, so rising is only disallowed outside one
    const canGlide = upright && this.caps.has('glide') && !this.grounded && inp.jumpHeld && (v.y <= 0 || (this.gliding && this.inUpdraft))
      && (this.glideT < T.glideTime || this.inUpdraft) && this.knockT <= 0 && !jumped;
    if (canGlide) {
      if (!this.gliding) { this.gliding = true; emit('glide'); }
      if (!this.inUpdraft) this.glideT += dt;
      const gx = im > 0.05 ? dirx : Math.sin(this.yaw), gz = im > 0.05 ? dirz : Math.cos(this.yaw);
      // Keep only velocity already travelling down the chosen line; banking or braking sheds it.
      const glideSpeed = this.carryingRoll ? Math.max(T.glideSpeed, forwardSpeed - 4 * dt) : T.glideSpeed;
      const tx = gx * glideSpeed, tz = gz * glideSpeed;
      const a = 10 * dt;
      const ddx = tx - v.x, ddz = tz - v.z;
      const dl = hyp(ddx, ddz);
      if (dl <= a) { v.x = tx; v.z = tz; } else { v.x += ddx / dl * a; v.z += ddz / dl * a; }
      if (this.inUpdraft) v.y = approach(v.y, 6, 30 * dt);
      else v.y = Math.max(v.y - T.gravity * 0.3 * dt, -T.glideFall);
    } else {
      if (this.gliding) { this.gliding = false; emit('glide_end'); }
      v.y -= T.gravity * dt;
      if (v.y < -30) v.y = -30;
    }

    // ── integrate + collide (two substeps) ──
    const wasGrounded = this.grounded;
    const stick = wasGrounded && !jumped && v.y <= 0;
    if (stick) v.y = -(hyp(v.x, v.z) * 0.9 + 2);
    const fallSpeed = -v.y;
    let ground = false, gnx = 0, gny = 1, gnz = 0;
    // while walking/rolling, small lips (up to roughly a quarter of a metre) are stepped over instead of
    // acting as walls; in the air the strict slope limit applies so ledges still need a real jump
    const walkNy = wasGrounded && !jumped ? 0.35 : T.walkNy;
    const sub = 2, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      this.pos.x += v.x * h; this.pos.y += v.y * h; this.pos.z += v.z * h;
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
    if (ground) {
      if (!wasGrounded) {
        if (fallSpeed > 5 && this.airTime > 0.15) {
          if (this.rollOnLanding && !inp.charge && im >= 0.5) {
            // A moving jump can land in a roll. Use the post-collision direction and cap at normal roll speed.
            const speed = hyp(v.x, v.z);
            if (speed > 2 && speed < T.torsoSpeed && v.x * dirx + v.z * dirz > speed * 0.75) {
              const carry = Math.min(T.torsoSpeed, speed + fallSpeed * 0.2) / speed;
              v.x *= carry; v.z *= carry;
            }
          }
          emit('land'); this.landSquash = 1;
        }
        this.airJumps = 0; this.glideT = 0;
        if (this.gliding) { this.gliding = false; emit('glide_end'); }
      }
      this.rollOnLanding = false;
      this.grounded = true; this.gnx = gnx; this.gny = gny; this.gnz = gnz;
      this.airTime = 0;
    } else {
      if (wasGrounded) {
        if (!jumped) { v.y = 0; this.coyote = T.coyote; }
      }
      this.grounded = false; this.gnx = 0; this.gny = 1; this.gnz = 0;
      this.airTime += dt;
    }
    if (!upright) this.rollPhase += hyp(this.pos.x - this.prev.x, this.pos.z - this.prev.z) / this.r;
  }
}
