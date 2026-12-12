import * as THREE from 'three/webgpu';
import {
  DEAD_END_REVISIT_OUTCOMES as DONE, DEAD_END_REVISIT_POINTS as POINTS, DEAD_END_REVISIT_STEPS as STEPS,
} from '../data/dead-end-active-revisits';
import { deadEndRevisitLayout } from '../sim/dead-end-active-revisits';
import type { Game } from '../sim/game';
import type { V3 } from '../sim/math';
import { npcModel, type Mats } from './characters';
import { at, box, cyl, merge, torus } from './geo';

const brass = 0xc19751;
const iron = 0x423d41;
const wood = 0x794132;
const canvas = 0xba9a64;

function tagPlate(material: THREE.Material) {
  const pin = new THREE.Mesh(merge([
    at(cyl(.066, .066, .036, 7, brass), -.19, .04, 0),
    at(cyl(.066, .066, .036, 7, brass), .19, .04, 0),
    box(.57, .058, .31, iron),
  ]), material);
  const tags = new THREE.Mesh(merge([
    at(box(.064, .035, .25, 0x92b2bf), -.17, .062, 0, 0, .36),
    at(torus(.106, .026, 0xd79248), .16, .064, 0, Math.PI / 2),
  ]), material);
  const root = new THREE.Group();
  root.add(pin, tags);
  return { root, tags };
}

export class DeadEndActiveRevisitView {
  readonly group = new THREE.Group();
  private readonly layout;
  private readonly arrow;
  private readonly passengers;
  private readonly looseSlip;
  private readonly postedSlip;
  private readonly clothRoll;
  private readonly cloth;
  private readonly seam;
  private readonly pump;
  private readonly weir;

  constructor(game: Game, mats: Mats) {
    this.layout = deadEndRevisitLayout(game.level);
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mats.vc);
    this.arrow = mesh([
      box(.71, .105, .15, wood),
      at(box(.22, .105, .10, wood), .34, 0, -.085, 0, -.75),
      at(box(.22, .105, .10, wood), .34, 0, .085, 0, .75),
      at(cyl(.09, .09, .028, 8, brass), 0, .064, 0),
    ]);
    this.passengers = [npcModel('ghoul', mats), npcModel('zombie', mats)];
    const deskSlip = () => mesh([
      box(.34, .024, .25, 0xe4d0a0),
      ...[-.066, -.016, .034, .084].map(z => at(box(.21, .004, .011, 0x5d4940), .014, .013, z)),
      at(box(.06, .004, .06, 0x9c4d44), -.10, .013, .072),
    ]);
    this.looseSlip = deskSlip();
    this.postedSlip = deskSlip();
    this.postedSlip.rotation.x = Math.PI / 2;
    const clipboard = mesh([
      box(.51, .57, .065, wood),
      at(box(.24, .081, .07, brass), 0, .21, .045),
    ]);
    this.clothRoll = mesh([
      at(cyl(.15, .15, 1.12, 12, canvas), 0, .15, 0, 0, 0, Math.PI / 2),
      ...[-.23, .24].map(x => at(cyl(.155, .155, .054, 12, iron), x, .15, 0, 0, 0, Math.PI / 2)),
    ]);
    const [halfX, halfZ] = POINTS.landingHalf;
    const width = halfX * 2 - .09, depth = halfZ * 2 - .09;
    this.cloth = mesh([
      box(width, .027, depth, canvas),
      ...[-1, 1].map(side => at(box(.11, .005, depth - .06, 0xe1bf89), side * (halfX - .145), .015, 0)),
      ...[-1, 1].map(side => at(box(width - .11, .005, .10, 0xe1bf89), 0, .015, side * (halfZ - .135))),
    ]);
    this.seam = mesh([
      at(box(.075, .005, .50, 0x695c45), 0, .025, 0),
      at(box(.50, .005, .075, 0x695c45), 0, .025, 0),
    ]);
    this.pump = tagPlate(mats.vc);
    this.weir = tagPlate(mats.vc);

    const layout = this.layout;
    if (!layout) return;
    const set = (obj: THREE.Object3D, point: V3, height: number, dz = 0) =>
      obj.position.set(point.x, point.y + height, point.z + dz);
    set(this.arrow, layout.queueLever, .94);
    set(this.looseSlip, layout.stockDesk, .68);
    set(clipboard, layout.stockClip, .87);
    set(this.postedSlip, layout.stockClip, .83, .058);
    set(this.clothRoll, layout.matRoll, 0);
    set(this.cloth, layout.landing, .017);
    set(this.seam, layout.landing, .017);
    set(this.pump.root, layout.pumpTags, .62);
    set(this.weir.root, layout.weirTags, .62);
    layout.waiting.forEach((point, i) => set(this.passengers[i], point, 0));
    this.group.add(this.arrow, ...this.passengers, this.looseSlip, clipboard, this.postedSlip, this.clothRoll,
      this.cloth, this.seam, this.pump.root, this.weir.root);
  }

  update(game: Game, title: boolean) {
    const layout = this.layout;
    this.group.visible = !!layout && !title;
    if (!layout || title) return;
    const flags = game.flags;
    const queued = flags.has(DONE.queue.flag);
    const trainRuns = flags.has('rail_unlocked');
    this.arrow.rotation.y = queued ? .33 : -2.27;
    this.passengers.forEach((person, i) => {
      const target = (queued ? layout.queued : layout.waiting)[i];
      person.visible = trainRuns;
      person.position.set(target.x, target.y, target.z);
      person.rotation.y = queued ? .96 : i ? -1.22 : .66;
    });
    this.looseSlip.visible = flags.has('pub_shift_done') && !flags.has(STEPS.stockInPocket);
    this.postedSlip.visible = flags.has(DONE.stock.flag);
    const unrolled = flags.has(STEPS.matUnrolled);
    this.clothRoll.visible = !unrolled;
    this.cloth.visible = unrolled;
    this.seam.visible = flags.has(DONE.landing.flag);
    this.pump.tags.visible = flags.has(STEPS.pumpTagged);
    this.weir.tags.visible = flags.has(DONE.outlets.flag);
  }
}
