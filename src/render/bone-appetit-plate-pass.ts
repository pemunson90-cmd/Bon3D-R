import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import {
  boneAppetitPlatePassPose, PLATE_PASS_CLEARANCE, PLATE_PASS_COOK, PLATE_PASS_FIXTURES, PLATE_PASS_HANDS, PLATE_PASS_RACK,
  PLATE_PASS_RACK_SIZE, PLATE_PASS_RUNS,
} from '../sim/bone-appetit-plate-pass';
import { at, box, cyl, merge, sph, torus } from './geo';

const tin = 0x6b817b;
const copper = 0xa88359;
const wood = 0x70553e;
const cream = 0xddd6b9;
const pale = 0xd3c6a2;

function plate(x: number, y: number, z: number, radius: number, horizontal: boolean) {
  const tilt = horizontal ? 0 : Math.PI / 2;
  return [
    at(cyl(radius, radius * .82, .064, 12, cream), x, y, z, tilt),
    at(torus(radius * .91, .023, tin, Math.PI * 2, 4, 12), x, y + (horizontal ? .037 : 0),
      z + (horizontal ? 0 : .037), horizontal ? -Math.PI / 2 : 0),
  ];
}

export class BoneAppetitPlatePassView {
  readonly group = new THREE.Group();
  private readonly rack = new THREE.Group();
  private readonly cook = new THREE.Group();
  private readonly mitt = new THREE.Group();
  private readonly plateArm = new THREE.Group();
  private readonly drain = new THREE.Group();
  private readonly mark = new THREE.Group();

  constructor() {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const fixed: THREE.BufferGeometry[] = [
      // Copper plate slot stripes are read from the tall walk and the exit below.
      at(box(.18, .09, 2.42, pale), 1267.26, 7.66, 262.1),
      at(box(.18, 1.53, .17, tin), 1267.22, 6.85, 260.83),
      at(box(.18, 1.53, .17, tin), 1267.22, 6.85, 263.38),
      ...PLATE_PASS_FIXTURES.map(({ center, size, color }) =>
        at(box(size.x, size.y, size.z, color), center.x, center.y, center.z)),
      at(box(1.34, .09, .68, copper), 1289.16, 11.039, 276.43),
      at(box(1.01, .035, .47, 0x587f73), 1289.16, 11.086, 276.43),
      at(cyl(.065, .065, .37, 7, copper), 1289.62, 11.22, 276.68),
      at(cyl(.065, .065, .26, 7, copper), 1289.62, 11.367, 276.56, Math.PI / 2),
      at(box(6.05, .035, .08, copper), 1285.49, 10.062, PLATE_PASS_RACK.start.z - .39),
      at(box(6.05, .035, .08, copper), 1285.49, 10.062, PLATE_PASS_RACK.start.z + .39),
      at(box(2.55, .075, .47, tin), 1287.86, 10.085, PLATE_PASS_RACK.start.z + .09),
    ];
    for (const x of [1274.16, 1274.75, 1275.34, 1275.93, 1276.52, 1277.11, 1277.70]) {
      fixed.push(...plate(x, 8.87, 267.93, .219, false));
      fixed.push(...plate(x, 7.31, 267.92, .251, true));
    }
    for (const x of [1248, 1253.8, 1260, 1270.6, 1276.9, 1283.8]) {
      fixed.push(at(box(.64, .027, .095, pale), x, 6.062, 265.69));
    }
    for (const run of PLATE_PASS_RUNS) {
      const dx = run.to.x - run.from.x, dz = run.to.z - run.from.z, dy = run.to.y - run.from.y;
      const length = Math.hypot(dx, dz);
      const pitch = -Math.atan2(dy, length);
      const yaw = Math.atan2(dx, dz);
      const height = PLATE_PASS_CLEARANCE + .29 / Math.cos(pitch) + .019;
      for (const t of [.23, .48, .76]) {
        fixed.push(at(box(run.width + .07, .034, .19, copper),
          run.from.x + dx * t, run.from.y + dy * t + height, run.from.z + dz * t, pitch, yaw));
      }
    }
    // Three brass heads draw the roller from the working side through the bend.
    for (const x of [1285.34, 1286.42, 1287.52]) {
      const z = PLATE_PASS_RACK.start.z + .99;
      fixed.push(at(box(.18, .034, .066, pale), x, 10.069, z, 0, .62),
        at(box(.18, .034, .066, pale), x, 10.069, z + .098, 0, -.62));
    }
    this.group.add(mesh(fixed));

    const { x: span, y: height, z: depth } = PLATE_PASS_RACK_SIZE;
    const hands = PLATE_PASS_HANDS;
    const rackStock: THREE.BufferGeometry[] = [
      at(box(span, .32, depth, wood), 0, .16, 0),
      at(box(span, .15, depth, tin), 0, .58, 0),
      at(box(span, .084, depth, copper), 0, height - .042, 0),
      at(box(span - .08, height - .34, .105, 0x596e62), 0, .97, -.421),
      ...[-1, 1].flatMap(side => [
        at(box(.13, height - .25, depth, wood), side * (span / 2 - .068), .946, 0),
        at(box(.27, .077, .16, tin), side * (span / 2 - .20), .042, -.31),
        at(box(.27, .077, .16, tin), side * (span / 2 - .20), .042, .31),
      ]),
      ...[-hands.halfSpan, hands.halfSpan].flatMap(z => [
        at(box(.07, .23, .14, copper), span / 2 + .009, hands.height, z),
        at(torus(.068, .024, 0xb69e73, Math.PI * 2, 5, 9), hands.forward, hands.height, z, 0, Math.PI / 2),
      ]),
    ];
    for (const x of [-.93, -.62, -.31, 0, .31, .62, .93]) {
      rackStock.push(...plate(x, .954, .10, .234, false));
    }
    this.rack.add(mesh(rackStock));

    const c = PLATE_PASS_COOK;
    this.cook.position.set(c.x, c.y, c.z);
    this.cook.rotation.y = Math.PI;
    this.cook.add(mesh([
      at(sph(.43, 0x81906b), 0, .92, 0, 0, 0, 0, 1.01, 1.26, .83),
      at(box(.57, .56, .054, 0xc3b691), 0, .74, .32),
      at(sph(.287, 0xa6ad7b), 0, 1.46, .015, 0, 0, 0, 1, .90, .94),
      ...[-.105, .105].map(x => at(sph(.043, 0x393c35), x, 1.50, .257)),
      at(box(.255, .045, .071, 0x6c6e51), 0, 1.34, .279),
      at(cyl(.289, .299, .114, 10, 0xb9ac8e), 0, 1.65, 0),
      at(sph(.225, cream), 0, 1.774, .01, 0, 0, -.11, 1.11, .74, 1),
      ...[-.185, .185].map(x => at(box(.23, .16, .37, 0x534f43), x, .088, .091)),
    ]));
    this.plateArm.position.set(-.28, 1.02, .18);
    this.plateArm.add(mesh([
      at(cyl(.092, .10, .42, 7, 0x8e9773), -.02, 0, .21, Math.PI / 2),
      at(sph(.115, 0xaab38a), -.023, .027, .434),
      ...plate(-.015, .14, .468, .232, false),
    ]));
    this.mitt.position.set(.275, 1.033, .17);
    this.mitt.add(mesh([
      at(cyl(.092, .10, .43, 7, 0x8e9773), .01, 0, .215, Math.PI / 2),
      at(box(.232, .082, .168, cream), .012, .012, .433),
    ]));
    this.cook.add(this.plateArm, this.mitt);

    // The low drain fittings are stationary and only become wet under the seated rack.
    this.drain.add(mesh([
      at(box(2.23, .024, .116, 0x8ba6a0), 1287.88, 10.130, PLATE_PASS_RACK.start.z + .075),
      at(box(.11, .026, 1.29, 0x8ba6a0), 1288.90, 10.125, PLATE_PASS_RACK.start.z + .780),
    ]));
    this.mark.add(mesh([at(box(.15, .13, .15, 0x91a779), 1289.217, 10.154, PLATE_PASS_RACK.start.z)]));
    this.group.add(this.rack, this.cook, this.mark, this.drain);
    this.group.visible = false;
  }

  update(game: Game, time: number, title: boolean) {
    const pose = boneAppetitPlatePassPose(game);
    this.group.visible = !!pose && !title;
    if (!pose || title) return;
    const entry = pose.rack;
    this.rack.position.set(entry.x, entry.y - PLATE_PASS_RACK_SIZE.y / 2, entry.z);
    this.drain.visible = pose.open;
    this.mark.visible = pose.open;
    const wash = Math.sin(time * 4);
    this.plateArm.rotation.x = pose.open ? -.19 + wash * .11 : -.52;
    this.plateArm.rotation.y = pose.open ? -.10 : -.18;
    this.mitt.rotation.x = pose.open ? -.17 + wash * .14 : -.37;
    this.mitt.rotation.y = pose.open ? -.71 + wash * .28 : -.33;
  }
}
