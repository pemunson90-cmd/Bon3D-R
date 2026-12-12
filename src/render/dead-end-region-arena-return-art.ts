import type * as THREE from 'three/webgpu';
import type { V3 } from '../sim/math';
import { at, box, cyl, torus } from './geo';

const iron = 0x525961, bronze = 0xa9885c, wood = 0x7d6651, pale = 0xa1a8a5;
const enamel = 0x6a726d;

// A punch-mark plate is built in its own face plane so it can be read from either road.
function plate(x: number, y: number, z: number, yaw: number): THREE.BufferGeometry[] {
  const pieces = [
    box(1.32, .64, .048, iron),
    at(box(1.18, .50, .054, enamel), 0, 0, .02),
    at(box(.23, .072, .025, pale), -.38, 0, .06),
    at(torus(.093, .033, pale), 0, 0, .06),
    ...[.32, .46].map(u => at(cyl(.046, .046, .025, 8, pale), u, 0, .06, Math.PI / 2)),
  ];
  return pieces.map(piece => at(piece, x, y, z, 0, yaw));
}

export function shutterFace(w: number, h: number, d: number): THREE.BufferGeometry[] {
  const slatWidth = w / 7;
  return [
    box(w, h, d - .045, wood, 0x443f38),
    ...Array.from({ length: 7 }, (_, i) =>
      at(box(slatWidth - .026, h - .18, .024, i % 2 === 0 ? wood : 0x85725d),
        (i - 3) * slatWidth, 0, d / 2 - .019)),
    ...[-1, 1].flatMap(side => [
      at(box(w, .17, d, iron), 0, side * (h / 2 - .085)),
      at(box(.14, h, d, iron), side * (w / 2 - .07)),
      ...[-2.97, -1.49, 0, 1.49, 2.97].map(x =>
        at(cyl(.048, .048, .023, 7, bronze), x, side * (h / 2 - .085), d / 2 - .012, Math.PI / 2)),
    ]),
    at(box(w, .10, d, iron), 0, 0),
  ];
}

export function galleryPierDetails(): THREE.BufferGeometry[] {
  // The outside faces of the existing pier and guard carry the old ticket punches.
  return [
    ...plate(-5.5, 2.12, .34, 0),
    ...plate(5.5, 2.12, .34, 0),
    ...[-1, 1].map(side => at(box(2.98, .18, .045, iron), 5.5 * side, 3.28, .33)),
    at(box(7.92, .042, .38, bronze), 0, 1.10, -.40),
  ];
}

export function descentDetails(launch: V3, catchDeck: V3): THREE.BufferGeometry[] {
  const details: THREE.BufferGeometry[] = [];
  // Broken paint on the now open deck points toward the shelf without crossing the walk fork.
  for (const x of [3.48, 4.27, 5.06]) {
    for (const side of [-1, 1]) {
      details.push(at(box(.59, .014, .085, pale), launch.x + x, launch.y + .065,
        launch.z + .72 + side * .24, 0, -side * .58));
    }
  }
  // The landing rails show pale facing on the approach and bronze trim on the walk-out.
  for (const side of [-1, 1]) {
    const z = catchDeck.z + side * 4.65;
    details.push(
      at(box(.045, .72, .43, pale), catchDeck.x - 1.22, catchDeck.y + .62, z),
      at(box(6.96, .095, .42, bronze), catchDeck.x + 2.40, catchDeck.y + 1.105, z),
    );
  }
  // This sill inlay marks the public exit from the deck, visible in reverse as well.
  for (const side of [-1, 1]) {
    details.push(at(box(1.16, .016, .12, pale), catchDeck.x + 5.82, catchDeck.y + .013,
      catchDeck.z + side * 2.48));
  }
  return details;
}

export function ticketCutDetails(): THREE.BufferGeometry[] {
  return [
    // Folded roof baffles form a saw-cut edge above the existing canopy and face West Wash.
    ...[-2.78, -1.85, -.92, .01].map((z, i) =>
      at(box(.30, .33 + i * .16, .76, iron, wood), 3.96, 4.21 + i * .08, z)),
    ...plate(4.31, 3.79, -1.55, Math.PI / 2),
    ...plate(-4.31, 3.79, -1.55, -Math.PI / 2),
    at(box(8.45, .11, .055, bronze), 0, 4.07, .19),
    // The actual exterior desk supports three drying slots. The public opening is south of the canopy.
    at(box(1.22, .059, .84, iron), 2.95, .865, 2.35),
    ...[2.58, 2.95, 3.32].flatMap((x, i) => [
      at(box(.26, .045, .42, wood), x, .916, 2.39),
      at(box(.20, .018, .28, 0xb3a791), x + .02, .950, 2.36, 0, (i - 1) * .18),
      at(box(.18, .07, .055, bronze), x, .954, 2.52),
    ]),
  ];
}

export function footWalkInlays(road: readonly V3[]): THREE.BufferGeometry[] {
  // Use the same walk knots as the collision strip. Low paint ticks show the
  // walking line rounding the drain and remain legible from the lower shelf.
  return road.slice(1, -1).flatMap((point, i) => {
    const next = road[i + 2];
    const dx = next.x - point.x, dz = next.z - point.z;
    const length = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const pitch = -Math.atan2(next.y - point.y, length);
    return [-1, 1].map(side => at(box(.36, .018, .36, pale),
      point.x + dx * .12 + side * dz / length * 1.23,
      point.y + (next.y - point.y) * .12 + .024,
      point.z + dz * .12 - side * dx / length * 1.23,
      pitch, yaw));
  });
}
