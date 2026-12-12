import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import type { Game } from '../sim/game';
import { BELFRY_CABLE_SHOP, hasBelfryCableShop, belfryCableShopTension } from '../sim/belfry-cable-shop';
import { at, box, cyl, merge, sph, torus } from './geo';

const iron = 0x464957, oak = 0x72513d, copper = 0xaa7450, cream = 0xe0cba1;
const cable = 0x776d5c, pine = 0x78917a;

export class BelfryCableShopView {
  readonly group = new THREE.Group();
  private readonly reel = new THREE.Group();
  private readonly pointer = new THREE.Group();
  private readonly tread = new THREE.Group();
  private readonly cableSpans: THREE.Mesh[] = [];
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly delta = new THREE.Vector3();

  constructor(level: Level) {
    if (!hasBelfryCableShop(level)) return;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
    const { foreperson, machine, rack, tread } = BELFRY_CABLE_SHOP;
    const station = new THREE.Group();
    station.position.set(machine.x, machine.y, machine.z);
    station.add(mesh([
      at(box(2.64, .13, 1.22, oak), 0, .87),
      ...[-1.10, 1.10].map(x => at(box(.14, .86, 1.02, iron), x, .44)),
      at(box(2.13, .16, .83, iron), 0, .31),
      at(box(.12, .72, .38, iron), .97, 1.29, -.035),
      at(torus(.18, .062, iron), .97, 1.52, -.03),
      at(box(.62, .49, .078, iron), .88, 1.88, .15),
      ...[-1, 0, 1].map(i => at(box(.027, .10, .025, i === 1 ? copper : cream), .88 + .15 * i, 1.92, .201, 0, 0, -.35 * i)),
    ]));
    this.reel.position.set(-.87, 1.49, 0);
    this.reel.add(mesh([
      at(cyl(.21, .21, .48, 9, cable), 0, 0, 0, Math.PI / 2),
      ...[-.25, .25].map(z => at(cyl(.34, .34, .074, 10, iron), 0, 0, z, Math.PI / 2)),
      at(box(.37, .045, .048, copper), 0, .004, .294),
      ...[-.15, -.05, .05, .15].map(z => at(torus(.216, .025, cable), 0, 0, z)),
    ]));
    this.pointer.position.set(.88, 1.77, .212);
    this.pointer.add(mesh([at(box(.035, .23, .025, copper), 0, .097)]));
    for (let i = 0; i < 4; i++) {
      const span = mesh([cyl(.028, .028, 1, 6, cable)]);
      this.cableSpans.push(span);
      station.add(span);
    }
    station.add(this.reel, this.pointer);
    this.group.add(station);

    this.tread.position.set(tread.x, tread.y + .11, tread.z);
    this.tread.add(mesh([box(.38, .062, .38, iron), at(box(.26, .017, .063, cream), 0, .041, .095)]));
    this.group.add(this.tread);
    const stores = mesh([
      ...[-.56, .56].map(x => at(box(.10, 1.66, .94, oak), x, .83)),
      ...[.15, .72, 1.28].map(y => at(box(1.30, .10, 1.08, oak), 0, y)),
      ...[.38, .94, 1.51].map(y => at(torus(.21, .047, cable), 0, y, .21)),
      at(box(.29, .17, .039, cream), .38, 1.27, .55),
    ]);
    stores.position.set(rack.x, rack.y, rack.z);
    this.group.add(stores);
    const fitter = mesh([
      at(box(.62, .86, .40, pine), 0, .67),
      at(box(.40, .44, .075, cream), 0, .71, .23),
      at(sph(.252, 0xa8ae89), 0, 1.25, .078),
      ...[-.09, .09].map(x => at(sph(.048, iron), x, 1.29, .302)),
      at(cyl(.29, .32, .081, 8, oak), 0, 1.43, .052),
      at(cyl(.21, .23, .14, 8, iron), 0, 1.52, .041),
    ]);
    fitter.position.set(foreperson.x, foreperson.y, foreperson.z);
    this.group.add(fitter);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    const tension = belfryCableShopTension(game);
    this.reel.rotation.z = -tension * Math.PI * 1.2;
    this.pointer.rotation.z = .58 * (1 - tension);
    this.tread.rotation.x = -.34 * tension;
    for (const [i, cableSpan] of this.cableSpans.entries()) {
      const point = (result: THREE.Vector3, u: number) => result.set(
        -.72 + u * 1.61, 1.49 + .033 * u - (1 - tension) * .42 * Math.sin(Math.PI * u), -.033,
      );
      point(this.a, i / this.cableSpans.length);
      point(this.b, (i + 1) / this.cableSpans.length);
      this.delta.subVectors(this.b, this.a);
      cableSpan.position.copy(this.a).addScaledVector(this.delta, .5);
      cableSpan.scale.y = this.delta.length() + .006;
      cableSpan.quaternion.setFromUnitVectors(this.up, this.delta.normalize());
    }
  }
}
