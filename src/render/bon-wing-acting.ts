import { approach, clamp, lerp, smooth, wrapAngle } from '../sim/math';
import type { Player } from '../sim/player';

const DEPLOY_SECONDS = .21;
const FOLD_SECONDS = .23;
const CONTACT_SECONDS = .24;
const FLUTTER_SECONDS = .36;
const BANK_MIN_SPEED = 2;

type WingSample = Pick<Player, 'airJumps' | 'form' | 'gliding' | 'grounded' | 'landedGliding' | 'vel'>;

interface WingFlight {
  spread: number;
  glide: number;
  bank: number;
  catchWing: number;
  flutter: number;
  flapping: boolean;
  motion: number;
}

export class BonWingActing {
  private spread = 0;
  private glide = 0;
  private bank = 0;
  private contactTime = 0;
  private flutterTime = 0;
  private lastAirJumps = 0;
  private wasGliding = false;
  private wasGrounded = false;
  private wasLanding = false;
  private travelYaw: number | undefined;
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  update(p: WingSample, dt: number, available: boolean): WingFlight {
    // The extra jump is supported in both forms. Sustained glide and the
    // touchdown sequence belong to the standing rig.
    if (!available) this.flutterTime = 0;
    else {
      if (p.airJumps > this.lastAirJumps) this.flutterTime = FLUTTER_SECONDS;
      this.flutterTime = Math.max(0, this.flutterTime - dt);
    }
    const standing = available && p.form === 'upright';
    if (!standing) {
      this.spread = 0;
      this.glide = 0;
      this.bank = 0;
      this.contactTime = 0;
      this.travelYaw = undefined;
    } else {
      this.contactTime = p.grounded ? Math.max(0, this.contactTime - dt) : 0;
      // The simulation pulse may elapse between renders. An observed glide
      // followed by actual ground contact also qualifies for the visual fold.
      const touchedDown = p.grounded && ((p.landedGliding && !this.wasLanding)
        || (!this.wasGrounded && this.wasGliding));
      if (touchedDown) {
        this.contactTime = CONTACT_SECONDS;
        this.spread = Math.max(this.spread, .64);
        this.flutterTime = 0;
      }
      if (p.gliding) this.spread = approach(this.spread, 1, dt / DEPLOY_SECONDS);
      else if (this.contactTime < CONTACT_SECONDS - .033) {
        this.spread = approach(this.spread, 0, dt / FOLD_SECONDS);
      }
      this.glide = lerp(this.glide, p.gliding ? 1 : 0, 1 - Math.exp(-(p.grounded ? 24 : 12) * dt));

      // Use the turn in the actual velocity vector, including drift and
      // momentum, so an input or a low-speed facing change cannot lead the bank.
      const speed = Math.hypot(p.vel.x, p.vel.z);
      const yaw = p.gliding && speed >= BANK_MIN_SPEED ? Math.atan2(p.vel.x, p.vel.z) : undefined;
      const turn = yaw !== undefined && this.travelYaw !== undefined && dt > 0
        ? clamp(wrapAngle(yaw - this.travelYaw) / (2.4 * dt), -1, 1) : 0;
      this.travelYaw = yaw;
      this.bank = lerp(this.bank, turn, 1 - Math.exp(-10 * dt));
    }

    this.lastAirJumps = p.airJumps;
    this.wasGrounded = p.grounded;
    this.wasLanding = p.landedGliding;
    this.wasGliding = standing && p.gliding;
    const motion = this.reducedMotion?.matches ? .35 : 1;
    return {
      spread: this.spread,
      glide: this.glide,
      bank: this.bank * smooth(this.spread) * motion,
      catchWing: smooth(this.contactTime / CONTACT_SECONDS),
      flutter: this.flutterTime > 0 ? Math.sin((1 - this.flutterTime / FLUTTER_SECONDS) * Math.PI * 2) : 0,
      flapping: this.flutterTime > 0,
      motion,
    };
  }
}

export function boneWingPose(flight: WingFlight, show: number, side: number, time: number) {
  const displaySpan = Math.max(show, flight.flapping ? .9 : 0);
  const shoulder = Math.max(displaySpan, smooth(flight.spread / .82));
  const wrist = Math.max(displaySpan, smooth((flight.spread - .18) / .82));
  const unfolding = Math.sin(Math.PI * flight.spread) * flight.glide * .19 * flight.motion;
  const airTrim = flight.motion === 1 ? flight.glide * Math.sin(time * 9 + side) * .035 : 0;
  const displayBeat = (flight.flutter * .7 + show * Math.sin(time * 4.5) * .22) * flight.motion;
  return {
    // Y and Z are applied before the existing mirrored root scale. The
    // inside wing drops while the outer wing exposes a little more membrane.
    shoulderZ: side * (lerp(-1.15, .12, shoulder) + unfolding + airTrim + displayBeat
      - side * flight.bank * .26 + flight.catchWing * .14),
    shoulderY: side * (lerp(.5, 0, shoulder) - side * flight.bank * .065 + flight.catchWing * .12),
    wristZ: lerp(2.45, .1, wrist) + side * flight.bank * .15 + flight.catchWing * .28,
    span: lerp(.62, 1, wrist),
    membrane: lerp(.42, 1, wrist),
    rootDepth: lerp(.8, 1, shoulder),
  };
}
