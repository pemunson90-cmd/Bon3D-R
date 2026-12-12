import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import { deadEndArenaSites } from '../sim/dead-end-region-arena';
import { at, box, cyl, merge } from './geo';

export class DeadEndArenaView {
  readonly group = new THREE.Group();

  constructor(level: Level) {
    const sites = deadEndArenaSites(level);
    if (!sites) return;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const place = (parts: THREE.BufferGeometry[], x: number, y: number, z: number, yaw = 0) => {
      const mesh = new THREE.Mesh(merge(parts), mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = yaw;
      this.group.add(mesh);
    };

    // Matching torn abutment brackets make the missing deck read as one span.
    for (const [i, p] of sites.brokenSpan.entries()) {
      const reach = i === 0 ? 1 : -1;
      place([
        at(box(1.3, .14, .15, 0x655c52), .98 * reach, 4.85, .93, 0, 0, -.28 * reach),
        at(box(1.08, .12, .15, 0x564743), 1.21 * reach, 4.56, 1.05, 0, 0, -.52 * reach),
        at(box(.16, 1.22, .18, 0x796052), -.85 * reach, 3.68, 1.42, 0, 0, .31 * reach),
        at(cyl(.18, .18, .07, 9, 0xa47b53), 1.83 * reach, 4.24, .96, Math.PI / 2),
      ], p.x, p.y, p.z - 3.1);
    }

    // Scale and repetition connect these short, slack lengths to the road,
    // where the matching fittings remain embedded in the old piers.
    const yard = sites.chainYard;
    const hardware = [
      at(box(1.8, .12, .55, 0x52434c), -.42, .73, .37, 0, -.3),
      at(box(1.3, .14, .45, 0x696460), 1.12, .74, -.26, 0, .18),
    ];
    for (let i = 0; i < 6; i++) {
      hardware.push(at(cyl(.12, .12, .09, 7, 0x93724e), -1.55 + i * .26, .76, -.48 + (i % 2) * .16, Math.PI / 3));
    }
    place(hardware, yard.x, yard.y, yard.z, .19);

    // The matching carriage fittings belong to the original earned rear route.
    for (const [p, side] of [[sites.rearLanding, -1], [sites.flameLanding, 1]] as const) {
      place([
        at(box(.95, .24, 2.25, 0x695047), 0, .12, 0),
        at(box(.12, .22, 2.23, 0x697175), -.36, .18, 0),
        at(box(.12, .22, 2.23, 0x697175), .36, .18, 0),
        at(box(.72, .46, .82, 0x7c6350), 0, .47, -.13),
        at(box(.15, .31, .91, 0x616775), -.38, .71, -.13),
        at(box(.15, .31, .91, 0x616775), .38, .71, -.13),
      ], p.x + side * 1.45, p.y, p.z - 1.6, Math.PI / 2);
    }

    const p = sites.overlook;
    place([
      at(box(.5, .18, .24, 0xab8d62), -.8, .09, .8, 0, .1),
      at(box(.46, .18, .26, 0xab8d62), .46, .09, .7, 0, -.12),
    ], p.x, p.y, p.z);
  }
}
