import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { hasScaregroundBackstage, SCAREGROUND_BACKSTAGE as layout, scaregroundBackstagePose } from '../sim/scareground-backstage';
import { clamp } from '../sim/math';
import { at, box, cone, cyl, merge, sph } from './geo';

const iron = 0x555963, linen = 0xe5d5ac, wood = 0x755741, wine = 0x884e46;
const costumes = [0xa7b8a2, 0xb9bea6, 0xa1b9b5, 0xb2ac92];

export class ScaregroundBackstageView {
  readonly group = new THREE.Group();
  private readonly cue = new THREE.Group();
  private readonly seats: THREE.Group[] = [];
  private readonly guests: THREE.Group[] = [];
  private readonly notice: THREE.Mesh[] = [];
  private readonly base = new THREE.MeshLambertMaterial({ vertexColors: true });
  private readonly dark = new THREE.MeshBasicMaterial({ color: 0x69635a });
  private readonly bright = new THREE.MeshBasicMaterial({ color: 0xeac880 });

  constructor(level: Level) {
    if (!hasScaregroundBackstage(level)) return;
    const { stage, wing, aisle, cueBox, audience } = layout;
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), this.base);
    for (const [i, p] of audience.entries()) {
      const seat = new THREE.Group();
      seat.position.set(p.x, p.y, p.z);
      seat.add(mesh([
        at(box(1.23, .18, 1.71, wine), 0, .75),
        at(box(1.24, .92, .15, wood), 0, 1.23, -.76),
        ...[-.49, .49].map(x => at(box(.11, .70, 1.45, iron), x, .37)),
        at(box(1.19, .09, .19, linen), 0, .82, .74),
      ]));
      const guest = new THREE.Group();
      guest.position.set(0, .82, -.12);
      guest.add(mesh([
        at(cone(.42, .83, 7, costumes[i]), 0, .43),
        at(sph(.235, costumes[i], 0x849891), 0, .94, .08),
        ...[-.077, .077].map(x => at(sph(.043, iron), x, .97, .293)),
        ...[-1, 1].map(side => at(sph(.105, costumes[i]), side * .36, .50, .23)),
        at(box(.34, .09, .058, linen), 0, .76, .20),
      ]));
      const marker = new THREE.Mesh(new THREE.BoxGeometry(.21, .072, .055), this.dark);
      marker.position.set(0, .84, .82);
      seat.add(guest, marker);
      this.group.add(seat);
      this.seats.push(seat);
      this.guests.push(guest);
      this.notice.push(marker);
    }

    // Facing and masking boards live on the same footprint as their solids.
    this.group.add(mesh([
      at(box(.12, 2.43, 6.38, wine, wood), 2577.59, 1.32, 330.63),
      at(box(.064, 1.32, 2.68, wine, wood), 2581.015, 1.58, 335.58),
      at(box(.08, .15, 6.18, iron), stage.x1 - .038, stage.y - .13, (stage.z0 + stage.z1) / 2),
      ...[-1, 1].map(side => at(box(.84, .022, .12, linen), aisle.x + side * .74, stage.y + .014, stage.z1 - .30)),
      ...[-1, 1].map(side => at(box(.12, .028, .43, linen), stage.x0 + .25, stage.y + .016, wing.z + side * .73)),
      ...[331.14, 334.05, 336.95].map(z => at(cyl(.16, .19, .063, 8, iron), stage.x1 - .31, stage.y + .04, z)),
    ]));
    this.cue.position.set(cueBox.x + .09, cueBox.y + .43, cueBox.z);
    this.cue.add(mesh([
      at(box(.085, .41, .061, iron), 0, .19),
      at(box(.08, .20, .30, linen), 0, .39),
      at(box(.085, .055, .27, wine), 0, .415, .01),
    ]));
    this.group.add(this.cue);
  }

  update(game: Game, title: boolean) {
    const state = scaregroundBackstagePose(game);
    this.group.visible = !title && !!state;
    if (!state) return;
    this.cue.rotation.z = -.71 * state.cue;
    for (const [i, seat] of this.seats.entries()) {
      seat.rotation.y = state.facingStage ? -Math.PI / 2 : Math.PI / 2;
      const phase = state.elapsed === null ? 0 : clamp((state.elapsed - i * .12) / 1.38, 0, 1);
      const lean = Math.sin(phase * Math.PI);
      this.guests[i].rotation.x = -(i % 2 === 0 ? .34 : .17) * lean;
      this.guests[i].position.y = .82 + (i % 2 === 0 ? .11 : .19) * lean;
      this.notice[i].material = lean > .18 ? this.bright : this.dark;
    }
  }
}
