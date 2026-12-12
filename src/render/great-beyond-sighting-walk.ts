import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { GB_ALIGNED, GB_HAUL } from '../sim/great-beyond';
import type { Level } from '../sim/level';
import type { V3 } from '../sim/math';
import { SIGHTING_READERS, SIGHTING_WALK, sightingOperatorColliders } from '../sim/great-beyond-sighting-walk';
import { at, box, cyl, merge, torus } from './geo';
import { PublicSightingFinderView } from './observatory-public-finder';

const brass = 0xc49a61;
const iron = 0x3d4853;
const enamel = 0xf2ddb0;
const rib = 0x7f9dad;
const material = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);

function pin(x: number, y: number, z: number) {
  return at(cyl(.045, .045, .045, 6, iron), x, y, z);
}

function direction(from: V3, to: V3) {
  return new THREE.Vector3(to.x - from.x, to.y - from.y, to.z - from.z).normalize();
}

function sightFrame(foot: V3, target: V3) {
  const eye = { ...foot, y: foot.y + 1.46 };
  const ray = direction(eye, target);
  const reticles = new THREE.Group();
  reticles.position.copy(eye);
  reticles.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ray);
  reticles.add(mesh([
    at(torus(.20, .033, brass), 0, 0, .61),
    at(box(.31, .047, .056, iron), 0, -.247, .61),
    ...[-1, 1].map(side => at(box(.034, .185, .044, enamel), side * .15, -.0925, 1.51)),
    at(box(.32, .046, .047, brass), 0, -.184, 1.51),
    at(box(.04, .065, .044, brass), 0, -.033, 1.51),
  ]));

  // Support legs sit beneath the actual marks. The visitor stays at the
  // shallow brass toe bar and can look between the ring and the far fork.
  const hardware = [at(box(.69, .028, .12, enamel), foot.x, foot.y + .026, foot.z)];
  const yaw = Math.atan2(ray.x, ray.z);
  for (const reach of [.61, 1.51]) {
    const tip = new THREE.Vector3(0, -.24, reach).applyQuaternion(reticles.quaternion).add(reticles.position);
    const height = tip.y - foot.y;
    hardware.push(
      at(box(.08, height, .08, iron), tip.x, foot.y + height / 2, tip.z),
      at(box(.33, .09, .29, brass), tip.x, foot.y + .055, tip.z, 0, yaw),
      pin(tip.x, foot.y + .12, tip.z),
    );
  }
  const group = new THREE.Group();
  group.add(reticles, mesh(hardware));
  return group;
}

export class GreatBeyondSightingWalkView {
  readonly group = new THREE.Group();
  private readonly operator = new THREE.Group();
  private readonly statusVane = new THREE.Group();
  private readonly finder = new PublicSightingFinderView();

  constructor(level: Level) {
    for (const part of sightingOperatorColliders(level)) {
      const color = part.mat === 'iron' ? iron : rib;
      const shape = [box(part.h.x * 2, part.h.y * 2, part.h.z * 2, color)];
      if (part.mat === 'metal' && part.h.z > .8) {
        for (const side of [-1, 1]) {
          shape.push(at(box(.085, .024, part.h.z * 1.90, brass), side * (part.h.x - .13), part.h.y + .01, 0));
        }
      }
      const segment = mesh(shape);
      segment.position.copy(part.c);
      segment.rotation.set(part.pitch, part.yaw, 0, 'YXZ');
      this.operator.add(segment);
    }

    for (const { foot, target } of SIGHTING_READERS) this.group.add(sightFrame(foot, target));

    // The shutter tell is readable from the promenade without looking through
    // a scope. Before alignment the long sled mark is exposed, then the raised
    // fork picks out the upper pad. It displays the real lens state only.
    const status = SIGHTING_READERS[1].foot;
    const cabinet = mesh([
      at(box(.21, .76, .25, iron), 0, .43, 0),
      at(box(.60, .11, .36, brass), 0, .86, 0),
      at(box(.27, .12, .31, iron), 0, .93, 0),
    ]);
    cabinet.position.set(status.x + 1.19, status.y, status.z + .26);
    this.statusVane.position.set(cabinet.position.x, status.y + .99, cabinet.position.z);
    this.statusVane.add(mesh([
      at(box(.59, .13, .09, enamel), 0, .07, 0),
      at(box(.18, .38, .11, brass), 0, .19, 0),
      ...[-1, 1].map(s => at(box(.087, .20, .11, enamel), s * .13, .40, 0)),
    ]));

    const { visitor, returnHead, returnFoot } = SIGHTING_WALK;
    const high = SIGHTING_READERS[1], low = SIGHTING_READERS[0];
    const highYaw = Math.atan2(high.foot.x - high.target.x, high.foot.z - high.target.z);
    const lowYaw = Math.atan2(low.foot.x - low.target.x, low.foot.z - low.target.z);
    const highMark = mesh([
      at(box(1.50, .61, .23, iron), 0, 0, -.12),
      box(1.62, .29, .12, enamel),
      ...[-1, 1].map(s => at(box(.11, .43, .095, brass), s * .5, 0, .018, 0, 0, -.35)),
    ]);
    highMark.position.copy(high.target);
    highMark.rotation.y = highYaw;
    const lowMark = mesh([
      box(.91, .38, .17, brass),
      at(box(.75, .106, .039, enamel), 0, 0, .097),
      ...[-1, 1].map(s => at(box(.075, .63, .093, iron), s * .32, -.41, -.045)),
    ]);
    lowMark.position.copy(low.target);
    lowMark.rotation.y = lowYaw;
    this.group.add(mesh([
      at(box(1.5, .041, .11, brass), visitor.x, visitor.y + .035, visitor.z - .82),
      ...[-1, 1].map(s => at(box(.42, .032, .10, enamel), returnHead.x + s * .14, returnHead.y + .045, returnHead.z - .51, 0, s * .65)),
      at(box(1.36, .042, .10, brass), returnFoot.x, returnFoot.y + .032, returnFoot.z + .89),
    ]), highMark, lowMark, cabinet, this.operator, this.statusVane, this.finder.group);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title && game.zone === 'gb_observatory';
    this.operator.visible = game.flags.has(GB_HAUL);
    if (this.group.visible) this.finder.update(game);
    this.statusVane.rotation.z = game.flags.has(GB_ALIGNED) ? 0 : -Math.PI / 2;
  }
}
