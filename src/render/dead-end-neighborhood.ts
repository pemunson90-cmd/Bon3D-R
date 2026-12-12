import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { NEIGHBORHOOD_WASH_DONE, NEIGHBORHOOD_WASH_ROUND } from '../sim/dead-end-neighborhood';
import { at, box, cyl, merge } from './geo';

/** The basin and rack read as working fixtures. Only the basket moves with the activity. */
export class DeadEndNeighborhoodView {
  readonly group = new THREE.Group();
  private readonly basket = new THREE.Mesh(merge([
    at(cyl(.29, .22, .29, 10, 0x916546), 0, .145, 0),
    at(cyl(.3, .3, .056, 10, 0xbd8c57), 0, .287, 0),
    at(box(.35, .09, .33, 0xd8d3a9), .015, .313, .02, 0, .14, .07),
    at(box(.24, .07, .31, 0x9eae96), -.03, .385, .01, 0, -.16),
  ]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  private readonly round;

  constructor(game: Game) {
    this.round = game.level.activities.find(activity => activity.id === NEIGHBORHOOD_WASH_ROUND);
    if (!this.round) return;
    this.group.add(this.basket);
    const trough = game.level.colliders.find(c => c.id === 'de_neighborhood_soak_trough');
    if (trough) {
      const water = new THREE.Mesh(merge([
        box(3.97, .027, 1.37, 0x688887),
        at(box(4.28, .12, .15, 0xa89a81), 0, .045, -.805),
        at(box(4.28, .12, .15, 0xa89a81), 0, .045, .805),
        at(box(.16, .12, 1.5, 0xa89a81), -2.06, .045, 0),
        at(box(.16, .12, 1.5, 0xa89a81), 2.06, .045, 0),
      ]), new THREE.MeshLambertMaterial({ vertexColors: true }));
      water.position.set(trough.c.x, trough.c.y + trough.h.y, trough.c.z);
      this.group.add(water);
    }
  }

  update(game: Game, hero: THREE.Object3D, title: boolean) {
    this.group.visible = !title;
    if (title || !this.round) return;
    if (game.activity?.id === NEIGHBORHOOD_WASH_ROUND) {
      hero.updateWorldMatrix(true, false);
      this.basket.position.set(.51, game.player.form === 'upright' ? .66 : .15, .23).applyMatrix4(hero.matrixWorld);
      this.basket.rotation.y = hero.rotation.y;
      return;
    }
    const saved = game.flags.has(NEIGHBORHOOD_WASH_DONE);
    const stage = this.round.stages[saved ? 2 : 0].pos;
    if (saved) this.basket.position.set(stage.x + 1.05, stage.y + .88, stage.z);
    else this.basket.position.set(stage.x + .4, stage.y + .78, stage.z - 1.25);
    this.basket.rotation.y = saved ? Math.PI / 2 : .31;
  }
}
