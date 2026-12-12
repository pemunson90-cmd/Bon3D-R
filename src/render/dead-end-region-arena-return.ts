import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import { deadEndArenaReturnSites, SPECTATOR_PLAN } from '../sim/dead-end-region-arena-return';
import { at, box, cyl, merge } from './geo';
import { descentDetails, footWalkInlays, galleryPierDetails, shutterFace, ticketCutDetails } from './dead-end-region-arena-return-art';

export class DeadEndArenaReturnView {
  readonly group = new THREE.Group();
  private readonly sites: ReturnType<typeof deadEndArenaReturnSites>;
  private readonly panel = new THREE.Group();
  private readonly weights = new THREE.Group();

  constructor(level: Level) {
    this.sites = deadEndArenaReturnSites(level);
    if (!this.sites) return;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const add = (parent: THREE.Group, parts: THREE.BufferGeometry[], x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(merge(parts), mat);
      mesh.position.set(x, y, z);
      parent.add(mesh);
    };
    const { shutter, guard, launch, catchDeck, ticketCut, crank } = this.sites;
    const iron = 0x525961, bronze = 0xa9885c, pale = 0xa1a8a5;

    add(this.panel, shutterFace(shutter.h.x * 2, shutter.h.y * 2, shutter.h.z * 2), 0, 0, 0);
    this.group.add(this.panel, this.weights);
    for (const side of [-1, 1]) {
      const x = shutter.c.x + side * 4.01;
      add(this.group, [
        box(.12, 5.35, .18, iron),
        at(cyl(.34, .34, .17, 11, bronze), 0, 2.48, 0, 0, 0, Math.PI / 2),
      ], x, guard.y + 3.30, shutter.c.z);
      // The weight runs down the face of the stone jamb as the panel rises.
      add(this.group, [
        box(.15, 4.42, .065, iron),
        at(box(.28, .15, .10, iron), 0, 2.27),
      ], shutter.c.x + side * 4.52, guard.y + 2.70, shutter.c.z + .34);
      add(this.weights, [
        box(.26, .50, .10, iron),
        at(box(.26, .085, .11, bronze), 0, .15),
      ], shutter.c.x + side * 4.52, 0, shutter.c.z + .40);
    }
    add(this.group, galleryPierDetails(), shutter.c.x, guard.y, shutter.c.z);
    add(this.group, [
      at(cyl(.21, .21, .09, 11, bronze), 0, .66, 0, Math.PI / 2),
      at(box(.08, .04, .15, iron), .15, .66, .07),
    ], crank.x, crank.y + .62, crank.z + .19);

    add(this.group, [
      at(box(.16, .012, 2.55, pale), 4.90, .008, .72),
      at(box(.08, .012, 2.55, bronze), 4.65, .008, .72),
    ], launch.x, launch.y + .055, launch.z);
    add(this.group, [
      at(box(.20, .014, 4.8, pale), -4.65, .008, -.30),
      at(box(.09, .012, 4.8, bronze), -4.42, .007, -.30),
    ], catchDeck.x, catchDeck.y, catchDeck.z);
    add(this.group, descentDetails(launch, catchDeck), 0, 0, 0);
    const [, footWalk] = SPECTATOR_PLAN.roads;
    add(this.group, footWalkInlays(footWalk), 0, 0, 0);
    add(this.group, ticketCutDetails(), ticketCut.x, ticketCut.y, ticketCut.z);
    this.update();
  }

  update() {
    if (!this.sites) return;
    const { shutter, guard } = this.sites;
    this.panel.position.copy(shutter.c);
    const travel = shutter.c.y - (guard.y + 2.35);
    this.weights.position.y = guard.y + 3.89 - travel;
  }
}
