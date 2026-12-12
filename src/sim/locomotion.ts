import { approach, clamp, hyp, lerp, smooth, type V3 } from './math';

// Turn the velocity itself. A shallow bend costs no longitudinal speed. Past a square
// corner the player can plant and reverse instead of being sent around a half-circle.
// Rates are metres per second squared. The same lateral force makes a wider turn at speed.
export function carve(v: V3, x: number, z: number, speed: number, target: number,
  push: number, slow: number, steer: number, dt: number) {
  if (speed < .001) {
    const launch = Math.min(target, push * dt);
    v.x = x * launch; v.z = z * launch;
    return;
  }
  const ux = v.x / speed, uz = v.z / speed;
  const along = ux * x + uz * z;
  const side = uz * x - ux * z;
  const pivot = smooth((.13 - along) / .76);
  const turnLimit = steer * dt / Math.max(speed, .25);
  const turn = clamp(Math.atan2(side, along), -turnLimit, turnLimit);
  const s = Math.sin(turn), c = Math.cos(turn);
  const next = approach(speed, target, (speed < target ? push : slow) * dt);
  const arcX = (ux * c + uz * s) * next, arcZ = (uz * c - ux * s) * next;
  if (!pivot) {
    v.x = arcX; v.z = arcZ;
    return;
  }
  // Vector braking has no arbitrary left/right choice at exactly 180 degrees.
  // Interpolate between two bounded velocities so turning cannot manufacture a boost.
  const dx = x * target - v.x, dz = z * target - v.z;
  const amount = Math.min(1, slow * dt / Math.max(hyp(dx, dz), .001));
  v.x = lerp(arcX, v.x + amount * dx, pivot);
  v.z = lerp(arcZ, v.z + amount * dz, pivot);
}

// Grounded stride is a distance, shared by the animated gait and the sound cue.
// Other outputs are signed, damped responses measured from resolved movement.
export const STRIDE_RADIANS = 3.4;

export class Motion {
  stride = 0;
  drive = 0;
  bank = 0;
  landing = 0;

  reset() { this.stride = this.drive = this.bank = this.landing = 0; }

  resolve(dt: number, beforeX: number, beforeZ: number, v: V3,
    distance: number, footfalls: boolean, impact: number, emit: (id: string) => void) {
    if (dt <= 0) return;
    const speed = hyp(v.x, v.z);
    const old = hyp(beforeX, beforeZ);
    const force = (beforeZ * v.x - beforeX * v.z) / Math.max(old, .5);
    const turn = clamp(force / (dt * 25), -1, 1);
    const push = clamp((speed - old) / (dt * 27), -1, 1);
    this.bank = lerp(this.bank, turn, 1 - Math.exp(-dt * 14));
    this.drive = lerp(this.drive, push, 1 - Math.exp(-dt * 18));
    this.landing = Math.max(0, this.landing - dt * 4.6, clamp((impact - 1.5) / 7, 0, 1));
    if (!footfalls || distance <= .00001) return;
    const last = Math.floor(this.stride * STRIDE_RADIANS / Math.PI);
    // Exclude forced depenetration, which can be longer than the intended step.
    this.stride += Math.min(distance, Math.max(speed, old) * dt);
    const beat = Math.floor(this.stride * STRIDE_RADIANS / Math.PI);
    if (beat !== last && speed > .35) emit(beat % 2 ? 'foot_l' : 'foot_r');
  }
}
