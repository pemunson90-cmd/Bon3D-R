import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import type { V3 } from '../sim/math';
import { HEIGHTS_DESCENT_CAVE } from '../sim/heights-descent-cave';
import { at, box, cyl, merge } from './geo';

const lead = 0x373943, timber = 0x684f40, chalk = 0xe9deb9, blue = 0x78949d;
const prefix = 'hn_descent_cave_';

export function buildHeightsDescentCaveView(level: Level) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  const mesh = (pieces: THREE.BufferGeometry[]) => new THREE.Mesh(merge(pieces), material);
  const { descent, ridge } = HEIGHTS_DESCENT_CAVE;

  const portal = (a: V3, b: V3, half: number, side: 'mouth' | 'ridge') => {
    const head = new THREE.Group();
    // +Z faces back along the grade. The portal holds two utility standards
    // outside its walkable width, leaving the actual rock aperture open.
    head.position.set(a.x, a.y, a.z);
    head.rotation.y = Math.atan2(a.x - b.x, a.z - b.z);
    const h = side === 'mouth' ? 3.18 : 3.33;
    const pieces = [
      at(box(half * 2 + .57, .28, .28, lead), 0, h + .15, .08),
      at(box(half * 2 + .31, .14, .25, timber), 0, h - .03, .15),
      ...[-1, 1].flatMap(s => [
        at(box(.25, h + .34, .32, timber), s * half, h / 2, .07),
        at(box(.41, .72, .40, lead), s * half, .31, .07),
        at(box(.21, 1.38, .21, chalk), s * half, h - .88, .23),
        at(box(.23, .12, .24, blue), s * half, h - 1.37, .29),
        at(cyl(.053, .065, .18, 7, lead), s * half, h - .40, .29, Math.PI / 2),
      ]),
    ];
    if (side === 'mouth') {
      pieces.push(
        at(box(.71, .23, .12, chalk), -1.03, h + .38, .21),
        at(box(.71, .23, .12, chalk), 1.03, h + .38, .21),
      );
    }
    head.add(mesh(pieces));
    group.add(head);
  };
  portal(descent[2], descent[3], 2.42, 'mouth');
  portal(ridge[3], ridge[2], 1.98, 'ridge');

  for (const col of level.colliders) {
    if (!col.id.startsWith(prefix) || !col.id.includes('_grade_')) continue;
    if (col.id.endsWith('descent_grade_1') || col.id.endsWith('lower_grade_1')) continue;
    const roll = col.id.includes('descent_grade');
    // The shallow wear bands sit in local collider coordinates, including
    // pitch, so moving a grade in the plan moves its corresponding markings.
    const lines = roll ? [-.44, .44].map(x =>
      at(box(.045, .026, col.h.z * 1.73, blue), x, col.h.y + .012, 0)) : [-.57, .57].map(x =>
      at(box(.071, .025, col.h.z * 1.63, chalk), x, col.h.y + .011, 0));
    if (!roll) {
      for (const s of [-1, 1]) lines.push(at(box(.09, .024, .28, blue), .70 * s, col.h.y + .012, col.h.z * .48));
    }
    const geo = mesh(lines);
    geo.position.copy(col.c);
    geo.rotation.set(col.pitch, col.yaw, 0, 'YXZ');
    group.add(geo);
  }

  const hub = descent[descent.length - 1];
  group.add(mesh([
    ...[-1, 1].flatMap(s => [
      at(box(.084, .62, .079, lead), hub.x + 1.22 * s, hub.y + 2.99, hub.z + .25),
      at(box(.22, .105, .20, lead), hub.x + 1.22 * s, hub.y + 2.65, hub.z + .25),
      at(box(.15, .31, .16, chalk), hub.x + 1.22 * s, hub.y + 2.82, hub.z + .25),
    ]),
    at(box(.57, .04, .083, chalk), hub.x - .52, hub.y + .027, hub.z - .57, 0, -.75),
    at(box(.57, .04, .083, chalk), hub.x + .33, hub.y + .027, hub.z + 1.09, 0, .17),
  ]));
  return group;
}
