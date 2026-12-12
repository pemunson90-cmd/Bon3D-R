import * as THREE from 'three/webgpu';
import { at, box, cyl, sph, torus, merge, plane } from './geo';
import { CK, CK_RESIDENTS, CK_SUPPLY_EDGE_MARKS, CK_WRECK_GRIP } from '../sim/coast-kitchen';
import type { Game } from '../sim/game';
import { buildCoastShelfKeepsakeView } from './coast-shelf-keepsake';
import { CoastLiftLandingsView } from './coast-lift-landings';
import { CoastHotelView } from './coast-hotel';
import { CoastGalleyView } from './coast-galley';
import { COAST_BALLAST_COURSE, type CoastBallastPose } from '../sim/coast-ballast-course';
import { COAST_SALVAGE } from '../sim/coast-salvage';
import { CoastReceivingAnnexView } from './coast-receiving-annex';
import { buildCoastCliffServicePathView } from './coast-cliff-service-path';
import { bathingStepsSeaOpenings, CoastBathingStepsView } from './coast-bathing-steps';
import { buildCoastSpillwayView, spillwaySeaOpenings } from './coast-service-spillway';
import { outboardSeaOpenings, OutboardWorksView } from './coast-outboard-works';
import { CoastSalvageView } from './coast-salvage';
import { BoneAppetitBurnerSignals } from './bone-appetit-burner-signals';
import { ChefBasteWorkView } from './chef-baste-work';

const BREAKFAST_PICKUP = new THREE.Vector3(1128, .7, 266);
// Set the dish at the back of the counter, clear of the pass and pantry approach.
const BREAKFAST_RECEIVING = new THREE.Vector3(1293, 10.06, 280.25);

const COURSE = COAST_BALLAST_COURSE;
const COURSE_OPENING = {
  west: COURSE.volume.minX - COURSE.wall.thickness,
  east: COURSE.volume.maxX + COURSE.wall.thickness,
  south: COURSE.volume.minZ - COURSE.wall.thickness,
  north: COURSE.entry.pos.z + COURSE.entry.radius,
};
const SALVAGE_OPENING = {
  west: COAST_SALVAGE.bounds.minX - COAST_SALVAGE.wall.thickness,
  east: COAST_SALVAGE.bounds.maxX + COAST_SALVAGE.wall.thickness,
  south: COAST_SALVAGE.bounds.minZ - COAST_SALVAGE.wall.thickness,
  north: COAST_SALVAGE.receiver.z + .95,
};
import type { SeaOpening } from './coast-outboard-works';
const SEA_OPENINGS = [SALVAGE_OPENING, COURSE_OPENING];
const WAVE_DEPTH = .23;
const outsideOpening = (z: number, opening: SeaOpening) =>
  z + WAVE_DEPTH / 2 < opening.south || z - WAVE_DEPTH / 2 > opening.north;

const textures = new Map<string, THREE.Texture>();
// Small painted surfaces are generated here, never fetched from an asset service.
export function coastTexture(key: string): THREE.Texture | undefined {
  if (!key.startsWith('ck_')) return undefined;
  if (textures.has(key)) return textures.get(key);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  let seed = 381;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  ctx.fillStyle = key === 'ck_tile' ? '#d2d5c0' : '#d6c59d'; ctx.fillRect(0, 0, 128, 128);
  if (key === 'ck_tile') {
    for (let x = 0; x < 128; x += 32) for (let y = 0; y < 128; y += 32) {
      ctx.fillStyle = (x + y) % 64 ? '#789d96' : '#dddcca'; ctx.fillRect(x + 2, y + 2, 28, 28);
      ctx.fillStyle = '#ffffff35'; ctx.fillRect(x + 3, y + 3, 26, 2);
      ctx.fillStyle = '#273d3525'; ctx.fillRect(x + 3, y + 27, 26, 2);
    }
  } else if (key === 'ck_cave') {
    ctx.fillStyle = '#53696a'; ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = y % 24 ? '#71838260' : '#314a5060';
      ctx.fillRect(0, y, 128, 3 + random() * 4);
      for (let i = 0; i < 12; i++) { ctx.fillStyle = '#c6c9aa35'; ctx.fillRect(random() * 128, y + random() * 7, 2, 1); }
    }
  } else {
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = random() > .5 ? '#6e664420' : '#fff6cd38';
      ctx.fillRect(random() * 128, random() * 128, 1 + random() * 3, 1);
    }
    for (let y = 8; y < 128; y += 21) {
      ctx.strokeStyle = '#f7e8ba45'; ctx.beginPath(); ctx.moveTo(0, y);
      ctx.bezierCurveTo(35, y - 5, 78, y + 5, 128, y - 1); ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  textures.set(key, texture); return texture;
}

import { BoneAppetitPlatePassView } from './bone-appetit-plate-pass';

export class CoastKitchenView {
  readonly group = new THREE.Group();
  private readonly mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly residents: THREE.Group[] = [];
  private readonly waves: { group: THREE.Group; masked: { mesh: THREE.Mesh; opening: SeaOpening }[]; restZ: number }[] = [];
  private readonly platePass = new BoneAppetitPlatePassView();
  private readonly annex = new CoastReceivingAnnexView();
  private readonly salvage = new CoastSalvageView();
  private readonly bath: CoastBathingStepsView;
  private readonly outboard: OutboardWorksView;
  private readonly ballast = new THREE.Group();
  private readonly burners: BoneAppetitBurnerSignals;
  private readonly chef: ChefBasteWorkView;
  private readonly tray = new THREE.Group();
  private readonly liftLandings: CoastLiftLandingsView;
  private readonly cloths: THREE.Mesh[] = [];
  private readonly breakfast = new THREE.Group();
  private readonly wreckDrawbar = new THREE.Group();
  private readonly wreckTowpath: THREE.Mesh;
  private readonly salvageNet = new THREE.Group();
  private readonly salvageCable: THREE.Mesh;
  private salvageArm: THREE.Group | null = null;
  private readonly hotel = new CoastHotelView();
  private readonly galley: CoastGalleyView;
  constructor(game: Game) {
    this.galley = new CoastGalleyView(game);
    this.outboard = new OutboardWorksView(game.level);
    this.liftLandings = new CoastLiftLandingsView(game.level);
    this.group.add(this.liftLandings.group, buildCoastShelfKeepsakeView(game.level));
    this.bath = new CoastBathingStepsView(game.level);
    this.group.add(this.bath.group);
    const seaOpenings = bathingStepsSeaOpenings(game.level, spillwaySeaOpenings(game.level, outboardSeaOpenings(game.level, SEA_OPENINGS)));
    this.group.add(buildCoastSpillwayView(game.level), buildCoastCliffServicePathView(game.level));
    this.group.add(this.hotel.group, this.galley.group, this.salvage.group, this.annex.group, this.outboard.group);
    this.group.add(this.platePass.group);
    const add = (parts: THREE.BufferGeometry[], x: number, y: number, z: number, yaw = 0, s = 1) => {
      const obj = new THREE.Mesh(merge(parts), this.mat);
      obj.position.set(x, y, z); obj.rotation.y = yaw; obj.scale.setScalar(s); this.group.add(obj); return obj;
    };
    const { volume, entry, walkOut } = COURSE;
    const { minX, maxX, minZ, maxZ, floorY, surfaceY } = volume;

    const waterPlane = (w: number, d: number, color: number, material: THREE.MeshBasicMaterial) => {
      const mesh = new THREE.Mesh(plane(w, d, color), material);
      mesh.rotation.x = -Math.PI / 2;
      return mesh;
    };
    // Leave a hole in the scenic bay so the lower waterline and dry mouth read from either side.
    const seaMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .82, side: THREE.DoubleSide });
    const seaPatch = (x0: number, z0: number, x1: number, z1: number) => {
      if (x0 >= x1 || z0 >= z1) return;
      const mesh = waterPlane(x1 - x0, z1 - z0, 0x4d9fa6, seaMat);
      mesh.position.set((x0 + x1) / 2, -1.5, (z0 + z1) / 2);
      this.group.add(mesh);
    };
    const bay = { west: 1092, east: 1224, south: 212.5, north: 247.5 };
    let west = bay.west;
    for (const opening of seaOpenings) {
      seaPatch(west, bay.south, opening.west, bay.north);
      seaPatch(opening.west, bay.south, opening.east, opening.south);
      seaPatch(opening.west, opening.north, opening.east, bay.north);
      west = opening.east;
    }
    seaPatch(west, bay.south, bay.east, bay.north);
    const waveMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const group = new THREE.Group();
      const center = 1155 + i;
      const half = (102 - i * 4) / 2;
      const makeStrip = (fromX: number, toX: number) => {
        const x0 = Math.max(center - half, fromX);
        const x1 = Math.min(center + half, toX);
        if (x1 <= x0) return undefined;
        const strip = waterPlane(x1 - x0, WAVE_DEPTH, 0xd3e7d7, waveMat);
        strip.position.x = (x0 + x1) / 2;
        group.add(strip);
        return strip;
      };
      const restZ = 218 + i * 3.1;
      const masked: { mesh: THREE.Mesh; opening: SeaOpening }[] = [];
      let west = center - half;
      for (const opening of seaOpenings) {
        makeStrip(west, opening.west);
        const mesh = makeStrip(opening.west, opening.east);
        if (mesh) {
          mesh.visible = outsideOpening(restZ, opening);
          masked.push({ mesh, opening });
        }
        west = opening.east;
      }
      makeStrip(west, center + half);
      group.position.set(0, -1.44, restZ);
      this.group.add(group);
      this.waves.push({ group, masked, restZ });
    }
    const waterMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .44, side: THREE.DoubleSide, depthWrite: false });
    const courseWater = waterPlane(maxX - minX, maxZ - minZ, 0x68bec5, waterMat);
    courseWater.position.set((minX + maxX) / 2, surfaceY, (minZ + maxZ) / 2);
    this.group.add(courseWater);

    const exitPitch = -Math.atan2(walkOut.endY - floorY, walkOut.endZ - walkOut.startZ);
    for (const x of [minX + .5, maxX - .5]) {
      for (const t of [.22, .48, .74, .94]) {
        const z = walkOut.startZ + (walkOut.endZ - walkOut.startZ) * t;
        const y = floorY + (walkOut.endY - floorY) * t;
        add([at(box(.55, .035, .22, 0xf1e1a8), 0, 0, 0, exitPitch)], x, y + .034, z);
      }
    }
    const stripeLength = maxZ - minZ - 1;
    for (const x of [minX + .008, maxX - .008]) {
      add([box(.022, .11, stripeLength, 0xe4d7a6)], x, surfaceY, (minZ + maxZ) / 2);
    }
    add([box(maxX - minX - 1, .11, .022, 0xe4d7a6)], (minX + maxX) / 2, surfaceY, minZ + .008);
    const weights = [
      at(box(.7, .14, .13, 0x594d43), 0, 0, .04),
      ...[-.28, .28].flatMap(x => [
        at(cyl(.135, .17, .24, 8, 0xb98848, 0x624d36), x, -.06, 0),
        at(torus(.066, .022, 0xeee0ae), x, .093, 0),
      ]),
    ];
    const ballastGeometry = merge(weights);
    const spareWeights = new THREE.Mesh(ballastGeometry, this.mat);
    spareWeights.position.set(entry.pos.x - 2.3, entry.pos.y + .18, entry.pos.z);
    this.group.add(spareWeights);
    this.ballast.add(new THREE.Mesh(ballastGeometry, this.mat));
    this.ballast.visible = false;
    this.group.add(this.ballast);
    // Faceted headlands and coral pieces make an enclosed bay rather than an isolated grass disk.
    for (const [x, z, s] of [[1103, 236, 5], [1180, 235, 7], [1212, 241, 11]]) {
      add([at(sph(1, 0x7f8d8a, 0x4d686b, 7, 5), 0, 0, 0, 0, .3, 0, 1, .75, 1), at(sph(.8, 0xb5c0a5, 0x708279, 6, 4), .4, .5, -.3)], x, -2, z, .2, s);
    }
    for (const [x, z, yaw] of [[1111, 276, .5], [1121, 288, 1], [1168, 271, -.8], [1177, 314, 1.4]]) {
      const palm: THREE.BufferGeometry[] = [at(cyl(.15, .3, 4.7, 6, 0xa99575), 0, 2.3, 0, 0, 0, .13)];
      for (let i = 0; i < 5; i++) palm.push(at(box(.85, .14, 3.2, 0x719b76), Math.sin(i * 1.25) * 1.1, 4.35, Math.cos(i * 1.25) * 1.1, .26, i * 1.25, .1));
      add(palm, x, 0, z, yaw);
    }
    // Broad striped umbrellas and loungers provide a resort silhouette at ordinary camera height.
    for (const [i, x] of [1124, 1140, 1155].entries()) {
      const umbrella = [at(cyl(.055, .07, 3.1, 6, 0xe1d1ac), 0, 1.5, 0), at(cyl(0, 2.4, .8, 8, i % 2 ? 0x91a8bf : 0xd9a194), 0, 3.1, 0)];
      for (let j = 0; j < 4; j++) umbrella.push(at(box(.1, .04, 4.6, 0xf4dfbd), 0, 2.74, 0, 0, j * Math.PI / 4));
      add(umbrella, x, 0, 254);
      add([at(box(1.1, .15, 2.4, 0xe1ccaa), 1.8, .5, .2), at(box(1.1, .15, 1, 0xe1ccaa), 1.8, .95, -.8, -.65), at(box(.15, .5, .15, 0x796b58), 1.4, .2, .8), at(box(.15, .5, .15, 0x796b58), 2.2, .2, .8)], x, 0, 254);
    }
    this.burners = new BoneAppetitBurnerSignals(game.level);
    this.group.add(this.burners.group);
    for (const [i, x] of [1259, 1263, 1273].entries()) {
      add([at(cyl(1.3, 1.5, .28, 12, 0xcdd4bd), 0, .15, 0), at(torus(1.15, .09, 0x638b86), 0, .32, 0, Math.PI / 2)], x, 10, 280.5, 0, .75);
      if (i !== 1) add([at(sph(.7, i ? 0x8ca364 : 0xc87b51), 0, .8, 0, 0, 0, 0, 1, .6, 1)], x, 10, 280.5);
    }
    // Hanging cutlery is beyond the travel/camera lanes, with visible attachment hooks.
    for (const [i, x] of [1274, 1284, 1294].entries()) {
      const spoon = [at(cyl(.13, .13, 5.5, 7, 0x9fb3b0), 0, 3, 0), at(sph(1.1, 0xc4d2c3), 0, 0, 0, 0, 0, 0, 1, 1.5, .3), at(torus(.3, .08, 0x657a76), 0, 6, 0)];
      add(spoon, x, 17, 317.5, 0, 1 + i * .04);
    }
    // Guest lift's cables visibly connect its lower and upper stations.
    for (const [x, y, z] of [[1140, 0, 270], [1228, 6, 310]]) {
      add([at(box(.2, 4.6, .2, 0xe1cfab), -1.9, 2.3, 0), at(box(.2, 4.6, .2, 0xe1cfab), 1.9, 2.3, 0), at(box(4, .3, .3, 0x647e79), 0, 4.4, 0)], x, y, z);
      const wheel = new THREE.Group(); wheel.add(new THREE.Mesh(merge([at(torus(.62, .12, 0xc59460), 0, 0, 0), box(1.15, .12, .12, 0xc59460)]), this.mat));
      wheel.position.set(x, y + 4.25, z); this.group.add(wheel);
    }
    const cableA = new THREE.Vector3(1140, 4.3, 270), cableB = new THREE.Vector3(1228, 10.3, 310);
    const cable = new THREE.Mesh(cyl(.035, .035, cableA.distanceTo(cableB), 5, 0x687777), this.mat);
    cable.position.copy(cableA).lerp(cableB, .5); cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cableB.clone().sub(cableA).normalize()); this.group.add(cable);
    // Pale edging follows the high side of the grade and leaves the low shoulder clear.
    for (const { x, y, z } of CK_SUPPLY_EDGE_MARKS) {
      add([cyl(.22, .3, .2, 6, 0xe2c9a1)], x, y, z);
    }
    for (const [x, y, z, yaw] of [[1220, 6.06, 308, 1.57], [1248, 6.06, 294, 1.57]]) {
      add([at(box(.25, .03, 1.7, 0xf5db9b), -.38, 0, 0, 0, -.6), at(box(.25, .03, 1.7, 0xf5db9b), .38, 0, 0, 0, .6)], x, y, z, yaw);
    }
    // The high hotel service tower has windows, laundry rails and visible structural feet.
    for (const y of [9, 13, 17]) {
      for (const z of [289, 294, 299]) add([box(.08, 2.1, 1.15, 0x456b78), at(box(.11, .1, 1.2, 0xe0c8a2), -.04, 0, 0), at(box(.12, 2.2, .1, 0xe0c8a2), -.06, 0, 0)], 1212.72, y, z);
    }
    for (const x of [1200, 1205, 1210]) add([at(box(.15, 8, .15, 0xc4ab83), 0, 0, 0, 0, 0, .3)], x, 17, 296);
    // Cold-store cases and frost stay outside the trolley lane and doorway landings.
    for (const x of [1335, 1344, 1354, 1374]) {
      const z = x === 1354 || x === 1374 ? 375 : 376;
      add([at(cyl(1.3, 1.2, 2.5, 10, 0xb6c4a4), 0, 1.25, 0), at(cyl(1.38, 1.38, .2, 10, 0x6d938b), 0, 2.55, 0), at(box(1.2, .65, .03, 0xe2d7ac), 0, 1.3, 1.21)], x, 3.4, z);
    }
    for (const z of [374, 381, 388, 395]) add([box(.03, 4, .45, 0xb9d0ca)], 1330.4, 4.5, z);
    // Wind cloth flanks the Wing landing. It is beyond the walkable hotel gutter.
    for (const x of [1219, 1225]) {
      add([at(cyl(.05, .06, 5, 5, 0xc2b293), 0, 2.5, 0)], x, 20, 286);
      const cloth = new THREE.Mesh(box(.7, 2.4, .06, 0xe2d6af), this.mat); cloth.position.set(x, 23.5, 286); this.group.add(cloth); this.cloths.push(cloth);
    }
    // The ferry has a low ribbed hull, a torn deck and a net with visible suspension.
    for (let z = 290; z <= 312; z += 4) {
      add([at(box(.2, 2.5, .22, 0x76604c), -4.25, 1.25, 0, 0, 0, -.12), at(box(.2, 2.5, .22, 0x76604c), 4.25, 1.25, 0, 0, 0, .12), at(box(8.5, .18, .25, 0xb2a187), 0, 2.8, 0)], 1331.5, 0, z);
    }
    for (let z = 235; z <= 276; z += 5) {
      const y = z < 247 ? 8 : 4.5;
      for (const side of [-1, 1]) add([at(box(.22, 3.2, .24, 0x65564a), side * 9, 1.35, 0, 0, 0, -side * .18), at(box(.24, .3, 5, 0x94785a), side * 8.7, 2.7, 0)], 1374, y, z);
    }
    // Suspended luggage is lifted clear after the actual Heart flag changes.
    for (const [x, y, z, color] of [[-1, 0, -.6, 0xa77451], [1, .25, .3, 0x748f8c], [0, 1.4, 0, 0xc0b18a]]) {
      const bag = merge([box(1.6, 1.15, 1, color), at(box(1.65, .12, 1.05, 0x4a514b), 0, .15, 0), at(torus(.28, .06, 0x394e4d), 0, .7, 0)]);
      const mesh = new THREE.Mesh(bag, this.mat); mesh.position.set(x, y, z); this.salvageNet.add(mesh);
    }
    for (const side of [-1, 1]) this.salvageNet.add(new THREE.Mesh(at(cyl(.035, .035, 2.7, 5, 0xd0bd94), side * 1.25, 1.2, 0, 0, 0, side * .35), this.mat));
    this.salvageNet.position.set(1379, 10.2, 237.5); this.group.add(this.salvageNet);
    this.salvageCable = new THREE.Mesh(cyl(.03, .03, 1, 5, 0xd0bd94), this.mat); this.group.add(this.salvageCable);
    add([at(box(.25, 6.5, .25, 0x8d7459), 0, 3.25, 0), at(box(11, .25, .3, 0x8d7459), -4, 6.5, 0), at(torus(.55, .09, 0xb9a174), -7.5, 6.1, 0)], 1386, 8, 237.5);
    for (const x of [1337.5, 1340.5]) add([box(.14, .15, 6, 0x8c9a91)], x, .12, 321);
    for (let z = 320; z <= 323; z++) add([box(.12, .03, .55, 0xe3cca2), at(box(.12, .03, .35, 0xe3cca2), -.1, 0, .16, 0, -.7), at(box(.12, .03, .35, 0xe3cca2), .1, 0, .16, 0, .7)], 1339, .04, z);
    this.wreckDrawbar.add(new THREE.Mesh(merge([
      at(box(1.65, .32, .38, 0x75918a), 0, .75, 0),
      ...[-.48, .48].map(x => at(cyl(.065, .065, .7, 6, 0xdcc69c), x, 1.12, 0, 0, 0, Math.PI / 2)),
      ...[-.65, .65].map(x => at(box(.2, .95, .32, 0x617776), x, .47, 0)),
    ]), this.mat));
    this.group.add(this.wreckDrawbar);
    const crossing = game.level.rootWalks.find(w => w.flag === CK.tow)!.col;
    this.wreckTowpath = new THREE.Mesh(box(crossing.h.x * 2, crossing.h.y * 2, crossing.h.z * 2, 0xa78d66), this.mat);
    this.wreckTowpath.position.set(crossing.c.x, crossing.c.y, crossing.c.z);
    this.wreckTowpath.rotation.set(crossing.pitch, crossing.yaw, 0, 'YXZ'); this.group.add(this.wreckTowpath);
    // The missing deck's rollers make its future crossing legible on first arrival.
    for (const x of [1342, 1344]) add([at(cyl(.42, .42, 3.8, 10, 0xa58d68), 0, .6, 0, 0, 0, Math.PI / 2), at(cyl(.5, .5, .15, 10, 0x556c6a), -1.8, .6, 0, 0, 0, Math.PI / 2)], x, 0, 317);
    for (const [x, z, h] of [[1326, 254, 7], [1331, 224, 9], [1354, 218, 8], [1389, 251, 6], [1388, 314, 8], [1362, 336, 7]]) {
      add([at(cyl(.3, 2, h, 6, 0x80918b), 0, h / 2, 0)], x, 9, z);
    }
    // Broken facets sit against the solid perimeter, with the vent left visibly open.
    for (let z = 222; z < 339; z += 9) for (const side of [-1, 1]) {
      const x = side < 0 ? 1324.1 : 1391.7;
      const color = z % 3 ? 0x617a77 : 0x7b8b82;
      add([at(box(1.1, 13 + Math.sin(z) * 2, 8.8, color), 0, 4.5, 0, .07 * Math.sin(z), .08 * Math.cos(z), side * .06)], x, 0, z);
    }
    for (const [x, z, w, d] of [[1350, 295, 10, 12], [1382, 287, 12, 9], [1354, 242, 14, 20]]) {
      const wash = new THREE.Mesh(plane(w, d, 0x578c8b), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .6, side: THREE.DoubleSide }));
      wash.rotation.x = -Math.PI / 2; wash.position.set(x, -2.91, z); this.group.add(wash);
    }
    this.chef = new ChefBasteWorkView(game, BREAKFAST_RECEIVING);
    this.group.add(this.chef.group);
    for (const resident of CK_RESIDENTS) {
      if (resident.kind === 'cook') continue;
      const model = new THREE.Group();
      const parts: THREE.BufferGeometry[] = [];
      if (resident.kind === 'crab') {
        parts.push(at(sph(.85, 0xcb7c68), 0, .65, 0, 0, 0, 0, 1, .55, 1));
        for (let i = 0; i < 3; i++) for (const side of [-1, 1]) parts.push(at(box(.9, .16, .16, 0xb6685e), side * .75, .35, -.5 + i * .45, 0, side * .6, side * .18));
        parts.push(at(box(1.2, 1.4, 1.2, 0xd1c3a0), 0, 1.65, -.2), at(cyl(0, 1, .6, 4, 0x687b78), 0, 2.6, -.2, 0, Math.PI / 4), at(box(.35, .5, .03, 0x455b65), -.3, 1.8, .41), at(box(.35, .5, .03, 0x455b65), .3, 1.8, .41));
        for (const side of [-1, 1]) parts.push(at(cyl(.08, .08, .5, 5, 0xc7856b), side * .4, 1.1, .6), at(sph(.18, 0xf0e2bd), side * .4, 1.4, .6), at(sph(.075, 0x253c46), side * .4, 1.4, .76));
      } else if (resident.kind === 'eel') {
        parts.push(at(sph(.7, 0x7a9b83), 0, 1.05, 0, 0, 0, 0, .7, 1.5, .7), at(sph(.53, 0x92ad8d), 0, 2.05, .15, 0, 0, 0, .8, .7, 1.5), at(torus(.59, .17, 0xc38d57), 0, 1.1, 0, Math.PI / 2));
        for (const side of [-1, 1]) parts.push(at(sph(.15, 0xdfd4ac), side * .3, 2.2, .48), at(sph(.07, 0x2e4241), side * .3, 2.2, .6));
        parts.push(at(box(.5, .1, .7, 0x576e67), 0, 1.95, .76), at(box(.6, .08, .7, 0xaebc93), 0, .18, -.55, .25));
        this.salvageArm = new THREE.Group();
        this.salvageArm.add(new THREE.Mesh(merge([at(box(.18, .9, .18, 0x7a9b83), 0, -.4, 0), at(box(.65, .8, .09, 0xd3c69f), 0, -.65, .1)]), this.mat));
        this.salvageArm.position.set(.55, 1.6, .2); model.add(this.salvageArm);
      } else if (resident.kind === 'pickle') {
        parts.push(at(cyl(.47, .5, 1.7, 9, 0x7d9b52), 0, 1.2, 0), at(sph(.48, 0x93af62), 0, 2.05, 0));
        for (const side of [-1, 1]) parts.push(at(sph(.09, 0x283e36), side * .17, 1.98, .43), at(box(.28, .25, .5, 0x5e5b43), side * .25, .15, .14), at(cyl(.12, .12, .8, 6, 0xa9b885), side * .58, 1.15, 0, 0, 0, side * .4));
        for (let i = 0; i < 5; i++) parts.push(at(sph(.06, 0x567541), -.24 + i * .12, .9 + (i % 3) * .28, .45));
        parts.push(at(box(.75, .45, .1, 0xe8d8ae), 0, 1.25, .5));
      } else {
        parts.push(at(cyl(.34, .5, 1.4, 8, 0x6d8d9d), 0, 1, 0));
        parts.push(at(sph(.45, 0xded4b7), 0, 2, 0), at(box(.8, 1.1, .12, 0xe5ddbe), 0, 1.1, .45));
        parts.push(at(cyl(.5, .45, .18, 8, 0x425d6a), 0, 2.5, 0));
        for (const side of [-1, 1]) {
          parts.push(at(sph(.085, 0x253b44), side * .17, 2.1, .42));
          parts.push(at(cyl(.13, .13, .7, 6, 0xcec1a6), side * .58, 1.3, .1, 0, 0, side * .7));
          parts.push(at(box(.3, .3, .5, 0x415965), side * .3, .15, .12));
        }
      }
      model.add(new THREE.Mesh(merge(parts), this.mat)); model.position.set(resident.x, resident.y, resident.z); model.rotation.y = resident.yaw; this.group.add(model); this.residents.push(model);
    }
    const dish = merge([at(cyl(.62, .7, .1, 14, 0xe3d5ae), 0, 0, 0), at(sph(.55, 0x91a9a4), 0, .14, 0, 0, 0, 0, 1, .62, 1), at(sph(.08, 0xe6cf9c), 0, .49, 0)]);
    this.tray.add(new THREE.Mesh(dish, this.mat)); this.group.add(this.tray);
    this.breakfast.add(new THREE.Mesh(dish.clone(), this.mat)); this.breakfast.position.copy(BREAKFAST_PICKUP); this.group.add(this.breakfast);
  }
  update(game: Game, time: number, ballast: CoastBallastPose | null = null) {
    const nearby = game.zone === CK.zone || game.player.pos.x > 1050;
    this.group.visible = nearby;
    if (!nearby) return;
    this.hotel.update(game, time);
    this.galley.update(game, time);
    this.salvage.update(game, time);
    this.outboard.update(game);
    this.bath.update(game, false);
    this.annex.update(game, time);
    this.platePass.update(game, time, false);
    const draw = game.grips.amount(CK_WRECK_GRIP);
    this.wreckDrawbar.position.set(CK_WRECK_GRIP.start.x, CK_WRECK_GRIP.start.y, CK_WRECK_GRIP.start.z + draw);
    this.wreckTowpath.visible = game.flags.has(CK.tow);
    this.salvageNet.position.y = game.flags.has(CK.wreck) ? 11.8 : 10.2;
    const cableBottom = this.salvageNet.position.y + 2.55;
    this.salvageCable.scale.y = 14.5 - cableBottom;
    this.salvageCable.position.set(1379, (14.5 + cableBottom) / 2, 237.5);
    if (this.salvageArm) this.salvageArm.rotation.z = game.flags.has(CK.wreck) ? -.8 + Math.sin(time * 2) * .06 : -.12;
    this.waves.forEach(({ group, masked, restZ }, i) => {
      const z = restZ + Math.sin(time * .6 + i * .7) * .65;
      group.position.z = z;
      for (const { mesh, opening } of masked) mesh.visible = outsideOpening(z, opening);
    });
    this.ballast.visible = ballast !== null;
    if (ballast) {
      const back = ballast.form === 'upright' ? .32 : .43;
      this.ballast.position.set(
        ballast.position.x - Math.sin(ballast.yaw) * back,
        ballast.position.y + (ballast.form === 'upright' ? .31 : .12),
        ballast.position.z - Math.cos(ballast.yaw) * back,
      );
      this.ballast.rotation.y = ballast.yaw;
    }
    this.residents.forEach((model, i) => { model.rotation.z = Math.sin(time * 1.1 + i) * .025; });
    this.burners.update(game);
    this.chef.update(game, time);
    const breakfastDelivered = game.flags.has(CK.meal);
    this.liftLandings.update(game);
    this.cloths.forEach((cloth, i) => { cloth.rotation.x = .2 + Math.sin(time * 3 + i) * .15; });
    const carryingBreakfast = game.activity?.id === 'ck_breakfast';
    this.tray.visible = carryingBreakfast;
    this.tray.position.set(game.player.pos.x, game.player.pos.y + (game.player.form === 'upright' ? 1.25 : .65), game.player.pos.z);
    this.tray.rotation.y = game.player.yaw;
    this.breakfast.visible = !carryingBreakfast;
    this.breakfast.position.copy(breakfastDelivered ? BREAKFAST_RECEIVING : BREAKFAST_PICKUP);
  }
}
