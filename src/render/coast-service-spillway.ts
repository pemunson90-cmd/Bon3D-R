import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import {
  COAST_SPILLWAY as L, SPILLWAY_SEA_OPENING, SPILLWAY_STATIONS, hasCoastSpillway,
} from '../sim/coast-service-spillway';
import { at, box, merge, plane } from './geo';

import type { SeaOpening } from './coast-outboard-works';

export function spillwaySeaOpenings(level: Level, baseline: readonly SeaOpening[]): readonly SeaOpening[] {
  return hasCoastSpillway(level) ? [...baseline, SPILLWAY_SEA_OPENING] : baseline;
}

const dark = 0x50625c;
const copper = 0xba9860;
const pale = 0xe2dfbe;

export function buildCoastSpillwayView(level: Level): THREE.Group {
  const group = new THREE.Group();
  if (!hasCoastSpillway(level)) return group;
  const water = new THREE.Mesh(plane(L.east - L.west, L.bank - L.sea, 0x60aaa9),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .33, depthWrite: false, side: THREE.DoubleSide }));
  water.rotation.x = -Math.PI / 2;
  water.position.set((L.west + L.east) / 2, L.volume.surfaceY, (L.sea + L.bank) / 2);
  group.add(water);

  const marks: THREE.BufferGeometry[] = [];
  for (let i = 1; i < SPILLWAY_STATIONS.length; i++) {
    const a = SPILLWAY_STATIONS[i - 1], b = SPILLWAY_STATIONS[i];
    for (const t of [.24, .70]) {
      const x = a.x + (b.x - a.x) * t;
      const y = a.wetY + (b.wetY - a.wetY) * t;
      const tilt = Math.atan2(b.wetY - a.wetY, b.x - a.x);
      marks.push(at(box(.24, .027, 1.02, copper), x, y + .045, 218.6, 0, 0, tilt));
      marks.push(at(box(.24, .027, 1.02, copper), x, y + .045, 220.0, 0, 0, tilt));
      const ridge = a.dryY + (b.dryY - a.dryY) * t;
      marks.push(at(box(.46, .026, .28, pale), x, ridge + .042, L.dryCenterZ));
    }
  }

  for (const mouth of [L.westMouth, L.eastMouth]) {
    for (const side of [-1, 1]) {
      const z = mouth.z + side * .77;
      marks.push(at(box(.14, 1.30, .13, dark), mouth.x, mouth.y + .65, z),
        at(box(.20, .29, .19, copper), mouth.x, mouth.y + 1.23, z));
    }
  }
  // Side rails provide the collision. The pale tops identify the optional middle escape.
  const saddle = L.saddle;
  const pitch = -Math.atan2(saddle.topY - saddle.lowY, saddle.toZ - saddle.fromZ);
  for (const t of [.22, .47, .72, .91]) {
    const z = saddle.fromZ + (saddle.toZ - saddle.fromZ) * t;
    const y = saddle.lowY + (saddle.topY - saddle.lowY) * t;
    marks.push(at(box(1.04, .045, .16, pale), saddle.x, y + .044, z, pitch));
  }

  // A dark wet face and pale high-tide seam make the low run read through the surface.
  const waterY = L.volume.surfaceY;
  const wallZ = L.sea - .14;
  const width = L.east - L.west;
  const center = (L.west + L.east) / 2;
  marks.push(at(box(width, .36, .024, 0x344f4d), center, waterY - .16, L.sea + .012),
    at(box(width, .05, .034, 0xc7c49e), center, waterY + .03, L.sea + .016));
  for (let i = 1; i < SPILLWAY_STATIONS.length; i++) {
    const a = SPILLWAY_STATIONS[i - 1], b = SPILLWAY_STATIONS[i];
    const x = (a.x + b.x) / 2;
    const tilt = Math.atan2(b.dryY - a.dryY, b.x - a.x);
    // Paired rubbed seams sit on the raised dry crown, away from the copper wet-bed combs.
    for (const side of [-1, 1]) {
      const z = L.dryCenterZ + side * .13;
      const crown = (a.dryY + b.dryY) / 2;
      const lower = (crown - L.shelfY) * .13 / (side < 0 ? L.dryCenterZ - L.bank - .11 : L.shelf - L.dryCenterZ);
      marks.push(at(box((b.x - a.x) * .71, .016, .06, side < 0 ? 0x72796a : 0xbabb96),
        x, crown - lower + .018, z, 0, 0, tilt));
    }
    for (const f of [.24, .77]) {
      const seamX = a.x + (b.x - a.x) * f;
      marks.push(at(box(.11, .52, .026, 0x3f5450), seamX, waterY + .19, L.sea + .019));
    }
  }

  // The access profiles sit above the existing retaining walls, clear of both mouths.
  const capY = -.68;
  const west = L.west - .14, east = L.east + .14;
  for (const z of [219.15, 222.2]) {
    marks.push(at(box(.23, 1.09, .22, dark), west, capY + .54, z),
      at(box(.25, .17, .55, copper), west, capY + 1.04, z));
  }
  // White cold-store stack with a blue band and a square top.
  for (const z of [225.65, 228.05]) {
    marks.push(at(box(.24, 1.62, .32, pale), east, capY + .81, z),
      at(box(.27, .24, .36, 0x5a7b86), east, capY + 1.18, z),
      at(box(.34, .16, .48, pale), east, capY + 1.59, z));
  }
  // The broad pale fork is on the seawall and points back to the actual saddle.
  marks.push(at(box(.24, 1.46, .25, dark), saddle.x, capY + .73, wallZ));
  for (const side of [-1, 1]) {
    marks.push(at(box(.19, .79, .23, pale), saddle.x + side * .24, capY + 1.63, wallZ, 0, 0, -side * .49));
  }

  group.add(new THREE.Mesh(merge(marks), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return group;
}
