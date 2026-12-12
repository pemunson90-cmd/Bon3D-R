import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { FOREST_CLINIC, forestClinicRestAmount, hasForestClinicWaitingRoom } from '../sim/forest-clinic-waiting-room';
import { at, box, cyl, merge, sph } from './geo';

const oak = 0x735644, ash = 0x947458, root = 0x82664d, bark = 0x514638;
const linen = 0xd0bd9b, leaf = 0x789171, soot = 0x353830, iron = 0x555757;

export class ForestClinicWaitingRoomView {
  readonly group = new THREE.Group();
  private readonly rest = new THREE.Group();
  private readonly foot = new THREE.Group();
  private readonly chest = new THREE.Group();
  private readonly tread = new THREE.Group();

  constructor(level: Level) {
    if (!hasForestClinicWaitingRoom(level)) return;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const { patient, bench, waitingGuest, pedal } = FOREST_CLINIC;

    const exam = new THREE.Group();
    exam.position.set(patient.x, patient.y, patient.z);
    exam.add(mesh([
      at(box(1.88, .18, 2.02, oak), 0, .10, 0),
      at(box(.92, .59, 1.14, oak), -.20, .46, -.34),
      at(box(1.52, .17, .77, linen), -.04, .88, -.31),
      ...[-1, 1].map(side => at(box(.13, .72, .88, iron), side * .71, .39, .51)),
      at(box(1.05, .17, .36, linen), -.09, .42, .78),
    ]));
    this.rest.position.set(.39, .27, .54);
    this.rest.add(mesh([
      at(box(.19, .42, .15, iron), 0, -.19),
      at(box(.50, .19, .47, linen), 0, .067),
      at(box(.40, .085, .37, leaf), 0, .177),
    ]));

    // A split, uneven root rests lengthwise in the cradle. The short fork
    // follows the lifted pad, while the long fork keeps its original support.
    this.chest.position.set(-.16, .93, -.38);
    this.chest.add(mesh([
      at(sph(.47, root, bark, 9, 7), 0, .40, -.14, 0, 0, 0, .97, 1.08, .84),
      at(sph(.36, ash, root), 0, .98, -.22),
      ...[-.12, .12].map(x => at(sph(.052, soot), x, 1.01, .093)),
      at(box(.25, .071, .071, bark), 0, .88, .092),
      at(cyl(.10, .13, .47, 6, oak), -.18, 1.26, -.31, 0, 0, .48),
      at(sph(.18, leaf), -.30, 1.44, -.31, 0, 0, 0, 1.35, .57, .82),
    ]));
    exam.add(this.chest, this.rest, mesh([
      at(cyl(.13, .19, .87, 7, root), -.31, .65, .38, Math.PI / 2 + .24),
      at(sph(.167, root, bark), -.31, .54, .79, 0, 0, 0, .95, .69, 1.5),
    ]));
    this.foot.position.set(.36, .76, .215);
    this.foot.add(mesh([
      at(cyl(.115, .166, .67, 7, root), 0, -.09, .302, Math.PI / 2 + .24),
      at(sph(.14, root, bark), 0, -.156, .636, 0, 0, 0, 1.07, .63, 1.4),
    ]));
    exam.add(this.foot);
    this.group.add(exam);

    // Floor tread, push rod and a shallow painted standing target.
    const treadBase = mesh([
      at(box(.49, .065, .40, iron), 0, .039),
      at(box(.31, .019, .06, linen), 0, .013, .27),
      at(box(.09, .036, .96, iron), -.44, .027, -.46, 0, -.4),
    ]);
    treadBase.position.set(pedal.x, pedal.y, pedal.z);
    this.tread.position.y = .10;
    this.tread.add(mesh([at(box(.35, .076, .30, ash), 0, 0, .035)]));
    treadBase.add(this.tread);
    this.group.add(treadBase);

    const waiting = mesh([
      at(box(2.72, .123, 1.16, oak), bench.x, bench.y + .638, bench.z),
      ...[-1, 1].map(side => at(box(.16, .60, .93, oak), bench.x + side * 1.14, bench.y + .30, bench.z)),
      at(box(.88, .17, .58, linen), bench.x, bench.y + .78, bench.z),
      at(sph(.35, root, bark), waitingGuest.x, waitingGuest.y + 1.16, waitingGuest.z),
      at(sph(.21, leaf), waitingGuest.x + .08, waitingGuest.y + 1.52, waitingGuest.z - .04, 0, 0, -.28, 1.49, .57, 1.0),
      ...[-1, 1].map(side => at(sph(.044, soot), waitingGuest.x + side * .109, waitingGuest.y + 1.24, waitingGuest.z + .31)),
      at(box(.63, .07, .33, linen), bench.x - .78, bench.y + .741, bench.z + .071),
    ]);
    this.group.add(waiting);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    const amount = forestClinicRestAmount(game);
    this.rest.position.y = .27 + .29 * amount;
    this.chest.rotation.z = .19 - .18 * amount;
    this.foot.rotation.x = -.39 * amount;
    this.foot.position.y = .76 + .038 * amount;
    this.tread.rotation.x = -.45 * amount;
  }
}
