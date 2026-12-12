import * as THREE from 'three/webgpu';
import { at, box, cyl, merge } from './geo';
import type { Game } from '../sim/game';
import { DE_NILE_PRESS as P, deNileLinenPressPose } from '../sim/de-nile-linen-press';

const timber = 0x7f593e;
const darkWood = 0x514338;
const iron = 0x707a72;
const brass = 0xa2834d;
const linen = 0xd9c7a2;

export class DeNileLinenPressView {
  readonly group = new THREE.Group();
  private readonly platen = new THREE.Group();
  private readonly weight = new THREE.Group();
  private readonly lever = new THREE.Group();
  private readonly cloth = new THREE.Group();
  private readonly risingLine = new THREE.Group();
  private readonly weightLine = new THREE.Group();
  private readonly stopMark: THREE.Mesh;

  constructor() {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const wx = P.weightX, wz = P.weightZ;
    const fixed: THREE.BufferGeometry[] = [
      // Thick cheeks, guide strips and an upper lifting beam read from the rack landing.
      ...[P.x - P.width / 2 - .13, P.x + P.width / 2 + .13].map(x =>
        at(box(.20, 2.35, .17, darkWood), x, 5.26, P.z + P.length / 2 + .042)),
      at(box(3.48, .21, .20, timber), P.x, 6.24, P.z + P.length / 2 + .09),
      at(cyl(.19, .19, .16, 10, brass), P.x, 6.10, P.z + P.length / 2 + .18, Math.PI / 2),
      at(cyl(.17, .17, .16, 10, brass), wx, 6.10, wz, Math.PI / 2),
      at(box(2.45, .045, .065, darkWood), (P.x + wx) / 2, 6.29, wz),
      at(box(.73, .10, .76, darkWood), 1872.28, 4.80, 379.0),
      ...[wx - .32, wx + .32].flatMap(x => [wz - .255, wz + .255].map(z =>
        at(box(.065, 2.37, .065, iron), x, 5.31, z))),
      ...[4.14, 4.42, 6.27, 6.50].map(y => at(box(.73, .07, .58, darkWood), wx, y, wz)),
      at(box(1.24, .063, .22, linen), P.x, 4.10, P.z + 1.54),
      at(box(1.24, .063, .22, linen), P.x, 4.10, P.z - 1.54),
    ];
    // A pair of tally slats and worn boards identify the protected public landing.
    for (const z of [367.04, 367.55, 368.17, 368.79]) {
      fixed.push(at(box(1.49, .047, .13, linen), 1863.69, 4.022, z));
    }
    for (const x of [1865.27, 1872.53]) {
      fixed.push(at(box(.15, .74, .17, darkWood), x, 4.47, 383.23),
        at(box(.18, .20, .19, linen), x, 4.78, 383.23));
    }
    this.group.add(mesh(fixed));

    this.platen.add(mesh([
      box(P.width, P.thickness, P.length, timber),
      at(box(P.width - .07, .09, P.length - .07, iron), 0, -P.thickness / 2 + .046, 0),
      ...[-.97, 0, .97].map(x => at(box(.15, .15, .06, brass), x, .056, P.length / 2 + .012)),
    ]));
    this.platen.position.set(P.x, P.readyY + P.thickness / 2, P.z);

    this.weight.add(mesh([
      box(.46, .49, .34, iron),
      at(box(.43, .075, .036, brass), 0, .148, .174),
      at(box(.43, .075, .036, brass), 0, -.14, .174),
    ]));
    this.weight.position.set(wx, 5.37, wz);

    this.lever.add(mesh([
      at(cyl(.066, .066, .48, 7, iron), 0, .24, 0),
      at(cyl(.10, .10, .24, 8, darkWood), 0, .48, 0, 0, 0, Math.PI / 2),
    ]));
    this.lever.position.set(1872.28, 4.87, 379.0);
    this.stopMark = new THREE.Mesh(box(.24, .095, .07, 0xd2a75b), mat);
    this.stopMark.position.set(1872.50, 4.86, 379.35);
    this.stopMark.visible = false;

    this.cloth.add(mesh([
      at(box(2.63, .42, 1.75, linen), 0, .21, 0),
      at(box(2.51, .65, 1.60, 0xe9d9b7), 0, .675, -.028),
      at(box(2.34, .025, .036, 0x988c78), 0, .99, .56),
      at(box(2.28, .025, .036, 0x988c78), 0, .99, .42),
    ]));
    this.cloth.position.set(P.x, P.bedY, P.z);
    this.risingLine.add(mesh([box(.036, 1, .040, darkWood)]));
    this.weightLine.add(mesh([box(.036, 1, .040, darkWood)]));
    this.group.add(this.platen, this.weight, this.lever, this.cloth, this.stopMark, this.risingLine, this.weightLine);
    this.group.visible = false;
  }

  update(game: Game) {
    const pose = deNileLinenPressPose(game.level);
    this.group.visible = !!pose;
    if (!pose) return;
    this.platen.position.y = pose.platenY;
    this.cloth.scale.y = pose.clothTop - P.bedY;
    this.weight.position.y = 5.37 - (pose.platenY - (P.readyY + P.thickness / 2));
    this.lever.rotation.x = pose.handle ? -.55 : .42;
    this.stopMark.visible = pose.blocked;

    const pulleyY = 6.28;
    const boardTop = pose.platenY + P.thickness / 2;
    const counterweightTop = this.weight.position.y + .244;
    this.risingLine.scale.y = pulleyY - boardTop;
    this.risingLine.position.set(P.x, (pulleyY + boardTop) / 2, P.z + P.length / 2 + .10);
    this.weightLine.scale.y = pulleyY - counterweightTop;
    this.weightLine.position.set(P.weightX, (pulleyY + counterweightTop) / 2, P.weightZ);
  }
}
