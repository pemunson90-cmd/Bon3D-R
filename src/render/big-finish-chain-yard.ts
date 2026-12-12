import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { CHAIN_YARD as C, chainYardBoardYaw, chainYardSite, chainYardWork } from '../sim/big-finish-chain-yard';
import { at, box, cyl, merge, torus } from './geo';

const iron = 0x424752;
const warmIron = 0x766467;
const brass = 0xa88b5e;
const pitch = 0x63747b;
const oak = 0x68544b;
const chalk = 0xd8c7a1;
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

function link(x: number, y: number, z: number, index: number, turn: number, color: number) {
  return at(torus(.102, .027, color, Math.PI * 2, 4, 9),
    x, y, z, index % 2 ? .12 : Math.PI / 2, turn, 0, 1.26, 1, 1);
}

function letters() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#54393b';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#ba8b6e';
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, 118, 54);
  ctx.fillStyle = '#ead2a1';
  ctx.font = 'bold 21px serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('FINAL BOUT', 64, 33, 112);
  ctx.strokeStyle = '#85564f';
  ctx.beginPath();
  ctx.moveTo(79, 4);
  ctx.lineTo(76, 13);
  ctx.lineTo(83, 24);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return new THREE.MeshLambertMaterial({ map: tex });
}

// Model +Z runs from the fixed hinge to the folded end. The flat spine
// occupies the same rectangle as the simulated board in both stop positions.
function hangingBoard() {
  const { length, height, depth, lift } = C.board;
  const centerY = lift + height / 2, centerZ = length / 2;
  const board = new THREE.Group();
  board.add(mesh([
    at(box(depth - .042, height, length, oak), 0, centerY, centerZ),
    ...[lift + .12, lift + height - .11].map(y =>
      at(box(depth, .16, length, iron), 0, y, centerZ)),
    at(box(depth, height - .20, .13, warmIron), 0, centerY, length - .08),
    at(box(depth, .18, .62, warmIron), 0, lift + height - .18, length - .38, -.19),
    at(box(depth, .13, .32, brass), 0, lift + .20, length - .23),
    ...[.27, length - .28].flatMap(z => [lift + .12, lift + height - .11].map(y =>
      at(cyl(.055, .055, depth, 6, brass), 0, y, z, 0, 0, Math.PI / 2))),
  ]));
  const paint = letters();
  for (const side of [-1, 1]) {
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.90, .84), paint);
    plaque.position.set(side * (depth / 2 + .006), centerY, centerZ);
    plaque.rotation.y = side * Math.PI / 2;
    board.add(plaque);
  }
  return board;
}

export class ChainYardView {
  readonly group = new THREE.Group();
  private panel?: THREE.Group;
  private catchCrank?: THREE.Group;
  private workingPin?: THREE.Mesh;
  private shortSlack?: THREE.Mesh;
  private shortStraight?: THREE.Mesh;
  private witness?: THREE.Mesh;

  constructor(game: Game) {
    const site = chainYardSite(game.level);
    if (!site) return;

    const { bench, hinge, latch, aisle } = site;
    const table = new THREE.Group();
    table.position.copy(bench);
    table.rotation.y = C.benchYaw;
    this.group.add(table);
    const y = C.benchTop, mid = C.datumX + C.linkPitch * C.measuredIntervals / 2;
    const end = C.datumX + C.linkPitch * C.measuredIntervals;
    const ruler = [
      at(box(2.34, .095, .34, pitch), mid, y + .044, C.rulerZ),
      at(box(.33, .09, .42, iron), C.datumX, y + .039, C.rulerZ),
      at(cyl(.18, .22, .10, 8, warmIron), C.datumX, y + .071, C.rulerZ),
      at(box(.18, .12, .33, chalk), end + .18, y + .063, C.rulerZ - .21, 0, -.27),
      at(box(.97, .08, .44, oak), .86, y + .034, .65),
      at(box(.88, .08, .46, oak), 1.97, y + .034, .63),
    ];
    for (let i = 0; i <= C.measuredIntervals + 1; i++) {
      ruler.push(at(box(.026, .016, i % C.measuredIntervals === 0 ? .16 : .10, brass),
        C.datumX + i * C.linkPitch, y + .095, C.rulerZ - .15));
    }
    table.add(mesh(ruler));
    const longer = [];
    for (let i = 0; i < 12; i++) {
      longer.push(link(.04 + i * .205, y + .117, .57 + Math.sin(i * .79) * .14, i, .20, warmIron));
    }
    table.add(mesh(longer));
    const shortLoose = [], shortPinned = [];
    for (let i = 0; i <= C.measuredIntervals; i++) {
      const x = C.datumX + i * C.linkPitch;
      shortLoose.push(link(x - .04, y + .114, C.rulerZ + .44 + Math.cos(i * .76) * .17, i, .13, iron));
      shortPinned.push(link(x, y + .181, C.rulerZ, i, 0, iron));
    }
    this.shortSlack = mesh(shortLoose);
    this.shortStraight = mesh(shortPinned);
    this.workingPin = mesh([
      at(cyl(.068, .081, .32, 7, brass), 0, .13),
      at(box(.12, .10, .49, iron), -.05, .285, -.18, 0, -.22),
    ]);
    this.workingPin.position.set(C.datumX, y + .18, C.rulerZ);
    this.witness = mesh([
      at(box(.063, .014, .25, chalk), end, y + .108, C.rulerZ - .087),
      at(box(.24, .014, .035, chalk), end + .10, y + .108, C.rulerZ - .195, 0, .25),
    ]);
    table.add(this.shortSlack, this.shortStraight, this.workingPin, this.witness);

    const bearing = mesh([
      at(cyl(.16, .19, .12, 8, oak), 0, .06),
      at(cyl(.096, .096, 1.74, 8, warmIron), 0, .87),
      ...[.27, 1.44].map(height => at(cyl(.157, .157, .115, 8, brass), 0, height)),
    ]);
    bearing.position.copy(hinge);
    this.panel = hangingBoard();
    this.panel.position.copy(hinge);
    const socket = mesh([at(box(.46, .115, .34, pitch), 0, .055, .39),
      at(cyl(.091, .13, .56, 8, iron), 0, .29, .39)]);
    socket.position.copy(latch);
    this.catchCrank = new THREE.Group();
    this.catchCrank.position.set(latch.x, latch.y + .59, latch.z + .39);
    this.catchCrank.add(mesh([at(box(.52, .12, .12, warmIron), -.14, 0, 0),
      at(cyl(.087, .083, .137, 8, brass), -.40, .035)]));
    this.group.add(bearing, this.panel, socket, this.catchCrank);

    for (const [i, p] of aisle.entries()) {
      const mark = mesh([
        at(box(.51, .023, .29, pitch), 0, 0),
        at(box(i === 0 || i === aisle.length - 1 ? .21 : .33, .014, .058, chalk), 0, .017, 0, 0, -.31 - i * .079),
      ]);
      mark.position.set(p.x, p.y + .026, p.z);
      this.group.add(mark);
    }
    this.update(game);
  }

  update(game: Game) {
    if (!this.panel || !this.catchCrank || !this.workingPin || !this.shortSlack || !this.shortStraight || !this.witness) return;
    const { stage, edgeOn } = chainYardWork(game);
    const seated = stage !== 'loose';
    this.panel.rotation.y = chainYardBoardYaw(edgeOn);
    this.catchCrank.rotation.y = edgeOn ? Math.PI / 2 : 0;
    this.workingPin.position.y = C.benchTop + (seated ? .145 : .30);
    this.shortSlack.visible = !seated;
    this.shortStraight.visible = seated;
    this.witness.visible = stage === 'marked';
  }
}
