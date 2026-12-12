import * as THREE from 'three/webgpu';
import { ROOF_ROUND, ROOF_TICKETS } from '../sim/dead-end-work-rounds';
import type { Game } from '../sim/game';
import { box, at, merge } from './geo';

export class DeadEndTicketWallet {
  readonly mesh = new THREE.Mesh(merge([
    at(box(.48, .32, .13, 0x823f27), 0, 0, 0), at(box(.4, .12, .04, 0xe3d3a2), 0, .16, .005),
    at(box(.13, .10, .03, 0xd5a853), 0, .03, .083),
  ]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  private readonly round;
  constructor(game: Game) { this.round = game.level.activities.find(a => a.id === ROOF_ROUND)!; }
  update(game: Game, hero: THREE.Object3D, title: boolean) {
    const carried = game.activity?.id === ROOF_ROUND;
    this.mesh.visible = !title && (carried || game.zone === 'town');
    if (!this.mesh.visible) return;
    if (carried) {
      hero.updateWorldMatrix(true, false);
      this.mesh.position.set(.37, .34, -.16).applyMatrix4(hero.matrixWorld);
      this.mesh.rotation.y = hero.rotation.y;
    } else {
      const stages = this.round.stages;
      const pos = stages[game.flags.has(ROOF_TICKETS) ? stages.length - 1 : 0].pos;
      this.mesh.position.set(pos.x, pos.y + .22, pos.z);
      this.mesh.rotation.y = Math.PI / 2;
    }
  }
}
