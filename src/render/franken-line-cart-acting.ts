import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { CART_BODY_BOXES, cartRiderLocal } from '../sim/cart';
import { clamp, lerp, smooth, wrapAngle } from '../sim/math';
import type { PlayerView } from './characters';
import { gripJointBend } from './bon-grip-pose';
import { at, box, cyl, merge, torus } from './geo';

const PIVOT_Y = CART_BODY_BOXES[0].y;
const FLOOR_Y = PIVOT_Y + CART_BODY_BOXES[0].h / 2;
const HANDLE_X = .71, HANDLE_Y = 1.60, HANDLE_Z = .34;
const iron = 0x4a5663, copper = 0xb57b4d, steel = 0x97a0a7;
const up = new THREE.Vector3(0, 1, 0);
const damp = (from: number, to: number, rate: number, dt: number) => lerp(from, to, 1 - Math.exp(-rate * dt));

interface SpringLink {
  mesh: THREE.Mesh;
  axle: THREE.Vector3;
  tub: THREE.Vector3;
}

export interface FrankenCartArt {
  cart: THREE.Group;
  wheels: THREE.Mesh;
  body: THREE.Group;
  springs: SpringLink[];
}

export function fitFrankenCart(cart: THREE.Group, wheels: THREE.Mesh, tub: THREE.Group, material: THREE.Material): FrankenCartArt {
  const body = new THREE.Group();
  body.position.y = PIVOT_Y;
  tub.position.y = -PIVOT_Y;
  const sprung = [], axleIron = [], springs: SpringLink[] = [];
  const springBody = merge([
    cyl(.056, .056, 1, 7, steel),
    at(cyl(.093, .093, .48, 8, iron), 0, -.17, 0),
    ...[-.25, -.12, .01, .14, .27].map(y => at(torus(.079, .019, copper), 0, y, 0, Math.PI / 2)),
  ]);

  for (const side of [-1, 1]) {
    const x = side * HANDLE_X;
    sprung.push(
      ...[-.29, .29].map(dz => at(box(.10, .41, .095, iron), x, 1.39, HANDLE_Z + dz)),
      at(cyl(.045, .045, .68, 8, copper), x, HANDLE_Y, HANDLE_Z, Math.PI / 2),
    );
    for (const z of [-.70, .70]) {
      const axle = new THREE.Vector3(side * .54, .30, z);
      const tubMount = new THREE.Vector3(x, .62 - PIVOT_Y, z + .09);
      axleIron.push(
        at(box(.18, .16, .18, iron), axle.x, axle.y, axle.z),
        at(cyl(.087, .087, .17, 8, steel), axle.x, axle.y, axle.z, 0, 0, Math.PI / 2),
      );
      sprung.push(at(box(.134, .22, .27, iron), x, tubMount.y + PIVOT_Y, tubMount.z));
      springs.push({ mesh: new THREE.Mesh(springBody, material), axle, tub: tubMount });
    }
  }
  tub.add(new THREE.Mesh(merge(sprung), material));
  body.add(tub);
  cart.add(wheels, new THREE.Mesh(merge(axleIron), material), body, ...springs.map(link => link.mesh));
  const art = { cart, wheels, body, springs };
  const neutral = new THREE.Vector3();
  for (const link of springs) placeSpring(link, body, neutral);
  return art;
}

function placeSpring(link: SpringLink, body: THREE.Group, end: THREE.Vector3) {
  end.copy(link.tub).applyQuaternion(body.quaternion).add(body.position);
  link.mesh.position.copy(link.axle).lerp(end, .5);
  end.sub(link.axle);
  link.mesh.scale.y = end.length();
  link.mesh.quaternion.setFromUnitVectors(up, end.normalize());
}

const BOARD_TIME = .31;
const LAND_TIME = .26;
const SWITCH_TIME = .20;
const IMPACT_TIME = .24;

export class FrankenLineCartActing {
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private riding = false;
  private lastTime = 0;
  private lastYaw = 0;
  private lastSpeed = 0;
  private lastHop = 0;
  private lastHealth = 0;
  private lastSeg = '';
  private lastFork = false;
  private pendingContact = false;
  private board = 0;
  private land = 0;
  private crossing = 0;
  private impact = 0;
  private turn = 0;
  private push = 0;
  private brace = 0;
  private passengerTurn = 0;
  private passengerPitch = 0;
  private readonly point = new THREE.Vector3();
  private readonly shoulder = new THREE.Quaternion();
  private readonly shoulderEuler = new THREE.Euler();

  constructor(private readonly art: FrankenCartArt) {}

  update(game: Game, title: boolean, alpha: number) {
    const c = game.cart;
    const displayHop = lerp(c.prevHop, c.hopY, alpha);
    if (title || !c.riding) {
      this.riding = false;
      this.pendingContact = false;
      this.board = this.land = this.crossing = this.impact = 0;
      this.turn = this.push = this.brace = this.passengerTurn = this.passengerPitch = 0;
      this.setBody(0, 0, 0);
      return;
    }

    const newRide = !this.riding || game.time < this.lastTime;
    const elapsed = newRide ? 0 : Math.max(0, game.time - this.lastTime);
    if (newRide) {
      this.board = BOARD_TIME;
      this.pendingContact = false;
      this.land = this.crossing = this.impact = this.turn = this.push = 0;
    } else {
      this.board = Math.max(0, this.board - elapsed);
      this.land = Math.max(0, this.land - elapsed);
      this.crossing = Math.max(0, this.crossing - elapsed);
      this.impact = Math.max(0, this.impact - elapsed);
      if (elapsed > 0) {
        if (c.hopY > .035) this.pendingContact = false;
        if ((this.lastHop > 0 || c.prevHop > 0) && c.hopY === 0) this.pendingContact = true;
        if (this.lastSeg !== c.seg && this.lastFork) this.crossing = SWITCH_TIME;
        if (game.player.health < this.lastHealth) this.impact = IMPACT_TIME;
        const moving = smooth(c.speed / 7);
        const turn = clamp(wrapAngle(c.yaw - this.lastYaw) / (3.6 * elapsed), -1, 1) * moving;
        const push = clamp((c.speed - this.lastSpeed) / (4.4 * elapsed), -1, 1);
        this.turn = damp(this.turn, turn, 12, elapsed);
        this.push = damp(this.push, push, 10, elapsed);
      }
    }
    // Use the same interpolated height as the displayed axle frame. Contact
    // is accepted by the motor first, then the tub settles at the rail.
    if (this.pendingContact && displayHop <= .035) {
      this.pendingContact = false;
      this.land = LAND_TIME;
    }
    this.riding = true;
    this.lastTime = game.time;
    this.lastYaw = c.yaw;
    this.lastSpeed = c.speed;
    this.lastHop = c.hopY;
    this.lastSeg = c.seg;
    this.lastFork = !!c.fork;
    this.lastHealth = game.player.health;

    const reduced = this.reducedMotion?.matches ?? false;
    const motion = reduced ? .42 : 1;
    const aboard = smooth(this.board / BOARD_TIME);
    const touchdown = smooth(this.land / LAND_TIME);
    const across = smooth(this.crossing / SWITCH_TIME);
    const knock = smooth(this.impact / IMPACT_TIME);
    const extension = smooth(displayHop / .75);
    const nearFork = c.fork ? smooth(1 - c.fork.dist / 8) * smooth(c.speed / 4) : 0;
    const slowing = Math.max(0, -this.push);

    const compression = Math.max(.095 * touchdown, .076 * aboard, .035 * across);
    this.setBody(motion * (.042 * extension - compression),
      motion * clamp(.046 * this.push + .043 * touchdown + .05 * knock, -.08, .08), motion * .10 * this.turn);
    this.brace = clamp(Math.max(aboard, touchdown, knock, .55 * extension, .68 * nearFork, .56 * across,
      .60 * Math.abs(this.turn), .44 * slowing), 0, 1) * (reduced ? .72 : 1);
    this.passengerPitch = .11 * slowing + .15 * touchdown + .12 * knock;
    this.passengerTurn = this.turn * motion;
  }

  private setBody(drop: number, pitch: number, roll: number) {
    const { body, springs } = this.art;
    body.position.y = PIVOT_Y + drop;
    body.rotation.set(pitch, 0, roll, 'YXZ');
    for (const link of springs) placeSpring(link, body, this.point);
  }

  posePassenger(view: PlayerView, upright: boolean) {
    if (!this.riding) return;
    const { body } = this.art;
    const seat = cartRiderLocal(upright);
    this.point.set(seat.x, seat.y - PIVOT_Y, seat.z);
    body.localToWorld(this.point);
    view.root.position.copy(this.point);
    body.getWorldQuaternion(view.root.quaternion);

    const brace = this.brace;
    if (!upright) {
      // In torso form the lower bundle stays in its saddle. The cage folds
      // slightly around it instead of reaching for a standing handrail.
      view.torso.rotation.x += brace * (.15 + this.passengerPitch * .35);
      view.torso.rotation.z -= brace * this.passengerTurn * .10;
      view.torso.scale.y *= 1 - .08 * brace;
      return;
    }
    if (brace < .01) return;

    const sink = brace * .20;
    view.torso.position.y -= sink;
    view.torso.rotation.x += brace * (.17 + this.passengerPitch);
    view.torso.rotation.z -= brace * .10 * this.passengerTurn;
    view.pelvis.position.y -= sink;
    for (const leg of view.legs) {
      leg.hip.position.y = view.pelvis.position.y;
      const knee = gripJointBend(FLOOR_Y + .019 - seat.y - leg.hip.position.y, .035, .46, .455);
      const plant = smooth(brace / .37);
      leg.hip.rotation.x = lerp(leg.hip.rotation.x, knee.shoulder, plant);
      leg.knee.rotation.x = lerp(leg.knee.rotation.x, knee.elbow, plant);
    }

    for (const arm of view.arms) {
      this.point.set(arm.side * HANDLE_X, HANDLE_Y - PIVOT_Y, HANDLE_Z);
      body.localToWorld(this.point);
      view.torso.worldToLocal(this.point).sub(arm.shoulder.position);
      const { x, y, z } = this.point;
      const bend = gripJointBend(y, Math.hypot(x, z), .4, .49);
      this.shoulderEuler.set(bend.shoulder, Math.atan2(x, z), 0, 'YXZ');
      arm.shoulder.quaternion.slerp(this.shoulder.setFromEuler(this.shoulderEuler), brace);
      arm.elbow.rotation.x = lerp(arm.elbow.rotation.x, bend.elbow, brace);
    }
  }
}
