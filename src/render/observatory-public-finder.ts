import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { PUBLIC_FINDER as F, publicFinderState } from '../sim/great-beyond-sighting-walk';
import { smooth, wrapAngle } from '../sim/math';
import { at, box, cyl, merge, torus } from './geo';

const iron = 0x404e59;
const brass = 0xb98e57;
const enamel = 0xf0dba9;
const green = 0x728878;
const material = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);

function dialCard() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3b4c54'; ctx.fillRect(0, 0, 256, 112);
  ctx.strokeStyle = '#d4ad72'; ctx.lineWidth = 2; ctx.strokeRect(5, 5, 246, 102);
  ctx.fillStyle = '#ffedc6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [i, text] of ['PUBLIC FINDER', 'DECK PLATE / UPPER STRIPE', 'BOWL RETURN BEHIND YOU'].entries()) {
    ctx.font = i === 0 ? 'bold 27px serif' : 'bold 16px sans-serif';
    ctx.fillText(text, 128, 26 + i * 30, 237);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(.96, .416), new THREE.MeshBasicMaterial({ map }));
}

function stopBlock(index: number) {
  const outside = index === 0
    ? [at(box(.135, .088, .14, enamel), 0, .044, .31)]
    : [
      at(box(.14, .041, .11, brass), 0, .021, .31),
      ...[-.048, .048].map(x => at(box(.036, .115, .105, enamel), x, .066, .31)),
    ];
  const pin = mesh([at(box(.088, .14, .17, iron), 0, -.035, .31), ...outside]);
  pin.rotation.y = F.stops[index].yaw;
  return pin;
}

export class PublicSightingFinderView {
  readonly group = new THREE.Group();
  private readonly yoke = new THREE.Group();
  private readonly barrel = new THREE.Group();
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor() {
    this.group.name = 'Public two-stop sighting finder';
    const { base, pivot, baseRadius, postRadius, postHeight } = F;
    const plinth = mesh([
      at(cyl(baseRadius, baseRadius, .14, 10, iron), 0, .07),
      at(cyl(.16, postRadius, postHeight - .08, 10, iron), 0, (postHeight + .08) / 2),
      at(cyl(.225, .19, .13, 12, green), 0, 1.185),
      at(cyl(.285, .263, .113, 12, brass), 0, 1.286),
      at(box(.99, .45, .094, iron), 0, .83, .294),
      at(box(.13, .13, .53, iron), 0, .8, .105),
      at(torus(.097, .027, brass), .31, .658, .353),
      at(box(.078, .088, .29, brass), .27, 1.09, .14, 0, -.21),
      at(cyl(.059, .059, .132, 8, iron), .33, 1.131, .311, Math.PI / 2),
      ...[-.18, .18].map(x => at(cyl(.034, .04, .041, 8, brass), x, .149, .13)),
    ]);
    plinth.position.copy(base);
    const sign = dialCard();
    sign.position.set(base.x, base.y + .83, base.z + .346);
    const stops = new THREE.Group();
    stops.position.set(base.x, base.y + 1.343, base.z);
    stops.add(stopBlock(0), stopBlock(1));

    // Local +Z is the line through the rear ring and open front fork.
    // Azimuth runs around the vertical bearing. The trunnion rotates about local X.
    this.yoke.position.copy(pivot);
    this.yoke.add(mesh([
      at(box(.685, .088, .20, iron), 0, -.138, 0),
      at(box(.075, .115, .21, green), 0, -.075, .192),
      at(box(.117, .051, .12, enamel), 0, -.092, .281),
      ...[-1, 1].flatMap(side => [
        at(box(.087, .265, .189, brass), side * .297, -.047, 0),
        at(cyl(.098, .098, .126, 10, iron), side * .30, 0, 0, 0, 0, Math.PI / 2),
        at(cyl(.034, .034, .036, 8, enamel), side * .371, 0, 0, 0, 0, Math.PI / 2),
      ]),
    ]));
    this.barrel.add(mesh([
      at(torus(.163, .038, brass, Math.PI * 2, 6, 14), 0, 0, -.49),
      at(torus(.155, .029, iron, Math.PI * 2, 5, 14), 0, 0, -.382),
      at(torus(.132, .034, green, Math.PI * 2, 6, 14), 0, 0, .19),
      at(box(.34, .063, .17, iron), 0, -.157, .60),
      at(box(.032, .092, .047, brass), 0, -.074, .635),
      ...[-1, 1].flatMap(side => [
        at(box(.05, .057, 1.02, iron), side * .16, -.077, .063),
        at(box(.047, .221, .055, enamel), side * .148, -.035, .63),
        at(box(.05, .063, .14, brass), side * .159, -.077, .363),
      ]),
    ]));
    this.yoke.add(this.barrel);
    this.group.add(plinth, sign, stops, this.yoke);

    for (const [i, stop] of F.stops.entries()) {
      const toe = new THREE.Group();
      toe.position.set(stop.eye.x, stop.eye.y + .024, stop.eye.z);
      toe.rotation.y = stop.yaw;
      const motif = i === 0 ? [at(box(.46, .014, .075, brass), 0, .002, .04)] : [
        at(box(.42, .015, .05, brass), 0, 0, -.055),
        ...[-1, 1].map(s => at(box(.06, .015, .155, enamel), s * .176, .001, .025)),
      ];
      toe.add(mesh(motif));
      this.group.add(toe);
    }
    this.updatePose(0, 0, 1);
  }

  private updatePose(from: 0 | 1, to: 0 | 1, amount: number) {
    const a = F.stops[from], b = F.stops[to];
    this.yoke.rotation.y = a.yaw + wrapAngle(b.yaw - a.yaw) * amount;
    this.barrel.rotation.x = -THREE.MathUtils.lerp(a.elevation, b.elevation, amount);
  }

  update(game: Game) {
    const { from, to, progress } = publicFinderState(game);
    const reduced = this.reduced?.matches ?? false;
    this.updatePose(from, to, reduced ? (progress === 1 ? 1 : 0) : smooth(progress));
  }
}
