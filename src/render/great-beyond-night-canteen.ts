import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { GB_CANTEEN } from '../sim/great-beyond';
import { NIGHT_CANTEEN, nightCanteenMeal } from '../sim/great-beyond-night-canteen';
import type { PlayerView } from './characters';
import { at, box, cyl, merge, sph, torus } from './geo';

const copper = 0xb47544;
const pine = 0x705543;
const enamel = 0xe2dbb7;
const ink = 0x354454;
const broth = 0xd68a4c;

export class NightCanteenView {
  readonly group = new THREE.Group();
  private readonly hand = new THREE.Group();
  private readonly served = new THREE.Group();
  private readonly fill = new THREE.Group();
  private readonly hot = new THREE.Group();

  constructor() {
    const { ballastHand, table } = NIGHT_CANTEEN;
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = (pieces: THREE.BufferGeometry[]) => new THREE.Mesh(merge(pieces), mat);
    const bowl = (x: number, y: number, z: number) => [
      at(cyl(.245, .14, .135, 10, enamel), x, y + .0675, z),
      at(cyl(.205, .205, .02, 10, pine), x, y + .138, z),
      at(torus(.222, .026, enamel), x, y + .142, z, -Math.PI / 2),
    ];

    // The ballast hand has lead-soled boots and keeps both gloves off the table.
    this.hand.add(mesh([
      at(sph(.44, ink), 0, .93, 0, 0, 0, .08, 1, 1.26, .77),
      at(sph(.30, 0xa6a89a), .025, 1.57, .09),
      at(cyl(.33, .38, .16, 8, 0xa88861), .025, 1.84, .06),
      at(box(.62, .072, .62, ink), .025, 1.79, .12),
      ...[-1, 1].flatMap(side => [
        at(sph(.055, ink), .116 * side, 1.59, .36),
        at(box(.23, .20, .49, ink), .25 * side, .12, .11),
        at(box(.225, .055, .48, copper), .25 * side, .052, .11),
        at(cyl(.10, .12, .49, 6, 0x6d7d7e), .45 * side, .96, .045, -.26, 0, side * .31),
        at(sph(.13, pine), .51 * side, .75, .10),
      ]),
      at(box(.29, .23, .07, copper), -.126, 1, .36),
    ]));
    this.hand.position.set(ballastHand.x, ballastHand.y + .035, ballastHand.z);
    this.hand.rotation.y = .68;

    const servingTop = -1.77;
    const counter = [
      ...[0, 1, 2].flatMap(i => bowl(2021.78 + i * .39, servingTop + i * .067, 277.53)),
      at(box(.57, .06, .42, pine), 2024.36, servingTop + .03, 277.51),
      at(cyl(.175, .15, .31, 10, copper), 2024.28, servingTop + .19, 277.51),
      at(cyl(.06, .07, .53, 6, ink), 2024.56, servingTop + .265, 277.44, 0, 0, -.35),
      at(box(3.04, .018, .72, 0x547981), table.x, table.top + .012, table.z),
    ];
    this.hot.add(mesh([
      at(cyl(.16, .16, .027, 10, broth), 2024.28, servingTop + .35, 277.51),
      at(box(.18, .18, .045, 0xe6bd75), 2023.15, -1.95, 278.202),
    ]));
    this.served.add(mesh([
      ...bowl(table.x, table.top + .026, table.z + .20),
      at(box(.05, .031, .40, 0x909da0), table.x + .34, table.top + .054, table.z + .22, 0, -.14),
    ]));
    this.fill.add(mesh([
      at(cyl(.19, .19, .016, 10, broth), table.x, table.top + .176, table.z + .20),
      at(box(.075, .014, .082, 0x809658), table.x - .06, table.top + .185, table.z + .18, 0, .34),
    ]));

    const lamp = (x: number, y: number, z: number) => [
      at(box(.22, .45, .21, enamel), x, y, z),
      ...[-1, 1].map(s => at(box(.30, .06, .30, ink), x, y + s * .24, z)),
    ];
    this.group.add(mesh([
      ...counter, ...lamp(2018.47, -.82, 281.93), ...lamp(2005.1, 1.38, 242.04),
      at(box(.095, 1.82, .095, ink), 2005.1, .91, 241.76),
      at(box(.6, .09, .095, ink), 2005.39, 1.79, 241.76),
      at(box(.095, .09, .36, ink), 2005.1, 1.68, 241.91),
      at(box(.095, 1.9, .095, ink), 2005.39, .95, 243.53),
      at(box(4.15, .20, .20, ink), 2018.15, .33, 281.94, 0, Math.PI / 2),
      at(box(.38, .078, .11, ink), 2018.38, -.55, 281.93),
      ...lamp(2025.1, -.37, 285.82), ...lamp(2034.73, -.37, 282.78),
    ]), this.hand, this.served, this.fill, this.hot);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title && game.zone === 'gb_observatory';
    if (!this.group.visible) return;
    const meal = nightCanteenMeal(game);
    this.served.visible = meal !== undefined;
    this.fill.visible = meal === 'served';
    this.hot.visible = game.flags.has(GB_CANTEEN);
  }
}

// The view takes the seat for the duration of its choice. The player remains
// at the clear bench-side approach so leaving the choice needs no relocation.
export function poseNightCanteenSeat(game: Game, view: PlayerView) {
  const meal = nightCanteenMeal(game);
  if (!meal) return;
  const { bench } = NIGHT_CANTEEN;
  view.root.position.set(bench.x, bench.top - .37, bench.z - .055);
  view.root.rotation.set(0, Math.PI, 0, 'YXZ');
  view.torso.rotation.set(meal === 'served' ? .15 : .03, 0, 0);
  view.pelvis.rotation.set(0, 0, 0);
  view.pelvis.position.set(0, .50, 0);
  view.swordPivot.rotation.y = -1.13;
  for (const leg of view.legs) {
    leg.hip.position.y = .50;
    leg.hip.position.z = 0;
    leg.hip.rotation.x = -1.23;
    leg.knee.rotation.x = 1.39;
  }
  for (const arm of view.arms) {
    arm.shoulder.rotation.set(meal === 'served' ? -.54 : -.28, 0, arm.side * .10);
    arm.elbow.rotation.x = meal === 'served' ? .84 : .51;
  }
}
