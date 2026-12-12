import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import {
  TRAM_TURNOUT as T, forestTramTurnoutAspect, forestTramTurnoutHeld, forestTramTurnoutSite,
  type TurnoutAspect,
} from '../sim/forest-tram-turnout';
import type { V3 } from '../sim/math';
import { at, box, cyl, merge, torus } from './geo';

const timber = 0x72564a;
const lightTimber = 0xa08664;
const oak = 0x583e36;
const tin = 0x4a6261;
const darkTin = 0x304041;
const iron = 0x4e4b47;
const brass = 0xc3a272;
const bone = 0xf2dcac;
const rust = 0x9a5a4a;

const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

function letteredBoard(width: number, height: number, text: string, backing: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = backing;
  ctx.fillRect(0, 0, 128, 48);
  ctx.strokeStyle = '#d0b78d';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 120, 40);
  ctx.fillStyle = '#f4e1b9';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 25, 114);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshLambertMaterial({ map: tex }));
}

function turnArm(width: number, height: number, label: string, bg: string, color: number, angle: number) {
  const arm = new THREE.Group();
  arm.rotation.x = angle;
  arm.add(mesh([
    at(box(.105, .19, .71, iron), 0, 0, .34),
    at(box(width, height, .14, color), 0, 0, .785),
    at(cyl(.085, .085, width, 9, brass), 0, -.236, .865, 0, 0, Math.PI / 2),
  ]));
  const plate = letteredBoard(width - .07, height - .07, label, bg);
  plate.position.z = .864;
  arm.add(plate);
  return arm;
}

function axleGear() {
  const shaft = [
    at(cyl(.092, .092, 2.32, 8, iron), 0, .26, 0, 0, 0, Math.PI / 2),
    at(cyl(.18, .18, .78, 8, tin), 0, .26, 0, 0, 0, Math.PI / 2),
    at(box(.94, .058, .243, darkTin), .18, .02, -.31),
    at(box(.94, .056, .057, bone), .18, .076, -.30),
    at(box(.28, .14, .19, rust), .02, .19, -.29, 0, 0, -.20),
    at(box(.23, .07, .278, brass), .06, .12, -.30),
  ];
  for (const side of [-1, 1]) {
    shaft.push(at(box(.27, .33, .30, lightTimber), .64 * side, .078, 0),
      at(torus(.126, .034, brass), .64 * side, .24, 0, 0, Math.PI / 2),
      at(cyl(.315, .315, .121, 10, tin), .94 * side, .26, 0, 0, 0, Math.PI / 2),
      at(cyl(.36, .36, .05, 12, iron), .88 * side, .26, 0, 0, 0, Math.PI / 2),
      at(cyl(.16, .16, .075, 8, brass), 1.01 * side, .26, 0, 0, 0, Math.PI / 2));
  }
  return mesh(shaft);
}

export class ForestTramTurnoutView {
  readonly group = new THREE.Group();
  private lever?: THREE.Group;
  private aspects?: Record<TurnoutAspect, THREE.Group>;

  constructor(game: Game) {
    const site = forestTramTurnoutSite(game.level);
    if (!site) return;
    const add = (parts: THREE.BufferGeometry[], p: V3) => {
      const object = mesh(parts);
      object.position.copy(p);
      this.group.add(object);
      return object;
    };

    add([at(box(.19, 1.58, .18, oak), 0, .79),
      at(box(.22, .54, 1.67, tin), 0, 1.56)], site.entry);
    const entryBoard = letteredBoard(1.60, .48, 'TRAM TURNOUT', '#374f4d');
    entryBoard.position.set(site.entry.x - .121, site.entry.y + 1.56, site.entry.z);
    entryBoard.rotation.y = -Math.PI / 2;
    this.group.add(entryBoard);

    const { center: roof, size } = T.roof;
    const roofing = [
      box(size.x, size.y, size.z, tin),
      at(box(size.x + .09, .12, .16, brass), 0, -.03, size.z / 2),
      at(box(size.x + .09, .14, .15, oak), 0, -.02, -size.z / 2),
    ];
    // Overlapping folded-sheet ribs and a high downhill-facing end cap give
    // the landmark a silhouette without putting braces across the walkway.
    for (let i = -5; i <= 5; i++) {
      roofing.push(at(box(.136, .083, size.z - .05, i % 2 === 0 ? tin : darkTin), i * .72, size.y / 2 + .035));
    }
    roofing.push(at(box(.18, .53, size.z + .18, darkTin), size.x / 2, .29),
      at(box(.18, .17, size.z + .21, brass), size.x / 2, .53));
    add(roofing, roof);
    const fascia = letteredBoard(2.54, .45, 'AXLE / RUNNER', '#304442');
    fascia.rotation.y = Math.PI;
    fascia.position.set(roof.x, roof.y - .45, roof.z - size.z / 2 + .04);
    this.group.add(fascia);
    for (const p of site.posts) {
      const h = roof.y - p.y;
      add([
        at(box(.26, h, .26, timber), 0, h / 2),
        at(box(.34, .39, .34, iron), 0, .22),
        at(box(.39, .11, .33, lightTimber), 0, h - .33),
      ], p);
    }
    const { width, height, depth } = T.bench;
    add([
      at(box(width, .155, depth, lightTimber), 0, height - .0775),
      at(box(width - .28, .13, .21, iron), 0, height - .207),
      ...[-1.30, 1.30].map(x => at(box(.21, height - .15, depth - .09, timber), x, (height - .15) / 2)),
    ], site.bench);
    const axle = axleGear();
    axle.position.set(site.bench.x, site.bench.y + height, site.bench.z);
    this.group.add(axle);

    const p = site.lever;
    add([
      at(box(.43, .43, .38, timber), 0, .21),
      at(box(.46, .24, .43, darkTin), 0, .45),
      at(cyl(.09, .09, .50, 8, iron), 0, .58, 0, 0, 0, Math.PI / 2),
    ], p);
    this.lever = new THREE.Group();
    this.lever.position.set(p.x, p.y + .58, p.z);
    this.lever.add(mesh([at(box(.09, .68, .085, iron), 0, .34),
      at(cyl(.076, .076, .24, 8, brass), 0, .68, 0, 0, 0, Math.PI / 2)]));
    this.group.add(this.lever);

    const m = site.signal;
    add([
      at(box(.38, .24, .41, oak), 0, .12),
      at(box(.18, 4.8, .18, timber), 0, 2.4),
      at(box(.26, .70, .27, brass), 0, 4.53),
      at(box(.24, .46, .34, darkTin), 0, 3.72, .10),
    ], m);
    const signalPivot = new THREE.Group();
    signalPivot.position.set(m.x, m.y + 3.74, m.z);
    signalPivot.rotation.y = -Math.PI / 2;
    this.group.add(signalPivot);
    this.aspects = {
      freight: turnArm(1.88, .51, 'SKID ON GRADE', '#6f352c', rust, 0),
      hold: turnArm(1.62, .48, 'WAIT / WALK', '#80522a', brass, 0),
      closed: turnArm(1.63, .49, 'TRAM SHUT', '#534139', timber, -.42),
      parked: turnArm(1.70, .48, 'BEAM PARKED', '#374e4e', tin, .30),
      clear: turnArm(1.52, .48, 'YARD CLEAR', '#425741', lightTimber, .30),
    };
    signalPivot.add(...Object.values(this.aspects));

    const back = T.catch, span = back.z1 - back.z0;
    add([
      at(box(.52, 1.72, span, timber), 0, .45),
      at(box(.53, .15, span, brass), 0, 1.19),
      at(box(.55, .20, span - .36, iron), 0, .27),
      ...[-2.54, 0, 2.54].map(z => at(box(.58, 1.48, .20, oak), 0, .55, z)),
    ], site.stop);
    const catchSign = letteredBoard(2.22, .53, 'BACK TO FOOT ROAD', '#5b4834');
    catchSign.rotation.y = -Math.PI / 2;
    catchSign.position.set(site.stop.x - .302, site.stop.y + .85, site.stop.z);
    this.group.add(catchSign);

    for (const [i, mark] of site.toes.entries()) {
      const yaw = i < 4 ? .20 : -.48;
      add([
        at(box(.48, .025, .28, darkTin), 0, .012, 0, 0, yaw),
        at(box(.31, .018, .061, bone), 0, .032, 0, 0, yaw - .40),
      ], mark);
    }
    this.update(game);
  }

  update(game: Game) {
    if (!this.lever || !this.aspects) return;
    this.lever.rotation.x = forestTramTurnoutHeld(game) ? -.48 : .37;
    const aspect = forestTramTurnoutAspect(game);
    for (const [key, arm] of Object.entries(this.aspects)) arm.visible = key === aspect;
  }
}
