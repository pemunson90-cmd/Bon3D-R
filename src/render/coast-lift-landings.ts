import * as THREE from 'three/webgpu';
import { CK } from '../sim/coast-kitchen';
import { surfaceBelow } from '../sim/colliders';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { at, box, cyl, merge, sph } from './geo';

export function isResortGuestLift(id: string) {
  return id === 'ck_guest_up' || id === 'ck_guest_down';
}

const enamel = 0x526f69;
const cream = 0xf2d9a3;
const brass = 0xc18b4d;
const iron = 0x404446;
const brakeLining = 0xa5533c;
const geomMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), geomMaterial);

const STOPS = [
  {
    id: 'ck_guest_up', name: 'GUEST SHORE', next: 'TO BONE APPETIT', direction: 1,
    road: [[5, 1, 18.5, 2], [18.5, 2, 20, 18]],
  },
  {
    id: 'ck_guest_down', name: 'BONE APPETIT COURT', next: 'TO RESORT SHORE', direction: -1,
    road: [[-6, -1, -14, -2], [-14, -2, -20, -2]],
  },
] as const;

function enamelFace(lines: readonly string[], color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#e7c384';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#fff0ce';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, index) => {
    ctx.font = index === 0 ? 'bold 27px sans-serif' : 'bold 20px sans-serif';
    ctx.fillText(line, 128, 23 + index * 24, 233);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  return new THREE.MeshBasicMaterial({ map: texture });
}

function doubleFace(material: THREE.MeshBasicMaterial, width: number, height: number, y: number, depth: number) {
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(width, height);
  for (const side of [-1, 1]) {
    const face = new THREE.Mesh(geometry, material);
    face.position.z = side * depth;
    face.rotation.y = side < 0 ? Math.PI : 0;
    group.add(face);
  }
  group.position.y = y;
  return group;
}

const roadArrow = merge([
  at(box(.15, .014, .58, cream), 0, 0, -.05),
  at(box(.1, .014, .42, cream), -.12, 0, .22, 0, .78),
  at(box(.1, .014, .42, cream), .12, 0, .22, 0, -.78),
]);

function makeLanding(level: Level, stop: typeof STOPS[number]) {
  const door = level.doors.find(item => item.id === stop.id);
  if (!door) return undefined;
  const root = new THREE.Group();
  root.name = `Resort guest lift - ${stop.name}`;
  root.position.set(door.at.x, door.at.y, door.at.z);

  // The flush stop stripes and bolt heads attach to the existing ground; all
  // raised fittings attach to the old gantry's crossbeam or its right post.
  const trim = [
    at(box(2.24, .014, .1, brass), 0, .021, -.68),
    at(box(2.24, .014, .1, brass), 0, .021, .68),
    at(box(3.42, .76, .16, enamel), 0, 3.54, 0),
    at(box(3.08, .88, .13, iron), 0, 2.68, 0),
  ];
  for (const side of [-1, 1]) {
    trim.push(
      at(box(.11, .76, .15, iron), side * 1.65, 4.04, 0),
      at(box(.55, .12, .14, iron), side * 1.72, 3.67, 0),
      at(box(.09, .26, .12, iron), side * 1.37, 3.13, 0),
      at(sph(.058, brass), side * 1.55, 3.56, -.089),
      at(sph(.058, brass), side * 1.55, 3.56, .089),
      at(box(.22, .018, 1.44, enamel), side * 1.05, .021, 0),
    );
  }
  root.add(mesh(trim), doubleFace(enamelFace(['GUEST LIFT', stop.name, 'CLIFF ROAD MARKED BELOW'], '#365a56'), 2.96, .69, 3.54, .085));

  const closed = doubleFace(enamelFace(['LIFT CLOSED', 'LUDO’S BREAKFAST TO CHEF BASTE', 'USE THE PUBLIC CLIFF ROAD'], '#773f34'), 3.02, .82, 2.68, .069);
  const open = doubleFace(enamelFace([stop.direction > 0 ? 'NEXT LIFT UP' : 'NEXT LIFT DOWN', stop.next, 'PUBLIC CLIFF ROAD ALSO OPEN'], '#325d4c'), 3.02, .82, 2.68, .069);
  open.visible = false;
  root.add(closed, open);

  for (const [x, z, tx, tz] of stop.road) {
    const top = surfaceBelow(level.colliders, door.at.x + x, door.at.y + .08, door.at.z + z, .24);
    if (top === null) continue;
    const arrow = new THREE.Mesh(roadArrow, geomMaterial);
    arrow.position.set(x, top - door.at.y + .024, z);
    arrow.rotation.y = Math.atan2(tx - x, tz - z);
    root.add(arrow);
  }

  // The existing wheel's axle is (0, 4.25, 0); its .74 rim ends at X .74.
  // This shoe lies alongside the rim and retracts toward the right beam mount.
  root.add(mesh([
    at(box(1.22, .16, .29, iron), 1.30, 4.48, .075),
    at(box(.42, .32, .24, enamel), 1.83, 4.23, .075),
    at(cyl(.1, .1, .19, 8, brass), 1.90, 3.53, -.196, Math.PI / 2),
  ]));
  const shoe = mesh([
    at(box(.22, .29, .25, brakeLining), 0, 0, 0),
    at(box(.79, .09, .09, brass), .46, 0, 0),
    at(box(.17, .20, .18, enamel), .83, 0, 0),
  ]);
  shoe.position.set(.84, 4.25, .04);
  const arm = mesh([
    at(box(.66, .10, .072, iron), .33, 0, 0),
    at(box(.40, .17, .083, cream), .64, 0, 0),
    at(box(.20, .09, .092, brass), .84, .07, 0, 0, 0, -.76),
    at(box(.20, .09, .092, brass), .84, -.07, 0, 0, 0, .76),
  ]);
  arm.position.set(1.90, 3.53, -.262);
  root.add(shoe, arm);
  return { root, closed, open, shoe, arm, direction: stop.direction };
}

export class CoastLiftLandingsView {
  readonly group = new THREE.Group();
  private readonly stops: NonNullable<ReturnType<typeof makeLanding>>[] = [];
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private lastTime: number | undefined;
  private release = 0;

  constructor(level: Level) {
    for (const stop of STOPS) {
      const landing = makeLanding(level, stop);
      if (!landing) continue;
      this.stops.push(landing);
      this.group.add(landing.root);
    }
  }

  update(game: Game) {
    const ready = game.flags.has(CK.meal);
    const time = game.time;
    const elapsed = this.lastTime === undefined ? -1 : time - this.lastTime;
    const target = ready ? 1 : 0;
    this.lastTime = time;
    if (elapsed < 0 || elapsed > .25 || this.reduced?.matches) {
      this.release = target;
    } else {
      this.release = THREE.MathUtils.lerp(this.release, target, Math.min(1, elapsed * 8));
      if (Math.abs(this.release - target) < .003) this.release = target;
    }
    for (const { shoe, arm, closed, open, direction } of this.stops) {
      shoe.position.x = .84 + .28 * this.release;
      arm.rotation.z = direction * Math.PI / 2 * this.release;
      closed.visible = !ready;
      open.visible = ready;
    }
  }
}
