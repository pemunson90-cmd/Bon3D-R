import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import { COAST_SHELF_KEEPSAKE_SITE as S, hasCoastShelfKeepsake } from '../sim/coast-shelf-keepsake';
import { at, box, cyl, merge, paint, plane } from './geo';

const pale = 0xf3e8cc, timber = 0x514036, oxidized = 0x557765;
const brass = 0xe2ad57, edges = 0x95683b, iron = 0x334a49;

export function coastShelfKeepsakePickup(material: THREE.Material): THREE.Mesh {
  // The real ring opening and edge notch survive at pickup size as negative space.
  const shape = new THREE.Shape();
  shape.moveTo(-.28, -.24);
  shape.lineTo(.23, -.24);
  shape.lineTo(.31, -.15);
  shape.lineTo(.31, -.08);
  shape.lineTo(.23, -.03);
  shape.lineTo(.31, .03);
  shape.lineTo(.31, .16);
  shape.lineTo(.18, .32);
  shape.lineTo(-.18, .32);
  shape.lineTo(-.30, .18);
  shape.closePath();
  const eye = new THREE.Path();
  eye.absellipse(0, .192, .075, .066, 0, Math.PI * 2, true, 0);
  shape.holes.push(eye);
  const tally = new THREE.ExtrudeGeometry(shape, {
    depth: .055, bevelEnabled: true, bevelThickness: .017, bevelSize: .012, bevelSegments: 1, curveSegments: 5,
  });
  const parts = [at(paint(tally, brass, edges), 0, 0, -.029)];
  const numeral = [
    [-.076, .084, .132, .032], [.003, .017, .028, .116], [-.068, -.035, .100, .032],
    [-.112, -.116, .03, .143], [-.054, -.177, .140, .032],
  ];
  for (const side of [-1, 1]) {
    for (const [x, y, w, h] of numeral) {
      parts.push(at(box(w, h, .006, iron), x * side, y, .032 * side));
    }
    parts.push(at(box(.11, .02, .006, oxidized), .14 * side, -.17, .033 * side, 0, 0, .17 * side));
  }
  const mesh = new THREE.Mesh(merge(parts), material);
  mesh.name = 'Notched ferry tally';
  return mesh;
}

export function buildCoastShelfKeepsakeView(level: Level): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Ferry draining ledge';
  if (!hasCoastShelfKeepsake(level)) return group;
  const { west, east, south, north } = S.bounds;
  // The footprint begins east of the stock scenic bay, so there is just one surface here.
  const wet = new THREE.Mesh(plane(east - west, north - south, 0x70b2b4),
    new THREE.MeshBasicMaterial({ color: 0xa0dfdc, vertexColors: true, transparent: true, opacity: .42,
      depthWrite: false, side: THREE.DoubleSide }));
  wet.position.set((west + east) / 2, S.water.surfaceY, (south + north) / 2);
  wet.rotation.x = -Math.PI / 2;
  group.add(wet);
  const { x, y, z } = S.fork;
  const parts = [
    at(box(.18, 1.75, .17, timber), x, y + .96, z),
    at(box(.18, .99, .17, pale), x - .29, y + 1.82, z, 0, 0, .66),
    at(box(.18, .99, .17, pale), x + .29, y + 1.82, z, 0, 0, -.66),
    at(box(1.92, .18, .23, oxidized), x, S.water.bottomY + 1.14, south + .12),
    at(box(1.77, .09, .22, pale), x, S.water.bottomY + 1.27, south + .12),
  ];
  for (const dx of [-.69, 0, .69]) {
    parts.push(at(cyl(.058, .058, .32, 6, brass), x + dx, S.water.bottomY + 1.07, south + .29, Math.PI / 2));
  }
  const { low, high } = S.grade;
  const pitch = -Math.atan2(high.y - low.y, high.z - low.z);
  for (const t of [.12, .29, .46, .63, .80, .94]) {
    const y = low.y + t * (high.y - low.y);
    const z = low.z + t * (high.z - low.z);
    for (const side of [-1, 1]) {
      parts.push(at(box(.52, .038, .22, pale), low.x + side * 1.56, y + .025, z, pitch));
    }
  }
  // Three pairs of pale cleats turn off the occupied cliff route toward the dry overlook.
  for (const x of [1222.78, 1225.18, 1227.58]) {
    for (const z of [251.88, 252.83]) parts.push(at(box(.63, .034, .13, pale), x, S.approach.y + .02, z));
  }
  group.add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  return group;
}
