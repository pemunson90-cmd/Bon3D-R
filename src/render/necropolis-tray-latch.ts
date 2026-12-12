import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { necropolisTrayLatchPose, TRAY_LATCH } from '../sim/necropolis-tray-latch';
import { at, box, cyl, merge } from './geo';

export class NecropolisTrayLatchView {
  readonly group = new THREE.Group();
  private readonly tray = new THREE.Group();
  private readonly fitted: THREE.Object3D;
  private readonly spare: THREE.Object3D;

  constructor() {
    const h = TRAY_LATCH.hinge, d = TRAY_LATCH.depth, w = TRAY_LATCH.span;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const model = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
    const copper = 0xaa794c, iron = 0x4e5552, brass = 0xd6b063;
    this.group.add(model([
      at(cyl(.095, .095, w + .15, 10, iron), h.x, h.y, h.z, 0, 0, Math.PI / 2),
      at(box(.22, .12, .22, iron), h.x + .49, h.y - .12, h.z - .17),
    ]));
    this.tray.position.set(h.x, h.y, h.z);
    this.tray.add(model([
      at(box(w, .11, d, copper), 0, 0, -d / 2),
      at(box(.085, .20, d, copper), -.57, .12, -d / 2),
      at(box(.085, .20, d, copper), .57, .12, -d / 2),
      at(box(w, .19, .09, copper), 0, .12, -d + .07),
      at(box(.69, .14, .47, iron), -.06, .13, -.67),
      at(box(.056, .17, .54, brass), -.27, .15, -.67),
      at(box(.056, .17, .54, brass), .16, .15, -.67),
      at(box(.27, .064, .14, iron), .41, .12, -.21),
    ]));
    const latch = () => model([
      box(.23, .08, .10, brass),
      at(box(.06, .07, .22, brass), .071, 0, -.064),
      at(cyl(.036, .036, .10, 8, iron), -.077, .021, 0, 0, 0, Math.PI / 2),
    ]);
    this.fitted = latch();
    this.fitted.position.set(.41, .188, -.24);
    this.tray.add(this.fitted);
    this.spare = latch();
    this.spare.position.set(TRAY_LATCH.spare.x, TRAY_LATCH.spare.y, TRAY_LATCH.spare.z);
    this.group.add(this.tray, this.spare);
    this.group.visible = false;
  }

  update(game: Game, title: boolean) {
    const state = necropolisTrayLatchPose(game);
    this.group.visible = !title && !!state;
    if (!state || title) return;
    this.tray.rotation.x = state.angle;
    this.fitted.visible = state.fitted;
    this.spare.visible = state.spare;
  }
}
