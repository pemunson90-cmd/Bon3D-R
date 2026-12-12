import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { POSTAL_BOARD } from '../sim/civic';
import { deadEndLotPoint } from '../sim/dead-end-region-buildings';
import { DEAD_END_LOTS } from '../sim/dead-end-region-buildings-sites';
import { STATIONS, TERRACE_STATION } from '../sim/rail';
import type { V3 } from '../sim/math';
import { STATION_POSTS } from './architecture';
import { at, box, cyl, merge } from './geo';
import { textTexture } from './textures';

const iron = 0x40484a, wood = 0x705640, copper = 0xa66b45;
const brass = 0xb8965c, paper = 0xd7c6a0, teal = 0x6b9089;
const roof = { x: 57, y: .5, z: 0 };
const platform = STATIONS.stationA.platform;

function stud(radius: number, length: number, color: number, x: number, y: number, z: number) {
  return at(cyl(radius, radius, length, 8, color), x, y, z, Math.PI / 2);
}

/** Covers the installed Dead End station and its separate Booking Hall frontage. */
export class DeadEndStationPlatformArt {
  readonly group = new THREE.Group();
  private readonly lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
  private readonly passengerFlaps: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly postalFlaps: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly shut = new THREE.MeshBasicMaterial({ color: 0x694942 });
  private readonly open = new THREE.MeshBasicMaterial({ color: 0xd6c79c });

  constructor() {
    this.platformFixtures();
    this.serviceFace(2.80, [STATIONS.stationB.name, STATIONS[TERRACE_STATION].name], teal, platform, this.passengerFlaps);
    this.serviceFace(-3.28, [STATIONS.central.name], copper, POSTAL_BOARD, this.postalFlaps);
    this.bookingFrontage();
  }

  private add(parts: THREE.BufferGeometry[], origin: V3, yaw = 0) {
    const mesh = new THREE.Mesh(merge(parts), this.lambert);
    mesh.position.set(origin.x, origin.y, origin.z);
    mesh.rotation.y = yaw;
    this.group.add(mesh);
  }

  private platformFixtures() {
    const parts: THREE.BufferGeometry[] = [];
    // Finish the actual 54..60 deck edge and mark the two established boarding positions.
    const edgeX = 60 - roof.x;
    parts.push(
      at(box(.09, .25, 9.76, iron), edgeX - .052, -.18, 0),
      at(box(.13, .015, 9.78, paper), edgeX - .155, .009, 0),
      at(box(.21, .015, 2.70, teal), platform.x - roof.x, .010, platform.z),
      at(box(1.34, .016, .19, copper), POSTAL_BOARD.x - roof.x, .011, POSTAL_BOARD.z),
    );
    for (let z = -4.5; z < 5; z += 1.5) {
      parts.push(at(cyl(.065, .065, .019, 6, brass), edgeX - .38, .010, z));
    }
    for (const [x, z] of STATION_POSTS) {
      parts.push(
        at(cyl(.145, .19, .28, 8, iron), x, .14, z),
        at(cyl(.123, .123, .075, 8, brass), x, 1.30, z),
        at(cyl(.127, .127, .085, 8, copper), x, 2.79, z),
      );
    }
    for (const z of [-1.925, 1.925]) {
      parts.push(at(box(5.83, .095, .07, iron), 0, 3.17, z));
      for (const x of [-2.39, -1.2, 0, 1.2, 2.39]) {
        parts.push(stud(.047, .055, brass, x, 3.17, z));
      }
    }
    this.add(parts, roof);
  }

  private serviceFace(z: number, destinations: string[], channel: number, boarding: V3,
    flaps: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[]) {
    // Both faces sit on the solid leaves beside the gate, clear of the opening.
    const x = 54.15;
    const y = 1.96;
    this.add([
      box(2.37, 1.08, .374, iron),
      at(box(2.28, .085, .389, channel), 0, .456),
      at(box(2.31, .11, .389, wood), 0, -.50),
      ...[-1, 1].flatMap(face => [-1.05, 1.05].map(u => stud(.043, .025, brass, u, .453, face * .198))),
    ], { x, y, z }, Math.PI / 2);
    for (const side of [-1, 1]) {
      const count = destinations.length;
      for (const [row, name] of destinations.entries()) {
        const map = textTexture(name.toUpperCase(), {
          w: 256, h: 40, bg: '#394140', fg: '#e8dbb8', border: '#394140',
        });
        const label = new THREE.Mesh(new THREE.PlaneGeometry(1.86, .29), new THREE.MeshBasicMaterial({ map }));
        label.position.set(x + side * .194, y + (count === 1 ? .18 : .24 - row * .30), z);
        label.rotation.y = side * Math.PI / 2;
        this.group.add(label);
      }
      const flap = new THREE.Mesh(new THREE.PlaneGeometry(1.74, .09), this.shut);
      flap.position.set(x + side * .196, y - .323, z);
      flap.rotation.y = side * Math.PI / 2;
      this.group.add(flap);
      flaps.push(flap);
    }
    // Repeat the route color as a flush tile beside its actual boarding prompt.
    this.add([
      at(box(.34, .018, .34, channel), 0, .016, 0),
      ...[-.23, .23].map(d => at(box(.04, .018, .34, paper), d, .016, 0)),
    ], { x: boarding.x, y: roof.y, z: boarding.z });
  }

  private bookingFrontage() {
    const lot = DEAD_END_LOTS.rail;
    // Bookend each existing fascia with fixtures specific to its service.
    // The walls carry these pieces. Window, door and cart-court openings stay empty.
    for (const [x, color] of [[6.37, teal], [21.46, teal], [-22.88, copper], [-6.28, copper]] as const) {
      this.add([
        box(.32, 2.30, .088, wood),
        at(box(.38, .105, .10, brass), 0, .91, .016),
        at(box(.30, .105, .10, iron), 0, -.92, .016),
        at(box(.16, .48, .10, color), 0, 0, .054),
      ], deadEndLotPoint(lot, [x, 1.32, -1.94]), lot.yaw);
    }
    const ticketShelf = [
      box(2.90, .075, .23, wood),
      ...[-.96, 0, .96].map(x => at(box(.10, .24, .10, iron), x, -.13, -.054)),
      ...[-.64, .27, .64].map(x => at(box(.25, .018, .14, paper), x, .052, .013)),
    ];
    this.add(ticketShelf, deadEndLotPoint(lot, [8.65, 1.29, -1.90]), lot.yaw);
    // The shallow baggage face is a wall-mounted transfer lip and empty claim hooks.
    this.add([
      box(2.63, .09, .29, wood),
      at(box(2.45, .12, .06, copper), 0, .066, .118),
      ...[-.78, 0, .78].flatMap(x => [
        at(box(.065, .31, .065, iron), x, .33, -.06),
        at(box(.08, .056, .14, iron), x, .19, .035),
      ]),
    ], deadEndLotPoint(lot, [-20.2, 1.17, -1.88]), lot.yaw);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    const passenger = game.flags.has('rail_unlocked');
    const postal = passenger && game.bones.has('legs');
    for (const flap of this.passengerFlaps) flap.material = passenger ? this.open : this.shut;
    for (const flap of this.postalFlaps) flap.material = postal ? this.open : this.shut;
  }
}
