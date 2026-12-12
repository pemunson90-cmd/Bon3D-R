import * as THREE from 'three/webgpu';
import { ROOTWARD_GRAFT_BENCH, rootwardGraftStage } from '../sim/forest-rootward-grafting';
import { at, box, cyl, merge } from './geo';

const wetWood = 0x554839;
const iron = 0x778074;
const stem = 0x9a784f;
const leaf = 0x797e48;

function cutting(x: number, y: number, z: number, thick: boolean, upright: boolean) {
  const r = thick ? .055 : .028;
  const height = thick ? .55 : .43;
  const fork = at(cyl(r * .48, r * .65, height * .55, 5, stem), .065, height * .19, 0, 0, 0, -.62);
  const tip = at(box(thick ? .14 : .09, .03, .085, leaf), .13, height * .36, 0, 0, 0, .42);
  const main = cyl(r * .66, r, height, 6, stem);
  return at(merge([fork, tip, main]), x, y, z, upright ? 0 : Math.PI / 2);
}

export class RootwardGraftingView {
  readonly group = new THREE.Group();
  private readonly loose = new THREE.Group();
  private readonly graded = new THREE.Group();
  private readonly set = new THREE.Group();

  constructor() {
    const bench = ROOTWARD_GRAFT_BENCH;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    this.group.position.set(bench.x, bench.y + bench.height, bench.z);
    this.group.add(mesh([
      at(box(bench.width, .17, bench.depth, 0x8f7856), 0, -.085, 0),
      ...[-2.15, 2.15].flatMap(x => [-.66, .66].map(z => at(box(.24, .83, .24, wetWood), x, -.585, z))),
      at(box(4.45, .19, .16, wetWood), 0, -.32, -.63),
      at(box(1.91, .14, 1.27, wetWood), 1.13, .09, 0),
      at(box(1.67, .035, 1.01, 0x65847d), 1.13, .225, 0),
      ...[-.57, .57].map(z => at(box(1.91, .22, .12, wetWood), 1.13, .16, z)),
      ...[.23, 2.03].map(x => at(box(.12, .22, 1.05, wetWood), x, .16, 0)),
      at(box(1.49, .075, .6, wetWood), -1.26, .04, -.31),
      // Slot pairs have visibly different clear widths.
      ...[-1.76, -1.60, -1.27, -.98].map(x => at(box(.055, .14, .64, iron), x, .117, -.31)),
    ]));
    this.loose.add(mesh([-1.94, -1.71, -1.52, -1.28, -1.06, -.86].map((x, i) =>
      cutting(x, .058, .41 + (i % 2) * .12, i % 2 === 1, false))));

    const rack = (x: number, z: number, y: number, thick: boolean, upright: boolean) => {
      const width = thick ? .75 : .57;
      const spacing = thick ? .22 : .15;
      return [
        at(box(width, .065, .61, iron), x, y, z),
        ...[-1, 0, 1].map(slot => cutting(x + slot * spacing, y + (upright ? (thick ? .255 : .195) : .064), z, thick, upright)),
      ];
    };
    this.graded.add(mesh([...rack(-1.7, .47, .045, false, false), ...rack(-.86, .47, .045, true, false)]));
    this.set.add(mesh([...rack(.65, 0, .252, false, true), ...rack(1.55, 0, .252, true, true)]));
    this.group.add(this.loose, this.graded, this.set);
    this.update(new Set<string>());
  }

  update(flags: ReadonlySet<string>) {
    const stage = rootwardGraftStage(flags);
    this.loose.visible = stage === 'delivered';
    this.graded.visible = stage === 'graded';
    this.set.visible = stage === 'set';
  }
}
