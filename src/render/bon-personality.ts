import { isBit } from '../data/funny-bones';
import { actOut } from './running-gags';
import type { BonState } from './bon-state';
import { HEART_COOLDOWN } from '../sim/anatomy-motion';
import { clamp, lerp, smooth, wrapAngle } from '../sim/math';
import type { PlayerView } from './characters';

// Rise, hold, return. Times are in seconds relative to one piece of business.
function beat(t: number, inAt: number, up: number, down: number, outAt: number) {
  return smooth((t - inAt) / (up - inAt)) * smooth((outAt - t) / (outAt - down));
}

const REST = 3.75;
const known = new Set(['lumbar', 'sword', 'legs', 'arms', 'wing', 'kissmark', 'skull']);

/**
 * Small performances over the resolved gait. Remain in rig space so a joke
 * never moves the collision body, a handhold or the camera. Each frame starts
 * from the freshly posed parts in PlayerView, including the folded rig.
 */
export class BonPersonality {
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly parts: string[] = ['ribcage'];
  private body?: BonState['bones'];
  private owned=0;
  private found=0;
  private next = 0;
  private ready = 0;
  private quiet = 0;
  private weight = 0;
  private bank = 0;
  private bend = 0;
  private yaw = 0;
  private pitch = 0;
  private dry = 0;

  update(view: PlayerView, g: BonState, dt: number, time: number, blocked: boolean) {
    const p = g.player;
    view.spareRib.rotation.z=0;
    // Existing saves keep two ordered sets, with no joint timestamp. Rebuild
    // both on load, then append new recoveries in the order they happen.
    if (g.bones!==this.body) {
      this.body=g.bones;
      this.parts.length=1;
      this.owned=this.found=this.quiet=this.next=this.weight=0;
    }
    if (this.owned!==g.bones.size || this.found!==g.collected.size) {
      const old=this.parts.length;
      if (this.found!==g.collected.size) {
        for (const id of g.collected) {
          if ((id==='upgrade_rib' || isBit(id)) && !this.parts.includes(id)) this.parts.push(id);
        }
        this.found=g.collected.size;
      }
      if (this.owned!==g.bones.size) {
        for (const id of g.bones) if (known.has(id) && !this.parts.includes(id)) this.parts.push(id);
        this.owned=g.bones.size;
      }
      if (this.parts.length!==old) this.next=this.quiet=this.weight=0;
    }
    if (p.diveState) this.dry = .2; // Leave the ballast rig its exit stroke.
    else this.dry = Math.max(0, this.dry - dt);
    if (blocked || g.mode !== 'play' || p.charging || p.boostT > 0 || this.dry > 0 || this.reduced?.matches) {
      this.ready = this.weight = this.quiet = this.yaw = this.pitch = this.bend = this.bank = 0;
      return;
    }
    if (dt <= 0) return;
    this.ready = Math.min(1, this.ready + dt * 6);
    const gain = smooth(this.ready);
    const upright = p.form === 'upright';
    const speed = p.speedH();
    const travel = smooth(speed / (upright ? 4.8 : 6)) * gain;
    const wheel = upright ? 0 : view.rb;
    const side = Math.sin(view.walk);
    const impact = p.motion.landing * gain;
    this.bank = lerp(this.bank, p.motion.bank, 1 - Math.exp(-10 * dt));
    this.bend = lerp(this.bend, p.motion.drive, 1 - Math.exp(-11 * dt));
    const turn = travel * this.bank;
    const lean = gain * this.bend;
    const { torso, pelvis } = view;

    // On first stopping, check the latest acquisition. Given longer, work
    // backwards through the body in the order it was actually put together.
    if (p.grounded && speed < .23) {
      this.quiet += dt;
      this.weight = smooth((this.quiet - .62) / .35);
    } else {
      this.weight = Math.max(0, this.weight - dt * 7);
      if (!this.weight) {
        // A full gesture earns a different one the next time Bon stops.
        this.next += Math.floor(Math.max(0, this.quiet - 2.5 + REST) / REST);
        this.quiet = 0;
      }
    }
    const clock = Math.max(0, this.quiet - .87);
    const which = this.next + Math.floor(clock / REST);
    const act = this.weight > 0 ? (g.repeatBit ?? this.parts[this.parts.length - 1 - which % this.parts.length]) : '';
    const t = clock % REST;
    const sign = which % 2 ? -1 : 1;
    const idle = gain * this.weight;
    if (act==='upgrade_rib' || isBit(act)) actOut(view,act,t,idle,upright);
    const inspect = idle * beat(t, .08, .65, 1.28, 1.87);
    const uprightOrStill = upright ? 1 : 1 - wheel;

    // A lopsided wheel. One side of the cage goes over first, then the
    // pelvis catches it. A fitted spine takes up that slack.
    const supported = g.bones.has('lumbar');
    const slack = supported ? .22 : 1;
    const wobble = slack * wheel * travel * Math.sin(view.visRoll);
    torso.position.x += .038 * wobble;
    torso.rotateZ(-.116 * wobble);
    pelvis.rotateZ(.13 * wobble);
    if (act === 'ribcage') {
      const list = sign * idle * (beat(t, .03, .85, .99, 1.17) - .44 * beat(t, 1.08, 1.23, 1.28, 1.49)
        + .17 * beat(t, 1.4, 1.52, 1.58, 1.74));
      torso.position.x += .117 * list;
      torso.rotation.z -= .36 * list;
      torso.rotation.y += .44 * list;
      pelvis.rotation.z += .14 * list;
      torso.position.y -= .043 * Math.abs(list);
    }
    if (supported) {
      const stretch = act === 'lumbar' ? idle * (beat(t, .48, .7, 1.13, 1.58)
        - .67 * beat(t, 0, .25, .43, .58) + .24 * beat(t, 1.5, 1.62, 1.68, 1.9)) : 0;
      const extension = .072 * stretch - .039 * impact - .026 * Math.abs(lean) * (1 - wheel);
      torso.position.y += extension;
      torso.rotation.x += .108 * lean * (1 - wheel) - .205 * stretch;
      view.lumbar.scale.y += extension * 2.2;
    }

    // Give the Heirloom a little inertial lag as the hips change direction.
    if (g.bones.has('sword')) {
      const sweep = act === 'sword' ? sign * (inspect - .46 * idle * beat(t, 1.36, 1.82, 1.94, 2.4)) : 0;
      view.swordPivot.rotation.y += .51 * sweep - .115 * turn;
      view.sword.rotation.x -= .085 * impact + .08 * Math.abs(sweep);
      torso.rotation.y -= .34 * sweep;
    }
    if (g.bones.has('legs')) {
      if (upright) {
        const test = act === 'legs' && p.grounded ? idle * smooth((p.gny - .92) / .08) : 0;
        const left = test * beat(t, .3, .53, .71, .98);
        const right = test * beat(t, 1.16, 1.39, 1.62, 1.86);
        // Tip the cage onto the support leg. Only bend the unloaded knee.
        torso.position.x += (left - right) * .105;
        torso.rotation.z += (right - left) * .19;
        pelvis.rotation.y += .054 * side * travel;
        for (let i = 0; i < 2; i++) {
          const lift = i ? left : right;
          if (!lift) continue;
          const leg = view.legs[i];
          leg.hip.rotateX(-.31 * lift);
          leg.knee.rotateX(.62 * lift);
          leg.ankle.rotateX(-.56 * lift);
        }
      } else {
        const tuck = act === 'legs' ? inspect : 0;
        view.bundle.rotation.z += .32 * tuck + .14 * turn;
        torso.rotation.y += .48 * tuck;
      }
    }

    const skull = g.bones.has('skull');
    if (g.bones.has('arms')) {
      const reach = act === 'arms' ? inspect : 0;
      const pat = reach * (beat(t, .64, .76, .8, .91) + beat(t, .95, 1.05, 1.08, 1.21));
      for (const arm of view.arms) {
        const s = arm.side;
        if (upright) {
          const out = Math.max(0, -turn * s);
          arm.shoulder.rotation.z += s * (.43 * out + .16 * impact);
          arm.hand.rotation.x -= .31 * out;
          if (reach && s === sign) {
            // Hand comes up outside the shoulder. It pats the empty neck
            // twice. Once the skull comes home, those fingers find a temple.
            const start = arm.shoulder.rotation.x;
            arm.shoulder.rotation.set(0, s * (skull ? .99 : 1.17) * reach, 0);
            arm.shoulder.rotateX(lerp(start, skull ? -1.83 : -2.56, reach) - .08 * pat);
            arm.shoulder.rotateZ(s * .13 * (1 - reach));
            arm.elbow.rotation.x = lerp(arm.elbow.rotation.x, -2.35, reach) + .11 * pat;
            arm.hand.rotation.x = .22 * reach - .39 * pat;
          } else arm.shoulder.rotation.z += s * .67 * reach;
        } else {
          // In a roll both elbows stay folded against the back of the cage.
          arm.shoulder.rotation.z += s * (.18 * Math.abs(turn) + .39 * reach);
          arm.elbow.rotation.x += .34 * reach - .12 * pat;
        }
      }
      torso.rotation.z += sign * .13 * reach;
      if (skull) view.skull.rotation.z += sign * (.12 * reach + .07 * pat);
    }
    if (g.bones.has('wing') && p.grounded && !p.landedGliding) {
      for (const wing of view.wings) {
        // Shoulder first, web second. The far side follows a beat later.
        const u = t - (wing.side === sign ? 0 : .26);
        const fan = act === 'wing' ? idle * beat(u, .05, .46, .95, 1.64) : 0;
        const open = act === 'wing' ? idle * beat(u, .21, .62, 1.09, 1.57) : 0;
        const trim = upright ? Math.max(0, -wing.side * turn) : 0;
        wing.root.rotation.z += wing.side * (.86 * fan + .22 * trim);
        wing.root.rotation.y -= wing.side * .24 * fan;
        wing.fore.rotation.z -= 1.19 * open + .22 * trim;
        wing.fore.scale.z += .4 * open;
      }
    }
    if (g.bones.has('kissmark')) {
      // A double thump under the sternum. Heart On starts a fresh pair.
      const phase = p.heartCd > 0 ? HEART_COOLDOWN - p.heartCd : time % HEART_COOLDOWN;
      const pulse = beat(phase, 0, .082, .1, .21) + .64 * beat(phase, .22, .28, .31, .45);
      const strong = act === 'kissmark' ? inspect : 0;
      const push = pulse * gain * (1 + strong + (p.heartCd > 0 ? .65 : 0));
      view.kiss.scale.setScalar(1 + .37 * push);
      torso.scale.x += .034 * push;
      torso.scale.z += .044 * push;
      torso.rotation.x -= .056 * push * uprightOrStill;
      torso.rotation.y += sign * .57 * strong;
    }

    // Follow the actual winner of the interaction prompt. Resist whiplash
    // when passing a speaker, and never steer the root towards the prompt.
    const target = g.prompt?.focus;
    let aim = 0, nod = 0;
    if (target && skull) {
      const dx = target.x - p.pos.x, dz = target.z - p.pos.z;
      const high = g.prompt?.kind === 'talk' ? 1.46 : g.prompt?.kind === 'read' ? 1.29 : .78;
      const distance = Math.hypot(dx, dz);
      const offset = wrapAngle(Math.atan2(dx, dz) - view.heading);
      const attention = uprightOrStill * (1 - smooth((Math.abs(offset) - 1.87) / .95)) * smooth(distance / .38);
      aim = clamp(offset - torso.rotation.y, -.91, .91) * attention;
      nod = clamp(Math.atan2(p.pos.y + (upright ? 1.65 : .17) - target.y - high, distance), -.37, .46) * attention;
    }
    const glance = 1 - Math.exp(-12 * dt);
    this.yaw = lerp(this.yaw, aim, glance);
    this.pitch = lerp(this.pitch, nod, glance);
    const check = act === 'skull' && !target ? idle * (beat(t, .15, .4, .6, .84) + beat(t, .82, .94, 1.56, 2.07)) : 0;
    if (skull) {
      view.skull.rotation.y += (this.yaw * gain + sign * .86 * check) * (upright ? 1 : .59);
      view.skull.rotation.x += this.pitch * gain - .14 * check;
      view.skull.rotation.z += .11 * turn - sign * .18 * check;
      torso.rotation.y += sign * check * .36;
    } else {
      // No eyes yet. His whole chest has to do the looking.
      torso.rotation.y += .23 * idle * Math.sin(t * Math.PI * 2 / REST);
    }
  }
}
