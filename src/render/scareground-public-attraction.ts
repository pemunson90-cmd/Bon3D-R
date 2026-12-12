import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { SCAREGROUND_PUBLIC_ATTRACTION as P, scaregroundPublicAttractionPose } from '../sim/scareground-public-attraction';
import type { V3 } from '../sim/math';
import { at, box, cyl, merge, sph, torus } from './geo';

const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
const iron = 0x454b4e, wood = 0x684b3d, brass = 0xba8450, page = 0xf3dbaa;
const olive = 0x68745a, violet = 0x696173, burgundy = 0x9d6056;
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

function board(text: string, width: number, height: number, background: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const c = canvas.getContext('2d')!;
  c.fillStyle = background;
  c.fillRect(0, 0, 256, 64);
  c.lineWidth = 2;
  c.strokeStyle = '#d1a16a';
  c.strokeRect(5, 5, 246, 54);
  c.font = 'bold 26px serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#f5deb1';
  c.fillText(text, 128, 34, 232);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map }));
}

function pad(p: V3, width: number, height: number, depth: number, color: number) {
  const part = mesh([
    box(width, height, depth, color),
    at(box(width - .15, height - .13, .055, page), 0, 0, -depth / 2 + .02),
    at(box(width - .35, .065, .039, color), 0, -.11, -depth / 2 - .02),
    ...[-1, 1].map(side => at(sph(.058, brass, iron, 6, 5), side * (width / 2 - .09), .19, -depth / 2)),
  ]);
  part.position.set(p.x, p.y, p.z);
  return part;
}

function flat(index: number) {
  const clothing = [olive, violet, burgundy][index];
  const root = new THREE.Group();
  const parts = [
    at(box(1.35, .26, .36, iron), 0, .14, 0),
    at(box(1.00, .76, .17, wood), 0, .68, 0),
    at(box(1.34, 1.44, .20, clothing), 0, 1.62, 0),
    at(box(1.07, .90, .19, page), 0, 2.83, .001),
    at(box(.78, .12, .075, clothing), 0, 2.51, -.101),
    ...[-1, 1].flatMap(side => [
      at(box(.48, .71, .19, clothing), side * .70, 1.56, 0, 0, 0, side * -.38),
      at(box(.11, .14, .055, iron), side * .235, 2.94, -.103, 0, 0, side * -.24),
      at(box(.068, .64, .068, brass), side * .31, .36, -.11),
    ]),
  ];
  if (index === 0) {
    parts.push(at(box(1.34, .11, .25, iron), 0, 3.18, 0), at(box(.92, .36, .22, olive), 0, 3.34, -.01));
    parts.push(at(box(.29, .29, .11, page), .42, 1.68, -.125, 0, 0, .2));
  } else if (index === 1) {
    parts.push(at(box(1.39, .13, .26, violet), 0, 3.19, 0), at(box(.87, .68, .18, violet), .08, 3.44, 0, 0, 0, -.13));
    parts.push(at(torus(.24, .030, brass, Math.PI * 1.57), -.48, 1.55, -.139, 0, 0, -.81));
  } else {
    parts.push(at(box(1.16, .19, .21, page), 0, 3.19, 0), at(box(.15, .33, .06, brass), .69, 1.52, -.116));
    parts.push(at(box(.31, .09, .052, iron), 0, 2.66, -.121));
    for (const x of [-.10, -.036, .032, .094]) parts.push(at(box(.042, .072, .031, page), x, 2.66, -.147));
  }
  root.add(mesh(parts));
  const name = board(P.stations[index].name.toUpperCase(), 1.33, .34, '#523b36');
  name.rotation.y = Math.PI;
  name.position.set(0, 1.91, -.118);
  root.add(name);
  return root;
}

function dresser() {
  const body = new THREE.Group();
  const head = new THREE.Group();
  head.position.set(.015, 1.63, .05);
  head.add(mesh([
    at(sph(.285, 0xd1a885, 0xa48367, 8, 7), 0, 0, 0, 0, 0, 0, .89, 1.05, .95),
    at(cyl(.33, .33, .075, 8, olive), 0, .19, 0),
    at(cyl(.216, .31, .21, 8, olive), 0, .27, -.015),
    ...[-.074, .074].map(x => at(sph(.029, iron, iron, 6, 4), x, .025, .237)),
  ]));
  const mouth = mesh([box(.156, .044, .045, wood)]);
  mouth.position.set(0, -.107, .231);
  head.add(mouth);
  body.add(head, mesh([
    at(cyl(.33, .31, .87, 8, violet), 0, .90, -.022),
    at(box(.29, .52, .072, wood), 0, .78, .30),
    ...[-.17, .17].flatMap(x => [at(box(.207, .40, .22, iron), x, .28, .03), at(box(.236, .13, .36, wood), x, .08, .08)]),
    at(cyl(.093, .101, .51, 8, violet), -.34, 1.05, .11, -.36, 0, .17),
    at(cyl(.091, .099, .44, 8, violet), .32, 1.04, .07, -.39, 0, -.32),
    at(box(.26, .36, .13, 0x99705c), -.39, .93, .34, -.24),
  ]));
  body.position.set(P.attendant.x, P.attendant.y, P.attendant.z);
  body.rotation.y = Math.PI;
  return { body, head, mouth };
}

interface StationArt {
  scenery: THREE.Group;
  roller: THREE.Mesh;
  hand: THREE.Mesh;
  crank: THREE.Mesh;
  weight: THREE.Mesh;
  ready: THREE.Mesh;
}

export class ScaregroundPublicAttractionView {
  readonly group = new THREE.Group();
  private readonly worker = dresser();
  private readonly stations: StationArt[] = [];
  private readonly statuses: THREE.Mesh[];
  private readonly windingWheel: THREE.Mesh;
  private readonly reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor() {
    this.group.name = 'Scareground Day Shift';
    this.group.add(this.worker.body);
    const signs = [
      board('WIND TO TRY', 2.53, .53, '#493a46'),
      board('THREE FLATS TO CHECK', 2.53, .53, '#49493a'),
      board('CHECKED / STAGE READY', 2.53, .53, '#3c5148'),
    ];
    this.statuses = signs;
    const { score, windingStand } = P;
    for (const sign of signs) {
      sign.rotation.y = Math.PI;
      sign.position.set(score.x, score.y + 2.31, score.z - .685);
      this.group.add(sign);
    }
    this.windingWheel = mesh([
      torus(.279, .046, brass),
      box(.52, .05, .07, wood), box(.05, .52, .07, wood),
      at(cyl(.052, .061, .15, 8, page), .20, .16, .11, Math.PI / 2),
    ]);
    this.windingWheel.position.set(windingStand.x, windingStand.y + .99, windingStand.z - .31);
    this.group.add(this.windingWheel, mesh([
      at(box(2.78, 2.18, 1.26, wood), score.x, score.y + 1.09, score.z),
      at(box(2.92, .68, .16, iron), score.x, score.y + 2.31, score.z - .62),
      at(box(2.88, .10, .21, brass), score.x, score.y + 1.43, score.z - .61),
    ]));

    const fittings: THREE.BufferGeometry[] = [];
    for (const [i, datum] of P.stations.entries()) {
      const scenery = flat(i);
      scenery.position.set(datum.face.x, datum.face.y + .26, datum.face.z);
      const roller = pad(datum.roll, P.rollPad.width, P.rollPad.height, P.rollPad.depth, burgundy);
      const hand = pad(datum.hand, P.handPad.width, P.handPad.height, P.handPad.depth, olive);
      const crank = mesh([
        torus(.31, .055, brass),
        box(.55, .05, .085, wood), box(.05, .55, .085, wood),
        at(cyl(.065, .07, .18, 7, iron), .25, -.12, .037, Math.PI / 2),
      ]);
      crank.position.set(datum.face.x + 1.22, datum.face.y + .41, datum.face.z);
      crank.rotation.y = Math.PI / 2;
      const weight = mesh([box(.43, .44, .46, iron), at(box(.47, .085, .47, brass), 0, .15, 0)]);
      const ready = mesh([box(.48, .38, .13, page)]);
      ready.position.set(score.x + (i - 1) * .73, score.y + 1.66, score.z - .66);
      this.stations.push({ scenery, roller, hand, crank, weight, ready });
      this.group.add(scenery, roller, hand, crank, weight, ready);

      fittings.push(
        at(box(2.75, .07, 2.04, iron), datum.face.x, datum.face.y + .075, datum.face.z + .21),
        at(cyl(.11, .11, 3.53, 8, iron), datum.face.x, datum.face.y + .26, datum.face.z, 0, 0, Math.PI / 2),
        at(box(.11, 1.08, .12, iron), datum.face.x + 1.34, datum.face.y + 1.11, datum.face.z + .58),
        at(box(.72, .20, .43, wood), datum.face.x + 1.33, datum.face.y + .11, datum.face.z + .61),
        at(box(.10, .09, .22, brass), datum.roll.x + .64, P.rollY + .05, datum.roll.z + .11),
        at(box(2.02, .07, .15, brass), datum.roll.x + 1.65, P.rollY + .038, datum.roll.z + .12),
        at(box(.14, .64, .14, iron), datum.hand.x, P.standY + .33, datum.hand.z + .15),
        at(box(1.86, .032, .10, page), datum.roll.x, P.rollY + .022, datum.roll.z - .93),
        at(box(1.86, .032, .10, brass), datum.roll.x, P.rollY + .022, datum.roll.z - 1.24),
        at(box(1.37, .032, .15, page), datum.hand.x, P.standY + .020, datum.hand.z - .67),
        at(box(1.36, .12, .14, brass), datum.hand.x - .78, datum.hand.y, datum.hand.z + .117),
      );
    }
    for (const z of [355.9, 361.3, 368.8, 376.2, 384.4, 392.4]) {
      fittings.push(at(box(.68, .028, .12, page), 2586.15, P.entryY + .021, z));
      fittings.push(at(box(.11, .028, .51, brass), 2586.15, P.entryY + .021, z + .13));
    }
    this.group.add(mesh(fittings));
    this.group.visible = false;
  }

  update(game: Game, time: number, title: boolean) {
    const pose = scaregroundPublicAttractionPose(game.level);
    this.group.visible = !!pose && !title;
    if (!pose || title) return;
    const { armed, finished } = pose;
    this.statuses[0].visible = !armed && !finished;
    this.statuses[1].visible = armed;
    this.statuses[2].visible = finished;
    this.windingWheel.rotation.z = armed ? -.74 : .15;
    for (const [i, station] of this.stations.entries()) {
      const state = pose.stations[i], datum = P.stations[i], tilt = state.tilt;
      station.scenery.rotation.x = tilt * 1.43;
      station.crank.rotation.z = -tilt * 1.88;
      station.weight.position.set(datum.face.x + 1.32, datum.face.y + .56 + tilt * .63, datum.face.z + .59);
      station.roller.rotation.x = state.received === 'roll' ? tilt * 1.18 : 0;
      station.roller.position.y = datum.roll.y - (state.received === 'roll' ? tilt * .24 : 0);
      station.hand.position.z = datum.hand.z + (state.received !== null && state.received !== 'roll' ? tilt * .16 : 0);
      station.ready.visible = state.seen;
    }
    const speaks = game.dialogue?.lines[game.dialogue.i]?.who === 'Flat dresser';
    const motion = !this.reduce?.matches;
    this.worker.head.rotation.x = speaks && motion ? .095 * Math.sin(time * 7.2) : 0;
    this.worker.mouth.scale.y = speaks ? (motion ? 1.36 + .39 * Math.sin(time * 11.9) : 1.55) : 1;
  }
}
