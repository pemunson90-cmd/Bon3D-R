import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { deadEndWestBankSites } from '../sim/dead-end-west-bank';
import { WEST_BANK_POSTED } from '../sim/dead-end-west-bank-interact';
import { at, box, merge } from './geo';

export class DeadEndWestBankView {
  readonly group = new THREE.Group();
  private readonly stored = new THREE.Group();
  private readonly posted: THREE.Mesh[] = [];

  constructor(game: Game) {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const slat = merge([
      box(.9, .17, .078, 0xbda06d),
      at(box(.34, .034, .027, 0x393932), -.09, 0, .047),
      at(box(.19, .034, .027, 0x393932), .1, -.034, .048, 0, 0, .43),
      at(box(.19, .034, .027, 0x393932), .1, .034, .048, 0, 0, -.43),
    ]);
    this.group.visible = false;
    const s = deadEndWestBankSites(game.level);
    if (!s) return;
    this.stored.position.set(s.bench.x, s.bench.y + .845, s.bench.z);
    this.stored.rotation.x = -Math.PI / 2;
    for (const [x, layer] of [[-.15, 0], [.15, 1]] as const) {
      const loose = new THREE.Mesh(slat, material);
      loose.position.set(x, layer * .07, layer * .07);
      this.stored.add(loose);
    }
    this.group.add(this.stored);
    for (const [point, yaw, side] of [[s.board, -Math.PI / 2, 1], [s.catchBoard, Math.PI / 2, -1]] as const) {
      const bracket = new THREE.Mesh(merge([
        at(box(.13, 1.37, .13, 0x685649), 0, .68, 0),
        at(box(1.02, .38, .105, 0x806e57), 0, 1.23, 0),
        at(box(.49, .078, .035, 0x897c66), 0, 1.12, .066),
      ]), material);
      const arrow = new THREE.Mesh(slat, material);
      arrow.position.set(0, 1.28, .068);
      arrow.scale.x = side;
      bracket.position.set(point.x, point.y, point.z);
      bracket.rotation.y = yaw;
      bracket.add(arrow);
      this.group.add(bracket);
      this.posted.push(arrow);
    }
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    const posted = game.flags.has(WEST_BANK_POSTED);
    this.stored.visible = !posted;
    for (const arrow of this.posted) arrow.visible = posted;
  }
}
