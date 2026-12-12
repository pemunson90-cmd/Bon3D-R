import * as THREE from 'three/webgpu';
import { boneAppetitPlatePassPose, PLATE_PASS_HANDS, PLATE_PASS_OPEN, PLATE_PASS_RACK, PLATE_PASS_RACK_SIZE } from '../sim/bone-appetit-plate-pass';
import { BONE_APPETIT_PEEL_STORE as layout, boneAppetitPeelStoreGrade } from '../sim/bone-appetit-peel-store';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { at, box, cyl, merge, torus } from './geo';

const oak = 0x946749, burnt = 0x5f4b3d, iron = 0x465558, tin = 0xa0a5a0, brass = 0xbf9353;
const cloth = 0xd8bf90;

function peel(length: number, blade: number, metal: number) {
  return [
    at(box(.056, length * .69, .064, oak), 0, length * .57, 0),
    at(box(blade, length * .33, .044, metal), 0, length * .20, 0),
    ...[-1, 1].map(side => at(box(blade * .34, .085, .046, tin), side * blade * .30, length * .045, 0, 0, 0, side * .26)),
    at(box(.072, .16, .078, brass), 0, length * .35, .008),
  ];
}

export class BoneAppetitPeelStoreView {
  readonly group = new THREE.Group();
  private readonly rackStock = new THREE.Group();
  private readonly returnGrade = new THREE.Group();
  private readonly parked = new THREE.Group();
  private readonly installed: boolean;

  constructor(level: Level) {
    const colliders = boneAppetitPeelStoreGrade(level);
    this.installed = !!colliders;
    if (!colliders) return;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const { floorY, stock, peelHooks, lowSill, grade, parkedGrade } = layout;

    const shop = [
      at(box(2.03, .118, .87, oak), stock.x, floorY + 1.27, stock.z),
      at(box(1.97, .099, .055, iron), stock.x, floorY + 1.46, stock.z + .40),
      at(box(.045, 1.14, 2.07, iron), peelHooks.x - .07, floorY + .64, peelHooks.z),
      at(box(.045, .085, 2.09, brass), peelHooks.x + .02, floorY + 1.20, peelHooks.z),
      at(box(1.71, .088, .09, brass), lowSill.x, floorY + 1.23, lowSill.z + .22),
    ];
    for (const [index, x] of [-.72, -.32, .10, .53].entries()) {
      const y = floorY + 1.35 + index * .035;
      shop.push(at(box(.33, .107, .54, burnt), stock.x + x, y + .056, stock.z));
      shop.push(at(box(.39, .035, .60, tin), stock.x + x, y + .13, stock.z));
    }
    for (const [index, z] of [-.72, -.24, .25, .72].entries()) {
      const metal = index % 2 === 0 ? tin : brass;
      shop.push(at(merge(peel(1.30 + index * .08, .35, metal)),
        peelHooks.x + .056, floorY + .247, peelHooks.z + z, 0, Math.PI / 2, .085));
    }
    for (const z of [276.6, 275.64, 274.63, 273.54, 272.49]) {
      shop.push(at(box(.34, .023, .115, cloth), 1293.82, floorY + .011, z));
    }
    this.group.add(mesh(shop));

    this.returnGrade.add(mesh(colliders.map(col =>
      at(box(2 * col.h.x, 2 * col.h.y, 2 * col.h.z, col.id.endsWith('return_bed') ? oak : iron),
        col.c.x, col.c.y, col.c.z, col.pitch, col.yaw))));
    const span = grade.to.z - grade.from.z;
    const pitch = -Math.atan2(grade.to.y - grade.from.y, span);
    this.returnGrade.add(mesh([.10, .24, .38, .52, .66, .80, .94].map(t =>
      at(box(grade.width - .27, .032, .082, brass),
        grade.from.x, grade.from.y + t * (grade.to.y - grade.from.y) + .018,
        grade.from.z + t * span, pitch))));
    this.parked.add(mesh([
      at(box(grade.width + .10, 1.01, .11, burnt), parkedGrade.x, parkedGrade.y + 2.41, parkedGrade.z),
      ...[2.10, 2.45, 2.78].map(y => at(box(grade.width - .11, .081, .13, oak), parkedGrade.x, parkedGrade.y + y, parkedGrade.z - .009)),
      ...[-.83, .83].map(x => at(cyl(.12, .12, .15, 8, brass), parkedGrade.x + x, parkedGrade.y + 2.76, parkedGrade.z - .11, Math.PI / 2)),
    ]));

    // The cook still pulls from the original right rings. Backup rings and
    // bakeware travel with the same rack on its unoccupied back and left faces.
    const halfX = PLATE_PASS_RACK_SIZE.x / 2;
    const back = -PLATE_PASS_RACK_SIZE.z / 2 - .019;
    const stockOnRack = [-.79, -.31, .17, .65].map((x, index) =>
      at(merge(peel(.84 + index * .06, .29, index % 2 === 0 ? tin : brass)),
        x, .31, back, 0, Math.PI, -.11));
    this.rackStock.add(mesh([
      at(box(2.29, .068, .060, brass), 0, .66, back + .011),
      ...stockOnRack,
      ...[-PLATE_PASS_HANDS.halfSpan, PLATE_PASS_HANDS.halfSpan].map(z =>
        at(torus(.068, .021, brass, Math.PI * 2, 5, 9), -halfX - .017, PLATE_PASS_HANDS.height, z, 0, Math.PI / 2)),
    ]));
    const stop = PLATE_PASS_RACK.start.x + PLATE_PASS_RACK.length;
    this.group.add(mesh([PLATE_PASS_RACK.start.x, stop].flatMap(x => [-1, 1].map(side =>
      at(box(.27, .014, .127, brass), x + side * (halfX - .15), PLATE_PASS_RACK.start.y + .014, PLATE_PASS_RACK.start.z - .42)))));
    this.group.add(this.rackStock, this.returnGrade, this.parked);
    this.returnGrade.visible = false;
  }

  update(game: Game, title: boolean) {
    const platePass = boneAppetitPlatePassPose(game);
    this.group.visible = this.installed && !title;
    if (!this.group.visible) return;
    this.rackStock.visible = !!platePass;
    if (platePass) {
      const { x, y, z } = platePass.rack;
      this.rackStock.position.set(x, y - PLATE_PASS_RACK_SIZE.y / 2, z);
    }
    const down = game.flags.has(PLATE_PASS_OPEN);
    this.returnGrade.visible = down;
    this.parked.visible = !down;
  }
}
