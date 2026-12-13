import * as THREE from 'three/webgpu';
import type { BonState } from './bon-state';
import { clamp, smooth, lerp } from '../sim/math';
import { STRIDE_RADIANS } from '../sim/locomotion';
import { gripJointBend } from './bon-grip-pose';
import type { PlayerView } from './characters';

// Motion in root space. The motor owns distance and impulses. No render-time
// velocity estimates, extra collision probes or simulated positions are needed.
export class BonGait {
  private readonly reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly slope = new THREE.Quaternion();
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly support = new THREE.Vector3();
  private readonly legRotation = new THREE.Quaternion();
  private readonly roll = new THREE.Quaternion();
  private readonly forward = new THREE.Vector3(0, 0, 1);
  private bank = 0;
  private drive = 0;
  private spring = 0;
  private lateral = 0;
  private along = 0;
  private headYaw = 0;

  pose(view: PlayerView, g: BonState, dt: number, time: number, suspended: boolean, idleHop: number) {
    const p = g.player;
    const reduced = this.reduce?.matches;
    const extra = reduced ? .24 : 1;
    const speed = p.speedH();
    const upright = p.form === 'upright';
    const active = !suspended && view.assembleT <= 0 && g.mode === 'play';
    if (!active) {
      this.bank = this.drive = this.spring = this.lateral = this.along = this.headYaw = 0;
      return;
    }
    const sn = Math.sin(view.heading), cs = Math.cos(view.heading);
    const pursuit = 1 - Math.exp(-dt * 19);
    const direction = smooth(speed / 1.45) / Math.max(.01, speed);
    this.lateral = lerp(this.lateral, (cs * p.vel.x - sn * p.vel.z) * direction, pursuit);
    this.along = lerp(this.along, (sn * p.vel.x + cs * p.vel.z) * direction, pursuit);
    this.bank = lerp(this.bank, p.motion.bank, pursuit);
    this.drive = lerp(this.drive, p.motion.drive, pursuit);
    this.spring = Math.max(p.motion.landing, this.spring * Math.exp(-dt * 15));
    const weight = this.spring * extra;
    const bank = this.bank * extra;
    const drive = this.drive * extra;

    if (!upright) {
      // Tip the entire wheel toward the turn. Applying this outside the
      // tumble keeps left and right consistent even when Bon is inverted.
      const lean = -bank * .26 * view.rb;
      this.roll.setFromAxisAngle(this.forward, lean);
      view.torso.quaternion.premultiply(this.roll);
      view.pelvis.quaternion.premultiply(this.roll);
      view.pelvis.position.applyQuaternion(this.roll);
      const effort = p.charging ? p.charge : 0;
      const shimmy = extra * effort * effort * Math.sin(time * 36);
      view.torso.position.x += shimmy * .018;
      view.torso.rotateY(shimmy * .068);
      view.torso.position.z += drive * .036;
      view.torso.scale.x += .075 * weight;
      view.torso.scale.y -= .045 * weight;
      view.bundle.rotation.z = -.09 * shimmy;
      return;
    }

    const stride = smooth(speed / 5);
    const pace = Math.min(1, speed / 1.45);
    const wave = Math.cos(view.walk);
    const onGround = p.grounded;
    const climbing = smooth(p.vel.y / 7);
    const falling = smooth(-p.vel.y / 6);
    const plant = onGround ? pace : 0;
    const sway = Math.sin(view.walk) * plant * (.053 - .034 * stride) * extra;
    const press = .096 * weight + .058 * Math.max(0, -drive);
    const across = p.gnx * cs - p.gnz * sn;
    const along = p.gnx * sn + p.gnz * cs;
    const grade = Math.max(.67, p.gny);
    const slopeLoss = onGround ? Math.min(.11, .23 * (Math.abs(across) + Math.abs(along))) : 0;
    const rise = onGround ? (.029 - .034 * Math.cos(2 * view.walk - .72)) * pace * extra : 0;
    const height = .5 + rise - press - .062 * plant - slopeLoss;
    view.pelvis.position.set(sway, height, -.032 * drive);
    view.pelvis.rotation.set(-press, wave * .126 * plant * extra, -.54 * sway);
    view.torso.position.x += sway * .66 + bank * .065;
    view.torso.position.y = height + .53 + .38 * rise - .31 * press + idleHop;
    view.torso.rotation.x += .182 * drive + .106 * weight - (onGround ? 0 : .16 * climbing - .13 * falling);
    view.torso.rotation.y += -.205 * wave * plant * extra + bank * .23;
    view.torso.rotation.z += -.19 * bank - .076 * this.lateral * extra;
    view.torso.scale.x += .048 * weight;

    // Out-of-phase arms carry through the shoulder change. The returning
    // arm leads the elbow, and the hand trails it on take-off and landing.
    for (const arm of view.arms) {
      const stroke = arm.side * Math.cos(view.walk - .34) * plant;
      arm.shoulder.rotation.x = onGround
        ? stroke * (.33 + .41 * stride) + drive * .19
        : -.24 * climbing + .36 * falling + arm.side * .47;
      arm.shoulder.rotation.z += arm.side * (.12 * stride + (onGround ? .19 * weight : .54 + .27 * falling));
      arm.elbow.rotation.x -= .48 * stride + .21 * Math.max(0, -stroke) + .23 * climbing;
      arm.hand.rotation.x += .22 * stroke - .33 * weight;
    }

    if (onGround) this.slope.setFromUnitVectors(this.up, this.support.set(across, grade, along).normalize());
    for (let i = 0; i < 2; i++) {
      const { hip, knee, ankle } = view.legs[i];
      const side = i === 0 ? 1 : -1;
      hip.position.y = height;
      hip.position.x += sway;
      hip.position.z = view.pelvis.position.z - side * view.pelvis.rotation.y * .17;
      if (!onGround) {
        const lead = side * (wave < 0 ? -1 : 1);
        hip.rotation.x = -.36 - .56 * climbing - lead * (.44 - .26 * falling) + .21 * falling;
        hip.rotation.z = side * (.106 + .065 * falling);
        knee.rotation.x = .72 + climbing * .62 - .46 * falling - lead * .28;
        ankle.rotation.x = .42 - .2 * falling;
        continue;
      }
      // At phase zero a heel strikes. During support the foot travels back
      // relative to the pelvis. During recovery the ankle arcs clear of it.
      const phase = (view.walk / Math.PI + i) % 2;
      const stance = .76 - .08 * stride;
      const swing = clamp((phase - stance) / (2 - stance), 0, 1);
      const arc = Math.sin(Math.PI * swing);
      const offset = phase < stance ? 1 - 2 * phase / stance : 2 * smooth(swing) - 1;
      const reach = offset * (.5 * Math.PI * stance / STRIDE_RADIANS);
      const x = side * (.17 + .036 * weight) + reach * this.lateral * .71;
      const z = reach * this.along + .042 * Math.max(0, -drive);
      const slopeY = clamp(-(across * x + along * z) / grade - p.r * (1 / grade - 1), -.19, .19);
      const idleTap = !i ? smooth((view.idleT - 3) / .6) * Math.max(0, Math.sin(view.idleT * 9)) * extra : 0;
      const lift = arc * (.1 + .12 * stride) * pace + idleTap * .018;
      const dy = height + p.r - .05 - slopeY - lift;
      const dx = x - hip.position.x;
      const bend = gripJointBend(-Math.hypot(dy, dx), z - hip.position.z, .46, .43);
      hip.rotation.set(bend.shoulder, 0, Math.atan2(dx, dy), 'ZXY');
      knee.rotation.x = bend.elbow;
      this.legRotation.multiplyQuaternions(hip.quaternion, knee.quaternion).invert();
      ankle.quaternion.multiplyQuaternions(this.legRotation, this.slope);
      ankle.rotateX(.42 * arc * (1 - swing) * pace - .28 * idleTap);
    }
    this.headYaw = lerp(this.headYaw, .4 * bank - view.torso.rotation.y * .45, pursuit);
  }

  finish(view: PlayerView, g: BonState, time: number) {
    if (!view.skull.visible || g.mode !== 'play' || g.player.form !== 'upright') return;
    // The claim card, dialogue, and detached poses retain their own acting.
    const subtle = this.reduce?.matches ? .2 : 1;
    view.skull.rotation.y += this.headYaw;
    view.skull.rotation.x += (.07 * this.spring - .08 * this.drive + .039 * Math.sin(time * 2.28)) * subtle;
    view.skull.rotation.z += (.12 * this.bank - .06 * Math.sin(view.walk) * smooth(g.player.speedH() / 5)) * subtle;
  }
}
