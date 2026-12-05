import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { CK_GALLEY } from '../sim/coast-galley';
import { at, box, cyl, sph, torus, merge } from './geo';

export class CoastGalleyView {
  readonly group = new THREE.Group();
  private readonly mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly mother = new THREE.Group();
  private readonly arms: THREE.Group[] = [];
  private readonly lids: THREE.Group[] = [];
  private readonly returnRack: THREE.Mesh;
  constructor(game: Game) {
    const add = (parts: THREE.BufferGeometry[], x: number, y: number, z: number, parent = this.group) => {
      const mesh = new THREE.Mesh(merge(parts), this.mat); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
    };
    add([at(cyl(1.1, .8, 1.2, 12, 0x809c9b), 0, .6, 0), at(torus(1.1, .1, 0xe1d2ae), 0, 1.2, 0, Math.PI / 2), at(sph(1.05, 0xd9bc8a), 0, 1.5, 0, 0, 0, 0, 1, 1.2, .8), at(sph(.7, 0xdfc99f), 0, 2.55, .15, 0, 0, 0, 1.15, .8, .8), at(box(.6, .45, .12, 0x7b8981), 0, 2.2, .73)], 0, 0, 0, this.mother);
    for (const side of [-1, 1]) {
      add([at(sph(.12, 0x3f4a45), side * .28, 2.65, .72), at(cyl(.07, .09, .6, 5, 0xcab38a), side * .34, 3.15, .05, 0, 0, -side * .2)], 0, 0, 0, this.mother);
      const arm = new THREE.Group(); add([at(cyl(.15, .24, 1.4, 6, 0xd5b78a), 0, -.6, 0), at(sph(.25, 0xe0c799), 0, -1.25, .05)], 0, 0, 0, arm); arm.position.set(side * .9, 2.1, .1); this.mother.add(arm); this.arms.push(arm);
    }
    for (let i = 0; i < 6; i++) add([sph(.065, 0x86906a)], -.4 + i * .16, 1.6 + i % 3 * .13, .82, this.mother);
    this.mother.position.set(1262, 0, 420); this.mother.rotation.y = -Math.PI / 2; this.group.add(this.mother);
    // The bins stand behind their actual rat homes; the resident opens and closes them.
    for (const [x, y, z] of [[1266, 0, 387], [1289, 0, 400], [1308, 3, 368]]) {
      add([at(cyl(1.6, 1.3, 2.2, 10, 0x89745a), 0, 1.1, 0), at(torus(1.6, .1, 0xb2a17e), 0, 2.2, 0, Math.PI / 2)], x, y, z);
      const lid = new THREE.Group(); add([at(cyl(1.65, 1.65, .14, 10, 0xa58d69), 0, 0, 1.5), at(box(.65, .2, .25, 0x605d4b), 0, .15, 1.5)], 0, 0, 0, lid); lid.position.set(x, y + 2.2, z - 1.5); this.group.add(lid); this.lids.push(lid);
    }
    add([at(cyl(3.1, 2.2, 2.1, 14, 0x819e9d), 0, 1.05, 0), at(torus(3.1, .18, 0xd4d4b4), 0, 2.1, 0, Math.PI / 2), at(cyl(2.8, 2.8, .08, 12, 0xb99a71), 0, 2.03, 0)], 1257, 0, 385);
    for (const [x, z] of [[1258, 366], [1290, 420], [1315, 391]]) {
      for (let y = .6; y < 4.8; y += 1.2) add([at(box(4.3, 1.15, 5.3, 0xb9aa8a), 0, 0, 0), at(box(4.35, .12, 5.35, 0x8c967a), 0, .2, 0)], x, y, z);
    }
    for (const x of [1272, 1276, 1280]) add([at(box(3.2, 1.05, 5.6, 0xb4b197), 0, .5, 0), at(box(3.25, .14, 5.65, 0x65867f), 0, .62, 0)], x, 2.05, 404.5);
    // The high return is rendered from its actual flag-controlled collider.
    const route = game.level.rootWalks.find(w => w.flag === CK_GALLEY.done)!.col;
    this.returnRack = new THREE.Mesh(box(route.h.x * 2, route.h.y * 2, route.h.z * 2, 0xb39871), this.mat);
    this.returnRack.position.set(route.c.x, route.c.y, route.c.z); this.returnRack.rotation.set(route.pitch, route.yaw, 0, 'YXZ'); this.group.add(this.returnRack);
    for (const [x, z] of [[1300, 358], [1313, 360], [1313, 378]]) add([at(sph(1.6, 0xd1ae75), 0, .6, 0, 0, 0, 0, 1, .4, 1.4), ...[-.6, 0, .6].map(d => at(box(.12, .03, 1.8, 0x9f7d52), d, 1.2, 0, 0, .3))], x, 3, z);
    add([at(box(1.4, .2, 28, 0x8b755b), 0, 0, 0), at(box(.12, 3, .12, 0x8b755b), 0, -1.5, -13), at(box(.12, 3, .12, 0x8b755b), 0, -1.5, 13)], 1318, 9, 373);
  }
  update(game: Game, time: number) {
    const active = game.flags.has(CK_GALLEY.active), done = game.flags.has(CK_GALLEY.done);
    this.lids.forEach(lid => { lid.rotation.x = active ? -1.15 : 0; });
    this.returnRack.visible = done;
    this.arms.forEach((arm, i) => { arm.rotation.z = done ? (i ? -.6 : .6) + Math.sin(time * 2.8 + i * Math.PI) * .2 : active ? (i ? -2 : 2) : (i ? -.2 : .2); });
    this.mother.scale.y = done ? 1.04 + Math.sin(time * 1.3) * .025 : 1;
  }
}
