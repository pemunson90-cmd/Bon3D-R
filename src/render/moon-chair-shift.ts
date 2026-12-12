import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { MOON_BALANCE_TABLE } from '../sim/moon-casino-table';
import { moonChairShiftGuests } from '../sim/moon-chair-shift';
import { angleApproach, v3 } from '../sim/math';
import type { Mats } from './characters';
import { BAG_PROFILES, makeMoonBag, makeMoonBaggageRest, makeMoonPassenger, moonArmPose } from './moon-chair-shift-baggage';

type Place = ReturnType<typeof moonChairShiftGuests>[number];
interface GuestView {
  place: Place;
  actor: ReturnType<typeof makeMoonPassenger>;
  bag: THREE.Mesh;
}

const carry = new THREE.Vector3(), floor = new THREE.Vector3(), handle = new THREE.Vector3();
const smooth = THREE.MathUtils.smoothstep;
const blend = THREE.MathUtils.lerp;

function poseGuest({ place, actor, bag }: GuestView, game: Game, dt: number, reduced: boolean, snapYaw: boolean) {
  const { feet, guest, bench, phase, amount, spoken } = place;
  const profile = BAG_PROFILES[guest.destination];
  const travelling = phase === 'lift' || phase === 'walk' || phase === 'set-down';
  const waiting = phase === 'waiting';
  const dialogue = game.mode === 'dialogue' ? game.dialogue : null;
  const line = dialogue?.lines[dialogue.i];
  const talks = line?.who === guest.name && spoken !== null;
  const reading = talks && !!dialogue && dialogue.shown < (line?.text.length ?? 0);
  const progress = talks && dialogue ? dialogue.shown / Math.max(1, line?.text.length ?? 0) : 0;
  const p = game.player.pos;
  const near = Math.abs(p.y - game.player.r - feet.y) < 1.2 && Math.hypot(p.x - feet.x, p.z - feet.z) < 4;
  const hall = guest.destination === 'hall';
  const stride = !reduced && place.moving ? Math.sin(place.distance * 8.5) : 0;
  const lean = phase === 'lift' ? .36 * (1 - smooth(amount, .38, .96)) * smooth(amount, 0, .31)
    : phase === 'set-down' ? .14 * Math.sin(Math.PI * amount) : waiting && hall ? .13 : 0;
  actor.root.position.set(feet.x, feet.y, feet.z);

  const watch = Math.atan2(MOON_BALANCE_TABLE.x - feet.x, MOON_BALANCE_TABLE.z - feet.z);
  const readyYaw = waiting && hall ? watch : waiting ? bench.yaw : Math.PI;
  const pickupYaw = Math.atan2(profile.side * .58, .22);
  const liftYaw = angleApproach(pickupYaw, place.yaw, smooth(amount, .43, 1) * Math.PI);
  const yaw = phase === 'lift' ? liftYaw : travelling ? place.yaw
    : talks || near ? Math.atan2(p.x - feet.x, p.z - feet.z) : readyYaw;
  actor.root.rotation.y = snapYaw || reduced ? yaw : angleApproach(actor.root.rotation.y, yaw, 8 * dt);
  const heading = actor.root.rotation.y;
  const sn = Math.sin(heading), cs = Math.cos(heading);
  actor.cloak.scale.y = 1 - lean / 1.33;
  actor.cloak.rotation.set(.045 * stride, 0, .036 * stride);
  actor.head.position.y = 1.50 - lean + Math.abs(stride) * .025;
  actor.head.rotation.set(talks ? (spoken === 'retry' ? -.11 : spoken === 'request' ? .12 : .045)
    : waiting && hall ? -.075 : travelling ? .105 : .025, 0, .035 * stride);
  actor.jaw.position.y = -.099 - (reading && !reduced && dialogue
    ? .015 + .018 * (1 + Math.sin(dialogue.shown * .66)) : 0);
  for (const [i, boot] of actor.boots.entries()) {
    const direction = i === 0 ? 1 : -1;
    boot.position.set(direction * .16, Math.max(0, direction * stride) * .11, direction * stride * .21);
    boot.rotation.x = direction * stride * -.19;
  }

  const side = profile.side * .49;
  const tilt = reduced ? 0 : stride * .07;
  carry.set(feet.x + side * cs + profile.carryZ * sn,
    feet.y + profile.carryY - profile.height + Math.abs(stride) * .044,
    feet.z - side * sn + profile.carryZ * cs);
  floor.set(feet.x + profile.side * .58, feet.y, feet.z + .22);
  const shelfYaw = profile.side * Math.PI / 2;
  let gripping = false;
  if (phase === 'origin') {
    bag.position.copy(floor);
    bag.rotation.set(0, -.20, 0);
  } else if (phase === 'lift') {
    const lift = smooth(amount, .42, 1);
    bag.position.copy(floor).lerp(carry, lift);
    bag.rotation.set(0, angleApproach(-.20, heading, lift * Math.PI), 0);
    gripping = amount >= .42;
  } else if (phase === 'walk') {
    bag.position.copy(carry);
    bag.rotation.set(tilt, heading, tilt * profile.side);
    gripping = true;
  } else if (phase === 'set-down') {
    const set = smooth(amount, .05, .84);
    bag.position.set(blend(carry.x, bench.bag.x, set), blend(carry.y, bench.bag.y, set), blend(carry.z, bench.bag.z, set));
    bag.rotation.set(0, angleApproach(heading, shelfYaw, set * Math.PI), 0);
    gripping = amount <= .84;
  } else {
    bag.position.set(bench.bag.x, bench.bag.y, bench.bag.z);
    bag.rotation.set(0, shelfYaw, 0);
  }

  const grip = profile.side > 0 ? actor.right : actor.left;
  const free = profile.side > 0 ? actor.left : actor.right;
  grip.start.y = free.start.y = 1.145 - lean;
  handle.set(0, profile.height, 0);
  bag.localToWorld(handle);
  actor.root.worldToLocal(handle);
  if (gripping) {
    moonArmPose(grip, handle, profile.side * .17);
    const broadCase = hall && phase === 'walk';
    moonArmPose(free, broadCase ? v3(-.05, .76, .34) : v3(free.side * .32, .78, .13 - stride * .17), free.side * .10);
  } else if (phase === 'lift' || phase === 'set-down') {
    const contact = phase === 'lift' ? smooth(amount, 0, .42) : 1 - smooth(amount, .84, 1);
    moonArmPose(grip, v3(blend(profile.side * .31, handle.x, contact), blend(.79 - lean, handle.y, contact),
      blend(.17, handle.z, contact)), .18 * profile.side);
    moonArmPose(free, v3(free.side * .27, .91 - lean, .25), free.side * .23);
  } else if (talks) {
    const accent = reduced ? 1 : smooth(progress, .05, .49);
    const caution = spoken === 'retry';
    const point = spoken === 'departure' && !hall;
    const height = point ? 1.09 : caution ? 1.19 : guest.destination === 'ring' ? .98 : 1.04;
    moonArmPose(grip, v3(profile.side * blend(.31, point ? .48 : .28, accent),
      blend(.79 - lean, height - lean, accent), blend(.16, point ? .31 : .37, accent)), profile.side * .38);
    moonArmPose(free, v3(free.side * (hall ? .16 : .25), (caution ? 1.0 : .89) - lean, .27), free.side * .22);
  } else if (waiting) {
    if (hall) {
      moonArmPose(grip, v3(-.11, .78 - lean, .36), -.36);
      moonArmPose(free, v3(.10, .77 - lean, .32), .36);
    } else if (guest.destination === 'square') {
      moonArmPose(grip, v3(.22, 1.0, .31), .34);
      moonArmPose(free, v3(.061, 1.02, .33), -.34);
    } else {
      moonArmPose(grip, v3(-.27, .83, .29), -.36);
      moonArmPose(free, v3(.19, 1.035, .29), .27);
    }
  } else {
    moonArmPose(grip, v3(profile.side * .34, .77, .16), profile.side * .11);
    moonArmPose(free, v3(free.side * .27, .83, .20), free.side * .08);
  }
}

export class MoonChairShiftView {
  readonly group = new THREE.Group();
  private readonly guests: GuestView[] = [];
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private time: number | undefined;

  constructor(game: Game, mats: Mats) {
    for (const place of moonChairShiftGuests(game.level)) {
      const { destination, tint } = place.guest;
      const actor = makeMoonPassenger(destination, tint, mats.vc);
      const bag = makeMoonBag(destination, tint, mats.vc);
      this.group.add(makeMoonBaggageRest(place.bench.rest, mats.vc), actor.root, bag);
      this.guests.push({ place, actor, bag });
    }
    this.update(game, 0, false);
  }

  update(game: Game, dt: number, title: boolean) {
    this.group.visible = !title && game.zone === 'moon_casino';
    if (!this.group.visible) { this.time = undefined; return; }
    const snapYaw = this.time === undefined || game.time < this.time;
    this.time = game.time;
    const reduced = this.reduced?.matches ?? false;
    for (const view of this.guests) poseGuest(view, game, dt, reduced, snapYaw);
  }
}
