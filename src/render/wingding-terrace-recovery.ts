import * as THREE from 'three/webgpu';
import type { Collider } from '../sim/colliders';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { v3, type V3 } from '../sim/math';
import type { Terrain } from '../sim/terrain';
import {
  WINGDING_BRAKE_CLEARED, WINGDING_PENNANTS_SET, WINGDING_RECOVERY, WINGDING_SAIL_LOFT, WINGDING_SAIL_PANEL,
  wingdingRecoveryColliders, wingdingRecoveryOpen, wingdingSailPanel,
} from '../sim/wingding-terrace-recovery';
import { at, box, cyl, merge, paint, shade, torus } from './geo';

const material = new THREE.MeshBasicMaterial({ vertexColors: true });
const bronze = 0xb37a43, wood = 0x745b45, iron = 0x344948, cloth = 0xe1cc83, trim = 0x33615c;
const mesh = (geometry: THREE.BufferGeometry[]) => new THREE.Mesh(merge(geometry), material);

function terrainGeometry(t: Terrain) {
  const position: number[] = [], color: number[] = [];
  const pigment = new THREE.Color();
  for (const [i, face] of t.faces.entries()) {
    const canvas = face.mat === 'canvas';
    const base = canvas ? (i % 6 < 3 ? 0xbba36e : 0xa98d5a) : (face.n.y > .4 ? 0x61716b : 0x4a5754);
    pigment.setHex(shade(base, .75 + .23 * Math.max(0, face.n.y) + .07 * face.n.x));
    for (const p of [face.a, face.b, face.c]) {
      position.push(p.x, p.y, p.z);
      color.push(pigment.r, pigment.g, pigment.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
}

function solidGeometry(col: Collider) {
  if (col.terrain) return terrainGeometry(col.terrain);
  const { c, h } = col, pigment = col.mat === 'wood' ? wood : iron;
  return at(box(2 * h.x, 2 * h.y, 2 * h.z, pigment), c.x, c.y, c.z, col.pitch, col.yaw);
}

function beam(a: V3, b: V3, thick: number, pigment: number) {
  const dir = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z);
  const g = cyl(thick, thick, dir.length(), 6, pigment);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return g.applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

function plate(text: string, pos: V3, yaw: number, width: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#263c39';
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#ddc58b';
  g.lineWidth = 2;
  g.strokeRect(5, 5, 246, 54);
  g.font = 'bold 27px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff0c8';
  g.fillText(text, 128, 33, 229);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;

  const post = new THREE.Group();
  post.position.set(pos.x, pos.y, pos.z);
  post.rotation.y = yaw;
  post.add(mesh([
    at(box(width + .08, .44, .10, iron), 0, 1.12, 0),
    at(box(.11, 1.16, .11, wood), 0, .58, 0),
  ]));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, .39), new THREE.MeshBasicMaterial({ map }));
  sign.position.set(0, 1.12, .058);
  post.add(sign);
  return post;
}

function wheel() {
  return mesh([
    torus(.29, .043, bronze),
    box(.57, .054, .058, iron), box(.055, .57, .055, iron),
    at(cyl(.085, .085, .13, 8, bronze), 0, 0, 0, Math.PI / 2),
    at(cyl(.043, .043, .18, 7, cloth), .22, .19, .11, Math.PI / 2),
  ]);
}

function pennant(mast: V3, angle: number) {
  const root = new THREE.Group();
  root.position.set(mast.x, mast.y, mast.z);
  root.rotation.y = angle;
  root.add(mesh([
    at(cyl(.047, .078, 2.35, 8, iron), 0, 1.12, 0),
    at(cyl(.094, .094, .14, 8, bronze), 0, 2.20, 0),
    at(cyl(.24, .28, .14, 8, wood), 0, .02, 0),
  ]));
  const flag = new THREE.Group();
  flag.position.set(.047, 1.92, 0);
  const shape = new THREE.Shape();
  shape.moveTo(0, .29);
  shape.lineTo(1.11, .05);
  shape.lineTo(.71, -.05);
  shape.lineTo(1.04, -.18);
  shape.lineTo(0, -.27);
  shape.closePath();
  const pennantGeometry = new THREE.ShapeGeometry(shape);
  const fabric = new THREE.Mesh(pennantGeometry, new THREE.MeshBasicMaterial({ color: cloth, side: THREE.DoubleSide }));
  const seam = mesh([at(box(.12, .43, .025, trim), .18, .01, 0)]);
  flag.add(fabric, seam);
  flag.rotation.z = -1.31;
  root.add(flag);
  return { root, flag };
}

function cutCanvas(points: readonly (readonly [number, number])[], pigment: number) {
  const pattern = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return paint(new THREE.ShapeGeometry(pattern), pigment);
}

function repairSail() {
  const { sailHalf } = WINGDING_SAIL_LOFT;
  const fabric = mesh([
    box(sailHalf.x * 1.45, sailHalf.y * 2, sailHalf.z * 2, 0xc2a76c),
    ...[-1, 1].flatMap(side => [
      at(box(.105, .07, 2 * sailHalf.z, trim), 0, side * (sailHalf.y - .044), 0),
      at(box(.106, 2 * sailHalf.y, .09, trim), 0, 0, side * (sailHalf.z - .048)),
    ]),
    ...[-.75, 0, .75].map(z => at(box(.106, 2 * sailHalf.y - .10, .038, 0x9d7544), 0, 0, z)),
    ...[-1, 1].flatMap(side => [
      at(cutCanvas([[-.62, -.41], [.43, -.59], [.49, .27], [-.60, .37]], 0xe2d09b),
        side * .056, .26, -.36, 0, side * Math.PI / 2),
      at(cutCanvas([[-.39, -.24], [.41, -.24], [.22, .20], [-.33, .27]], 0x85978b),
        side * .057, -.59, .65, 0, side * Math.PI / 2),
      ...[-.59, -.39, -.19, .01, .21].map(y =>
        at(box(.018, .024, .082, 0xf7e7b7), side * .059, y + .21, -.86)),
    ]),
    ...[-.90, -.63, 0, .63, .90].map(f => at(cyl(.045, .045, .16, 7, bronze), 0, 1.10, f * sailHalf.z, 0, 0, Math.PI / 2)),
  ]);
  return fabric;
}

function loftDetails() {
  const { cuttingBed, dryingRack, cleat, lip, catchAim, sail, sailHalf, deckY } = WINGDING_SAIL_LOFT;
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const z = sail.z + side * (sailHalf.z + .045);
    parts.push(beam(v3(sail.x + .13, deckY + .27, z), v3(sail.x + .13, deckY + 5.84, z), .022, bronze));
    parts.push(at(cyl(.15, .15, .22, 10, bronze), sail.x + .06, deckY + 5.71, z, Math.PI / 2));
    parts.push(at(box(.38, .11, .38, iron), sail.x, deckY + .064, z));
  }
  parts.push(at(torus(.14, .025, bronze), cleat.x, cleat.y + .79, cleat.z + .10));
  parts.push(at(box(.30, .07, .14, iron), cleat.x + .03, cleat.y + .74, cleat.z));
  parts.push(at(box(.70, .035, 1.76, 0x9b7349), cuttingBed.x, cuttingBed.y + .017, cuttingBed.z));
  parts.push(at(cutCanvas([[-.27, -.55], [.23, -.65], [.28, .44], [-.28, .51]], 0xdeca91),
    cuttingBed.x, cuttingBed.y + .048, cuttingBed.z + .10, -Math.PI / 2));
  parts.push(at(cutCanvas([[-.15, -.30], [.15, -.26], [.11, .23], [-.14, .17]], 0x89998d),
    cuttingBed.x + .16, cuttingBed.y + .050, cuttingBed.z + .33, -Math.PI / 2, -.24));
  parts.push(at(box(.045, .05, 1.52, bronze), cuttingBed.x - .20, cuttingBed.y + .074, cuttingBed.z));
  for (const z of [-.65, -.43, -.21, .01, .23, .45, .67]) {
    parts.push(at(box(.082, .017, .024, iron), cuttingBed.x - .20, cuttingBed.y + .106, cuttingBed.z + z));
  }

  for (const side of [-1, 1]) {
    parts.push(at(box(.10, 2.28, .12, wood), dryingRack.x + side * .78, deckY + 1.39, dryingRack.z));
  }
  parts.push(at(box(1.65, .09, .10, iron), dryingRack.x, deckY + 2.43, dryingRack.z));
  for (const [x, length, pigment] of [[-.51, .81, 0xc8b783], [.02, .98, 0x849382], [.51, .76, 0xdac99c]]) {
    parts.push(at(box(.43, length, .045, pigment), dryingRack.x + x, deckY + 2.39 - length / 2, dryingRack.z + .027));
    parts.push(at(box(.08, .15, .075, bronze), dryingRack.x + x, deckY + 2.41, dryingRack.z));
  }

  const dx = catchAim.x - lip.x, dz = catchAim.z - lip.z, distance = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  for (const span of [.38, .92, 1.50, 2.08, 2.66, 3.24]) {
    parts.push(at(box(.09, .02, .28, bronze), lip.x - dx / distance * span, deckY + .012,
      lip.z - dz / distance * span, 0, yaw));
  }
  for (const side of [-1, 1]) {
    const span = .36;
    parts.push(at(box(.052, .022, .23, cloth), lip.x - dx / distance * span + side * .088 * Math.cos(yaw),
      deckY + .015, lip.z - dz / distance * span - side * .088 * Math.sin(yaw), 0, yaw - side * .68));
  }
  return mesh(parts);
}

export class WingdingRecoveryView {
  readonly group = new THREE.Group();
  private readonly brake = wheel();
  private readonly tension = wheel();
  private readonly flags: THREE.Group[] = [];
  private readonly tautLine: THREE.Mesh;
  private readonly slackLine: THREE.Mesh;
  private readonly trainingSail = repairSail();
  private readonly reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(level: Level) {
    this.group.name = 'Wingding landing pennant and recovery grade';
    const plan = WINGDING_RECOVERY;
    const surfaces = wingdingRecoveryColliders(level).filter(col => col.id !== WINGDING_SAIL_PANEL);
    this.group.add(mesh(surfaces.map(solidGeometry)));
    if (wingdingSailPanel(level)) {
      this.group.add(loftDetails(), this.trainingSail,
        plate('SAIL REPAIRS / FOOT GRADE', v3(-35.04, 3.60, -28.77), Math.PI, 1.64),
        plate('CUT HERE / HOIST TO SIGHT', v3(-37.53, WINGDING_SAIL_LOFT.deckY, -25.55), 0, 1.51));
    }
    const details: THREE.BufferGeometry[] = [];
    for (const [index, [a, b]] of plan.handrailRuns.entries()) {
      // The square shoes show the load of the rail. The slimmer copper line carries the signal.
      for (const f of [0, .24, .5, .76, 1]) {
        const p = v3(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
        details.push(at(box(.13, .72, .13, iron), p.x, p.y + .31, p.z));
        details.push(at(box(.21, .10, .20, bronze), p.x, p.y + .07, p.z));
      }
      if (index % 2 === 1) details.push(beam(v3(a.x, a.y + .36, a.z), v3(b.x, b.y + .36, b.z), .038, bronze));
    }
    for (const [x, y, z] of [[-33.55, 3.5, -30.5], [-24.26, 8.36, -30.5], [-23.3, 11.88, -38.19],
      [-27.83, 14.04, -38.34], [-32, 17.13, -38.34]]) {
      details.push(beam(v3(x, y - 6.0, z), v3(x, y - .35, z), .20, iron));
      details.push(beam(v3(x, y - 3, z), v3(x, y - .35, z - 1.02), .09, wood));
      details.push(beam(v3(x, y - 3, z), v3(x, y - .35, z + 1.02), .09, wood));
    }
    // Both lower flags share a messenger line. It drops under the service deck before the brake.
    const [outboard, inboard] = plan.catchMasts;
    const messenger = [
      v3(outboard.x, outboard.y + 1.56, outboard.z),
      v3(-45.82, 5.14, -27.52),
      v3(inboard.x, inboard.y + 1.56, inboard.z),
      v3(-39.65, 3.02, -28.32),
      v3(-37.74, 3.02, -31.91),
      v3(plan.brake.x - .45, plan.brake.y + 1.12, plan.brake.z),
    ];
    for (let i = 1; i < messenger.length; i++) details.push(beam(messenger[i - 1], messenger[i], .025, bronze));
    this.group.add(mesh(details));
    this.group.add(
      plate('CATCH / FOOT RETURN', v3(-40.18, 3.5, -31.89), 0, 1.9),
      plate('UP TO WING SCHOOL', v3(-22.57, 8.45, -31.77), -Math.PI / 2, 1.75),
      plate('LEFT / WING SCHOOL', v3(-22.55, 12, -39.23), 0, 1.72),
    );
    this.brake.position.set(plan.brake.x, plan.brake.y + .93, plan.brake.z + .32);
    this.tension.position.set(plan.tensioner.x - .23, plan.tensioner.y + .91, plan.tensioner.z);
    this.tension.rotation.y = -Math.PI / 2;
    const brakeCollar = v3(plan.brake.x - .45, plan.brake.y + 1.12, plan.brake.z);
    const returnCollar = v3(-33.1, 3.6 + .74, -31.68);
    const cable = v3(-35.1, 4.18, -31.81);
    this.tautLine = mesh([beam(brakeCollar, returnCollar, .035, bronze)]);
    this.slackLine = mesh([beam(brakeCollar, cable, .035, bronze), beam(cable, returnCollar, .035, bronze)]);
    this.group.add(this.brake, this.tension, this.tautLine, this.slackLine);
    for (const [i, spot] of [...plan.catchMasts, plan.launchMast].entries()) {
      const assembled = pennant(spot, i % 2 === 0 ? .44 : -.31);
      this.group.add(assembled.root);
      this.flags.push(assembled.flag);
    }
    this.group.visible = false;
  }

  update(game: Game, time: number, title: boolean) {
    this.group.visible = !title && wingdingRecoveryOpen(game);
    if (!this.group.visible) return;
    const panel = wingdingSailPanel(game.level);
    this.trainingSail.visible = !!panel?.on;
    if (panel) this.trainingSail.position.copy(panel.c);
    const set = game.flags.has(WINGDING_PENNANTS_SET);
    const cleared = game.flags.has(WINGDING_BRAKE_CLEARED) || set;
    this.brake.rotation.z = cleared ? -.84 : .31;
    this.tension.rotation.z = set ? 1.14 : 0;
    this.tautLine.visible = set;
    this.slackLine.visible = !set;
    const reduce = this.reduce?.matches ?? false;
    for (const [i, flag] of this.flags.entries()) {
      flag.rotation.z = set ? -.096 : -1.31;
      flag.rotation.y = set && !reduce ? .18 * Math.sin(2.74 * time + .86 * i) : 0;
    }
  }
}
