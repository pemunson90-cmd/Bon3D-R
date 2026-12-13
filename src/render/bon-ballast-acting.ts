import * as THREE from 'three/webgpu';
import type { CoastBallastPose } from '../sim/coast-ballast-course';
import type { DiveState } from '../sim/dive';
import type { BonState } from './bon-state';
import { clamp, lerp, smooth } from '../sim/math';
import type { Player } from '../sim/player';
import type { PlayerView } from './characters';
import { box } from './geo';
import { gripJointBend } from './bon-grip-pose';

const PUSH_SECONDS = .26;
const BOTTOM_SECONDS = .23;
const RELEASE_SECONDS = .34;
const DRY_SECONDS = .20;

interface DivePose {
  support: number;
  travel: number;
  loaded: number;
  rise: number;
  sink: number;
  push: number;
  bottom: number;
  release: number;
  float: number;
  stroke: number;
  phase: number;
}

const up = new THREE.Vector3(0, 1, 0);

export class BonBallastActing {
  private previous: DiveState | null = null;
  private wasGrounded = false;
  private phase = 0;
  private push = 0;
  private bottom = 0;
  private release = 0;
  private exit = 0;
  private lastPose: DivePose | null = null;
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly harness = new THREE.Group();
  private readonly straps: THREE.Mesh[] = [];
  private readonly anchor = new THREE.Vector3();
  private readonly worldAnchor = new THREE.Vector3();
  private readonly origin = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private readonly slack = new THREE.Vector3();
  private readonly worldPosition = new THREE.Vector3();

  constructor(torso: THREE.Group, material: THREE.Material) {
    const webbing = box(.082, 1, .043, 0xb99a72, 0x665048);
    for (let i = 0; i < 2; i++) {
      const strap = new THREE.Mesh(webbing, material);
      this.straps.push(strap);
      this.harness.add(strap);
    }
    this.harness.visible = false;
    torso.add(this.harness);
  }

  update(game: BonState, view: PlayerView, dt: number, continuous: boolean) {
    const p = game.player, dive = p.diveState;
    const upright = p.form === 'upright';
    const reduced = this.reducedMotion?.matches ?? false;
    const alive = p.health > 0 && game.deadT <= 0;
    const play = continuous && game.mode === 'play' && alive && !p.frozen && p.knockT <= 0;
    const occupied = p.thrustT > 0 || p.heelDescentT > 0 || p.heelImpactT > 0 || p.gliding || !!game.grips.hold;
    if (!play || occupied) {
      this.clearMotion();
    } else if (dive) {
      const prior = this.previous;
      const sameDive = !!prior && prior.volumeId === dive.volumeId && prior.mode === dive.mode;
      if (!sameDive) this.clearMotion();
      this.exit = 0;
      this.push = Math.max(0, this.push - dt);
      this.bottom = Math.max(0, this.bottom - dt);
      this.release = Math.max(0, this.release - dt);

      const support = Number(p.grounded);
      const rise = support ? 0 : smooth(p.vel.y / (dive.mode === 'hold-to-rise' ? 2.6 : 1.65));
      const sink = support ? 0 : smooth(-p.vel.y / 1.5);
      const travel = smooth(p.speedH() / 3.6);
      if (sameDive && this.wasGrounded && !p.grounded && p.vel.y > .12) this.push = PUSH_SECONDS;
      if (sameDive && !this.wasGrounded && p.grounded) this.bottom = BOTTOM_SECONDS;
      if (sameDive && prior.ballastAttached && !dive.ballastAttached) this.release = RELEASE_SECONDS;

      // Only the sustained loaded rise uses repeated lift strokes. A loose
      // ballast ascent is a release and float even after the input is released.
      const float = Number(!dive.ballastAttached);
      const stroke = dive.mode === 'hold-to-rise' ? rise : 0;
      if (!reduced) this.phase += dt * (travel * (support ? 7 : 3.3) + stroke * 6.2);
      this.lastPose = {
        support, travel, loaded: Number(dive.ballastAttached), rise, sink, float, stroke, phase: this.phase,
        push: smooth(this.push / PUSH_SECONDS), bottom: smooth(this.bottom / BOTTOM_SECONDS),
        release: smooth(this.release / RELEASE_SECONDS),
      };
      this.pose(view, p, this.lastPose, 1, reduced);
    } else {
      if (this.previous && this.lastPose) this.exit = DRY_SECONDS;
      this.exit = Math.max(0, this.exit - dt);
      if (this.exit > 0 && this.lastPose) {
        this.pose(view, p, this.lastPose, smooth(this.exit / DRY_SECONDS), reduced);
      } else this.clearMotion();
    }

    this.previous = alive && continuous ? dive : null;
    this.wasGrounded = p.grounded;
    this.harness.visible = !!dive?.ballastAttached && alive;
    if (this.harness.visible) this.placeHarness(view, upright);
  }

  private clearMotion() {
    this.exit = this.push = this.bottom = this.release = this.phase = 0;
    this.lastPose = null;
  }

  private pose(view: PlayerView, p: Player, pose: DivePose, weight: number, reduced: boolean) {
    const upright = p.form === 'upright';
    const q = pose;
    const motion = reduced ? .48 : 1;
    const sit = q.support * (q.loaded * .10 + q.bottom * .09);
    const headUp = q.rise * (.18 + q.float * .11) + q.push * .15;
    const kick = reduced ? 0 : Math.sin(q.phase);
    const sway = kick * (q.stroke + q.travel * .42) * motion;
    const fold = q.loaded * (.09 + q.sink * .20) + q.bottom * .16;
    const torsoPitch = q.support * .12 * q.travel - headUp + q.sink * .26 + sway * .09;

    view.torso.rotation.set(
      lerp(view.torso.rotation.x, torsoPitch * motion, weight),
      lerp(view.torso.rotation.y, 0, weight),
      lerp(view.torso.rotation.z, sway * .13, weight),
    );
    view.torso.scale.set(
      lerp(view.torso.scale.x, 1 + .10 * fold, weight),
      lerp(view.torso.scale.y, 1 - .27 * fold * motion, weight),
      lerp(view.torso.scale.z, 1, weight),
    );
    view.torso.position.y = lerp(view.torso.position.y, (upright ? 1.03 : .11) - sit * motion + q.push * .09 * motion, weight);
    view.torso.position.z = lerp(view.torso.position.z, q.travel * (upright ? .11 : .045) - q.sink * .055, weight);
    view.pelvis.rotation.set(lerp(view.pelvis.rotation.x, (-headUp * .75 + fold * .39) * motion, weight), 0, 0);
    view.pelvis.position.y = lerp(view.pelvis.position.y, upright ? .50 - sit * motion : -.29 + q.float * .07, weight);
    view.pelvis.position.z = lerp(view.pelvis.position.z, -q.rise * .12, weight);
    view.swordPivot.rotation.y = lerp(view.swordPivot.rotation.y, upright ? 0 : .58, weight);

    if (upright) {
      const yaw = view.root.rotation.y;
      const cx = Math.cos(yaw), sx = Math.sin(yaw);
      const floorX = p.gnx * cx - p.gnz * sx, floorZ = p.gnx * sx + p.gnz * cx;
      for (const [i, leg] of view.legs.entries()) {
        const step = reduced ? 0 : Math.sin(q.phase + i * Math.PI) * q.travel * motion;
        leg.hip.position.y = view.pelvis.position.y;
        leg.hip.position.z = lerp(leg.hip.position.z, view.pelvis.position.z, weight);
        const lift = reduced ? 0 : .11 * Math.max(0, -step);
        const footZ = step * .24;
        const grade = clamp(-(floorX * leg.hip.position.x + floorZ * footZ) / Math.max(.60, p.gny), -.13, .13);
        const plant = gripJointBend(-p.r + .018 + lift + grade - leg.hip.position.y, footZ - leg.hip.position.z, .46, .455);
        const suspendedHip = -.15 + q.float * .48 - q.sink * .30 + step * .23 - q.push * .44;
        const suspendedKnee = .31 + q.loaded * .30 + q.stroke * (.35 + sway * .20) - q.float * .21 - q.push * .29;
        leg.hip.rotation.x = lerp(leg.hip.rotation.x, lerp(suspendedHip, plant.shoulder, q.support), weight);
        leg.knee.rotation.x = lerp(leg.knee.rotation.x, lerp(suspendedKnee, plant.elbow, q.support), weight);
      }
    }

    for (const arm of view.arms) {
      const side = arm.side;
      const paddle = (1 + kick * side) * .5;
      const pull = q.stroke * (reduced ? .64 : .22 + .78 * paddle);
      const sweep = q.travel * (reduced ? .42 : .21 + .40 * (1 - paddle));
      // Torso keeps the folded silhouette and strokes from the elbows.
      const shoulder = upright ? -.27 - pull * 1.22 - sweep * .68 - q.release * .68 + q.sink * .18
        : -1.62 - pull * .92 - sweep * .45 - q.release * .68 + q.sink * .23;
      const flare = .21 + pull * .52 + sweep * .25 + q.float * .32 + q.release * .63 - q.sink * .12;
      arm.shoulder.rotation.set(lerp(arm.shoulder.rotation.x, shoulder, weight),
        lerp(arm.shoulder.rotation.y, side * (pull * .25 - q.release * .16), weight),
        lerp(arm.shoulder.rotation.z, side * flare * motion, weight));
      const elbow = upright ? -.34 - q.loaded * .24 - pull * .53 + q.release * .23
        : -1.30 - q.loaded * .38 + pull * .82 + q.release * .53 + q.float * .24;
      arm.elbow.rotation.x = lerp(arm.elbow.rotation.x, elbow, weight);
      arm.hand.rotation.x = lerp(arm.hand.rotation.x, -.19 * pull + q.release * .26, weight);
    }
  }

  private placeHarness(view: PlayerView, upright: boolean) {
    this.anchor.set(0, upright ? -.62 : .06, upright ? -.37 : -.45);
    this.worldAnchor.copy(this.anchor);
    view.torso.localToWorld(this.worldAnchor);
    const yaw = view.root.rotation.y;
    const cx = Math.cos(yaw), sx = Math.sin(yaw);
    for (const [i, strap] of this.straps.entries()) {
      const side = i ? 1 : -1;
      this.origin.set(side * .21, upright ? .18 : .23, -.235);
      this.end.set(this.worldAnchor.x + side * .23 * cx + .052 * sx, this.worldAnchor.y + .104,
        this.worldAnchor.z - side * .23 * sx + .052 * cx);
      view.torso.worldToLocal(this.end);
      strap.position.copy(this.origin).lerp(this.end, .5);
      this.slack.subVectors(this.end, this.origin);
      strap.scale.y = this.slack.length();
      strap.quaternion.setFromUnitVectors(up, this.slack.normalize());
    }
  }

  /** Keep the existing CoastKitchenView consumer and compensate its offsets. */
  bundlePose(game: BonState, view: PlayerView): CoastBallastPose | null {
    if (!game.player.diveState?.ballastAttached || !this.harness.visible || !view.root.visible
        || game.deadT > 0 || game.player.health <= 0) return null;
    this.worldPosition.copy(this.anchor);
    view.torso.localToWorld(this.worldPosition);
    const form = game.player.form, upright = form === 'upright';
    const yaw = view.root.rotation.y, back = upright ? .32 : .43;
    this.worldPosition.x += Math.sin(yaw) * back;
    this.worldPosition.y -= upright ? .31 : .12;
    this.worldPosition.z += Math.cos(yaw) * back;
    return { position: this.worldPosition, yaw, form };
  }
}
