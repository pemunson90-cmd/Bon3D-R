import * as THREE from 'three/webgpu';
import { forestSporeHousePose, hasForestSporeHouse, SPORE_HOUSE as H } from '../sim/forest-spore-house';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { lerp } from '../sim/math';
import { at, box, cyl, merge, plane, sph, torus } from './geo';

const bark = 0x594f3b, knifeWood = 0x877055, thread = 0xd6b773, canvas = 0xd9cb99;
const fadedLeaf = 0x798060, rust = 0xa26e47, lightLime = 0xeadba6;
const woodMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const mesh = (pieces: THREE.BufferGeometry[]) => new THREE.Mesh(merge(pieces), woodMat);

function tape(width: number, z: number, x: number, y: number) {
  return at(box(width, .027, .13, thread), x, y, z);
}

function tray(width: number, depth: number, x: number, y: number, z: number) {
  return [
    at(box(width, .09, depth, knifeWood), x, y, z),
    ...[-1, 1].flatMap(side => [
      at(box(width, .14, .052, bark), x, y + .058, z + side * (depth / 2 - .025)),
      at(box(.048, .14, depth, bark), x + side * (width / 2 - .02), y + .058, z),
    ]),
  ];
}

function dryingPane() {
  const { size } = H.screen, halfX = size.x / 2, halfY = size.y / 2;
  const pieces = [
    ...[-1, 1].flatMap(side => [
      at(box(.10, size.y, size.z, bark), side * (halfX - .05), 0, 0),
      at(box(size.x, .11, size.z, knifeWood), 0, side * (halfY - .055), 0),
    ]),
    at(box(.105, size.y - .18, .078, rust), 0, 0, 0),
  ];
  for (let i = -7; i <= 7; i++) pieces.push(at(box(.017, size.y - .18, .027, canvas), i * .110, 0, .014));
  for (let i = -5; i <= 5; i++) pieces.push(at(box(size.x - .17, .018, .027, fadedLeaf), 0, i * .119, .034));
  return mesh(pieces);
}

function powderMesh() {
  return new THREE.Mesh(sph(1, 0xeee4aa, 0xc8b982, 6, 4),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .70, depthWrite: false }));
}

export class ForestSporeHouseView {
  readonly group = new THREE.Group();
  private readonly screen = new THREE.Group();
  private readonly crank = new THREE.Group();
  private readonly light = new THREE.Group();
  private readonly powder: THREE.Mesh[] = [];
  private readonly lightMat = new THREE.MeshBasicMaterial({
    color: 0xf1d693, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide,
  });
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(level: Level) {
    this.group.name = 'Celia’s spore-drying house';
    this.group.visible = false;
    if (!hasForestSporeHouse(level)) return;
    const parts: THREE.BufferGeometry[] = [
      // The open crop side is identified from outside by these steep striped corners.
      at(box(5.1, .29, .20, fadedLeaf), 366.02, H.loft - .21, -233.42),
      at(box(4.95, .072, .236, canvas), 365.83, H.loft + .04, -233.28),
      at(box(3.59, .24, .16, knifeWood), 364.77, 7.36, -231.17),
      at(box(1.04, .26, .16, fadedLeaf), 360.20, 7.36, -231.17),
      at(box(6.91, .13, .30, fadedLeaf), 361.72, 11.39, -229.00),
      at(box(6.68, .13, .23, knifeWood), 361.73, 11.39, -225.18),
      at(box(.63, .725, .81, rust), 366.10, 4.418, -229.08),
      at(box(.67, .06, .82, thread), 366.10, 4.814, -229.08),
      ...tray(1.38, .64, 368.16, 4.878, -228.49),
      ...tray(.73, .52, 369.23, 4.878, -227.44),
      ...tray(1.44, .66, 360.83, 5.758, -230.17),
      ...tray(1.44, .66, 361.50, 5.758, -228.74),
    ];
    for (const x of [363.0, 364.4, 365.8, 367.2, 368.6]) {
      parts.push(tape(.69, -232.97, x, H.loft + .037));
    }
    for (const z of [-232.82, -232.03, -231.28, -230.52]) {
      parts.push(tape(.77, z, 365.66, H.floor + .024));
    }
    for (const [side, x] of [[-1, 359.01], [1, 369.76]]) {
      for (const y of [5.11, 5.74, 6.37]) {
        parts.push(at(box(.34, .088, .19, thread), x + side * .12, y, -231.16, 0, 0, side * .25));
      }
    }
    for (let i = 0; i < 13; i++) {
      const x = 358.68 + i * .51, z = -228.94 + (i % 3) * .45;
      parts.push(at(box(.05, .063, 3.63, knifeWood), x, 11.332, -227.16),
        at(box(.049, .016, .182, rust), x, 11.377, z));
    }
    // Hanging sample screens are fixed above the fold-through span. The actual working frame is behind the bench.
    for (const x of [360.74, 361.79]) {
      parts.push(at(box(.52, .56, .068, fadedLeaf), x, 6.18, -229.22, .09),
        at(box(.60, .048, .083, bark), x, 6.48, -229.24));
    }
    this.group.add(mesh(parts));

    this.screen.position.set(H.screen.center.x, H.screen.center.y, H.screen.center.z);
    this.screen.add(dryingPane());
    this.group.add(this.screen);
    this.crank.position.set(H.wheel.x, H.wheel.y, H.wheel.z);
    this.crank.rotation.y = -Math.PI / 2;
    this.crank.add(mesh([
      torus(.178, .034, rust),
      box(.072, .325, .078, knifeWood), box(.325, .072, .078, knifeWood),
      at(cyl(.040, .043, .151, 8, canvas), .131, .116, .086, Math.PI / 2),
    ]));
    this.group.add(this.crank);

    for (let i = 0; i < 7; i++) {
      const stripe = new THREE.Mesh(plane(.09, 1.52, lightLime), this.lightMat);
      stripe.rotation.set(-Math.PI / 2, 0, -.12);
      stripe.position.set(367.94 + i * .176, 4.841, -227.88);
      this.light.add(stripe);
    }
    this.group.add(this.light);
    for (let i = 0; i < 18; i++) {
      const particle = powderMesh();
      this.powder.push(particle);
      this.group.add(particle);
    }
  }

  update(game: Game, time: number, title: boolean) {
    const pose = forestSporeHousePose(game);
    this.group.visible = !!pose && !title;
    if (!pose || title) return;
    const { wet, movingAir, opening, yaw } = pose;
    const reduced = this.reducedMotion?.matches ?? false;
    this.screen.rotation.y = yaw;
    this.crank.rotation.z = opening * Math.PI * 1.5;
    this.lightMat.opacity = lerp(wet ? .19 : .10, wet ? .36 : .25, opening);
    for (const stripe of this.light.children) stripe.scale.x = lerp(1, 1.68, opening);
    for (const [i, fleck] of this.powder.entries()) {
      fleck.visible = movingAir && (!reduced || i % 3 === 0);
      if (!fleck.visible) continue;
      const t = reduced ? .2 + ((i * .21) % .65) : (time * .29 + i * .618) % 1;
      const trayDistance = (i % 6) * .228;
      const lift = lerp(.33, .76, opening) * t;
      // A few flecks leave the indoor screen. The original column outside still belongs to the nursery.
      fleck.position.set(367.93 + trayDistance - t * lerp(.32, .82, opening),
        5.05 + lift + (i % 3) * .16, -228.55 + t * 1.38 + (i % 4) * .096);
      fleck.scale.setScalar((.023 + (i % 5) * .008) * (reduced ? 1 : .52 + Math.sin(t * Math.PI) * .48));
    }
  }
}
