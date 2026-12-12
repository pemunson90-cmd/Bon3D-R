import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { hasResidenceDormer, RESIDENCE_DORMER, residenceDormerSash } from '../sim/dead-end-residence-dormer';
import { at, box, cyl, merge } from './geo';

const oak = 0x76594e, dark = 0x524553, brass = 0xd6ad6b, chalk = 0xe6cfaa;
const linen = 0xd0b5c6, violet = 0x906e98, blue = 0x96acc2;

export class ResidenceDormerView {
  readonly group = new THREE.Group();
  private readonly sash = new THREE.Group();
  private readonly cloth = new THREE.Group();

  constructor(level: Level) {
    if (!hasResidenceDormer(level)) return;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const { shelf, sash, launch, landing } = RESIDENCE_DORMER;
    const table = mesh([
      at(box(1.14, .13, 1.92, oak), 0, .875, 0),
      ...[-.77, .77].map(z => at(box(.97, .85, .14, oak), 0, .425, z)),
      at(box(.71, .29, 1.35, dark), .042, .67, 0),
      at(box(.05, .071, .36, brass), .414, .68, .04),
      at(box(.71, .07, .82, violet), .08, .968, -.18),
      at(box(.53, .076, .65, linen), .095, 1.024, -.18),
    ]);
    table.position.set(shelf.x, shelf.y, shelf.z);
    this.group.add(table);

    const frame = mesh([
      at(box(.10, .095, 1.84, oak), -.17, -.62),
      at(box(.10, .10, 1.84, oak), -.17, .77),
      ...[-.83, .83].map(z => at(box(.11, 1.38, .098, oak), -.17, .07, z)),
      at(box(.075, .083, 1.47, brass), .385, -.30, -.65),
    ]);
    frame.position.set(sash.x, sash.y, sash.z);
    this.group.add(frame);
    this.sash.position.set(sash.x, sash.y, sash.z);
    this.sash.add(mesh([
      at(box(.10, 1.03, 1.57, dark), 0, .02),
      ...[-.40, .40].map(z => at(box(.034, .83, .66, blue), .056, .027, z)),
      at(box(.054, .08, 1.44, oak), .067, -.42, 0),
      at(cyl(.082, .082, .083, 8, brass), .105, -.36, -.03, 0, 0, Math.PI / 2),
    ]));
    this.cloth.position.set(sash.x + .39, sash.y - .30, sash.z - 1.04);
    this.cloth.add(mesh([
      at(box(.06, .64, .67, linen), 0, -.317, 0),
      at(box(.068, .10, .66, violet), .01, -.57, 0),
      at(box(.065, .09, .22, chalk), .012, -.29, .15),
      ...[-.22, .22].map(z => at(box(.10, .13, .066, oak), 0, .008, z)),
    ]));
    this.group.add(this.sash, this.cloth);

    const lip = (x: number, y: number, z: number, dir: number) => mesh([
      at(box(.10, .016, 2.48, brass), x + dir * .22, y + .014, z),
      ...[-1, 1].map(side => at(box(.55, .015, .074, chalk),
        x + dir * .65, y + .017, z + side * .32, 0, .54 * side * dir)),
    ]);
    this.group.add(lip(launch.x, launch.y, launch.z, 1), lip(landing.x, landing.y, landing.z, -1));
    this.group.add(mesh([386.2, 390.2, 394.2, 398.2].flatMap(x => [
      at(box(.52, .014, .096, chalk), x, .041, 349.40, 0, .53),
      at(box(.52, .014, .096, chalk), x, .041, 349.12, 0, -.53),
    ])));
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    const amount = residenceDormerSash(game);
    this.sash.position.y = RESIDENCE_DORMER.sash.y + amount * .47;
    this.cloth.rotation.z = -.29 * amount;
  }
}
