import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import { hasNecropolisResidenceCourts, NECROPOLIS_COURTS as courts } from '../sim/necropolis-residence-courts';
import { at, box, cone, cyl, merge, sph } from './geo';

const oak = 0x745643, brass = 0xab805e, iron = 0x525958;
const paper = 0xd8c4a1, wash = 0x8eaa9b, wine = 0x825249;

export class NecropolisResidenceCourtsView {
  readonly group = new THREE.Group();

  constructor(level: Level) {
    if (!hasNecropolisResidenceCourts(level)) return;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const place = (parts: THREE.BufferGeometry[], x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(merge(parts), material);
      mesh.position.set(x, y, z);
      this.group.add(mesh);
    };
    const { home, upper, worktop, dryingRack, roofBench, resident } = courts;
    place([
      at(box(2.44, .135, 1.18, oak), 0, .992),
      ...[-1, 1].flatMap(side => [
        at(box(.16, .94, .91, oak), side * 1.03, .48),
        at(box(.32, .10, .28, iron), side * 1.03, .07, .38),
      ]),
      at(box(1.64, .38, .75, oak), 0, .72),
      at(box(.22, .056, .06, brass), 0, .73, .405),
      at(box(.77, .07, .47, brass), -.45, 1.087, -.10),
      ...[-.67, -.39, -.14].map((x, i) => at(box(.18, .08, .26, oak), x, 1.16, -.08, 0, i * .27)),
      at(box(.45, .018, .31, paper), .48, 1.066, .12, 0, -.18),
    ], worktop.x, worktop.y, worktop.z);
    place([
      ...[-1.04, 1.04].map(x => at(box(.14, 1.18, .90, oak), x, .59)),
      ...[.36, .76, 1.11].map(y => at(box(2.38, .092, .10, iron), 0, y, -.27)),
      ...[-.69, -.04, .61].map((x, i) => at(box(.49, .48, .051, i === 1 ? wine : wash), x, .87, -.20)),
      at(box(1.87, .09, .76, oak), 0, .395),
    ], dryingRack.x, dryingRack.y, dryingRack.z);
    place([
      at(box(1.65, .09, .54, oak), 0, .473),
      ...[-.58, .58].map(x => at(box(.11, .43, .45, iron), x, .215)),
      at(box(.43, .12, .41, wash), -.46, .57, .006),
    ], roofBench.x, roofBench.y, roofBench.z);
    place([
      at(cone(.43, 1.07, 7, wine), 0, .55),
      at(box(.40, .48, .20, wash), 0, .53, .245),
      at(sph(.245, 0xb6b69b), 0, 1.19, .016),
      ...[-1, 1].map(side => at(sph(.042, iron), side * .085, 1.24, .229)),
      at(cyl(.29, .31, .064, 8, oak), 0, 1.38),
      at(cyl(.18, .23, .13, 8, wine), 0, 1.46),
    ], resident.x, resident.y, resident.z);

    // The wash roof covers ground-level work and joins the upstairs home.
    // The little window squares sit on the visible south wall, backed by brick.
    place([
      ...[165.31, 168.47, 169.75].flatMap(x => [
        at(box(.71, .92, .061, iron), x, home + 1.53, -131.625),
        at(box(.55, .68, .061, wash), x, home + 1.58, -131.592),
        at(box(.78, .105, .135, brass), x, home + 1.15, -131.64),
      ]),
      at(box(5.93, .11, .12, brass), 167.55, home + 2.83, -131.58),
      ...[166.11, 168.12, 170.03].map(x => at(box(.16, .42, .16, iron), x, home + 2.56, -131.62)),
      at(box(1.76, .17, .39, oak), 173.05, upper + 1.05, -137.84),
      at(cyl(.28, .22, .52, 8, brass), 172.57, upper + .70, -137.81),
    ], 0, 0, 0);
  }
}
