import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { PUB_CASK_RETURN as layout, pubCaskReturnTarget } from '../sim/dead-end-pub-cask-return';
import { at, box, cyl, merge } from './geo';

const oak = 0x79513c, endGrain = 0x9a7150, iron = 0x48454a;
const copper = 0xac7953, chalk = 0xd5c29c;

export class DeadEndPubCaskReturnView {
  readonly group = new THREE.Group();
  private readonly cradle = new THREE.Group();
  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true });

  constructor(level: Level) {
    const target = pubCaskReturnTarget(level);
    if (!target) return;
    const { start, length, half } = layout;
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), this.material);

    const parked = start.x + length;
    const track = mesh([
      ...[-.44, .44].map(z => at(box(length + 2.08, .022, .081, iron), (start.x + parked) / 2, start.y + .012, start.z + z)),
      ...[-.44, .44].map(z => at(box(.14, .078, .19, copper), parked + 1.04, start.y + .041, start.z + z)),
      // Flat pull-side arrow. The public and stock approaches stay plain.
      ...[-1, 1].map(side => at(box(.43, .026, .071, chalk), start.x + 1.49, start.y + .014,
        start.z + side * .113, 0, side * .56)),
      at(box(.60, .023, .075, chalk), start.x + 1.05, start.y + .012, start.z),
      ...[-1, 1].map(side => at(box(.24, .025, .52, copper), parked, start.y + .013, start.z + side * .79)),
    ]);
    const beam = (width: number, height: number, depth: number, color: number, x: number, y: number, z: number) =>
      at(box(width, height, depth, color), x, y, z);
    const body = mesh([
      beam(2 * half.x, .17, 2 * half.z, oak, 0, .085, 0),
      ...[-.44, .44].map(z => beam(1.96, .14, .19, iron, 0, .071, z)),
      ...[-.65, .64].map(x => beam(.22, .34, 1.07, oak, x, .24, 0)),
      // A cask laid endwise across the cradle, with the bung over the drain side.
      at(cyl(.445, .445, 1.62, 12, oak, endGrain), -.06, .68, 0, 0, 0, Math.PI / 2),
      at(cyl(.458, .458, .53, 12, oak), -.06, .68, 0, 0, 0, Math.PI / 2),
      ...[-.69, -.37, .27, .61].map(x => at(cyl(.466, .466, .074, 12, iron), x, .68, 0, 0, 0, Math.PI / 2)),
      at(cyl(.108, .108, .033, 9, copper), .77, .59, .16, 0, 0, Math.PI / 2),
      ...[-.32, .32].map(z => beam(.12, .95, .095, iron, .96, .65, z)),
      beam(.15, .10, .79, copper, .982, 1.15, 0),
    ]);
    this.cradle.add(body);
    this.cradle.position.set(start.x, start.y, start.z);
    this.group.add(track, this.cradle);
  }

  update(game: Game, title: boolean) {
    const target = pubCaskReturnTarget(game.level);
    this.group.visible = !title && !!target;
    if (!target?.solid) return;
    this.cradle.position.set(target.solid.c.x, layout.start.y, target.solid.c.z);
  }
}
