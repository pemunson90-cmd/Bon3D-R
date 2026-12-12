import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import {
  FRANKEN_LINE_KEEPSAKE as layout, FRANKEN_LINE_KEEPSAKE_ID,
} from '../sim/franken-line-keepsake';
import { at, box, cyl, merge, torus } from './geo';

const brass = 0xc5a069;
const edge = 0x705c4a;
const iron = 0x414b52;
const enamel = 0x355e60;
const boneWhite = 0xe1d7b6;

function bridgeMark(x = 0, y = 0, z = 0, scale = 1) {
  return [
    at(torus(.16 * scale, .033 * scale, boneWhite, Math.PI, 5, 10), x, y - .07 * scale, z),
    ...[-1, 1].map(side => at(box(.07 * scale, .16 * scale, .06 * scale, boneWhite),
      x + side * .16 * scale, y - .133 * scale, z)),
    at(box(.46 * scale, .052 * scale, .06 * scale, boneWhite), x, y - .197 * scale, z),
  ];
}

function signalMark(x = 0, y = 0, z = 0, scale = 1) {
  return [
    at(torus(.099 * scale, .030 * scale, boneWhite, Math.PI * 2, 5, 10), x, y + .03 * scale, z),
    at(box(.053 * scale, .212 * scale, .063 * scale, boneWhite), x, y - .119 * scale, z),
    at(box(.22 * scale, .045 * scale, .063 * scale, boneWhite), x, y - .216 * scale, z),
  ];
}

export function buildFrankenLineKeepsakePickup(material: THREE.Material): THREE.Object3D {
  // Both jaws open at different angles; the bar, pivot and filed edges stay exposed.
  const jaw = (x: number, angle: number, marking: THREE.BufferGeometry[]) => at(merge([
    at(box(.45, .47, .087, brass, edge), 0, .045, .019),
    at(box(.37, .35, .022, enamel), 0, .090, .071),
    ...marking,
    at(box(.43, .072, .104, brass), 0, .278, .066),
  ]), x, -.03, .058, angle);
  return new THREE.Mesh(merge([
    at(box(1.03, .094, .28, brass, edge), 0, -.227, .018),
    at(box(.89, .069, .053, edge), -.036, -.190, -.11),
    at(cyl(.054, .054, .931, 8, iron), 0, -.124, .049, 0, 0, Math.PI / 2),
    jaw(-.237, -.16, bridgeMark(0, .127, .099, .70)),
    jaw(.237, -.28, signalMark(0, .133, .102, .70)),
    ...[-.448, .448].map(x => at(cyl(.078, .078, .041, 7, brass), x, -.124, .049, 0, 0, Math.PI / 2)),
  ]), material);
}

export class FrankenLineKeepsakeView {
  readonly group = new THREE.Group();

  constructor(level: Level) {
    if (!level.collectibles.some(item => item.id === FRANKEN_LINE_KEEPSAKE_ID)) return;
    const { upper, lower, rest, restHalf, grade } = layout;
    const part = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, yaw = 0) =>
      at(geometry, x, y, z, 0, yaw);
    const marker = (withArch: boolean) => merge([
      box(.57, .45, .075, brass, edge),
      at(box(.49, .38, .024, enamel), 0, 0, .047),
      ...(withArch ? bridgeMark(0, .055, .071, .82) : signalMark(0, .050, .071, .76)),
    ]);
    const parts = [
      part(marker(true), upper.x, upper.y + .97, upper.z, -Math.PI / 2),
      part(marker(false), lower.x, lower.y + .99, lower.z + .015),
      // The rest carries a bolted saddle. The collectible model supplies the removable clip.
      part(box(.38, .055, .48, enamel), rest.x - .20, rest.y + restHalf.y * 2 + .026, rest.z),
      part(box(.43, .078, .045, brass), rest.x - .20, rest.y + restHalf.y * 2 + .05, rest.z - .213),
      part(box(.08, .082, .41, brass), rest.x + .004, rest.y + restHalf.y * 2 + .05, rest.z),
      part(box(.92, .099, .047, iron), rest.x, rest.y + .41, rest.z + .363),
    ];
    // Flush bench-side inlays repeat the plates at the turn. They carry no signal state.
    for (const [x, z] of [[167.17, -63.91], [168.24, -64.35], [168.92, -65.43], [169.79, -65.83]]) {
      parts.push(part(box(.29, .018, .14, brass), x, grade.end.y + .012, z));
    }
    this.group.add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  }
}
