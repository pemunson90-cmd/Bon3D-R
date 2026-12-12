import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import {
  DE_NILE_PUBLIC_CHAMBER as P, DE_NILE_PUBLIC_SILL_SEATED, DE_NILE_STONE_HEAD, deNilePublicChamberPose,
} from '../sim/de-nile-public-chamber';
import { v3, type V3 } from '../sim/math';
import { at, box, cyl, merge, sph, torus } from './geo';
import { activeShoreWorkSpeech, poseShoreWorkFace, poseShoreWorkHand } from './shore-stone-speaking';

const bedTop = v3(P.carvingBed.x, 1.205, P.carvingBed.z);
const handle = v3(P.lever.x + .31, P.lever.y + 1.45, P.lever.z);
const crossing = v3(P.hinge.x + P.length / 2, .12, P.hinge.z);
const lowToolWay = v3(P.folded.x0, .65, (P.folded.z0 + P.folded.z1) / 2);
const publicAisle = v3(P.folded.x0, 1.04, 386.47);
const brightDoor = v3((P.courtMouth.from + P.courtMouth.to) / 2, 1.32, 401.51);
const outerWalk = v3(1762.76, .45, 412.71);

const limestone = 0xc7a575, pale = 0xf0d1a0, slate = 0x4b5759, bronze = 0xad7444, wood = 0x59463d;
const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

function tablet(lines: readonly string[], w = 1.8, h = .63) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#465253';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#c39d68';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = '#f4dfb4';
  ctx.font = 'bold 26px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [i, words] of lines.entries()) ctx.fillText(words, 128, 48 + (i - (lines.length - 1) / 2) * 28, 228);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
}

function mason(pos: V3, coat: number, trim: number, tool: 'mallet' | 'scraper') {
  const group = new THREE.Group();
  group.position.set(pos.x, pos.y, pos.z);
  group.add(mesh([
    at(cyl(.35, .42, 1.07, 8, coat), 0, .94, .015),
    at(box(.56, .78, .095, trim), 0, .87, .352),
    at(box(.61, .097, .096, wood), 0, .59, .375),
    at(box(.33, .105, .095, slate), .09, .89, .407),
    ...[-1, 1].flatMap(s => [
      at(cyl(.12, .15, .50, 7, limestone), s * .19, .33, -.01, 0, 0, s * .06),
      at(box(.24, .135, .38, wood), s * .205, .087, .06),
      at(torus(.14, .030, pale, Math.PI * 1.9, 4, 9), s * .19, .32, -.01, Math.PI / 2),
    ]),
  ]));
  const head = new THREE.Group();
  head.position.set(DE_NILE_STONE_HEAD.x, DE_NILE_STONE_HEAD.y, DE_NILE_STONE_HEAD.z);
  head.add(mesh([
    at(sph(.31, limestone, 0x9f825f, 9, 7), 0, 0, -.04, 0, 0, 0, 1.04, 1.04, .96),
    at(box(.52, .095, .13, slate), 0, .025, .216),
    ...[-.13, .13].map(x => at(sph(.044, pale), x, .035, .287)),
    at(box(.48, .082, .12, pale), -.015, .105, .229, 0, 0, .12),
    at(box(.54, .07, .15, pale), .019, -.105, .213, 0, 0, -.11),
    at(cyl(.33, .365, .10, 8, trim), 0, .262, -.023),
  ]));
  const mouth = mesh([box(.23, .051, .065, wood)]);
  mouth.position.set(0, -.10, .242);
  head.add(mouth);
  const toolArm = new THREE.Group();
  toolArm.position.set(.365, 1.25, .04);
  toolArm.add(mesh([
    at(cyl(.112, .122, .38, 7, limestone), .014, -.17, 0),
    at(sph(.119, pale), .015, -.389, .028),
    at(cyl(.042, .046, .40, 7, wood), .018, -.377, .107, Math.PI / 2),
    tool === 'mallet' ? at(box(.29, .135, .145, slate), .015, -.377, .323)
      : at(box(.19, .085, .064, bronze), .018, -.372, .309, .37),
  ]));
  const freeHand = new THREE.Group();
  freeHand.position.set(-.365, 1.25, .06);
  freeHand.add(mesh([
    at(cyl(.10, .113, .38, 6, limestone), -.012, -.17, 0),
    at(torus(.104, .028, pale, Math.PI * 1.9, 4, 8), -.015, -.29, .004, Math.PI / 2),
    at(box(.165, .17, .106, pale), -.022, -.42, .019),
    at(sph(.053, limestone), .058, -.382, .039),
  ]));
  group.add(head, toolArm, freeHand);
  return { group, head, mouth, toolArm, freeHand };
}

function courtDaylight() {
  const g = new THREE.SphereGeometry(53, 24, 11, 0, Math.PI * 2, 0, 1.97);
  const vertex = g.getAttribute('position');
  const pigments: number[] = [];
  const horizon = new THREE.Color(0xe8d8ab), zenith = new THREE.Color(0x779ea9);
  const color = new THREE.Color();
  for (let i = 0; i < vertex.count; i++) {
    const elevation = Math.max(0, Math.min(1, vertex.getY(i) / 46));
    color.copy(horizon).lerp(zenith, elevation);
    pigments.push(color.r, color.g, color.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(pigments, 3));
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    vertexColors: true, fog: false, side: THREE.BackSide, depthWrite: false,
  }));
  sky.position.set(1771, -3, 410);
  sky.renderOrder = -7;
  return sky;
}

export class DeNilePublicChamberView {
  readonly group = new THREE.Group();
  private readonly dresser = mason(P.dresser, 0xc6b491, 0x6d7c76, 'mallet');
  private readonly bearer = mason(P.bearer, 0xbea280, 0x947052, 'scraper');
  private readonly sill: THREE.Mesh;
  private readonly daylight = courtDaylight();
  private readonly lever: THREE.Mesh;
  private readonly counterweight: THREE.Mesh;
  private readonly wait = tablet(['CLEAR THE SILL'], 1.36, .38);
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor() {
    this.group.name = 'De Nile public stone chamber';
    const stone = [
      at(box(P.width, P.thickness, P.length, slate), 0, 0, 0),
      at(box(P.width - .12, .03, P.length - .28, limestone), 0, P.thickness / 2 + .004, 0),
      ...[-1, 1].map(side => at(box(.10, .038, P.length - .22, bronze),
        side * (P.width / 2 - .20), P.thickness / 2 + .016, 0)),
    ];
    for (const z of [-1.94, -1.46, 0, 1.46, 1.94]) {
      stone.push(at(box(P.width - .32, .032, .095, z === 0 ? pale : slate), 0, P.thickness / 2 + .019, z));
    }
    this.sill = mesh(stone);
    this.lever = mesh([
      at(cyl(.045, .059, .67, 7, bronze), 0, .31, 0),
      at(box(.28, .091, .10, wood), 0, .64, 0),
      at(cyl(.14, .14, .16, 8, slate), 0, 0, 0, Math.PI / 2),
    ]);
    this.lever.position.set(P.lever.x + .31, P.lever.y + .81, P.lever.z - .045);
    this.counterweight = mesh([
      box(.33, .44, .48, slate),
      at(box(.37, .08, .48, bronze), 0, .13, 0),
      at(box(.05, 1.59, .05, wood), 0, .98, 0),
    ]);
    this.wait.position.set(P.lever.x + .27, P.lever.y + 1.65, P.lever.z + .37);
    this.group.add(this.daylight, this.sill, this.lever, this.counterweight, this.wait, this.dresser.group, this.bearer.group);

    const detail: THREE.BufferGeometry[] = [];
    const { courtMouth: c, returnMouth: r, folded: f } = P;
    for (const [z, a, b, top] of [[401.64, c.from, c.to, c.top], [408.65, r.from, r.to, r.top]]) {
      for (const x of [a - .15, b + .15]) {
        detail.push(at(box(.29, 3.18, .18, pale), x, 1.60, z));
        for (const y of [.3, .9, 1.5, 2.1, 2.7]) detail.push(at(box(.38, .065, .21, bronze), x, y, z));
      }
      detail.push(at(box(b - a + .62, .23, .18, pale), (a + b) / 2, top + .115, z));
    }
    for (const x of [1755.55, 1757.83]) {
      detail.push(at(box(.09, .025, 4.53, pale), x, .059, 402.44));
    }
    for (const x of [1766.1, 1769.3, 1774.7, 1779.4, 1784, 1788.5, 1792.2]) {
      detail.push(at(box(.47, .026, .14, bronze), x, .058, 412.32));
    }
    for (const side of [f.x0, f.x1]) {
      detail.push(at(box(.075, .105, f.z1 - f.z0, bronze), side, f.underside + .09, (f.z0 + f.z1) / 2));
    }
    for (const z of [403, 407.73, 409.1]) {
      detail.push(at(box(.18, .014, .91, 0x78938f), 1762.66, -.756, z, 0, -.12));
      detail.push(at(box(.30, .012, .41, 0x657c7d), 1762.88, -.757, z + .5, 0, .28));
    }
    // Bearings remain outside the visitor's stride and the painted court line reaches the lowered bed.
    detail.push(at(cyl(.14, .14, P.width + .27, 10, bronze), P.hinge.x, P.hinge.y + .125, P.hinge.z, Math.PI / 2));
    for (const sign of [-1, 1]) {
      detail.push(at(box(.47, .30, .38, slate), P.hinge.x, .15, P.hinge.z + sign * (P.width / 2 + .19)));
      detail.push(at(box(.37, .18, .52, limestone), 1765.01, 0, P.hinge.z + sign * (P.width / 2 - .31)));
    }
    const bed = P.carvingBed;
    detail.push(
      at(box(1.70, .235, .90, limestone), bed.x, .96 + .11, bed.z, 0, .09),
      at(box(.92, .023, .135, slate), bed.x + .05, 1.205, bed.z, 0, .09),
      at(box(.14, .20, .33, bronze), bed.x - .845, .99, bed.z + .27, 0, -.40),
      at(cyl(.075, .08, 1.01, 7, wood), 1753.36, 1.04, 396.52, .71),
      at(box(1.97, .17, 1.43, pale), 1753.90, .88, 396.40, 0, -.065),
      at(box(1.18, .16, 1.15, slate), 1753.89, 1.04, 396.40, 0, -.065),
    );
    this.group.add(mesh(detail));
    const slateFace = tablet(['LID BEDS', 'PUBLIC AISLE']);
    slateFace.position.set(P.makerSlate.x, 1.72, P.makerSlate.z + .056);
    this.group.add(slateFace);
  }

  update(game: Game, _time: number, title: boolean) {
    const pose = deNilePublicChamberPose(game.level);
    this.group.visible = !!pose && !title;
    if (!pose || title) return;
    const eye = game.player.pos;
    this.daylight.visible = eye.x > 1750.9 && eye.x < 1795.2 && eye.z > 383.5 && eye.z < 415.1
      && (eye.x < 1778.41 || eye.z > 406.75);
    const reduced = this.reducedMotion?.matches ?? false;
    const { c, pitch, yaw } = pose.sill;
    this.sill.position.set(c.x, c.y, c.z);
    this.sill.rotation.set(pitch, yaw, 0, 'YXZ');
    const laid = 1 + pitch / 1.48;
    this.lever.rotation.x = -.43 - .77 * laid;
    this.counterweight.position.set(P.lever.x + .45, 1.72 - .65 * laid, P.lever.z + .26);
    this.wait.visible = pose.blocked && !game.flags.has(DE_NILE_PUBLIC_SILL_SEATED);
    const speech = activeShoreWorkSpeech(game);
    const dresser = speech?.who === 'Stone dresser' ? speech : undefined;
    const bearer = speech?.who === 'Slab bearer' ? speech : undefined;
    const markBed = dresser?.beat === 'stone-bed';
    const markReturn = dresser?.beat === 'stone-hinge' ? handle : dresser?.beat === 'stone-crossing' ? crossing : undefined;
    const bearerDirection = bearer?.beat === 'stone-aisles' ? (!reduced && bearer.shown > 32 ? publicAisle : lowToolWay)
      : bearer?.beat === 'stone-court' ? (!reduced && bearer.shown > 40 ? outerWalk : brightDoor) : undefined;

    poseShoreWorkFace(this.dresser.head, this.dresser.mouth, dresser, reduced, markBed ? .11 : -.06);
    const taps = dresser?.beat === 'stone-bed' && !reduced && dresser.shown < dresser.length
      ? .16 * Math.sin(dresser.shown * .36) : 0;
    poseShoreWorkHand(this.dresser.toolArm, P.dresser, markBed ? bedTop : undefined, taps);
    poseShoreWorkHand(this.dresser.freeHand, P.dresser, markReturn);

    poseShoreWorkFace(this.bearer.head, this.bearer.mouth, bearer, reduced, bearer?.beat === 'stone-aisles' ? .065 : -.07);
    poseShoreWorkHand(this.bearer.toolArm, P.bearer, bearerDirection);
    poseShoreWorkHand(this.bearer.freeHand, P.bearer);
  }
}
