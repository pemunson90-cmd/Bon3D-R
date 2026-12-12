import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { GUEST_LAUNCH, hasGuestLaunch } from '../sim/coast-guest-launch';
import { at, box, cyl, merge, paint, plane, torus } from './geo';
import { textTexture } from './textures';

const wood = 0x89674c, hullBlue = 0x417078, edge = 0xe0c6a0;
const iron = 0x465258, brass = 0xba8653, sail = 0xddcba7;

function hullPlanking() {
  const ribs = [[-4.85, .04, -.18], [-4.05, 1.54, 0], [2.40, 1.54, -.01], [3.79, 1.48, -.04], [5.04, .04, -.22]];
  const points: number[] = [];
  const corners = ([x, w, roll]: number[]) => [
    [x, roll + .08, -w], [x, roll - .54, -w * .70],
    [x, roll - .54, w * .70], [x, roll + .08, w],
  ];
  for (let i = 1; i < ribs.length; i++) {
    const a = corners(ribs[i - 1]), b = corners(ribs[i]);
    for (let j = 0; j < 3; j++) points.push(...a[j], ...b[j], ...b[j + 1], ...a[j], ...b[j + 1], ...a[j + 1]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return paint(geometry, hullBlue, 0x2f4651);
}

export class CoastGuestLaunchView {
  readonly group = new THREE.Group();
  private readonly marks: { sailing: THREE.Mesh; held: THREE.Mesh }[] = [];

  constructor(level: Level) {
    if (!hasGuestLaunch(level)) return;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
    const { city, resort, deckHalf } = GUEST_LAUNCH;
    const label = (name: string, w: number, h: number, background: string) => new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: textTexture(name, { w: 256, h: 52, bg: background, fg: '#ead6b0', border: background }) }),
    );
    const cityWater = new THREE.Mesh(plane(16, 12, 0x516978),
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .83, side: THREE.DoubleSide }));
    cityWater.rotation.x = -Math.PI / 2;
    cityWater.position.set(124.1, -1.21, -61.32);
    this.group.add(cityWater);
    const footArrow = (x: number, y: number, z: number, yaw: number) => {
      const arrow = mesh([
        at(box(.075, .015, .70, edge), 0, .012, -.12),
        ...[-1, 1].map(side => at(box(.075, .015, .38, edge), side * .105, .012, .25, 0, -side * .65)),
      ]);
      arrow.position.set(x, y, z);
      arrow.rotation.y = yaw;
      this.group.add(arrow);
    };
    footArrow(134.52, .046, -58.40, 0);
    footArrow(131.52, .046, -56.01, -Math.PI / 2);
    footArrow(1114.84, .136, 258.75, Math.PI);
    footArrow(1117.85, .152, 244.77, Math.PI);

    for (const [i, site] of [city, resort].entries()) {
      const boat = new THREE.Group();
      boat.position.set(site.hull.x, site.hull.y, site.hull.z);
      boat.rotation.y = site.yaw;
      boat.add(mesh([
        hullPlanking(),
        at(box(deckHalf.length * 2, .20, deckHalf.beam * 2, wood), 0, -.10),
        ...[-1, 1].map(side => at(box(.16, .68, 2.94, edge), side * 4.06, .34)),
        at(box(8.11, .68, .16, edge), 0, .34, -1.45),
        ...[-1, 1].map(side => at(box(3.00, .68, .16, edge), side * 2.54, .34, 1.45)),
        ...[-2.75, 2.70].map(x => at(box(.39, .42, 1.86, wood), x, .21, -.23)),
        ...[-2.82, -.99, .99, 2.78].flatMap(x => [
          at(cyl(.067, .082, 1.79, 8, iron), x, .90, -.96),
          at(cyl(.067, .082, 1.79, 8, iron), x, .90, .96),
        ]),
        at(box(6.24, .15, 2.26, sail), -.04, 1.83),
        ...[-1, 1].map(side => at(box(6.17, .15, .121, brass), 0, 1.76, side * 1.18)),
        at(box(.74, .80, .70, iron), -3.62, .41, -.21),
        at(cyl(.12, .15, .27, 8, brass), -3.62, .93, -.21),
        ...[-3.35, 3.09].map(x => at(torus(.31, .09, iron), x, -.09, 1.54)),
      ]));
      this.group.add(boat);

      const facade = new THREE.Group();
      facade.position.set(site.board.x, site.board.y, site.board.z);
      facade.rotation.y = site.boardYaw;
      facade.add(mesh([
        at(box(1.89, .93, .13, iron), 0, .006),
        ...[-.72, .72].map(x => at(box(.11, 1.78, .15, iron), x, -1.23)),
        at(box(1.97, .105, .195, brass), 0, .487),
      ]));
      const destination = label(i === 0 ? 'DEAD SEA RESORT' : 'NECROPOLIS', 1.68, .30, '#31464d');
      destination.position.set(0, .214, .073);
      const sailing = label('GUEST LAUNCH OPEN', 1.58, .25, '#436b5d');
      const held = label(i === 0 ? 'SERVICE HELD' : 'RETURN TO CITY', 1.58, .25, '#67513e');
      sailing.position.set(0, -.207, .076);
      held.position.copy(sailing.position);
      facade.add(destination, sailing, held);
      this.group.add(facade);
      this.marks.push({ sailing, held });

      // Dress the real quay cleats and draw taut lines from inboard deck to dock.
      for (const [j, bollard] of site.cleats.entries()) {
        const bx = j ? 2.57 : -2.92;
        const by = site.hull.y + .28;
        const bz = 1.32;
        const from = new THREE.Vector3(site.hull.x + bx * Math.cos(site.yaw) + bz * Math.sin(site.yaw),
          by, site.hull.z - bx * Math.sin(site.yaw) + bz * Math.cos(site.yaw));
        const to = new THREE.Vector3(bollard.x, bollard.y + .45, bollard.z);
        const delta = to.clone().sub(from);
        const rope = new THREE.Mesh(cyl(.029, .029, delta.length(), 6, edge), material);
        rope.position.copy(from).addScaledVector(delta, .5);
        rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
        this.group.add(rope);
      }
    }
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    const running = game.flags.has('rail_unlocked');
    for (const mark of this.marks) {
      mark.sailing.visible = running;
      mark.held.visible = !running;
    }
  }
}
