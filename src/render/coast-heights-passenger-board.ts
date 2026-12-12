import * as THREE from 'three/webgpu';
import { coastHeightsPassengerBoards, coastHeightsPassengerLine, PASSENGER_BOARD_SIZE,
  type CoastHeightsPassengerBoard, type CoastHeightsPassengerLine } from '../sim/coast-heights-passenger-board';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { at, box, merge } from './geo';

const timber = 0x614934, iron = 0x3f4c4d, brass = 0xbe995b;
const cream = '#ffefcd';
const boardMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });

function serviceIcon(c: CanvasRenderingContext2D, kind: CoastHeightsPassengerLine['kind']) {
  c.save();
  c.translate(50, 41);
  c.lineWidth = 3.5;
  c.lineCap = 'round';
  c.strokeStyle = cream;
  c.fillStyle = cream;
  const path = (points: readonly (readonly [number, number])[], fill = false) => {
    c.beginPath();
    points.forEach(([x, y], i) => { if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
    if (fill) { c.closePath(); c.fill(); } else c.stroke();
  };
  if (kind === 'ferry') {
    path([[-25, 7], [25, 7], [16, 19], [-17, 19]], true);
    path([[-13, 7], [-13, -8], [15, -8], [15, 7], [7, 7], [7, -8]]);
    path([[-5, -8], [-5, -16], [1, -16]]);
    path([[-24, 25], [-14, 23], [-4, 25], [7, 23], [20, 25]]);
  } else if (kind === 'lift') {
    path([[-5, -21], [-5, -6], [-18, 3], [8, 3], [-5, -6]]);
    c.strokeRect(-18, 3, 26, 20);
    path([[-7, 4], [-7, 23]]);
    path([[20, 20], [20, -11], [15, -5], [20, -11], [25, -5]]);
  } else {
    path([[-26, 23], [-11, 11], [4, 11], [23, -15]]);
    if (kind === 'sled') {
      path([[-24, 4], [-2, 4], [8, -1], [11, -7]]);
      path([[-19, -1], [-17, -9], [3, -9], [0, 1]], true);
    } else {
      path([[-22, -15], [19, -22]]);
      path([[0, -19], [0, -9]]);
      c.strokeRect(-11, -8, 24, 13);
    }
  }
  c.restore();
}

function drawDirection(c: CanvasRenderingContext2D, board: CoastHeightsPassengerBoard, line: CoastHeightsPassengerLine, y: number) {
  const dx = line.fromAt.x - board.pos.x;
  const dz = line.fromAt.z - board.pos.z;
  const side = Math.cos(board.yaw) * dx - Math.sin(board.yaw) * dz;
  c.save();
  c.translate(44, y);
  c.rotate(Math.abs(side) < .7 ? -Math.PI / 2 : side < 0 ? Math.PI : 0);
  c.beginPath();
  c.moveTo(-14, -4);
  c.lineTo(3, -4);
  c.lineTo(3, -10);
  c.lineTo(15, 0);
  c.lineTo(3, 10);
  c.lineTo(3, 4);
  c.lineTo(-14, 4);
  c.closePath();
  c.fillStyle = cream;
  c.fill();
  c.restore();
}

function paintPanel(c: CanvasRenderingContext2D, board: CoastHeightsPassengerBoard,
  main: CoastHeightsPassengerLine, other?: CoastHeightsPassengerLine) {
  const shore = main.kind === 'ferry' || main.kind === 'lift';
  c.fillStyle = shore ? '#203e43' : '#343d50';
  c.fillRect(0, 0, 512, 256);
  c.strokeStyle = shore ? '#cbb083' : '#e6cd9d';
  c.lineWidth = 3;
  c.strokeRect(9, 9, 494, 238);
  c.fillStyle = '#141d23';
  c.fillRect(18, 207, 476, 30);
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.fillStyle = cream;
  c.font = 'bold 27px serif';
  c.fillText(main.from.toUpperCase(), 86, 32, 393);
  c.font = 'bold 19px sans-serif';
  c.fillText(shore ? 'COAST PASSENGERS' : 'HEIGHTS PASSENGERS', 87, 62);
  serviceIcon(c, main.kind);
  const route = (line: CoastHeightsPassengerLine, y: number) => {
    c.fillStyle = line.available ? '#324f50' : '#634839';
    c.fillRect(21, y - 25, 470, 50);
    drawDirection(c, board, line, y);
    c.fillStyle = cream;
    c.textAlign = 'left';
    c.font = 'bold 28px sans-serif';
    c.fillText(line.to.toUpperCase(), 70, y, 292);
    c.textAlign = 'right';
    c.font = 'bold 21px sans-serif';
    c.fillText(line.available ? 'OPEN' : 'HELD', 474, y);
  };
  route(main, 111);
  if (other) route(other, 169);
  else {
    c.textAlign = 'left';
    c.fillStyle = cream;
    c.font = 'bold 22px sans-serif';
    c.fillText((main.kind === 'ferry' ? 'GUEST LAUNCH' : main.kind === 'lift' ? 'GUEST LIFT'
      : main.kind === 'sled' ? 'THAW SLED' : 'EMPTY-TRAY TOW'), 33, 172);
  }
  c.textAlign = 'center';
  c.font = 'bold 19px sans-serif';
  c.fillStyle = cream;
  c.fillText(board.footer, 256, 222, 459);
}

interface Panel {
  readonly board: CoastHeightsPassengerBoard;
  readonly root: THREE.Group;
  readonly canvas: CanvasRenderingContext2D;
  readonly texture: THREE.CanvasTexture;
  state: string;
  nextRead: number;
}

function makePanel(board: CoastHeightsPassengerBoard): Panel {
  const root = new THREE.Group();
  root.position.set(board.pos.x, board.pos.y, board.pos.z);
  root.rotation.y = board.yaw;
  root.name = 'Passenger board / ' + board.primary;
  const size = PASSENGER_BOARD_SIZE;
  root.add(new THREE.Mesh(merge([
    at(box(size.width, size.height, size.depth, timber), 0, size.centerY, 0),
    at(box(size.width, .075, .17, brass), 0, size.centerY + size.height / 2 - .042),
    at(box(size.width, .078, .17, iron), 0, size.centerY - size.height / 2 + .043),
    ...[-1, 1].flatMap(side => [
      at(box(.148, 1.20, .18, iron), side * size.legX, .55),
      at(box(.25, .08, .31, iron), side * size.legX, .04),
    ]),
  ]), boardMaterial));
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(size.width - .06, size.height - .08),
    new THREE.MeshBasicMaterial({ map: texture }));
  face.position.set(0, size.centerY, size.depth / 2 + .006);
  root.add(face);
  return { board, root, canvas: canvas.getContext('2d')!, texture, state: '', nextRead: 0 };
}

export class CoastHeightsPassengerBoardView {
  readonly group = new THREE.Group();
  private readonly panels: Panel[];

  constructor(level: Level) {
    this.group.name = 'Coastal and Heights passenger information';
    this.panels = coastHeightsPassengerBoards(level).map(makePanel);
    for (const panel of this.panels) this.group.add(panel.root);
    this.group.visible = false;
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    if (title) return;
    for (const panel of this.panels) {
      const { board } = panel;
      const dx = game.player.pos.x - board.pos.x, dz = game.player.pos.z - board.pos.z;
      panel.root.visible = dx * dx + dz * dz <= 90 * 90;
      if (!panel.root.visible) {
        panel.nextRead = 0;
        continue;
      }
      // As at the Works, refresh nearby print on a short interval, also after a clock rewind.
      const untilRead = panel.nextRead - game.time;
      if (untilRead > 0 && untilRead <= .22) continue;
      panel.nextRead = game.time + .22;
      const main = coastHeightsPassengerLine(game, board.primary);
      panel.root.visible = !!main;
      if (!main) continue;
      const other = board.secondary ? coastHeightsPassengerLine(game, board.secondary) : undefined;
      const state = [main.available, other?.available].join('/');
      if (state === panel.state) continue;
      paintPanel(panel.canvas, board, main, other);
      panel.texture.needsUpdate = true;
      panel.state = state;
    }
  }
}
