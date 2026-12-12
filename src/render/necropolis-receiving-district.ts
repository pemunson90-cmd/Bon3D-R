import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { RECEIVING_BRIDGE_OPEN, RECEIVING_DRAWBAR } from '../sim/necropolis-receiving-district';
import { at, box, cyl, merge } from './geo';

export class NecropolisReceivingView {
  readonly group = new THREE.Group();
  private readonly bridge = new THREE.Group();
  private readonly drawbar: THREE.Mesh;

  constructor(game: Game) {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    // The three bridge solids also define the moving deck and its two edge rails.
    for (const { flag, col } of game.level.rootWalks) {
      if (flag !== RECEIVING_BRIDGE_OPEN) continue;
      const wood = col.mat === 'plank';
      const mesh = new THREE.Mesh(box(col.h.x * 2, col.h.y * 2, col.h.z * 2, wood ? 0xb59b78 : 0x95664a), mat);
      mesh.position.set(col.c.x, col.c.y, col.c.z);
      mesh.rotation.set(col.pitch, col.yaw, 0, 'YXZ');
      this.bridge.add(mesh);
      if (wood) {
        const strips: THREE.BufferGeometry[] = [];
        for (let x = -col.h.x + .65; x < col.h.x; x += 1.05) {
          strips.push(at(box(.055, .025, col.h.z * 1.92, 0x77604e), x, col.h.y + .012, 0));
        }
        mesh.add(new THREE.Mesh(merge(strips), mat));
      }
    }
    this.drawbar = new THREE.Mesh(merge([
      at(box(.46, .68, 1.46, 0x666b70), 0, .34, 0),
      ...[-.46, .46].map(z => at(box(.16, .5, .14, 0x906848), 0, .76, z)),
      ...[-.46, .46].map(z => at(cyl(.064, .064, .42, 8, 0xe3c595), .06, 1.15, z, 0, 0, Math.PI / 2)),
    ]), mat);
    const arrow = new THREE.Mesh(merge([
      at(box(.45, .025, .08, 0xecd59e), .71, .015, 0),
      at(box(.18, .025, .065, 0xecd59e), .9, .015, -.055, 0, -.6),
      at(box(.18, .025, .065, 0xecd59e), .9, .015, .055, 0, .6),
    ]), mat);
    arrow.position.set(RECEIVING_DRAWBAR.start.x, RECEIVING_DRAWBAR.start.y, RECEIVING_DRAWBAR.start.z + 1.06);
    this.group.add(this.bridge, this.drawbar, arrow);
    this.update(game);
  }

  update(game: Game) {
    const p = game.player.pos;
    this.group.visible = p.x > 57 && p.x < 196 && p.z > -133 && p.z < -35;
    this.bridge.visible = game.flags.has(RECEIVING_BRIDGE_OPEN);
    const start = RECEIVING_DRAWBAR.start;
    this.drawbar.position.set(start.x + game.grips.amount(RECEIVING_DRAWBAR), start.y, start.z);
  }
}
