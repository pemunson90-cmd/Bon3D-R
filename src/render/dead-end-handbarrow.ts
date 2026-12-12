import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { BARROW, deadEndHandbarrowView } from '../sim/dead-end-handbarrow';
import { at, box, cyl, merge, torus } from './geo';

const plank = 0x9b7149;
const iron = 0x535654;
const cloth = 0xa59169;

export class DeadEndHandbarrowView {
  readonly group = new THREE.Group();
  private readonly barrows;

  constructor(game: Game) {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.group.visible = false;
    const body = merge([
      at(box(.87, .12, 1.27, plank), 0, .54, -.01),
      at(box(.068, .17, 1.21, plank), -.43, .63, -.02),
      at(box(.068, .17, 1.21, plank), .43, .63, -.02),
      at(box(.84, .17, .071, plank), 0, .63, .61),
      at(box(.94, .095, .092, iron), 0, .36, .31),
      at(box(.11, .11, .62, plank), -.31, .52, -.78),
      at(box(.11, .11, .62, plank), .31, .52, -.78),
      at(box(.11, .34, .11, iron), -.35, .22, -.48),
      at(box(.11, .34, .11, iron), .35, .22, -.48),
    ]);
    const wheel = merge([
      at(torus(BARROW.wheelRadius - .04, .048, iron, Math.PI * 2, 5, 14), 0, 0, 0, 0, Math.PI / 2),
      at(cyl(.064, .064, .11, 8, iron), 0, 0, 0, 0, 0, Math.PI / 2),
      box(.063, BARROW.wheelRadius * 1.75, .041, plank),
      box(.063, .041, BARROW.wheelRadius * 1.75, plank),
    ]);
    const baleGeo = merge([
      at(box(.69, .4, .52, cloth), 0, .2, 0),
      at(box(.035, .417, .535, 0x665638), -.19, .202, 0),
      at(box(.035, .417, .535, 0x665638), .19, .202, 0),
      at(box(.18, .078, .11, 0xc4b89b), .01, .409, .06),
    ]);
    this.barrows = deadEndHandbarrowView(game).map(({ id }) => {
      const frame = new THREE.Group();
      frame.add(new THREE.Mesh(body, material));
      const wheels = [-1, 1].map(side => {
        const mesh = new THREE.Mesh(wheel, material);
        mesh.position.set(side * .435, BARROW.wheelRadius, .31);
        frame.add(mesh);
        return mesh;
      });
      const brake = new THREE.Group();
      brake.position.set(.35, .55, -.57);
      const grip = new THREE.Mesh(merge([
        at(box(.052, .45, .051, iron), 0, .2, 0),
        at(box(.14, .07, .087, plank), .01, .425, 0),
      ]), material);
      brake.add(grip);
      frame.add(brake);
      const bale = new THREE.Mesh(baleGeo, material);
      this.group.add(frame, bale);
      return { id, frame, wheels, brake, bale };
    });
  }

  update(game: Game, hero: THREE.Object3D, title: boolean) {
    this.group.visible = !title;
    if (title) return;
    for (const state of deadEndHandbarrowView(game)) {
      const view = this.barrows.find(barrow => barrow.id === state.id);
      if (!view) continue;
      view.frame.position.set(state.pos.x, state.pos.y, state.pos.z);
      view.frame.rotation.y = state.yaw;
      for (const wheel of view.wheels) wheel.rotation.x = state.s / BARROW.wheelRadius;
      view.brake.rotation.x = state.braked ? -.64 : .31;
      view.bale.visible = state.cargo !== 'held' || (game.zone === 'town' && game.deadT <= 0);
      if (state.cargo === 'aboard') {
        view.bale.position.set(state.pos.x, state.pos.y + BARROW.loadY, state.pos.z);
        view.bale.rotation.y = state.yaw;
      } else if (state.cargo === 'held') {
        hero.updateWorldMatrix(true, false);
        view.bale.position.set(0, game.player.form === 'upright' ? .47 : .18, .51).applyMatrix4(hero.matrixWorld);
        view.bale.rotation.y = hero.rotation.y;
      } else {
        view.bale.position.set(state.loose.x, state.loose.y, state.loose.z);
        view.bale.rotation.y = state.cargo === 'empty' ? .08 : .56;
      }
    }
  }
}
