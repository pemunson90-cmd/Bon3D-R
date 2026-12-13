import { smooth, type V3 } from './math';
import type { Player } from './player';

export const HEART_COOLDOWN = 1.2;

// Read the actual assembly on each fixed step. A loaded game, a quiet grant
// and a normal pickup all use the same capabilities, in any order.
type Body = Pick<Player, 'caps' | 'form' | 'boostT' | 'heartCd' | 'motion' | 'airJumps'>;

// Extra lateral acceleration, in metres per second squared. Carve applies it
// only to the change of heading. A straight run still has its original budget.
export function cornerForce(body: Body, speed: number, side: number, stick: number) {
  const turn = smooth(Math.abs(side) / .65);
  const pressure = smooth((stick - .45) / .45);
  if (!turn || !pressure) return 0;
  let force = 0;
  if (body.form === 'torso' && body.caps.has('charge')) {
    // The lumbar joint can bend a fast roll. Wind it up and even a full
    // launch can round a corner before the stored rev runs out.
    force = 8 * smooth((speed - 2) / 4) + 6 * smooth(body.boostT / .2);
  } else if (body.form === 'upright' && body.caps.has('ac_grip')) {
    // Throw the outside arm wide, then use its swing when changing banks.
    const switchback = smooth(-side * body.motion.bank);
    force = (12 + 10 * switchback) * smooth((speed - 1) / 3);
  }
  if (body.caps.has('heart')) {
    // The inward pull gives Bon a short chance to bend his own path too.
    // Only a deliberate turn spends it. No nearby target is consulted.
    force += 17 * smooth((body.heartCd - (HEART_COOLDOWN - .45)) / .18);
  }
  return force * turn * pressure;
}

// With his head back he can spot a deliberate about-face earlier. Only
// shed the incoming momentum. The return trip starts on normal acceleration.
export function reversalBrake(body: Body, pivot: number, speed: number, stick: number) {
  if (!body.caps.has('speech')) return 0;
  return 24 * smooth((pivot - .45) / .55) * smooth(speed / 2) * smooth((stick - .45) / .45);
}

// The Heirloom acts as a counterweight across a hillside. Take only part
// of the sideways gravity component, leaving the uphill or downhill pull
// along the requested line intact. With the stick released Bon rolls freely.
export function rollDownSlope(v: V3, nx: number, nz: number, gravityStep: number,
  x: number, z: number, counterweight: number) {
  const drift = (nx * z - nz * x) * .82 * counterweight;
  v.x += (nx - drift * z) * gravityStep;
  v.z += (nz + drift * x) * gravityStep;
}

// A spread wing banks into the player's turn. The flapping wing has less
// surface available. Neither correction spends or extends the glide timer.
export function wingTrim(body: Body, gliding: boolean, stick: number) {
  if (!body.caps.has('glide') || (!gliding && !body.airJumps)) return 0;
  return (gliding ? 5 : 3) * smooth((stick - .12) / .68);
}

// Brake held at touchdown. Knees absorb forward travel while standing.
// Folded up, only the extra rib can catch a hard bounce on its lower edge.
export function braceLanding(body: Body, v: V3, descent: number, gliding: boolean) {
  const standing = body.form === 'upright';
  if (!body.caps.has(standing ? 'stand' : 'spare_rib')) return;
  const catchWeight = standing && gliding ? 1 : smooth((descent - 2.5) / 3.5);
  const keep = 1 - (standing ? .52 : .38) * catchWeight;
  v.x *= keep;
  v.z *= keep;
}
