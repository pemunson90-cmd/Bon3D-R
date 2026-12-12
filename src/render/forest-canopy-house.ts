import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import {
  CANOPY_HOUSE as H, CANOPY_HOUSE_FIXTURES, CANOPY_LOFT_STAIRS, FOREST_SPEAKER_HEADS,
  canopyHousePoint, forestCanopyHousePose,
} from '../sim/forest-canopy-house';
import { forestSpeech, makeForestSpeakingRig, poseForestLine, poseForestRest } from './forest-speaking-cast';
import { at, box, cyl, merge, sph, torus } from './geo';

const pale = 0xc5b58d;
const wood = 0x6d533d;
const bark = 0x7b6047;
const brass = 0xa48b4f;
const red = 0xa16445;
const resin = 0x637657;
const cloth = 0xc9bb8d;

function rig(mergeParts: (parts: THREE.BufferGeometry[]) => THREE.Mesh, jacket: number, apron: number, head: { y: number; z: number }) {
  const root = new THREE.Group();
  const face = new THREE.Group();
  root.add(mergeParts([
    at(sph(.39, jacket), 0, .66, 0, 0, 0, 0, 1, 1.16, .87),
    at(box(.45, .52, .071, apron), 0, .62, .296),
    at(box(.225, .105, .046, wood), .02, .62, .35),
    ...[-.165, .165].map(x => at(box(.195, .158, .34, wood), x, .094, .061)),
    at(cyl(.084, .099, .148, 8, pale), 0, 1.029, 0),
  ]));
  face.position.set(0, head.y, head.z);
  face.add(mergeParts([
    at(sph(.269, pale), 0, .002, 0, 0, 0, 0, 1, .99, .92),
    at(box(.158, .074, .025, wood), 0, -.103, .225),
    ...[-.08, .08].map(x => at(sph(.039, 0x373830), x, .015, .222)),
    at(cyl(.269, .287, .069, 9, jacket), 0, .206, -.01),
    at(sph(.229, jacket), -.024, .254, -.023, 0, 0, -.19, 1.06, .50, 1),
  ]));
  const jaw = mergeParts([box(.165, .051, .044, pale)]);
  jaw.position.set(0, -.121, .240);
  face.add(jaw);
  root.add(face);
  return makeForestSpeakingRig(root, face, jaw, jacket, pale, mergeParts);
}

export class ForestCanopyHouseView {
  readonly group = new THREE.Group();
  private readonly shutter = new THREE.Group();
  private readonly foldedCloth = new THREE.Group();
  private readonly pinnedCloth = new THREE.Group();
  private readonly cover = new THREE.Group();
  private readonly handwheel = new THREE.Group();
  private readonly fitter: ReturnType<typeof rig>;
  private readonly winder: ReturnType<typeof rig>;
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    // Author fixtures in world units, retaining the actual lower stair and repair heights.
    const loc = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const p = canopyHousePoint(x, y, z);
      return at(g, p.x, p.y, p.z, rx, ry, rz);
    };
    const staticParts = CANOPY_HOUSE_FIXTURES.map(({ center: p, size: s, color }) =>
      at(box(s.x, s.y, s.z, color), p.x, p.y, p.z));

    staticParts.push(
      loc(cyl(1.18, 1.22, 16.29, 11, bark, wood), 0, 7.905, 0),
      loc(cyl(1.19, 1.19, .13, 11, pale, bark), 0, 16.04, 0),
      ...[.42, .70, .99].map(r => loc(torus(r, .017, wood, Math.PI * 2, 4, 11), 0, 16.115, 0, Math.PI / 2)),
      loc(box(.22, 6.5, .19, 0x9c7754), -.77, 6.13, .924, 0, .25, .018),
      loc(box(.13, 8.92, .18, wood), .62, 7.52, .957, 0, -.27, -.009),
      loc(cyl(.14, .19, 2.68, 7, bark), .47, 15.23, -.89, .70, .08, -.5),
      loc(cyl(.11, .18, 2.32, 7, bark), -1.01, 14.80, -.19, .33, -.25, .84),
      loc(sph(.87, 0x849a65, 0x577251, 9, 6), .92, 15.97, -1.65),
      loc(sph(.78, 0x849a65, 0x577251, 9, 6), -1.55, 15.52, -.47),
      loc(sph(.59, 0x6f8859, 0x577251, 8, 5), -.99, 15.79, -1.22),
      // Landing edge, cloth bench, outside lead line and lower roller.
      loc(box(.19, .035, 4.90, pale), -7.82, 11.874, 4.33),
      loc(box(.29, .80, .19, wood), -7.88, 12.25, 1.30),
      loc(box(.29, .80, .19, wood), -7.88, 12.25, 7.23),
      loc(box(.31, .17, .21, pale), -7.88, 12.67, 1.30),
      loc(box(.31, .17, .21, pale), -7.88, 12.67, 7.23),
      loc(box(2.77, .115, .18, wood), -2.06, 12.72, 3.43),
      loc(box(.074, 7.01, .068, brass), -3.64, 7.28, 6.33),
      loc(cyl(.156, .156, 4.40, 9, cloth), .68, 3.74, 6.31, 0, 0, Math.PI / 2),
      loc(cyl(.205, .205, .11, 10, brass), -1.55, 3.74, 6.31, 0, 0, Math.PI / 2),
      loc(cyl(.205, .205, .11, 10, brass), 2.90, 3.74, 6.31, 0, 0, Math.PI / 2),
      loc(box(.1, 2.42, .071, brass), -.72, 1.21, 6.225),
      loc(box(.1, 2.42, .071, brass), 1.88, 1.21, 6.225),
      loc(box(.104, .049, 3.71, pale), .57, .04, 8.18),
    );
    for (const z of [-1.06, -.24, .58, 1.40]) {
      staticParts.push(loc(box(.53, .13, .48, 0xb2976f), -3.96, 1.48, z),
        loc(box(.52, .065, .47, z < 0 ? resin : red), -3.96, 1.57, z));
    }
    this.group.add(mesh(staticParts));

    this.foldedCloth.add(mesh([
      loc(box(1.51, .15, .59, 0xa39776), -2.53, 12.765, 3.12, 0, -.17),
      loc(box(.96, .097, .46, cloth), -1.57, 12.76, 3.11, 0, .13),
      loc(box(.028, .057, .45, red), -1.84, 12.864, 3.11, 0, -.63),
    ]));
    const stitched = [
      loc(box(2.82, .057, .69, cloth), -2.07, 12.725, 3.12),
      loc(box(1.02, .062, .55, 0xb08263), -1.85, 12.76, 3.14),
    ];
    for (const x of [-3.03, -2.07, -1.1]) {
      stitched.push(loc(cyl(.06, .073, .127, 7, brass), x, 12.801, 3.42));
    }
    for (const x of [-2.32, -2.09, -1.86, -1.63, -1.40]) {
      stitched.push(loc(box(.118, .018, .042, pale), x, 12.805, 3.27, 0, -.35));
    }
    this.pinnedCloth.add(mesh(stitched));

    const cover = [
      at(box(4.36, .035, 2.87, cloth), 0, -.297, 1.424, .197),
      at(box(1.02, .031, 1.44, 0xab7e62), .15, -.296, 1.573, .197),
      at(box(4.36, .09, .32, 0xaa926b), 0, -.538, 2.82, .197),
    ];
    for (const x of [-1.69, -1.27, 1.27, 1.69]) {
      cover.push(at(box(.131, .016, 2.73, 0x8b815e), x, -.282, 1.427, .197));
    }
    for (const x of [-.26, -.06, .14, .34, .54]) {
      cover.push(at(box(.114, .019, .048, pale), x, -.406, 2.056, .197, -.28));
    }
    this.cover.add(mesh(cover));
    const roll = canopyHousePoint(.68, 3.77, 6.31);
    this.cover.position.set(roll.x, roll.y, roll.z);

    this.handwheel.add(mesh([
      cyl(.229, .229, .052, 12, brass),
      at(box(.303, .062, .045, wood), .12, .028, 0),
      at(cyl(.058, .058, .139, 8, wood), .26, .071, 0),
    ]));
    const crank = canopyHousePoint(-3.62, 1.14, 5.307);
    this.handwheel.position.set(crank.x, crank.y, crank.z);
    this.handwheel.rotation.x = Math.PI / 2;

    this.shutter.add(mesh([
      box(H.shutterSize.x, H.shutterSize.y, H.shutterSize.z, wood),
      at(box(H.shutterSize.x, .173, .064, brass), 0, .69, .104),
      at(box(H.shutterSize.x, .173, .064, brass), 0, -.62, .104),
      ...[-1, -.50, 0, .50, 1].map(x => at(box(.31, 2.30, .029, 0x89684b), x, 0, .127)),
    ]));
    this.shutter.position.set(H.shutter.x, H.shutter.y, H.shutter.z);
    this.fitter = rig(mesh, red, resin, FOREST_SPEAKER_HEADS.fitter);
    this.fitter.root.position.set(H.loftWorker.x, H.loftWorker.y, H.loftWorker.z);
    this.winder = rig(mesh, resin, 0xa08562, FOREST_SPEAKER_HEADS.winder);
    this.winder.root.position.set(H.lowerWorker.x, H.lowerWorker.y, H.lowerWorker.z);

    this.group.add(this.foldedCloth, this.pinnedCloth, this.cover, this.handwheel, this.shutter,
      this.fitter.root, this.winder.root);
    this.group.visible = false;
  }

  update(game: Game, time: number, title: boolean) {
    const pose = forestCanopyHousePose(game);
    this.group.visible = !!pose && !title;
    if (!pose || title) {
      poseForestRest(this.fitter, .49, .22, 0);
      poseForestRest(this.winder, -.56, .11, 0);
      return;
    }
    this.shutter.position.y = pose.y;
    this.foldedCloth.visible = !pose.pinned;
    this.pinnedCloth.visible = pose.pinned;
    this.cover.visible = pose.amount > .015;
    this.cover.scale.z = pose.amount;
    this.handwheel.rotation.y = pose.amount * Math.PI * 3.2;

    const reduced = this.reduced?.matches ?? false;
    const active = game.zone === 'ac_grove';
    const fitter = forestSpeech(game, 'Cover fitter', active);
    const winder = forestSpeech(game, 'Cover winder', active);
    const beat = reduced || game.mode !== 'play' ? 0 : Math.sin(time * 2.8);
    if (fitter) {
      poseForestLine(this.fitter, fitter, pose.pinned ? 'fitterStair' : 'fitterSeam', reduced,
        pose.pinned ? CANOPY_LOFT_STAIRS[0].from : H.pin);
    } else {
      poseForestRest(this.fitter, pose.pinned ? .84 : .49, pose.pinned ? .044 : .22,
        pose.pinned ? .26 : .52 + .22 * beat);
    }
    if (winder) {
      poseForestLine(this.winder, winder, pose.open ? 'winderWelcome' : pose.pinned ? 'winderWheel' : 'winderWait',
        reduced, pose.open ? CANOPY_HOUSE_FIXTURES.find(part => part.id === 'rain_bench')?.center : H.crank);
    } else {
      poseForestRest(this.winder, pose.open ? .22 : -.56, pose.paused ? -.10 : pose.open ? .04 : .11,
        pose.open || pose.paused ? .18 : .64 + .24 * beat);
    }
  }
}
