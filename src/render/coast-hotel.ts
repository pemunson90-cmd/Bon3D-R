import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { CK_HOTEL, hotelGuestPosition, HOTEL_HEM } from '../sim/coast-hotel';
import { at, box, cyl, sph, torus, merge } from './geo';

export class CoastHotelView {
  readonly group = new THREE.Group();
  private readonly mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly bed = new THREE.Group();
  private readonly hem = new THREE.Group();
  private readonly hemWings: THREE.Mesh[] = [];
  private readonly guest = new THREE.Group();
  private readonly guestHands: THREE.Group[] = [];
  private readonly guestEyes: THREE.Mesh[] = [];
  private readonly sheets: THREE.Mesh[] = [];
  private readonly flow: THREE.Mesh[] = [];
  private readonly sleeve = new THREE.Group();
  private readonly paddles: THREE.Mesh[] = [];
  constructor() {
    const add = (parts: THREE.BufferGeometry[], x: number, y: number, z: number, parent: THREE.Group = this.group) => {
      const mesh = new THREE.Mesh(merge(parts), this.mat); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
    };
    // Wall bed, drawn from the same 16 by 8 metre support used by the quiet route.
    add([at(box(16, .7, 8, 0x718b82), 8, -.35, 0), at(box(15.6, .18, 7.7, 0xd6b19b), 8, .05, 0), at(box(3, .32, 7.4, 0xe5dcc2), 1.8, .28, 0), at(box(.25, 2, 7.8, 0x8f775b), 15.7, -1, 0)], 0, 0, 0, this.bed);
    for (let x = 3; x < 15; x += 2) add([box(.4, .025, 7.4, 0xbb8a80)], x, .16, 0, this.bed);
    this.bed.position.set(1146, 2, 380); this.group.add(this.bed);
    add([box(.45, 3, 9, 0x8f775b), ...[-4.2, 4.2].map(z => at(torus(.28, .09, 0xc7a776), .22, 0, z, 0, Math.PI / 2))], 1145.7, 2, 380);
    // Broad piping visibly joins the selector, bedroom and dryer, with a sleeve missing inside.
    add([at(box(1.2, 1.2, 38, 0x799397), 0, 0, -19), at(box(95, 1.2, 1.2, 0x799397), 47.5, 0, -38)], 1130, 12, 411);
    add([at(box(1.2, 10, 1.2, 0x799397), 0, 5, 0), at(box(70, 1.2, 1.2, 0x799397), 35, 10, 0), at(cyl(2.2, 2.2, .25, 12, 0x4d6e70), 70, -1.3, -6)], 1130, 1.5, 411);
    add([box(3.2, 2.6, 1.2, 0x415b66)], 1130, 1.3, 410.2);
    for (const [i, color] of [0xd5aa83, 0x85babc].entries()) {
      const paddle = add([at(box(.8, .5, .18, color), 0, .4, 0), box(.15, .9, .15, 0xe0cf9f)], 1129.2 + i * 1.6, 1.1, 410.9); this.paddles.push(paddle);
    }
    add([at(cyl(.55, .55, 3.4, 10, 0x91aeb0), 0, 0, 0, 0, 0, Math.PI / 2), at(torus(.6, .09, 0xdac29c), -1.55, 0, 0, 0, Math.PI / 2), at(torus(.6, .09, 0xdac29c), 1.55, 0, 0, 0, Math.PI / 2)], 0, 0, 0, this.sleeve);
    this.sleeve.position.set(1225, 7.7, 373); this.group.add(this.sleeve);
    add([box(.35, 5.5, .35, 0x667e7e), at(box(4, .4, .7, 0x667e7e), 0, 2.5, 0)], 1225, 8.7, 372.7);
    add([at(torus(6.8, .14, 0xc5ac87), 0, 0, 0, Math.PI / 2), ...[-5, -3, -1, 1, 3, 5].map(x => at(box(.12, .08, 8.6, 0x738d8a), x, 0, 0))], 1200, .06, 405);
    for (let i = 0; i < 6; i++) {
      const flow = add([at(box(.14, .14, .9, 0xd9e8d5), -.2, 0, 0, .7), at(box(.14, .14, .9, 0xd9e8d5), .2, 0, 0, -.7)], 1200 + Math.sin(i * 2) * 2, 2 + i * 1.5, 405 + Math.cos(i * 2) * 2); this.flow.push(flow);
    }
    for (const [i, x] of [1209, 1213, 1217, 1225, 1229].entries()) {
      add([at(cyl(.035, .035, 10, 5, 0xd4c09a), 0, 0, 0, Math.PI / 2)], x, 15, 402);
      const sheet = add([box(2.6, 3.8, .07, i % 2 ? 0xe7d7b6 : 0xa9c0b6), at(box(2.5, .25, .08, 0x769b9c), 0, -1.4, .05)], x, 13, 401 + i % 2 * 3); this.sheets.push(sheet);
    }
    // Hem's broad moth wings and folded washing are specific to the working laundry.
    add([at(sph(.5, 0x9d8b74), 0, 1.2, 0, 0, 0, 0, .8, 1.35, .7), at(sph(.46, 0xcec5a5), 0, 2, .1), at(box(.7, .9, .15, 0x749c99), 0, 1.2, .36)], 0, 0, 0, this.hem);
    for (const side of [-1, 1]) {
      add([at(sph(.1, 0x344c55), side * .19, 2.08, .48), at(cyl(.035, .035, .75, 5, 0x7e6b57), side * .2, 2.6, .05, 0, 0, -side * .3), at(box(.24, .28, .6, 0x6d7769), side * .26, .15, .1)], 0, 0, 0, this.hem);
      const wing = add([at(sph(.9, 0xbfa590), side * .5, 0, 0, 0, 0, 0, .7, 1.25, .18), at(sph(.25, 0x6f8d8b), side * .6, .15, -.16)], side * .35, 1.4, -.18, this.hem); this.hemWings.push(wing);
    }
    this.hem.position.set(HOTEL_HEM.x, HOTEL_HEM.y, HOTEL_HEM.z); this.hem.rotation.y = Math.PI; this.group.add(this.hem);
    // A broad sea-slug guest in a striped dressing gown. Eyes and arms react to actual air.
    add([at(sph(1, 0x8aa297), 0, 1.2, 0, 0, 0, 0, 1.25, 1.2, .8), at(sph(.8, 0xa8b7a1), 0, 2.3, .15, 0, 0, 0, 1.2, .7, .9), at(box(.2, 1.6, .12, 0xd3d2ac), 0, 1.2, .81), at(box(2.1, .16, .15, 0x68857d), 0, .85, .83), at(sph(.7, 0x819a8d), 0, .25, -.5, 0, 0, 0, 1.7, .35, 1.2)], 0, 0, 0, this.guest);
    for (const side of [-1, 1]) {
      add([at(cyl(.08, .1, .65, 5, 0x9fac96), side * .4, 2.95, .45, 0, 0, side * .15)], 0, 0, 0, this.guest);
      this.guestEyes.push(add([sph(.12, 0x304b51)], side * .45, 3.25, .5, this.guest));
      const hand = new THREE.Group(); add([at(cyl(.16, .18, 1.1, 7, 0x8aa297), 0, -.45, 0), at(sph(.23, 0xb0bca4), 0, -.95, .1)], 0, 0, 0, hand); hand.position.set(side * 1.1, 1.8, .25); this.guest.add(hand); this.guestHands.push(hand);
    }
    this.group.add(this.guest);
    // Laundry and the scenic dry window give the repaired room a reason to remain occupied.
    for (const [i, x] of [1148, 1165, 1182].entries()) for (let j = 0; j < 3; j++) add([box(2.8, .22, 1.5, i % 2 ? 0xc8b49b : 0xa9c0b6)], x, 1.35 + j * .23, 425);
    add([box(.15, 6.5, 15, 0x627f87), at(box(.18, .25, 15, 0xb4b09b), .12, 0, 0), at(box(.18, 6.5, .25, 0xb4b09b), .12, 0, 0)], 1111.2, 8, 363);
  }
  update(game: Game, time: number) {
    const quiet = game.flags.has(CK_HOTEL.quiet), draft = game.flags.has(CK_HOTEL.draft), repaired = game.flags.has(CK_HOTEL.repaired);
    this.bed.rotation.z = quiet ? 0 : Math.PI / 2;
    const guestAt = hotelGuestPosition(quiet); this.guest.position.set(guestAt.x, guestAt.y, guestAt.z);
    this.guest.rotation.set(quiet ? -Math.PI / 2 : 0, quiet ? Math.PI / 2 : .5, 0);
    this.guestEyes.forEach(eye => { eye.scale.y = quiet ? .15 : 1; });
    this.guestHands.forEach((hand, i) => { hand.rotation.z = quiet ? (i ? .2 : -.2) : draft ? (i ? -2.3 : 2.3) : (i ? -.3 : .3); });
    this.hemWings.forEach((wing, i) => { wing.rotation.y = (i ? -1 : 1) * (draft ? .2 + Math.sin(time * 2.5) * .08 : 1.05); });
    this.hem.rotation.z = draft ? Math.sin(time * 2.2) * .025 : 0;
    this.sheets.forEach((sheet, i) => { sheet.rotation.x = draft ? .22 + Math.sin(time * 2 + i) * .15 : .01; });
    this.flow.forEach((arrow, i) => { arrow.visible = draft; arrow.position.y = 1.5 + (time * 2 + i * 1.5) % 10; });
    this.sleeve.rotation.z = repaired ? 0 : -.55; this.sleeve.position.y = repaired ? 12 : 7.7;
    this.paddles[0].rotation.x = quiet ? -.5 : .25; this.paddles[1].rotation.x = draft ? -.5 : .25;
  }
}
