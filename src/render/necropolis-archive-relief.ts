import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import { civicPoint } from '../sim/civic';
import { ARCHIVE_RELIEF_BRIDGE, ARCHIVE_RELIEF_ROUTES, ARCHIVE_RELIEF_TABLE as T,
  type IndexMark } from '../sim/necropolis-archive';
import { v3, type V3 } from '../sim/math';
import { at, box, cyl, merge, torus } from './geo';

const walnut = 0x6b4e39, slate = 0x39494b, pale = 0xe9d5a2;
const brick = 0x966f63, bench = 0x9b8666, steel = 0x56635f, water = 0x54787c;
const material = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
const forward = new THREE.Vector3(0, 0, 1);
const routes = ['receiving', 'bridge', 'canal'] as const;
type Route = typeof routes[number];

function project(point: V3) {
  const s = T.survey;
  return new THREE.Vector3((point.x - s.x) * s.xScale,
    .062 + (point.y - s.low) * s.rise, (point.z - s.z) * s.zScale);
}

function slab(x0: number, z0: number, x1: number, z1: number, y: number, color: number, depth?: number) {
  const center = project(v3((x0 + x1) / 2, y, (z0 + z1) / 2));
  const h = depth ?? Math.max(.043, center.y - .05);
  return at(box((x1 - x0) * T.survey.xScale, h, (z1 - z0) * T.survey.zScale, color),
    center.x, center.y - h / 2, center.z);
}

function ribbon(a: V3, b: V3, width: number, height: number, color: number, lift = .025) {
  const first = project(a), end = project(b);
  const tangent = end.clone().sub(first);
  const length = tangent.length();
  const middle = first.add(end).multiplyScalar(.5);
  const part = box(width, height, length + .016, color);
  part.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(forward, tangent.normalize()));
  return part.translate(middle.x, middle.y + lift, middle.z);
}

function mark(mark: IndexMark, x: number, y: number, z: number, color: number, scale = 1): THREE.BufferGeometry[] {
  if (mark === 'ring') return [at(torus(.093, .028, color), x, y, z, Math.PI / 2, 0, 0, scale)];
  if (mark === 'bars') return [-.060, 0, .060].map(dx =>
    at(box(.031, .028, .16, color), x + dx * scale, y, z, 0, 0, 0, scale));
  return [-1, 0, 1].map(i =>
    at(box(.085, .031, .047, color), x + i * .067 * scale, y, z + (i === 0 ? .021 : 0) * scale,
      0, i === 0 ? 0 : i * -.71, 0, scale));
}

function pathMeshes(path: readonly V3[], kind: IndexMark, color: number) {
  const strip: THREE.BufferGeometry[] = [], accents: THREE.BufferGeometry[] = [];
  const width = kind === 'wave' ? .109 : .095;
  strip.push(...path.slice(1).map((end, i) => ribbon(path[i], end, width, .028, color)));
  for (const point of path.filter((_, i) => i % 2 === 0)) {
    const p = project(point);
    accents.push(...mark(kind, p.x, p.y + .062, p.z, pale, .64));
  }
  return { strip, accents };
}

function readingPlate(label: string, position: V3, yaw: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#3b4947';
  c.fillRect(0, 0, 256, 64);
  c.strokeStyle = '#ceae78';
  c.lineWidth = 3;
  c.strokeRect(5, 5, 246, 54);
  c.fillStyle = '#f5dfad';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 29px serif';
  c.fillText(label, 128, 33, 238);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.17, .29), new THREE.MeshBasicMaterial({ map }));
  plate.rotation.set(-Math.PI / 2, 0, yaw);
  plate.position.set(position.x, position.y, position.z);
  return plate;
}

function landmarks(level: Level): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  // Read the named receiving slabs already installed in this level.
  const raised = new Set(['work_gallery', 'drawbar_gallery', 'dispatch_elbow', 'dispatch_approach']);
  const footprints = [
    'north_entry', 'receiving_apron', 'bridge_catch', 'sorting_street', 'loading_court', 'front_walk',
    'cart_yard', 'low_north_landing', 'low_repair_yard', 'repair_hall', ...raised,
  ];
  for (const id of footprints) {
    const col = level.colliders.find(c => c.id === 'civic_receiving_' + id);
    if (!col) continue;
    const { x, y, z } = col.c;
    const h = col.h;
    parts.push(slab(x - h.x, z - h.z, x + h.x, z + h.z, y + h.y, raised.has(id) ? bench : brick,
      raised.has(id) ? .09 : undefined));
  }
  // Civic plaza, original upper roofs, towpath, low shelf and the separate public crossing.
  const civicSlab = (x0: number, z0: number, x1: number, z1: number, y: number, color: number, h?: number) => {
    const a = civicPoint(x0, y, z0), b = civicPoint(x1, y, z1);
    return slab(a.x, a.z, b.x, b.z, y, color, h);
  };
  parts.push(
    civicSlab(-22, -21, 3, 16, 0, brick),
    civicSlab(19, -19, 39, 16, 0, brick),
    civicSlab(-21, -18, -11, -9, 5.7, bench),
    civicSlab(-2, -18, 3, -9, 4.2, steel),
    civicSlab(9, -18, 19, 15, -3.22, water, .04),
    civicSlab(3, -11, 9, 3, -2, steel),
    civicSlab(8.9, 3.1, 11.2, 5.4, -2.2, pale),
    civicSlab(8.5, 5.4, 11.2, 7.7, -1.2, pale),
    civicSlab(3, -.8, 19, 2.8, .18, bench, .041),
    civicSlab(24, -13, 35, -5, 9, steel, .64),
    slab(156, -111, 170, -106.5, 1.5, 0x797364, .17),
    slab(139.52, -66.55, 154.29, -61.0, 5.35, steel, .33),
  );
  // The open wall gap of the receiving hall sits between its miniature piers.
  for (const z of [-91.5, -83.2]) {
    const pier = project(v3(105.05, 0, z));
    parts.push(at(box(.087, .22, .095, steel), pier.x, pier.y + .11, pier.z));
  }
  return parts;
}

export class CivicReliefTable {
  readonly group = new THREE.Group();
  private readonly selected = new Map<Route, THREE.Mesh>();
  private readonly span: THREE.Mesh;
  private readonly spanHighlight: THREE.Mesh;
  private readonly abutments: THREE.Mesh;

  constructor(level: Level) {
    this.group.name = 'Necropolis working civic relief';
    this.group.position.set(T.center.x, T.center.y, T.center.z);
    const base = [
      at(box(T.width, 1.11, T.depth, walnut), 0, -.555, 0),
      at(box(T.width - .15, .084, T.depth - .13, slate), 0, .032, 0),
      ...[-1, 1].map(side => at(box(T.width - .06, .085, .085, pale), 0, .112, side * (T.depth / 2 - .08))),
      ...[-1, 1].map(side => at(box(.085, .085, T.depth - .1, pale), side * (T.width / 2 - .08), .112, 0)),
    ];
    this.group.add(mesh([...base, ...landmarks(level)]));
    for (const [i, key] of routes.entries()) {
      const route = ARCHIVE_RELIEF_ROUTES[key];
      const color = [0xdaad69, 0xc98666, 0x90c2bf][i];
      const paths = route.paths.map(path => pathMeshes(path, route.mark, color));
      const x = key === 'receiving' ? -3.05 : key === 'bridge' ? -.62 : 3.05;
      const z = key === 'bridge' ? -1.10 : .58;
      const yaw = key === 'receiving' ? -Math.PI / 2 : key === 'canal' ? Math.PI / 2 : Math.PI;
      this.group.add(mesh(paths.flatMap(p => p.strip)), mesh(mark(route.mark, x, .171, z, pale, 1.32)));
      this.group.add(readingPlate(key === 'receiving' ? 'RECEIVING' : key === 'bridge' ? 'SORTING BRIDGE' : 'CANAL WALK',
        v3(x, .083, z + (key === 'bridge' ? .29 : -.55)), yaw));
      const emphasis = mesh([
        ...paths.flatMap(p => p.accents),
        at(cyl(.060, .083, .14, 7, pale), x, .223, z + (key === 'bridge' ? .26 : .28)),
      ]);
      this.selected.set(key, emphasis);
      this.group.add(emphasis);
    }

    const [a, b] = ARCHIVE_RELIEF_BRIDGE;
    const realSpan = level.rootWalks.find(x => x.col.id === 'civic_receiving_bridge_deck')?.col;
    if (realSpan) {
      const { x, y, z } = realSpan.c, h = realSpan.h;
      this.span = mesh([
        slab(x - h.x, z - h.z, x + h.x, z + h.z, y + h.y, 0xbe9068, .067),
        ribbon(a, b, .074, .025, 0xc98666),
      ]);
    } else {
      this.span = mesh([ribbon(a, b, .16, .069, 0xbe9068)]);
    }
    const center = project(v3((a.x + b.x) / 2, a.y, a.z));
    this.spanHighlight = mesh(mark('bars', center.x, center.y + .067, center.z, pale, .66));
    this.abutments = mesh([project(a), project(b)].flatMap(p =>
      [-.044, .044].map(dz => at(box(.044, .15, .047, steel), p.x, p.y + .057, p.z + dz))));
    this.group.add(this.span, this.spanHighlight, this.abutments);
  }

  update(bridgeOpen: boolean, selected?: Route) {
    this.span.visible = bridgeOpen;
    this.spanHighlight.visible = bridgeOpen && selected === 'bridge';
    this.abutments.visible = !bridgeOpen;
    for (const [id, object] of this.selected) object.visible = id === selected;
  }
}
