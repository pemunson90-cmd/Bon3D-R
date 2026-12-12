import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { FLAME_CORNER as C, FLAME_CORNER_FIXTURES, oldFlameCornerPose } from '../sim/old-flame-fighters-corner';
import { at, box, cyl, merge, sph, torus } from './geo';

const wine = 0x865457;
const iron = 0x574f57;
const brass = 0xa88b59;
const bound = 0xc4a383;
const ash = 0x9b7f71;
const leather = 0x76575c;

export class OldFlameFightersCornerView {
  readonly group = new THREE.Group();
  private readonly pad = new THREE.Group();
  private readonly keeper = new THREE.Group();
  private readonly forearm = new THREE.Group();
  private readonly neck = new THREE.Group();
  private readonly tension = new THREE.Group();
  private readonly parked = new THREE.Group();

  constructor() {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (pieces: THREE.BufferGeometry[]) => new THREE.Mesh(merge(pieces), material);
    const fixed = FLAME_CORNER_FIXTURES.map(({ center: p, size: s, color }) =>
      at(box(s.x, s.y, s.z, color), p.x, p.y, p.z));

    const y = C.yard.y;
    fixed.push(
      // Leather apron and contrasting wear marks keep the corner's entrance readable.
      at(box(1.98, .035, 1.68, wine), C.mark.x, y + .027, C.mark.z),
      at(box(1.76, .022, 1.38, 0x995e60), C.mark.x, y + .052, C.mark.z),
      ...[-.68, .68].map(z => at(box(1.82, .023, .058, bound), C.mark.x, y + .064, C.mark.z + z)),
      ...[-.27, .27].map(z => at(box(.27, .022, .081, bound), C.mark.x - .53, y + .067, C.mark.z + z, 0, Math.sign(z) * -.52)),
      at(box(.31, .71, .097, leather), -61.87, y + 1.18, -21.51),
      at(box(.23, .52, .108, bound), -61.79, y + 1.10, -21.47),
      at(cyl(.20, .18, .41, 9, brass), -61.47, y + .244, -20.96),
      at(cyl(.145, .145, .025, 9, 0x9bafa0), -61.47, y + .457, -20.96),
      at(box(.51, .09, .35, bound), -60.03, y + .64, -21.91, 0, .15),
      at(box(.44, .09, .29, 0xae9180), -60.11, y + .718, -21.94),
    );
    for (const z of [-.36, .36]) {
      fixed.push(at(box(3.65, .071, .12, iron), -59.84, C.benchTop + .036, C.railZ + z),
        at(box(3.39, .042, .056, brass), -59.84, C.benchTop + .079, C.railZ + z));
    }
    for (const x of [C.homeX - .39, C.brakeX + .38]) {
      fixed.push(at(box(.11, .24, .88, leather), x, C.benchTop + .124, C.railZ),
        at(box(.114, .065, .9, brass), x, C.benchTop + .224, C.railZ));
    }
    for (const x of [-62.05, -60.89, -57.92, -55.25, -52.87]) {
      fixed.push(at(box(.12, 1.20, .19, iron), x, y + .60, C.yard.north + .12),
        at(box(.19, .078, .22, brass), x, y + 1.20, C.yard.north + .12));
    }
    this.group.add(mesh(fixed));

    const size = C.targetSize;
    this.pad.add(mesh([
      box(size.x, size.y, size.z, 0x684f52),
      at(box(.18, size.y * .88, size.z * .89, wine), size.x / 2 - .056, 0, 0),
      at(box(.032, .139, size.z * .95, bound), size.x / 2 + .039, .325, 0),
      at(box(.032, .104, size.z * .95, bound), size.x / 2 + .039, -.28, 0),
      at(cyl(.126, .126, .064, 9, iron), size.x / 2 + .043, .126, 0, 0, 0, Math.PI / 2),
      at(torus(.147, .035, brass, Math.PI * 2, 6, 13), size.x / 2 + .106, .126, 0, 0, Math.PI / 2),
      ...[-1, 1].flatMap(s => [-1, 1].map(t =>
        at(cyl(.065, .065, .12, 7, iron), t * .236, -.495, s * .346, Math.PI / 2))),
    ]));
    this.parked.add(mesh([at(box(.20, .068, .15, bound), C.homeX - .49, C.benchTop + .035, C.railZ + .54)]));
    this.tension.add(mesh([
      at(box(.23, .072, .14, 0xa67d58), C.brakeX + .35, C.benchTop + .044, C.railZ + .54),
      at(box(.16, .040, .15, wine), C.brakeX + .62, C.benchTop + .030, C.railZ + .54),
    ]));

    const { keeper } = C;
    this.keeper.position.set(keeper.x, keeper.y, keeper.z);
    this.keeper.add(mesh([
      at(sph(.42, iron), 0, .70, 0, 0, 0, 0, .96, 1.30, .81),
      at(box(.49, .63, .082, leather), 0, .673, .299),
      at(box(.326, .096, .045, brass), 0, .796, .349),
      at(cyl(.098, .101, .15, 7, ash), 0, 1.101, .033),
      ...[-.17, .17].map(x => at(box(.226, .139, .352, iron), x, .089, .084)),
    ]));
    this.neck.position.set(0, 1.37, .052);
    this.neck.add(mesh([
      at(sph(.294, ash), 0, 0, 0, 0, 0, 0, 1.04, 1.09, .95),
      ...[-.098, .098].map(x => at(sph(.049, 0x392f34), x, .022, .266, 0, 0, 0, .88, 1.05, .48)),
      at(box(.176, .028, .031, 0x584349), 0, -.105, .256),
      at(cyl(.309, .314, .106, 9, wine), 0, .225, .011),
      at(sph(.24, 0x65474f), .022, .268, -.018, 0, 0, -.13, 1.12, .63, 1.01),
    ]));
    this.forearm.position.set(.208, .883, .110);
    this.forearm.add(mesh([
      at(cyl(.095, .093, .37, 7, leather), .002, 0, .175, Math.PI / 2),
      at(box(.118, .10, .135, ash), .008, .006, .382),
      at(box(.225, .077, .238, bound), .006, .022, .449),
    ]));
    this.keeper.add(this.neck, this.forearm);
    this.group.add(this.pad, this.keeper, this.parked, this.tension);
    this.group.visible = false;
  }

  update(game: Game, time: number, title: boolean) {
    const pose = oldFlameCornerPose(game);
    this.group.visible = !!pose && !title;
    if (!pose || title) return;
    this.pad.position.set(pose.center.x, pose.center.y, pose.center.z);
    this.tension.visible = pose.active;
    this.tension.position.y = pose.paused ? .012 : 0;
    this.parked.visible = !pose.active;
    const line = game.dialogue?.lines[game.dialogue.i];
    const speech = line?.who === 'Pad keeper';
    this.keeper.rotation.y = speech ? .32 : pose.active ? -.23 : -1.29;
    this.neck.rotation.x = speech ? 0 : pose.active ? -.06 : .14;
    this.neck.rotation.y = pose.active ? -.25 : 0;
    const wrap = Math.sin(time * 2.8);
    this.forearm.rotation.x = speech ? -.23 : pose.active ? -.39 : .42 + wrap * .13;
    this.forearm.rotation.y = speech ? -.23 : pose.active ? .16 : -.25 + wrap * .16;
  }
}
