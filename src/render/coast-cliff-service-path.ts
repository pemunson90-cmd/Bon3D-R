import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import {
  CLIFF_ROUTE_STRUCTURES, CLIFF_SERVICE_DECKS, CLIFF_SERVICE_GUARD_HEIGHT, CLIFF_SERVICE_GUARD_WIDTH,
  CLIFF_SERVICE_RAILS, hasCoastCliffServicePath,
} from '../sim/coast-cliff-service-path';
import { at, box, cyl, merge, torus } from './geo';

const timber = 0x66563d;
const whitewash = 0xe2dcb8;
const rope = 0xa9946c;
const iron = 0x434f4d;

export function buildCoastCliffServicePathView(level: Level): THREE.Group {
  const group = new THREE.Group();
  if (!hasCoastCliffServicePath(level)) return group;
  const parts: THREE.BufferGeometry[] = [];

  for (const { center, size, color } of CLIFF_ROUTE_STRUCTURES) {
    parts.push(at(box(size.x, size.y, size.z, color), center.x, center.y, center.z));
  }
  // Side laths break the wind. The open front is wide enough to get around the bench.
  for (let z = 289.52; z <= 293.6; z += .43) {
    parts.push(at(box(.066, 2.93, .037, timber), 1228.5, 7.53, z));
    parts.push(at(box(.022, .037, .13, 0xa99d76), 1228.46, 6.48, z + .09));
  }
  for (let x = 1224.8; x < 1228.79; x += .37) {
    parts.push(at(box(.13, .055, 5.23, 0x526358), x, 9.34, 291.55));
  }
  for (const z of [290.44, 291.53, 292.48]) {
    parts.push(at(cyl(.075, .075, .48, 6, timber), 1228.34, 8.05, z, 0, 0, Math.PI / 2));
    for (const offset of [-.055, 0, .055]) {
      parts.push(at(torus(.30, .029, rope, Math.PI * 2, 5, 14), 1228.14 + offset, 7.79, z,
        0, Math.PI / 2, 0, .85, 1.65, 1));
    }
  }
  for (const z of [290.6, 291.13, 291.65]) {
    parts.push(at(torus(.26, .034, rope, Math.PI * 2, 5, 14), 1227.9, 6.94, z, -Math.PI / 2));
  }
  parts.push(at(box(.37, .15, .47, whitewash), 1224.85, 8.52, 289.45));

  for (const rail of CLIFF_SERVICE_RAILS) {
    const length = rail.toZ - rail.fromZ;
    const run = Math.hypot(length, rail.toY - rail.fromY);
    const tilt = -Math.atan2(rail.toY - rail.fromY, length);
    const z = (rail.toZ + rail.fromZ) / 2;
    const y = (rail.toY + rail.fromY) / 2;
    const guardDepth = CLIFF_SERVICE_GUARD_HEIGHT / 2;
    const guardY = y + CLIFF_SERVICE_GUARD_HEIGHT - Math.cos(tilt) * guardDepth;
    const guardZ = z - Math.sin(tilt) * guardDepth;
    parts.push(at(box(CLIFF_SERVICE_GUARD_WIDTH, CLIFF_SERVICE_GUARD_HEIGHT, run, 0x857351),
      rail.x, guardY, guardZ, tilt));
    parts.push(at(box(.20, .06, run, whitewash), rail.x, y + CLIFF_SERVICE_GUARD_HEIGHT - .031, z, tilt));
    const count = Math.ceil(length / 2.1);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      parts.push(at(box(.19, .82, .19, timber), rail.x, rail.fromY + (rail.toY - rail.fromY) * t + .41, rail.fromZ + length * t));
    }
  }

  for (const d of CLIFF_SERVICE_DECKS) {
    if (d.fromY === d.toY || d.id.startsWith('catch')) continue;
    const pitch = -Math.atan2(d.toY - d.fromY, d.toZ - d.fromZ);
    for (const t of [.14, .46, .80]) {
      const y = d.fromY + (d.toY - d.fromY) * t + .024;
      const z = d.fromZ + (d.toZ - d.fromZ) * t;
      for (const x of [1217.63, 1221.37]) parts.push(at(box(.39, .039, .22, whitewash), x, y, z, pitch));
    }
  }

  // Keep pegs on the shore edge and outside the clear underpass alignment.
  for (const x of [1184, 1189, 1195, 1201, 1207, 1213]) {
    parts.push(at(box(.19, .94, .19, timber), x, .55, 246.62),
      at(box(.22, .25, .23, whitewash), x, .94, 246.62));
  }
  // Both lip and catch use the same pale stripes. The central flight lane stays open.
  for (const z of [280.59, 283.45]) {
    parts.push(at(box(.16, 1.10, .17, timber), 1206.1, 3.73, z),
      at(box(.20, .42, .20, whitewash), 1206.1, 4.12, z));
  }
  for (const z of [281.28, 284.32]) {
    parts.push(at(box(.16, .84, .17, timber), 1216.38, 5.07, z),
      at(box(.20, .24, .20, whitewash), 1216.38, 5.40, z));
  }
  for (const z of [281.9, 282.45, 283]) {
    parts.push(at(box(.66, .035, .18, whitewash), 1216.62, 4.676, z));
    parts.push(at(box(.66, .035, .18, whitewash), 1212.72, 3.206, z));
  }
  for (const z of [253.03, 263.08]) {
    for (const x of [1217.22, 1221.75]) {
      parts.push(at(box(.19, 1.74, .19, iron), x, .95, z),
        at(box(.21, .38, .21, whitewash), x, 1.58, z));
    }
  }
  group.add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  return group;
}
