import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { CARTWRIGHT_CART, CARTWRIGHT_WITNESS, cartwrightLayout, cartwrightVisual, type CartwrightLayout } from '../sim/dead-end-cartwright';
import type { V3 } from '../sim/math';
import { at, box, cyl, merge, torus } from './geo';

const oak = 0x845735;
const pine = 0xaf7a45;
const iron = 0x353e44;
const rim = 0x4e5754;
const brass = 0xbba15e;
const yellow = 0xf6ce54;
const maroon = 0x88463e;
const chalk = 0xffefd5;

const CHASSIS = CARTWRIGHT_CART;
const WHEEL_AXIS_YAW = Math.PI / 2;
const UP = new THREE.Vector3(0, 1, 0);

function wheelParts(tagged: boolean) {
  const radius = CHASSIS.wheelRadius;
  const notch = CARTWRIGHT_WITNESS.rimAngle;
  const gap = tagged ? .30 : 0;
  const rimRing = at(torus(radius - .054, .054, rim, Math.PI * 2 - gap, 6, 24),
    0, 0, 0, 0, 0, notch + gap / 2);
  return [
    rimRing,
    torus(radius - .128, .061, pine, Math.PI * 2, 6, 20),
    ...Array.from({ length: 8 }, (_, i) => {
      const angle = i * Math.PI / 4;
      return at(box(.073, .44, .092, tagged && i === 4 ? yellow : oak), -Math.sin(angle) * .30, Math.cos(angle) * .30, .015, 0, 0, angle);
    }),
    at(cyl(.16, .17, .25, 10, iron), 0, 0, 0, Math.PI / 2),
    at(cyl(.087, .087, .021, 9, brass), 0, 0, .136, Math.PI / 2),
    ...(!tagged ? [] : [
      // The backing wood remains continuous. The steel ring has a filed notch.
      ...[-1, 1].map(side => {
        const a = notch + side * (gap / 2 + .045);
        return at(box(.075, .141, .042, chalk), Math.cos(a) * .572, Math.sin(a) * .572, .092, 0, 0, a - Math.PI / 2);
      }),
      at(box(.155, .114, .038, yellow), Math.cos(notch) * .515, Math.sin(notch) * .515, .09),
    ]),
  ];
}

export class DeadEndCartwrightView {
  readonly group = new THREE.Group();

  private readonly layout: CartwrightLayout | undefined;
  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private readonly cart = new THREE.Group();
  private readonly rightWheel = new THREE.Group();
  private readonly leftWheel = new THREE.Group();
  private readonly brake = new THREE.Group();
  private readonly latch = new THREE.Group();
  private readonly pin = new THREE.Group();
  private readonly handle = new THREE.Group();
  private readonly capstan = new THREE.Group();
  private readonly rope: THREE.Mesh;
  private readonly feed: THREE.Mesh;
  private readonly ropeDirection = new THREE.Vector3();
  private readonly pulley = new THREE.Vector3();

  constructor(game: Game) {
    this.layout = cartwrightLayout(game.level);
    this.rope = this.mesh([cyl(.018, .018, 1, 7, 0xb2926a)]);
    this.feed = new THREE.Mesh(this.rope.geometry, this.material);
    this.group.add(this.cart, this.rightWheel, this.latch, this.handle, this.capstan, this.rope, this.feed);
    if (!this.layout) return;

    const { cartHome, cartSiding, returnRack, controls, inspection } = this.layout;
    const witnessY = CHASSIS.axleY + Math.sin(CARTWRIGHT_WITNESS.axleAngle) * CHASSIS.wheelRadius;
    const witnessZ = CHASSIS.axleZ - Math.cos(CARTWRIGHT_WITNESS.axleAngle) * CHASSIS.wheelRadius;
    const width = CHASSIS.halfWidth * 2;
    const length = CHASSIS.halfLength * 2;
    this.cart.add(this.mesh([
      at(box(width - .20, .30, length, oak), 0, .97, 0),
      ...[-.85, -.51, -.17, .17, .51, .85].map(x => at(box(.317, .13, length - .07, pine), x, 1.30, 0)),
      ...[-1, 1].flatMap(side => [
        at(box(.16, .37, length, maroon), side * (width / 2 - .11), 1.17, 0),
        at(box(.09, .11, length, iron), side * (width / 2 - .075), 1.34, 0),
        at(box(.24, .35, .31, iron), side * 1.05, CHASSIS.axleY, CHASSIS.axleZ),
      ]),
      ...[-1.41, 1.41].map(z => at(box(width - .14, .21, .15, iron), 0, .72, z)),
      at(cyl(.084, .084, 2.36, 8, iron), 0, CHASSIS.axleY, CHASSIS.axleZ, 0, 0, Math.PI / 2),
      at(box(width - .17, .11, .17, pine), 0, 1.18, CHASSIS.halfLength - .13),
      ...[-.78, .78].map(x => at(box(.22, .21, .23, iron), x, .72, CHASSIS.halfLength - .13)),
      // The witness is parented to the axle bracket, outside the wheel face.
      at(box(.118, .72, .118, iron), 1.11, witnessY - .18, witnessZ),
      at(box(.41, .085, .225, brass), 1.31, witnessY + .128, witnessZ),
      ...[-1, 1].map(side => at(box(.116, .155, .048, brass), 1.46, witnessY + .055,
        witnessZ + side * .082, side * .13)),
      at(box(.022, .056, .22, chalk), 1.516, witnessY + .13, witnessZ),
    ]));
    this.place(this.leftWheel, { x: -CHASSIS.wheelX, y: CHASSIS.axleY, z: CHASSIS.axleZ });
    this.leftWheel.rotation.y = WHEEL_AXIS_YAW;
    this.leftWheel.add(this.mesh(wheelParts(false)));
    this.rightWheel.rotation.y = WHEEL_AXIS_YAW;
    this.rightWheel.add(this.mesh(wheelParts(true)));
    this.cart.add(this.leftWheel, this.pin, this.brake);

    this.pin.add(this.mesh([
      at(cyl(.058, .058, .30, 8, brass), .10, 0, 0, 0, 0, Math.PI / 2),
      at(torus(.082, .021, yellow), .27, .02, 0, 0, Math.PI / 2),
    ]));
    this.brake.position.set(-.90, 1.35, -1.04);
    this.brake.add(this.mesh([
      at(box(.075, .42, .085, iron), 0, .21, 0),
      at(box(.25, .09, .095, maroon), 0, .42, 0),
    ]));

    const { stand, bench } = inspection;
    const treadYaw = Math.atan2(cartHome.x + CHASSIS.wheelX - stand.x, cartHome.z + CHASSIS.axleZ - stand.z);
    const tread = this.mesh([
      ...[-.185, .185].flatMap(x => [
        at(box(.20, .026, .47, brass), x, .011, 0),
        at(box(.11, .028, .09, iron), x, .013, .09),
      ]),
    ]);
    this.place(tread, stand);
    tread.rotation.y = treadYaw;
    const benchTools = this.mesh([
      at(box(.64, .052, .64, pine), 0, .026, 0),
      at(box(.16, .072, .46, iron), -.16, .064, 0),
      at(box(.24, .05, .085, brass), -.14, .072, .17, 0, .18),
      at(cyl(.048, .048, .38, 7, iron), .14, .105, -.04, Math.PI / 2),
      at(torus(.066, .017, brass), .14, .102, .17),
    ]);
    this.place(benchTools, bench);
    this.group.add(tread, benchTools);

    const returnP = controls.returnLatch;
    this.group.add(this.post(returnP, iron, maroon), this.post(controls.wheelTurn, oak, iron),
      this.post(controls.axlePin, oak, brass));
    this.place(this.latch, { ...returnP, y: returnP.y + .74 });
    this.latch.add(this.mesh([
      at(box(.075, .39, .075, iron), 0, .19, 0),
      at(box(.26, .10, .10, brass), 0, .39, 0),
    ]));
    const pivot = controls.wheelTurn;
    this.place(this.handle, { ...pivot, y: pivot.y + .79 });
    this.handle.add(this.mesh([
      torus(.174, .028, iron),
      at(box(.038, .32, .045, brass), 0, 0, .015),
      at(cyl(.049, .049, .11, 8, pine), 0, .161, .063, Math.PI / 2),
    ]));
    this.place(this.capstan, controls.parkCrank);
    this.capstan.add(this.mesh([
      at(cyl(.27, .32, .13, 10, oak), 0, .075, 0),
      at(cyl(.12, .17, .68, 10, iron), 0, .43, 0),
      at(cyl(.23, .23, .27, 12, oak), 0, .47, 0),
      ...[.33, .61].map(y => at(cyl(.27, .27, .05, 12, brass), 0, y, 0)),
      at(box(.79, .095, .095, pine), 0, .79, 0),
      at(cyl(.055, .055, .25, 8, iron), .36, .86, 0),
    ]));
    const pulleyPost = new THREE.Group();
    pulleyPost.add(this.mesh([
      at(box(.29, .29, .27, oak), 0, .10, 0),
      at(cyl(.138, .138, .09, 12, iron), 0, .27, 0, Math.PI / 2),
    ]));
    this.place(pulleyPost, { x: cartSiding.x, y: cartSiding.y, z: cartSiding.z + 2.32 });
    this.pulley.set(cartSiding.x, cartSiding.y + .15, cartSiding.z + 2.32);
    this.group.add(pulleyPost);
    const crank = controls.parkCrank;
    this.spanRope(this.feed, crank.x, crank.y + .40, crank.z);
    this.group.add(this.rackEnd(returnRack));
    this.place(this.cart, cartHome);
    this.update(game, false);
  }

  private mesh(parts: THREE.BufferGeometry[]) {
    return new THREE.Mesh(merge(parts), this.material);
  }

  private place(root: THREE.Object3D, p: V3) {
    root.position.set(p.x, p.y, p.z);
  }

  private post(p: V3, wood: number, cap: number) {
    const m = this.mesh([
      at(box(.29, .15, .29, iron), 0, .075, 0),
      at(box(.15, .76, .15, wood), 0, .43, 0),
      at(box(.24, .11, .22, cap), 0, .78, 0),
    ]);
    this.place(m, p);
    return m;
  }

  private rackEnd(p: V3) {
    const m = this.mesh([
      at(box(.51, .12, .17, maroon), 0, .08, .02),
      ...[-.22, .22].map(x => at(box(.13, .55, .17, oak), x, .33, 0)),
      at(box(.49, .10, .14, iron), 0, .61, 0),
      at(box(.08, .18, .035, yellow), .20, .38, .10),
    ]);
    this.place(m, { ...p, y: p.y - CHASSIS.wheelRadius - .11, z: p.z - .68 });
    return m;
  }

  private spanRope(mesh: THREE.Mesh, x: number, y: number, z: number) {
    this.ropeDirection.set(this.pulley.x - x, this.pulley.y - y, this.pulley.z - z);
    mesh.position.set(x + this.ropeDirection.x * .5, y + this.ropeDirection.y * .5, z + this.ropeDirection.z * .5);
    mesh.scale.y = this.ropeDirection.length();
    mesh.quaternion.setFromUnitVectors(UP, this.ropeDirection.normalize());
  }

  update(game: Game, title: boolean) {
    const data = this.layout && cartwrightVisual(game);
    this.group.visible = !title && !!data;
    if (!data) return;
    this.place(this.cart, data.cart);
    this.place(this.rightWheel, data.wheel);
    this.rightWheel.children[0].rotation.z = data.angle;
    this.leftWheel.children[0].rotation.z = data.travel / CHASSIS.wheelRadius;
    this.pin.position.set(data.fitted ? 1.19 : 1.40, CHASSIS.axleY, CHASSIS.axleZ);
    this.pin.rotation.x = data.fitted ? 0 : Math.PI / 5;
    this.latch.rotation.x = data.latchAngle;
    this.handle.rotation.z = data.controlAngle;
    this.capstan.rotation.y = data.travel * 1.82;
    this.brake.rotation.x = data.brakeOn ? -.71 : .3;
    this.feed.visible = data.parking && !data.parked;

    // The siding pulley redirects the visible towline along the center of the runners.
    this.spanRope(this.rope, data.cart.x, data.cart.y + .56, data.cart.z + CHASSIS.halfLength);
    this.rope.visible = data.parking && !data.parked;
  }
}
