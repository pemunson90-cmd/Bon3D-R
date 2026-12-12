import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { moonBalanceDisplay, MOON_BALANCE_TABLE } from '../sim/moon-casino-table';
import { at, box, cyl } from './geo';

const finishes: Readonly<Record<string, number>> = {
  plaster2: 0xe8daba, belfry: 0x655b76, iron: 0x728094, copper: 0xc98657,
};

export class BalanceTableView {
  readonly group = new THREE.Group();
  private readonly needle = new THREE.Group();
  private readonly playerDiscs = [0, 1].map(() =>
    new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .13, 16), new THREE.MeshLambertMaterial()));
  private readonly house = new THREE.Mesh(cyl(.36, .4, 1, 12, 0xb5a579),
    new THREE.MeshLambertMaterial({ vertexColors: true }));

  constructor() {
    const { x, z, topY } = MOON_BALANCE_TABLE;
    this.group.position.set(x, topY, z);
    const metal = new THREE.MeshLambertMaterial({ vertexColors: true });
    const face = new THREE.Mesh(cyl(.35, .35, .055, 18, 0xe6d5b1), metal);
    face.rotation.x = Math.PI / 2;
    face.position.set(0, .67, .53);
    this.needle.position.set(0, .67, .487);
    this.needle.add(new THREE.Mesh(at(box(.035, .26, .035, 0x863f33), 0, .11), metal));
    this.group.add(face, this.needle, this.house, ...this.playerDiscs);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title && game.zone === 'moon_casino';
    if (!this.group.visible) return;
    const load = moonBalanceDisplay(game);
    this.house.visible = !!load;
    let weight = 0;
    for (const [i, mesh] of this.playerDiscs.entries()) {
      const disc = load?.discs[i];
      mesh.visible = !!disc;
      if (!disc) continue;
      mesh.material.color.setHex(finishes[disc.material]);
      mesh.scale.set(disc.radius, 1, disc.radius);
      mesh.position.set(-1.22, .32 + i * .13, .68);
      weight += disc.weight;
    }
    if (load) {
      const height = load.house * .065;
      this.house.scale.y = height;
      this.house.position.set(1.22, .25 + height / 2, .68);
    }
    this.needle.rotation.z = load ? THREE.MathUtils.clamp((weight - load.house) * .12, -.84, .84) : 0;
  }
}
