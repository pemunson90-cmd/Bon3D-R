import * as THREE from 'three/webgpu';
import { deadEndTerrainHeight } from '../sim/dead-end-region-terrain';
import type { Level } from '../sim/level';
import { lerp, v3, type V3 } from '../sim/math';
import { railPos, type RailGraph } from '../sim/rail';
import { at, box, cyl, merge, shade, torus } from './geo';

const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
const stone = 0x687477, paleStone = 0xabab91, wet = 0x486b70, iron = 0x405055;
const copper = 0xb47b50, brick = 0x815f4e, warm = 0xc49768, throat = 0x242829;
const CUT_INTERVAL = [8, 29] as const;
const SHORE_Z = [-73.1, -69.0, -65.2, -61.4, -58.7];
const GUTTER = [[73.2, -30.35], [74.15, -36.2], [74.3, -44.1], [75.2, -52.5], [74.9, -58.8],
  [73.25, -63.6], [71.9, -67.85]] as const;

type RailSpan = { a: V3; b: V3 };
function existingRails(rail: RailGraph): RailSpan[] {
  return Object.values(rail.segs).flatMap(seg => seg.samples.slice(1).map((b, i) => ({ a: seg.samples[i], b })));
}

/** Every new group fits outside an expanded rail plan or below the lowest nearby rail. */
function addClear(target: THREE.Group, spans: readonly RailSpan[], parts: THREE.BufferGeometry[], name: string) {
  if (!parts.length) return;
  const g = merge(parts);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  for (const { a, b } of spans) {
    if (Math.min(a.x, b.x) - 2.65 > max.x || Math.max(a.x, b.x) + 2.65 < min.x ||
      Math.min(a.z, b.z) - 2.65 > max.z || Math.max(a.z, b.z) + 2.65 < min.z) continue;
    if (max.y > Math.min(a.y, b.y) - .64) {
      g.dispose();
      return;
    }
  }
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = name;
  target.add(mesh);
}

function rod(a: V3, b: V3, radius: number, color: number, sides = 7) {
  const d = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z);
  const g = cyl(radius, radius, d.length(), sides, color);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

function tile(a: V3, b: V3, c: V3, d: V3, tint: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(
    [a, b, c, a, c, d].flatMap(p => [p.x, p.y, p.z]), 3,
  ));
  const color = new THREE.Color(tint);
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => [color.r, color.g, color.b]).flat(), 3));
  g.computeVertexNormals();
  return g;
}

function wayGutter(level: Level, group: THREE.Group, spans: readonly RailSpan[]) {
  // Follow the installed North Roof Street verge onto the solid headland above the sea outlets.
  for (let i = 1; i < GUTTER.length; i++) {
    const [x0, z0] = GUTTER[i - 1], [x1, z1] = GUTTER[i];
    const dx = x1 - x0, dz = z1 - z0, distance = Math.hypot(dx, dz);
    const sample = (t: number, lateral: number) => {
      const x = lerp(x0, x1, t) - lateral * dz / distance;
      const z = lerp(z0, z1, t) + lateral * dx / distance;
      const h = deadEndTerrainHeight(x, z, level);
      return h === null ? undefined : v3(x, h + .038, z);
    };
    const count = Math.ceil(distance / .39);
    const set: THREE.BufferGeometry[] = [];
    for (let j = 0; j < count; j++) {
      for (const [left, right, tint] of [[-.42, -.24, paleStone], [-.24, .24, wet], [.24, .42, paleStone]]) {
        const a = sample(j / count, left), b = sample(j / count, right);
        const c = sample((j + 1) / count, right), d = sample((j + 1) / count, left);
        if (a && b && c && d) set.push(tile(a, b, c, d, tint));
      }
    }
    const h = deadEndTerrainHeight(x0, z0, level);
    if (h !== null && i !== GUTTER.length - 1) {
      const yaw = Math.atan2(dx, dz);
      for (const across of [-.28, -.14, 0, .14, .28]) {
        set.push(at(box(.067, .036, .62, iron), x0 - across * dz / distance, h + .056, z0 + across * dx / distance, 0, yaw));
      }
    }
    addClear(group, spans, set, 'North Roof Street storm gutter');
  }
}

/** Locate the top of the actual authored west wall rather than recreating its contour. */
function shoreLip(level: Level, z: number): V3 | undefined {
  if (deadEndTerrainHeight(80, z, level) === null || deadEndTerrainHeight(56, z, level) !== null) return;
  let outside = 56, inside = 80;
  for (let step = 0; step < 13; step++) {
    const mid = (outside + inside) / 2;
    if (deadEndTerrainHeight(mid, z, level) === null) outside = mid;
    else inside = mid;
  }
  const y = deadEndTerrainHeight(inside + .028, z, level);
  return y === null ? undefined : v3(inside, y, z);
}

function halfArch(depth: number, radius: number, rise: number, tint: number) {
  const bricks: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * (i + .5) / 8;
    bricks.push(at(box(radius * .415, .27, depth, i % 3 === 0 ? shade(tint, .83) : tint),
      Math.cos(angle) * radius, rise + Math.sin(angle) * radius, 0, 0, 0, angle - Math.PI / 2));
  }
  return bricks;
}

function shoreline(level: Level, group: THREE.Group, spans: readonly RailSpan[]) {
  const rims = SHORE_Z.map(z => shoreLip(level, z));
  for (let i = 1; i < rims.length; i++) {
    const a = rims[i - 1], b = rims[i];
    if (!a || !b) continue;
    const edge = (p: V3, depth: number) => v3(p.x - .045, p.y - depth, p.z);
    addClear(group, spans, [
      tile(edge(b, .26), edge(a, .26), edge(a, .61), edge(b, .61), paleStone),
      tile(edge(b, .61), edge(a, .61), edge(a, 1.05), edge(b, 1.05), stone),
      tile(edge(b, 2.43), edge(a, 2.43), edge(a, 2.76), edge(b, 2.76), wet),
    ], 'Revetment courses at the actual cliff rim');
  }

  for (const [z, scale] of [[-69.35, 1], [-72.45, .68]]) {
    const lip = shoreLip(level, z);
    if (!lip) continue;
    const face = v3(lip.x - .38, lip.y - 3.5 * scale, z);
    const yaw = -Math.PI / 2;
    const arch = [
      at(box(2.41, 1.42, .08, throat), 0, .74, -.033),
      at(box(2.91, .23, 1.33, wet), 0, -.095, .47),
      ...[-1, 1].map(k => at(box(.25, 1.4, .34, stone), k * 1.18, .70, 0)),
      ...halfArch(.35, 1.19, 1.37, paleStone),
      ...[-.67, -.22, .22, .67].map(x => at(box(.09, 1.89 - Math.abs(x) * .30, .13, iron), x, .91, .05)),
      at(box(.93, .082, 1.29, 0x729492), -.12, .025, .63),
      at(box(.05, 1.02, .022, 0x96b6a7), -.32, -.48, 1.11),
      at(box(.06, 2.84, .027, wet), .03, -1.33, 1.12),
      at(box(.035, 1.60, .02, 0x789b96), .40, -.75, 1.14),
    ];
    addClear(group, spans, arch.map(g => at(g, face.x, face.y, face.z, 0, yaw, 0, scale)), 'North shoulder runoff mouth');
  }

  // The bore drops below the walking verge. Only the flat grates reach public pavement.
  const top = shoreLip(level, -68.8);
  if (top) {
    const a = v3(top.x - .18, top.y - .41, top.z + .34);
    const b = v3(top.x - .39, top.y - 1.94, top.z + .34);
    const c = v3(top.x - .39, top.y - 1.94, top.z - .56);
    addClear(group, spans, [rod(a, b, .14, 0x7e9180), rod(b, c, .14, wet),
      at(torus(.16, .040, copper), b.x, b.y + .14, b.z, Math.PI / 2)], 'Masonry mounted leader');
  }
}

function expressTrestles(level: Level, group: THREE.Group, spans: readonly RailSpan[]) {
  const line = level.rail.segs.seg_direct;
  if (!line) return;
  // Match the actual 6 + 7k Works trestle placement. These straps attach below its top baulk.
  for (let s = 6; s < line.length - 3; s += 7) {
    if (s < CUT_INTERVAL[0] || s > CUT_INTERVAL[1]) continue;
    const p = v3(), t = v3();
    railPos(line, s, p, t);
    const yaw = Math.atan2(t.x, t.z);
    const layers: THREE.BufferGeometry[] = [
      at(box(2.66, .18, .27, iron), 0, -1.60, .09),
      at(box(2.96, .22, .26, brick), 0, -3.95, .10),
      at(box(.20, 2.14, .18, copper), -.82, -2.68, .15, 0, 0, -.55),
      at(box(.20, 2.14, .18, copper), .82, -2.68, .15, 0, 0, .55),
      ...[-1.12, -.86, .86, 1.12].map(x => at(cyl(.069, .075, .052, 6, warm), x, -1.60, .263, Math.PI/2)),
    ];
    addClear(group, spans, layers.map(g => at(g, p.x, p.y, p.z, 0, yaw)), 'Works approach trestle straps');
  }
}

function sphBolt() {
  return cyl(.061, .061, .047, 6, warm).rotateX(Math.PI / 2);
}

function worksWall(group: THREE.Group, spans: readonly RailSpan[]) {
  // The outer face of the existing 14 m plateau ends at x 28. Keep all relief outside it.
  for (const [z, high] of [[-53.7, 10.95], [-57.3, 12.35], [-45.4, 11.92]]) {
    const face = v3(28.045, high - 3.35, z);
    const low = [
      at(box(2.73, 1.55, .09, throat), 0, .76, -.012),
      at(box(3.04, .24, .38, brick), 0, -.16, .12),
      ...[-1, 1].map(s => at(box(.27, 1.55, .34, brick), s * 1.18, .76, .045)),
      ...halfArch(.36, 1.21, 1.49, warm),
      ...[-.63, 0, .63].map(x => at(box(.083, 1.85, .14, iron), x, .92, .095)),
    ];
    addClear(group, spans, low.map(g => at(g, face.x, face.y, face.z, 0, Math.PI / 2)), 'Works east retaining wall scuppers');
  }
  // Copper discharge manifold crosses below the old approach deck.
  const p = [v3(28.42, 6.45, -58.8), v3(28.42, 6.45, -46.28), v3(28.44, 3.08, -46.28)];
  addClear(group, spans, [rod(p[0], p[1], .24, iron), rod(p[1], p[2], .22, copper),
    ...[-57.1, -54.4, -51.7, -49.0, -46.3].map(z => at(torus(.27, .043, copper), 28.42, 6.45, z))],
  'Works wall drain manifold');

  // A low copper intake returns onto the existing cable-shop eave, above its clear north-side grades.
  const y = 18.44;
  const aprons = [
    rod(v3(26.41, y, -62.36), v3(26.41, y, -58.46), .075, iron),
    rod(v3(26.43, y, -59.15), v3(26.43, 16.87, -59.15), .105, copper),
    at(box(.18, .49, .91, brick), 26.42, 16.78, -59.15),
    ...[-62.06, -60.94, -59.82, -58.7].map(z => at(torus(.085, .021, warm), 26.41, y, z)),
  ];
  addClear(group, spans, aprons, 'Cable shop east eave and cable-service trough');
}

export class RailLandscapeView {
  readonly group = new THREE.Group();

  constructor(level: Level) {
    this.group.name = 'Franken Line landscape reveals';
    const spans = existingRails(level.rail);
    wayGutter(level, this.group, spans);
    shoreline(level, this.group, spans);
    expressTrestles(level, this.group, spans);
    worksWall(this.group, spans);
  }
}
