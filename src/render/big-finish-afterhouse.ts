import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { GB_RECONCILED } from '../sim/great-beyond-finale';
import type { Level } from '../sim/level';
import {
  AFTERHOUSE, AFTERHOUSE_RACK_DOCKED, bigFinishAfterhousePoint, bigFinishAfterhouseTarget,
} from '../sim/big-finish-afterhouse';
import { at, box, cyl, merge } from './geo';

const pine = 0x987b57, iron = 0x424750, copper = 0xad784e;
const canvas = 0x9d4a58, linen = 0xd1bb8c, dye = 0x41666a, shadow = 0x51465c;

export class BigFinishAfterhouseView {
  readonly group = new THREE.Group();
  private readonly rack = new THREE.Group();
  private readonly hanging = new THREE.Group();
  private readonly folded = new THREE.Group();
  private readonly sorted = new THREE.Group();

  constructor(level: Level) {
    if (!bigFinishAfterhouseTarget(level)) return;
    const { rack, fascia, canvas: peg } = AFTERHOUSE;
    const origin = bigFinishAfterhousePoint(0, 0, 0);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const timber = (x: number, h: number, z: number, w: number, height: number, d: number, color: number) =>
      at(box(w, height, d, color), x, h, z);

    // Built-in drainage and narrow runners occupy the same lane as the working rack.
    const pullZ = rack.z + 1.31;
    const stopZ = rack.z + rack.travel;
    const fittings = [
      ...[-.59, .59].map(x => timber(rack.x + x, .020, (rack.z + stopZ) / 2, .098, .034, rack.travel + 2 * rack.half.z, iron)),
      ...[-.59, .59].map(x => timber(rack.x + x, .052, stopZ + rack.half.z + .06, .23, .095, .133, copper)),
      timber(rack.x, .022, pullZ - .19, .070, .023, .46, linen),
      ...[-1, 1].map(side => at(box(.065, .025, .42, linen), rack.x + side * .14, .023, pullZ + .11, 0, -.78 * side)),
      timber(-1.25, .014, 44.45, .20, .025, 2.9, iron),
      ...[43.3, 43.68, 44.06, 44.44, 44.82, 45.20, 45.58].map(z => timber(-1.25, .031, z, .23, .020, .075, copper)),
      ...[-7.46, -2.59].map(x => timber(x, 1.52, fascia.z + .34, .14, 3.04, .22, copper)),
      // Low objects on the west bench stay inside its footprint.
      timber(-9.71, 1.14, 42.0, 1.32, .12, .57, dye),
      timber(-9.8, 1.22, 42.0, 1.05, .10, .44, linen),
      at(cyl(.23, .17, .32, 8, iron), -9.8, 1.24, 44.37),
      at(cyl(.28, .20, .40, 9, copper), -9.71, 1.29, 44.94),
      ...[-1, 1].map(side => timber(peg.x + side * .63, 2.77, peg.z + .28, .13, .35, .25, iron)),
      timber(peg.x, 2.82, peg.z, 1.53, .11, .11, pine),
    ];
    for (const x of [-7.93, -.64]) {
      fittings.push(timber(x, 3.05, 36.31, .25, .34, .29, iron));
      fittings.push(timber(x, 2.79, 36.25, .21, .24, .21, copper));
    }
    this.group.position.set(origin.x, origin.y, origin.z);
    this.group.add(mesh(fittings));

    // Humble striped canvas announces work at the arcade mouth after the reunion.
    this.folded.add(mesh([at(cyl(.15, .15, 1.24, 8, shadow, dye), peg.x, 2.78, peg.z - .025, 0, 0, Math.PI / 2)]));
    const drape = (center: number, col: number) => at(box(.21, 1.45, .087, col),
      peg.x + center * .203, 2.07 + .05 * Math.abs(center), peg.z - .033 + .017 * Math.abs(center), 0, -.075 * center);
    this.hanging.add(mesh([-3, -2, -1, 0, 1, 2, 3].map(i => drape(i, Math.abs(i) === 2 ? linen : canvas))));
    this.sorted.add(mesh([
      timber(-9.77, 1.20, 43.0, 1.09, .23, .69, linen),
      timber(-9.72, 1.36, 43.0, .98, .13, .59, canvas),
      timber(-9.4, 1.29, 43.0, .08, .40, .61, copper),
    ]));

    // Small flats tilt inside the moving box; the front handles share its travel.
    this.rack.add(mesh([
      timber(0, .23, 0, 2 * rack.half.x, .21, 2 * rack.half.z, pine),
      ...[-.59, .59].flatMap(x => [-.47, .47].map(z => at(cyl(.16, .16, .15, 8, iron), x, .16, z, 0, 0, Math.PI / 2))),
      ...[-.58, .58].map(x => timber(x, .71, .60, .095, 1.03, .10, iron)),
      ...[-.58, .58].map(x => timber(x, 1.15, .67, .22, .09, .12, copper)),
      ...[-.38, -.10, .18].map((z, i) => at(box(1.43, .89, .14, [dye, linen, canvas][i]), 0, .77, z, -.19)),
      timber(0, .48, -.53, 1.51, .09, .13, iron),
    ]));
    this.group.add(this.folded, this.hanging, this.sorted, this.rack);
    this.hanging.visible = this.sorted.visible = false;
    this.rack.position.set(rack.x, 0, rack.z);
  }

  update(game: Game) {
    const target = bigFinishAfterhouseTarget(game.level);
    this.group.visible = !!target;
    if (!target?.solid) return;
    const origin = bigFinishAfterhousePoint(0, 0, 0);
    this.rack.position.set(target.solid.c.x - origin.x, 0, target.solid.c.z - origin.z);
    const returned = game.flags.has(GB_RECONCILED);
    this.folded.visible = !returned;
    this.hanging.visible = returned;
    this.sorted.visible = game.flags.has(AFTERHOUSE_RACK_DOCKED);
  }
}
