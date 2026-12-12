import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { lerp } from '../sim/math';
import {
  CASTING_RETURN, castingBeltY, castingsReturnForkOpen, castingsReturnPowered, castingsReturnTransferReady, type CastingBelt,
} from '../sim/industrial-castings-return';
import { at, box, cyl, merge, torus } from './geo';

const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
const iron = 0x34494d, edge = 0x748181, bronze = 0xbb8247, pale = 0xe9d4a4, black = 0x302b24;
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

function banner(text: string, width: number, color: string) {
  const sheet = document.createElement('canvas');
  sheet.width = 256;
  sheet.height = 64;
  const c = sheet.getContext('2d')!;
  c.fillStyle = color;
  c.fillRect(0, 0, 256, 64);
  c.lineWidth = 2;
  c.strokeStyle = '#e8d5a9';
  c.strokeRect(5, 5, 246, 54);
  c.font = 'bold 28px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#f9e9bc';
  c.fillText(text, 128, 33, 228);
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, .54), new THREE.MeshBasicMaterial({ map }));
}

class RunningTreads {
  readonly parts: THREE.Mesh[] = [];
  private readonly length: number;
  private readonly travel: number;
  constructor(readonly belt: CastingBelt) {
    this.length = belt.x1 - belt.x0;
    this.travel = this.length - .96;
    const width = belt.z1 - belt.z0;
    const shape = merge([
      box(.096, .028, width - .20, edge),
      at(box(.43, .035, .095, pale), .11, .014, -.12, 0, -.49),
      at(box(.43, .035, .095, pale), .11, .014, .12, 0, .49),
    ]);
    const count = Math.ceil(this.travel / .99);
    for (let i = 0; i < count; i++) {
      const strip = new THREE.Mesh(shape, mat);
      strip.rotation.order = 'ZYX';
      strip.rotation.z = Math.atan2(belt.eastY - belt.westY, this.length);
      strip.rotation.y = belt.speed < 0 ? Math.PI : 0;
      this.parts.push(strip);
    }
  }

  update(clock: number) {
    const { belt, travel } = this;
    for (const [i, part] of this.parts.entries()) {
      const phase = (clock * belt.speed + travel * i / this.parts.length) % travel;
      const x = belt.x0 + .48 + (phase + travel) % travel;
      part.position.set(x, castingBeltY(belt, x) + .037, (belt.z0 + belt.z1) / 2);
    }
  }
}

function casting() {
  return mesh([
    box(.72, .09, .55, iron),
    at(cyl(.23, .28, .18, 8, pale), -.14, .13, 0),
    at(torus(.16, .035, bronze), -.14, .235, 0, Math.PI / 2),
    at(box(.27, .18, .39, edge), .20, .10, 0),
  ]);
}

interface Load {
  part: THREE.Mesh;
  x: number;
  transfer: number;
  branch?: boolean;
}

export class CastingsReturnView {
  readonly group = new THREE.Group();
  private readonly gate = new THREE.Group();
  private readonly needle = new THREE.Group();
  private readonly routeSigns: readonly [THREE.Object3D, THREE.Object3D];
  private readonly treads: RunningTreads[];
  private readonly loads: Load[] = [];
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private clock = 0;
  private lastTime = 0;

  constructor() {
    const { feed, discharge, inspect, fork, feeler } = CASTING_RETURN;
    this.group.name = 'Finished castings return';
    this.treads = [feed, discharge, inspect].map(belt => new RunningTreads(belt));
    for (const tread of this.treads) this.group.add(...tread.parts);
    const middle = (fork.x0 + fork.x1) / 2;
    const length = fork.x1 - fork.x0;
    this.gate.position.set(middle, 0, fork.z);
    const bars = [
      at(box(length, .15, .22, iron), 0, .10, 0),
      at(box(length, .15, .22, bronze), 0, fork.bladeTop - .075, 0),
      at(box(length, .10, .16, edge), 0, .62, 0),
    ];
    for (let x = -length / 2 + .13; x < length / 2; x += .38) {
      bars.push(at(box(.075, .96, .12, iron), x, .55, 0));
    }
    this.gate.add(mesh(bars));
    const gantry = [
      at(box(length + .53, .21, .41, iron), middle, 3.61, fork.z),
      ...[fork.x0 - .12, fork.x1 + .12].flatMap(x => [
        at(box(.22, 3.6, .33, iron), x, 1.8, fork.z),
        at(box(.37, .13, .44, bronze), x, .11, fork.z),
      ]),
    ];
    const width = feeler.x1 - feeler.x0;
    for (let i = .15; i < width; i += .32) {
      gantry.push(at(box(.09, .030, .47, i % .64 < .32 ? bronze : black), feeler.x0 + i, .067, feeler.z1 - .34, 0, .42));
    }
    gantry.push(at(box(width, .025, .079, bronze), (feeler.x0 + feeler.x1) / 2, .043, feeler.z0));
    const routeHead = new THREE.Group();
    routeHead.position.set(middle, 3.01, fork.z - .32);
    routeHead.rotation.y = Math.PI * .75;
    routeHead.add(mesh([box(1.88, 1.02, .15, black)]));
    this.needle.position.set(0, .23, .14);
    this.needle.add(mesh([
      at(box(.38, .064, .076, pale), .155, 0, 0),
      at(box(.20, .064, .076, pale), .34, -.054, 0, 0, 0, .58),
      at(box(.20, .064, .076, pale), .34, .054, 0, 0, 0, -.58),
    ]));

    const defaultSign = banner('DISCHARGE', 1.76, '#514130');
    const inspectSign = banner('INSPECTION', 1.76, '#354d46');
    defaultSign.position.set(0, -.19, .081);
    inspectSign.position.copy(defaultSign.position);
    this.routeSigns = [defaultSign, inspectSign];
    routeHead.add(...this.routeSigns, this.needle);
    this.group.add(routeHead, this.gate, mesh(gantry));

    const racks: THREE.BufferGeometry[] = [];
    for (const [x, y, z] of [[561.46, -.50, 16.90], [562.63, -.51, 16.88], [593.96, .76, 17.98],
      [593.96, .76, 18.73], [595.62, 1.03, 14.35], [595.62, 1.03, 15.31]]) {
      racks.push(at(cyl(.27, .30, .19, 8, pale), x, y, z));
      racks.push(at(torus(.17, .04, bronze), x, y + .12, z, Math.PI / 2));
    }
    // Wear patches delimit the dry walk off both outlets.
    for (const x of [570.88, 575.25, 580.68, 585.12, 589.7, 595.4]) {
      racks.push(at(box(.62, .021, .10, pale), x, -.062, 22.15));
      racks.push(at(box(.10, .021, .53, bronze), x - .26, -.062, 22.15));
    }
    this.group.add(mesh(racks));
    for (const x of [594, 586.6, 577.1]) {
      const part = casting();
      this.group.add(part);
      this.loads.push({ part, x, transfer: 0, branch: x < CASTING_RETURN.castingSwitch.x ? false : undefined });
    }
  }

  private moveLoad(load: Load, dt: number, open: boolean) {
    const { feed, discharge, inspect, castingSwitch, castingTransfer } = CASTING_RETURN;
    if (load.branch) {
      if (load.transfer < 1) {
        load.transfer = Math.min(1, load.transfer + dt * 2.7);
        load.x = lerp(castingSwitch.x, castingTransfer.x, load.transfer);
      } else {
        load.x += inspect.speed * dt;
      }
      if (load.x > inspect.x1 + .28) this.reload(load);
    } else {
      load.x += feed.speed * dt;
      if (load.branch === undefined && load.x <= castingSwitch.x) {
        load.branch = open;
        if (open) load.x = castingSwitch.x;
      }
      if (load.x < discharge.x0 - 1.65) this.reload(load);
    }

    const y = load.x >= feed.x0 ? 0 : castingBeltY(discharge, Math.max(discharge.x0, load.x));
    const z = load.branch ? lerp(castingSwitch.z, castingTransfer.z, load.transfer) : castingSwitch.z;
    load.part.position.set(load.x, y + .058, z);
    load.part.rotation.z = load.x < feed.x0 && load.x > discharge.x0
      ? Math.atan2(discharge.eastY - discharge.westY, discharge.x1 - discharge.x0) : 0;
  }

  private reload(load: Load) {
    load.x = CASTING_RETURN.feed.x1 - .22;
    load.branch = undefined;
    load.transfer = 0;
  }

  update(game: Game, dt: number, title: boolean) {
    this.group.visible = !title;
    if (title) return;
    if (game.time < this.lastTime) {
      this.clock = 0;
      for (const [i, load] of this.loads.entries()) {
        this.reload(load);
        load.x -= i * 7.8;
        if (load.x < CASTING_RETURN.castingSwitch.x) load.branch = false;
      }
    }
    this.lastTime = game.time;
    const powered = castingsReturnPowered(game.flags);
    const open = castingsReturnForkOpen(game.level);
    if (powered && !this.reducedMotion?.matches) this.clock += dt;
    for (const tread of this.treads) tread.update(this.clock);
    const transferReady = castingsReturnTransferReady(game);
    for (const load of this.loads) {
      load.part.visible = powered;
      if (powered) this.moveLoad(load, dt, transferReady);
    }
    this.gate.position.y = open ? 2.21 : 0;
    this.needle.rotation.z = open ? 2.93 : .13;
    this.routeSigns[0].visible = !open;
    this.routeSigns[1].visible = open;
  }
}
