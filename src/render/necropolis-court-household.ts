import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import {
  COURT_HOUSEHOLD as C, COURT_MENDING_SOLIDS, necropolisCourtHouseholdAnchor, necropolisCourtHouseholdPose,
} from '../sim/necropolis-court-household';
import { v3, type V3 } from '../sim/math';
import { at, box, cyl, merge, sph, torus } from './geo';
import { alignMendingSegment, FITTING_JOINT, mendingNeedleGrip, MendingCuffView } from './necropolis-mending-cuff';

const wood = 0x69503d;
const lead = 0x535e57;
const brass = 0x9d8654;
const linen = 0xc1ad8e;
const thread = 0x83594e;
const bone = 0xcac0ab;

function sunlight(corners: readonly (readonly [number, number, number])[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0xe7d098, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
  }));
}

type MendingArm = {
  shoulder: V3;
  upper: THREE.Mesh;
  forearm: THREE.Mesh;
  hand: THREE.Group;
};

function mendingArm(material: THREE.Material, shoulder: V3) {
  const upper = new THREE.Mesh(cyl(.057, .085, 1, 7, 0x96735d), material);
  const forearm = new THREE.Mesh(cyl(.032, .049, 1, 7, bone), material);
  const hand = new THREE.Group();
  hand.add(new THREE.Mesh(merge([
    at(box(.094, .062, .116, bone), 0, 0, 0),
    at(box(.031, .044, .07, bone), .046, .014, .026, .23),
    ...[-.025, .002, .029].map(x => at(box(.014, .029, .046, 0xaf9d83), x, -.018, .063)),
  ]), material));
  return { upper, forearm, hand, shoulder };
}

function placeArm(arm: MendingArm, elbow: V3, wrist: V3, pitch: number) {
  alignMendingSegment(arm.upper, arm.shoulder, elbow);
  alignMendingSegment(arm.forearm, elbow, wrist);
  arm.hand.position.set(wrist.x, wrist.y, wrist.z);
  arm.hand.rotation.x = pitch;
}

function menderLocalPoint(at: V3, yaw: number) {
  const x = at.x - C.seat.x, z = at.z - C.seat.z;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return v3(x * c - z * s, at.y - C.seat.y, x * s + z * c);
}

export class NecropolisCourtHouseholdView {
  readonly group = new THREE.Group();
  private readonly canopy = new THREE.Group();
  private readonly crank = new THREE.Group();
  private readonly resident = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly needleArm: MendingArm;
  private readonly holdArm: MendingArm;
  private readonly needle: THREE.Mesh;
  private readonly mouth: THREE.Mesh;
  private readonly cuff = new MendingCuffView();
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly floorLight = sunlight([[-.94,.017,-2.18],[.69,.017,-2.18],[2.08,.017,.74],[-.50,.017,.74]]);
  private readonly tableLight = sunlight([[-.75,.823,-1.68],[.55,.823,-1.68],[.64,.823,-.56],[-.34,.823,-.56]]);
  private readonly installed: boolean;

  constructor(level: Level) {
    const anchor = necropolisCourtHouseholdAnchor(level);
    this.installed = !!anchor;
    this.group.visible = this.installed;
    if (anchor) {
      this.group.position.set(anchor.x, anchor.y, anchor.z);
      this.group.rotation.y = anchor.yaw;
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const fixed = COURT_MENDING_SOLIDS.flatMap(({ center, size, color }) => color === undefined ? [] :
      [at(box(size.x, size.y, size.z, color), center.x, center.y, center.z)]);
    fixed.push(
      // Sashes and lead bars around the glazed transit envelope.
      at(box(2.92, .14, .80, wood), 0, 2.255, -2.59),
      at(box(2.87, .10, .68, lead), 0, 2.989, -2.61),
      ...[-1.366, 0, 1.366].map(x => at(box(.066, .70, .062, lead), x, 2.63, -2.247)),
      at(box(2.71, .056, .052, lead), 0, 2.50, -2.224),
      at(cyl(.041, .041, C.width + .14, 8, brass), C.hinge.x, C.hinge.y, C.hinge.z, 0, 0, Math.PI / 2),
      // Crank pedestal with a shaft ending at the rear wall and a rising belt.
      at(box(.47, .24, .38, lead), 2.19, 1.03, -1.39),
      at(cyl(.045, .045, .86, 8, lead), 2.19, 1.08, -1.85, Math.PI / 2),
      at(box(.062, 1.73, .075, wood), 2.19, 1.99, -2.256),
      at(box(1, .047, .07, wood), 1.68, 2.90, -2.256),
      // Folded back apron, drawer fronts and shallow hand-cut bobbins.
      ...[-1.28, -.82, -.35, .12].flatMap(x => [
        at(box(.39, .19, .037, 0x876c52), x, .59, -.529),
        at(box(.12, .036, .043, brass), x, .59, -.503),
      ]),
      at(box(.67, .082, .41, 0x917a68), -1.13, .863, -1.23),
      at(box(.60, .075, .35, 0x7a8d84), -1.11, .922, -1.218),
      at(cyl(.112, .115, .07, 9, brass), -.46, .846, -1.38),
      at(cyl(.072, .072, .155, 9, thread), -.46, .927, -1.38),
      at(cyl(.106, .106, .033, 9, linen), -.46, 1.020, -1.38),
      at(box(.68, .035, .57, linen), -2.65, .634, -.60),
      ...[-.21, 0, .21].map(y => at(box(.81, .026, .70, wood), -2.65, .31 + y, -.61)),
      // Dark front eave, hand-painted end caps, and exposed side panelling.
      at(box(7.73, .16, .27, 0x6f5943), 0, 3.39, 3.17),
      ...[-3.43, -2.29, -1.14, 0, 1.14, 2.29, 3.43].map(x =>
        at(box(.09, .14, 5.95, 0x596255), x, 3.63, .10)),
      ...[-3.44, 3.44].flatMap(x => [-1.84, -.72, .48, 1.57].map(z =>
        at(box(.075, .68, .083, 0x806a55), x, .38, z))),
    );
    const seat = C.seat;
    fixed.push(
      // The front apron is a visible threshold. The narrow rail leaves a central standing bay and east return.
      ...[-2.4, -1.7, -1.0, -.3, .4, 1.1, 1.8, 2.5].map(x =>
        at(box(.028, .009, 1.33, 0x4e5146), x, .026, 3.18)),
      ...[2.08, 1.73, 1.38, 1.03, .68].map(z =>
        at(box(.45, .019, .080, linen), C.fittingRead.x, .013, z)),
      at(box(.21, .018, .48, brass), C.fittingRead.x, .012, C.fittingRead.z - .12),
      at(box(.38, .048, .32, thread), -1.87, .918, .92, 0, .09),
      at(box(.28, .235, .072, linen), -1.87, .782, 1.053),
      at(box(.658, .10, .68, wood), seat.x, .57, seat.z),
      at(box(.66, .54, .085, 0x745e4a), seat.x, .63, seat.z - .305),
      ...[-.23, .23].flatMap(x => [-.22, .24].map(z =>
        at(box(.077, .53, .082, wood), seat.x + x, .265, seat.z + z))),
    );
    this.group.add(mesh(fixed));

    const glazing = new THREE.Mesh(box(2.73, .68, .012, 0xb5c6ad),
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .17, depthWrite: false }));
    glazing.position.set(0, 2.64, -2.247);
    this.group.add(glazing);

    this.canopy.add(mesh([
      at(box(C.width, C.canvasLength, .035, 0x846653), 0, -C.canvasLength / 2, 0),
      ...[-.77, -.38, 0, .38, .77].map((x, i) => at(box(.193, C.canvasLength - .035, .037,
        i === 2 ? 0xb49876 : 0xa67f65), x, -C.canvasLength / 2, 0)),
      at(box(C.width + .04, .028, .042, wood), 0, -C.canvasLength + .014, 0),
    ]));
    this.canopy.position.set(C.hinge.x, C.hinge.y, C.hinge.z);
    this.canopy.rotation.x = C.loweredAngle;
    this.crank.add(mesh([
      cyl(.17, .17, .064, 10, brass),
      at(box(.234, .046, .053, lead), .115, .052, 0),
      at(cyl(.056, .056, .153, 8, wood), .224, .110, 0),
    ]));
    this.crank.position.set(2.19, 1.07, -1.18);
    this.crank.rotation.x = Math.PI / 2;

    this.resident.position.set(C.seat.x, C.seat.y, C.seat.z);
    this.resident.add(mesh([
      at(sph(.284, 0x8d6655), 0, .84, 0, 0, 0, 0, 1, .87, .83),
      at(box(.285, .33, .063, 0xa48a70), 0, .80, .224),
      at(cyl(.095, .10, .14, 7, bone), 0, 1.05, .019),
      ...[-1, 1].flatMap(side => [
        at(cyl(.061, .076, .30, 6, 0x846657), side * .145, .44, .252, Math.PI / 2),
        at(box(.14, .10, .21, 0x4e4c45), side * .146, .26, .414),
      ]),
    ]));
    this.head.position.set(C.headPivot.x, C.headPivot.y, C.headPivot.z);
    this.head.add(mesh([
      at(sph(.237, bone), 0, 0, 0, 0, 0, 0, 1, 1.08, .94),
      at(box(.273, .095, .232, 0xc0b09a), 0, -.158, .080),
      ...[-.088, .088].flatMap(x => [
        at(sph(.057, 0x47473e), x, .016, .202, 0, 0, 0, 1, 1, .52),
        at(torus(.068, .011, lead, Math.PI * 2, 4, 9), x, .016, .225),
      ]),
      at(box(.059, .014, .02, lead), 0, .023, .235),
      at(sph(.241, 0x707d6b), 0, .126, -.041, 0, 0, -.09, 1, .53, 1),
    ]));
    this.mouth = mesh([at(box(.104, .026, .019, lead), 0, -.114, .207)]);
    this.head.add(this.mouth);
    this.needleArm = mendingArm(mat, v3(.227, .953, .108));
    this.holdArm = mendingArm(mat, v3(-.225, .938, .102));
    this.needle = mesh([cyl(.010, .006, 1, 6, 0xe2d9ab)]);
    this.resident.add(this.head, this.needle);
    for (const arm of [this.needleArm, this.holdArm]) this.resident.add(arm.upper, arm.forearm, arm.hand);
    this.floorLight.renderOrder = 1;
    this.tableLight.renderOrder = 1;
    this.group.add(this.canopy, this.crank, this.floorLight, this.tableLight, this.cuff.group, this.resident);
  }

  update(game: Game, _time: number, title: boolean) {
    const pose = necropolisCourtHouseholdPose(game);
    this.group.visible = this.installed && !!pose && !title;
    if (!pose || title) return;
    this.canopy.rotation.x = pose.angle;
    this.crank.rotation.y = pose.light * Math.PI * 2;
    this.floorLight.material.opacity = pose.light * .20;
    this.tableLight.material.opacity = pose.light * .33;
    const reduced = this.reducedMotion?.matches ?? false;
    const dialogue = game.mode === 'dialogue' ? game.dialogue : null;
    const line = dialogue?.lines[dialogue.i];
    const speaking = line?.who === 'Mender';
    const shown = dialogue?.shown ?? 0;
    const reading = line?.who === 'Mender' && shown < line.text.length;
    const needleTip = this.cuff.update(pose.done, pose.light, pose.seam, reduced);

    // Keep the seated mender beside one worktop through every pose. The needle follows the same holes as the rendered seams.
    const yaw = speaking ? C.speakingYaw : pose.done ? -1.15 : -.83;
    this.resident.rotation.y = yaw;
    this.head.rotation.x = speaking ? -.08 : pose.done ? .27 : .075;
    this.head.rotation.y = speaking ? .22 : -.10;
    this.head.rotation.z = speaking ? (reading && !reduced ? .09 + Math.sin(shown * .22) * .037 : .09) : 0;
    this.mouth.scale.y = reading ? (reduced || Math.floor(shown / 3) % 2 === 0 ? 1.85 : 1.10) : 1;

    const needleGrip = mendingNeedleGrip(needleTip);
    const hand = menderLocalPoint(needleGrip, yaw);
    const tip = menderLocalPoint(needleTip, yaw);
    placeArm(this.needleArm, v3(.31, .815, .29), hand, -.36);
    alignMendingSegment(this.needle, hand, tip);

    const palmLift = reading && !reduced ? .038 * Math.sin(shown * .28) : 0;
    const support = speaking ? v3(-.25, 1.13 + palmLift, .53) : menderLocalPoint(FITTING_JOINT.support, yaw);
    const elbow = speaking ? v3(-.34, .812, .28) : v3(-.32, .785, .26);
    placeArm(this.holdArm, elbow, support, speaking ? -.95 : -.28);
  }
}
