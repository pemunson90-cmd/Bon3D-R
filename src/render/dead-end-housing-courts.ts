import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import {
  deadEndHousingPoint, HOUSING_WASH_CHECKED, HOUSING_WASH_ROUND, type DeadEndHousingAnchor,
} from '../sim/dead-end-housing-courts';
import { at, box, cyl, merge } from './geo';

const wood = 0x704c38;
const linen = 0xcac7ab;
const wet = 0x547c7b;
const tin = 0x8b8c80;

export class DeadEndHousingCourtsView {
  readonly group = new THREE.Group();
  private readonly tags: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>[] = [];

  constructor(game: Game) {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const fit = (name: DeadEndHousingAnchor, x: number, y: number, z: number, pieces: THREE.BufferGeometry[]) => {
      const anchor = deadEndHousingPoint(game.level, name);
      if (!anchor) return undefined;
      const mesh = new THREE.Mesh(merge(pieces), material);
      mesh.position.set(anchor.x + x, anchor.y + y, anchor.z + z);
      this.group.add(mesh);
      return mesh;
    };

    // The static bench and base below these fittings are the same solids the player walks around.
    fit('pegRoom', 2.65, .74, 0, [
      at(box(.76, .12, .58, linen), 0, .083, .81),
      at(box(.62, .074, .44, 0xa99e80), .03, .173, .77, 0, .07),
      at(box(.71, .105, .49, 0xbda37b), .025, .07, .16),
      at(box(.72, .11, .48, wet), 0, .061, -.48, 0, -.075),
      at(box(.034, .282, .44, wet), -.344, -.11, -.48),
    ]);
    fit('mangleCourt', -5.75, .86, -2.8, [
      at(cyl(.23, .23, 1.77, 12, wood), 0, .27, 0, Math.PI / 2),
      at(cyl(.17, .17, 1.77, 12, tin), 0, .55, 0, Math.PI / 2),
      at(box(.57, .79, .1, 0x4c4844), 0, .4, -.9),
      at(box(.57, .79, .1, 0x4c4844), 0, .4, .9),
      at(box(.06, .57, .06, wood), .23, .553, -.99, 0, 0, -.75),
    ]);
    fit('washRoom', 2.22, .68, .3, [
      at(box(.82, .024, 2.86, wet), 0, .013, 0),
      at(box(.10, .15, 3.13, 0x77756b), -.44, .07, 0),
      at(box(.10, .15, 3.13, 0x77756b), .44, .07, 0),
      at(box(.93, .15, .10, 0x77756b), 0, .07, 1.52),
      at(box(.93, .15, .10, 0x77756b), 0, .07, -1.52),
      at(box(.52, .089, .56, linen), .14, .16, -1.23, 0, -.1),
    ]);

    // Three reversible check tags hang beside the slate inside the peg room.
    const board = fit('pegRoom', -3.065, 1.55, -.18, [
      box(.1, .63, 1.27, wood), at(box(.104, .48, 1.13, 0x3f4640), -.008, 0, 0),
    ]);
    if (board) {
      for (let i = 0; i < 3; i++) {
        const tag = new THREE.Mesh(box(.066, .235, .176, 0xffffff),
          new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xa47a67 }));
        tag.position.set(.098, -.048, (i - 1) * .29);
        board.add(tag);
        this.tags.push(tag);
      }
    }
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    const run = game.activity?.id === HOUSING_WASH_ROUND ? game.activity : null;
    const checked = run ? run.stage - 1 : game.flags.has(HOUSING_WASH_CHECKED) ? this.tags.length : 0;
    this.tags.forEach((tag, i) => {
      tag.rotation.x = i < checked ? Math.PI / 12 : 0;
      tag.material.color.setHex(i < checked ? 0x93ac8e : 0xa47a67);
    });
  }
}
