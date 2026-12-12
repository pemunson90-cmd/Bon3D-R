import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { COAST_GUEST_BERTH as BERTH } from '../sim/coast-guest-berth';
import { at, box, cyl, merge } from './geo';

const cream = 0xe7d5aa, trim = 0x60867e, wood = 0x937252, brass = 0xd4a253, canvas = 0xc69772;

export function guestBerthSlatPair() {
  return merge([-1, 1].flatMap(side => [
    at(box(.27, .075, 2.16, brass), side * .68, .04, 0),
    ...[-1, 1].map(end => at(cyl(.028, .028, .012, 7, wood), side * .68, .083, end * 1.012)),
  ]));
}

export class CoastGuestBerthView {
  readonly group = new THREE.Group();
  private readonly slats: THREE.Mesh;
  private readonly bedding: THREE.Mesh;
  private lastFitted: boolean | null = null;
  private fittingAt = -Infinity;

  constructor() {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const { bed, rack, floorY, tideOpening } = BERTH;
    const fixture: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      fixture.push(at(box(3.4, .19, .17, trim), bed.x, bed.y - .02, bed.z + side * .99));
      fixture.push(at(box(3.32, .075, .11, cream), bed.x, bed.y + .07, bed.z + side * 1.02));
      for (const end of [-1, 1]) {
        fixture.push(at(box(.2, .68, .19, wood), bed.x + end * 1.49, floorY + .34, bed.z + side * .98));
        fixture.push(at(box(.31, .037, .18, brass), bed.x + end * .68, bed.y + .12, bed.z + side * 1.02));
      }
      fixture.push(at(box(.12, .76, 2.45, trim), rack.x + side * .78, floorY + .38, rack.z));
    }
    for (const x of [-1.43, 0, 1.43]) fixture.push(at(box(.23, .1, 2.02, wood), bed.x + x, bed.y + .055, bed.z));
    fixture.push(at(box(.18, .83, 2.16, wood), bed.x - 1.55, bed.y + .34, bed.z));
    fixture.push(at(box(1.78, .1, 2.48, wood), rack.x, rack.y - .045, rack.z));
    for (const x of [tideOpening.minX + .28, tideOpening.maxX - .28]) {
      fixture.push(at(box(.65, .026, .8, cream), x, floorY + .024, BERTH.bounds.tide + .22));
      fixture.push(at(cyl(.12, .16, .75, 6, trim), x, floorY + .375, BERTH.bounds.tide + .24));
    }
    this.group.add(new THREE.Mesh(merge(fixture), mat));

    this.slats = new THREE.Mesh(guestBerthSlatPair(), mat);
    this.slats.visible = false;
    this.bedding = new THREE.Mesh(merge([
      at(box(3.02, .09, 1.78, canvas), 0, .045, 0),
      at(box(.49, .11, 1.5, cream), -1.13, .125, 0),
      at(box(1.66, .043, 1.8, trim), .57, .104, 0),
      ...[-.33, .06, .45].map(x => at(box(.036, .014, 1.81, cream), x + .45, .13, 0)),
    ]), mat);
    this.bedding.visible = false;
    this.group.add(this.slats, this.bedding);
  }

  update(game: Game, time: number) {
    const staged = game.flags.has(BERTH.staged);
    const fitted = game.flags.has(BERTH.fitted);
    if (this.lastFitted === false && fitted) this.fittingAt = time;
    if (!fitted) this.fittingAt = -Infinity;
    this.lastFitted = fitted;
    const t = fitted ? Math.min(1, Math.max(0, (time - this.fittingAt) / .52)) : 0;
    const slide = t * t * (3 - 2 * t);
    const { bed, rack } = BERTH;
    this.slats.visible = staged || fitted;
    this.slats.position.set(rack.x + (bed.x - rack.x) * slide, rack.y + (bed.y + .09 - rack.y) * slide
      + Math.sin(slide * Math.PI) * .36, rack.z + (bed.z - rack.z) * slide);
    this.bedding.visible = fitted && t === 1;
    this.bedding.position.set(bed.x, bed.y + .165, bed.z);
  }
}
