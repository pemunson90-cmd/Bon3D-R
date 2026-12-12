import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import {
  WORLDS_EDGE_GATEHOUSE as layout,
  worldsEdgeGatehouseColliders,
  worldsEdgeGatehouseView,
} from '../sim/worlds-edge-gatehouse';
import { at, box, cyl, merge, torus } from './geo';

const ash = 0x596067;
const slate = 0x383643;
const iron = 0x40494e;
const brass = 0xc29855;
const brassLight = 0xe3bc77;
const timber = 0x6e5749;

const { floorY, grade, room, window, wheel, sight, operator } = layout;
const centerZ = (window.south + window.north) / 2;
const sashWidth = (window.north - window.south) / 2;
const sashHeight = window.lintel - window.sill - .08;
const sashY = (window.lintel + window.sill) / 2;
const railX = window.x + .19;

export class WorldsEdgeGatehouseView {
  readonly group = new THREE.Group();
  private readonly sashes = [new THREE.Group(), new THREE.Group()];
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly wheel = new THREE.Group();
  private readonly platePointer = new THREE.Group();
  private readonly gatePointer = new THREE.Group();

  constructor(level: Level) {
    this.group.visible = false;
    const colliders = worldsEdgeGatehouseColliders(level);
    if (!colliders.length) return;

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    this.group.add(mesh(colliders.map(col =>
      at(box(col.h.x * 2, col.h.y * 2, col.h.z * 2, col.mat === 'deck' ? timber : col.mat === 'iron' ? iron : slate),
        col.c.x, col.c.y, col.c.z, col.pitch, col.yaw))));

    const trims = [
      at(box(.39, .13, window.north - window.south + .33, ash), window.x, window.sill - .055, centerZ),
      at(box(.36, .13, window.north - window.south + .29, ash), window.x, window.lintel + .016, centerZ),
      ...[window.south, window.north].map(z => at(box(.33, 1.85, .12, ash), window.x, sashY, z)),
      ...[window.sill + .05, window.lintel - .05].map(y =>
        at(box(.14, .05, room.north - room.south - .16, iron), railX, y, (room.south + room.north) / 2)),
      at(box(grade.width, .10, .21, brass), grade.x, 12.28, room.north + .025),
      at(box(.56, .027, .44, iron), operator.x, floorY + .013, operator.z),
      ...[-1, 1].map(side => at(box(.043, .010, .38, brassLight), operator.x + side * .235, floorY + .03, operator.z)),
      ...[-1, 1].map(side => at(box(.043, .019, .32, brass), sight.x, floorY + .013, sight.z + side * .15, 0, side * Math.PI / 4)),
      at(box(.68, .075, .79, ash), -80.535, 10.68, -11.248),
    ];

    const pitch = Math.atan2(floorY - grade.y, grade.toe - grade.head);
    for (const t of [.15, .32, .49, .66, .83]) {
      const y = grade.y + t * (floorY - grade.y);
      const z = grade.toe + t * (grade.head - grade.toe);
      trims.push(at(box(grade.width - .12, .024, .075, ash), grade.x, y + .012, z, pitch));
    }
    for (const z of [room.north - .38, room.south + .24]) {
      trims.push(at(box(room.east - room.west + .11, .16, .17, iron), (room.east + room.west) / 2, room.roof - .30, z));
    }
    for (const x of [grade.x - grade.width / 2 - .07, grade.x + grade.width / 2 + .07]) {
      trims.push(at(box(.16, 1.03, .19, ash), x, floorY + .50, grade.head));
    }
    // A plate icon and a toothed gate icon distinguish the two sight indicators.
    trims.push(
      at(box(.08, .044, .25, brass), -80.88, 10.61, -11.47),
      at(box(.08, .29, .23, ash), -80.85, 10.87, -11.47),
      at(box(.08, .35, .27, ash), -80.85, 10.89, -10.91),
      at(box(.10, .055, .24, brass), -80.90, 10.66, -10.91),
      ...[-1, 0, 1].map(i => at(box(.11, .075, .031, brass), -80.91, 10.61, -10.91 + i * .075)),
    );
    this.group.add(mesh(trims));

    for (const [i, sash] of this.sashes.entries()) {
      const side = i === 0 ? -1 : 1;
      sash.add(mesh([
        at(box(.084, sashHeight, sashWidth - .025, iron), railX, sashY),
        at(box(.095, .078, sashWidth - .07, ash), railX, sashY + .62),
        at(box(.095, .078, sashWidth - .07, ash), railX, sashY - .62),
        at(box(.105, sashHeight - .08, .082, brass), railX, sashY, -side * (sashWidth / 2 - .085)),
        ...[-1, 1].flatMap(y => [-1, 1].map(z => at(rivet(), railX - .052, sashY + y * .59, z * .53))),
      ]));
      this.group.add(sash);
    }

    this.wheel.position.set(wheel.x - .18, wheel.y + .11, wheel.z);
    this.wheel.add(mesh([
      at(torus(.245, .034, brassLight), 0, 0, 0, 0, Math.PI / 2),
      at(box(.061, .44, .043, brass)),
      at(box(.061, .043, .44, brass)),
      at(cyl(.074, .074, .15, 10, iron), .05, 0, 0, 0, 0, Math.PI / 2),
      at(cyl(.055, .055, .15, 10, timber), -.071, .173, .172, 0, 0, Math.PI / 2),
    ]));
    this.platePointer.add(mesh([at(box(.070, .075, .16, brassLight), -80.943, 0, -11.47)]));
    this.gatePointer.add(mesh([
      at(box(.071, .075, .145, brassLight), -80.943, 0, -10.91),
      ...[-1, 1].map(i => at(box(.079, .047, .032, brassLight), -80.947, -.048, -10.91 + i * .046)),
    ]));
    this.group.add(this.wheel, this.platePointer, this.gatePointer);
  }

  update(game: Game, title: boolean) {
    const state = worldsEdgeGatehouseView(game);
    this.group.visible = state.enabled && !title;
    if (!this.group.visible) return;
    const reduceMotion = this.reducedMotion?.matches ?? false;
    const aperture = reduceMotion ? state.target : state.aperture;
    this.sashes[0].position.z = centerZ - sashWidth / 2 - window.travel * aperture;
    this.sashes[1].position.z = centerZ + sashWidth / 2 + window.travel * aperture;
    this.wheel.rotation.x = aperture * Math.PI * 1.7;
    this.platePointer.position.y = state.seated ? 10.713 : 10.972;
    this.gatePointer.position.y = 10.738 + .303 * (reduceMotion ? Number(state.gate >= .60) : state.gate);
  }
}

const rivet = () => cyl(.024, .024, .018, 6, brassLight).rotateZ(Math.PI / 2);
