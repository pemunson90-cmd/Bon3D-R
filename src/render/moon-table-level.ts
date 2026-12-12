import * as THREE from 'three/webgpu';
import type { Collider } from '../sim/colliders';
import type { Game } from '../sim/game';
import { MOON_CASINO_ZONE } from '../sim/moon-casino';
import { MOON_TABLE_LEVELED, moonTableLevelSite } from '../sim/moon-table-level';
import { at, box, cyl, merge } from './geo';
import { textTexture } from './textures';

const iron = 0x545767;
const brass = 0xc49559;
const slate = 0x9d9aaa;
const black = 0x30323e;

function follow(mesh: THREE.Object3D, col: Collider) {
  mesh.position.copy(col.c);
  mesh.rotation.set(col.pitch, col.yaw, 0, 'YXZ');
}

export class MoonTableLevelView {
  readonly group = new THREE.Group();
  private readonly site: ReturnType<typeof moonTableLevelSite>;
  private readonly deck = new THREE.Group();
  private readonly drawbar = new THREE.Group();
  private readonly feet: THREE.Mesh[] = [];
  private readonly bubble: THREE.Mesh;
  private readonly strikeMark: THREE.Mesh;

  constructor(game: Game) {
    this.site = moonTableLevelSite(game.level);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const axis = new THREE.MeshBasicMaterial({ color: 0xf7daa1 });
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(.048, 10, 6), axis);
    this.bubble.scale.set(1, .45, 1.8);
    const label = textTexture('FEET FLUSH', { bg: '#393128', fg: '#f3d493' });
    this.strikeMark = new THREE.Mesh(new THREE.PlaneGeometry(.92, .19), new THREE.MeshBasicMaterial({ map: label }));
    if (!this.site) return;

    const { table, drawbar, feet } = this.site;
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const top = [
      box(table.h.x * 2, table.h.y * 2, table.h.z * 2, slate),
      at(box(table.h.x * 1.89, .05, .035, iron), 0, -.04, table.h.z - .015),
      at(box(.068, .033, 1.20, black), table.h.x - .26, table.h.y + .016, 0),
      ...[-.46, 0, .46].map(z => at(box(.24, .024, .021, brass), table.h.x - .26, table.h.y + .024, z)),
    ];
    this.deck.add(mesh(top), this.bubble, this.strikeMark);
    this.strikeMark.position.set(-.8, -.018, table.h.z + .01);
    this.drawbar.add(mesh([
      box(drawbar.h.x * 2, drawbar.h.y * 2, drawbar.h.z * 2, iron),
      at(box(.70, .14, .065, brass), 0, .14, drawbar.h.z - .025),
      ...[-.26, .26].map(x => at(cyl(.062, .062, .28, 9, brass), x, .49, drawbar.h.z - .034)),
    ]));

    for (const foot of feet) {
      const shaft = mesh([box(1, 1, 1, iron)]);
      this.feet.push(shaft);
      const shoe = mesh([box(foot.h.x * 2.5, .055, foot.h.z * 2.4, brass)]);
      shoe.position.set(foot.c.x, foot.c.y - foot.h.y + .0275, foot.c.z);
      this.group.add(shaft, shoe);
    }
    this.group.add(this.deck, this.drawbar);
    this.update(game, false);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title && game.zone === MOON_CASINO_ZONE && !!this.site;
    if (!this.group.visible || !this.site) return;

    const { table, drawbar, feet } = this.site;
    follow(this.deck, table);
    follow(this.drawbar, drawbar);
    for (const [i, foot] of feet.entries()) {
      const mesh = this.feet[i];
      follow(mesh, foot);
      mesh.scale.set(foot.h.x * 2, foot.h.y * 2, foot.h.z * 2);
    }
    this.bubble.position.set(table.h.x - .26, table.h.y + .066, -table.sp * 3.7);
    this.strikeMark.visible = game.flags.has(MOON_TABLE_LEVELED);
  }
}
