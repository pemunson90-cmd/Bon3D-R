import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { MOON_FREIGHT_CHOCK, moonFreightDisplay } from '../sim/moon-service-freight';
import { MOON_CASINO_ZONE } from '../sim/moon-casino';
import { at, box, cyl, merge } from './geo';

export class MoonFreightView {
  readonly group = new THREE.Group();
  private readonly cradle: THREE.Mesh;
  private readonly blank: THREE.Mesh;
  private readonly chock: THREE.Mesh;

  constructor() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const copper = 0xa47955, iron = 0x575e70;
    const frame = [
      at(box(1.94, .23, 2.12, copper), 0, .55, 0),
      at(box(1.79, .16, 1.92, 0x534535), 0, .68, 0),
    ];
    for (const side of [-1, 1]) {
      frame.push(at(box(.12, .18, 2.16, iron), side * .97, .53, 0));
      for (const z of [-.77, .77]) {
        frame.push(at(cyl(.25, .25, .16, 12, iron), side * .95, .25, z, 0, 0, Math.PI / 2));
        frame.push(at(cyl(.065, .065, .19, 9, copper), side * .97, .25, z, 0, 0, Math.PI / 2));
      }
    }
    this.cradle = new THREE.Mesh(merge(frame), mat);
    this.blank = new THREE.Mesh(merge([
      at(cyl(.84, .89, .29, 19, 0x9c97a0, 0x5c5866), 0, .145, 0),
      at(cyl(.64, .64, .016, 19, 0xb5a9aa), 0, .298, 0),
    ]), mat);
    this.chock = new THREE.Mesh(merge([
      at(box(.12, .7, .12, copper), 0, .31, 0),
      at(box(.3, .09, .1, 0xd2aa6a), 0, .66, 0),
    ]), mat);
    this.chock.position.copy(MOON_FREIGHT_CHOCK);
    this.chock.position.y += .76;
    this.group.add(this.cradle, this.blank, this.chock);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title && game.zone === MOON_CASINO_ZONE;
    if (!this.group.visible) return;
    const { cradle, blank, chockRaised } = moonFreightDisplay(game);
    this.cradle.position.copy(cradle.pos);
    this.cradle.rotation.set(cradle.pitch, cradle.yaw, 0, 'YXZ');
    this.blank.position.copy(blank);
    this.blank.rotation.set(cradle.pitch, cradle.yaw, 0, 'YXZ');
    this.chock.rotation.x = chockRaised ? -.56 : .57;
  }
}
