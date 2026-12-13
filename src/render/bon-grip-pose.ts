import type { BonState } from './bon-state';
import type { GripHold, GripTarget } from '../sim/grip';
import { clamp, smooth, v3 } from '../sim/math';
import { gripHandSockets } from './bon-grip-sockets';

const REACH_SECONDS = .12;
const RELEASE_SECONDS = .16;
const STEP_MEMORY = .085;

export function gripJointBend(y: number, z: number, upper: number, lower: number) {
  const distance = clamp(Math.hypot(y, z), Math.abs(upper - lower) + .001, upper + lower - .001);
  const bend = Math.acos(clamp((upper * upper + lower * lower - distance * distance) / (2 * upper * lower), -1, 1));
  const elbow = Math.PI - bend;
  return {
    elbow,
    shoulder: -Math.atan2(z, -y) - Math.atan2(lower * Math.sin(elbow), upper + lower * Math.cos(elbow)),
  };
}

/** Presentation reads only accepted motor displacement and the existing completion flag. */
export class BonGripActing {
  private hold: GripHold | null = null;
  private target: GripTarget | undefined;
  private readonly pos = v3();
  private amount = 0;
  private reachTime = 0;
  private releaseTime = 0;
  private stepTime = 0;
  private distance = 0;
  private direction = 1;
  private extension = 0;
  private lateral = 0;
  private seated = false;

  update(game: BonState, dt: number, available: boolean) {
    if (!available) {
      this.target = undefined;
      this.hold = null;
      this.stepTime = 0;
      return null;
    }

    const p = game.player;
    const hold = game.grips.hold;
    if (hold && hold !== this.hold) {
      this.target = game.grips.targets.find(target => target.id === hold.id);
      this.reachTime = 0;
      this.releaseTime = 0;
      this.stepTime = 0;
      this.distance = 0;
      this.direction = 1;
      this.seated = false;
      if (!this.target) return null;
      this.amount = game.grips.amount(this.target);
      Object.assign(this.pos, p.pos);
      const axis = this.target.axis;
      this.extension = smooth((hold.offset.x * axis.x + hold.offset.z * axis.z - .54) / .73);
      this.lateral = clamp((hold.offset.x * axis.z - hold.offset.z * axis.x) * .5, -.22, .22);
    } else if (!hold && this.hold && this.target) {
      this.seated = this.amount < this.target.length
        && game.grips.amount(this.target) >= this.target.length && game.flags.has(this.target.flag);
      this.releaseTime = RELEASE_SECONDS;
      this.stepTime = 0;
    }
    this.hold = hold;
    const target = this.target;
    if (!target) return null;
    this.stepTime = Math.max(0, this.stepTime - dt);

    if (hold) {
      this.reachTime = Math.min(REACH_SECONDS, this.reachTime + dt);
      const amount = game.grips.amount(target);
      const slide = amount - this.amount;
      const body = (p.pos.x - this.pos.x) * target.axis.x + (p.pos.z - this.pos.z) * target.axis.z;
      if (slide * body > 0) {
        const step = Math.min(Math.abs(slide), Math.abs(body));
        if (step > .0005) {
          this.direction = Math.sign(slide);
          this.distance += this.direction * step;
          this.stepTime = STEP_MEMORY;
        }
      }
      this.amount = amount;
      Object.assign(this.pos, p.pos);
    } else {
      this.releaseTime = Math.max(0, this.releaseTime - dt);
      if (!this.releaseTime) {
        this.target = undefined;
        return null;
      }
    }

    const engage = hold ? smooth(this.reachTime / REACH_SECONDS) : smooth(this.releaseTime / RELEASE_SECONDS);
    const sockets = gripHandSockets(target);
    return {
      target, handle: game.grips.handle(target), sockets,
      weight: engage, hands: this.seated && sockets?.releaseOnSeat ? 0 : engage * (hold ? 1 : .62),
      shift: (.062 - .12 * this.extension) * engage,
      side: this.lateral * .12 * engage,
      crouch: (.074 + .024 * this.extension) * engage,
      stride: smooth(this.stepTime / STEP_MEMORY) * engage,
      phase: this.distance * Math.PI * 2 / .62, direction: this.direction,
      settle: this.seated ? .05 * Math.sin(Math.PI * this.releaseTime / RELEASE_SECONDS) : 0,
    };
  }
}
