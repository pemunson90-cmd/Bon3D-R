import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { CRYPT_GALLERY, CRYPT_GALLERY_FIXTURES, cryptBookGalleryPose } from '../sim/crypt-book-gallery';
import { at, box, cyl, merge, sph } from './geo';

const brass = 0xa58b5b;
const cloth = 0x7b8870;
const paper = 0xc9b595;
const ink = 0x6e5948;
const hide = 0x7e4d46;
const localWood = 0x6b5142;
const olive = 0x77664b;

function standingBook(x: number, y: number, z: number, width: number, height: number, hue: number) {
  return [
    at(box(width, height, .325, hue), x, y + height / 2, z),
    at(box(width * .76, .034, .30, paper), x, y + height + .002, z),
    at(box(width * .75, .055, .022, brass), x, y + height * .78, z + .174),
    at(box(width * .62, .104, .021, 0xae9d78), x, y + height * .48, z + .174),
  ];
}

function openLeaves(mirror: boolean, ruling: number) {
  const x = mirror ? -.32 : .32;
  return [
    at(box(.64, .055, .77, hide), x, .001, 0),
    at(box(.60, .053, .715, paper), x, .05, 0),
    at(box(.525, .013, .644, 0xdcccaa), x, .082, 0),
    at(box(.018, .008, .533, 0xa47a5c), x + .115, .09, .013),
    ...[-.20, -.085, .03, .145, .26].map((z, i) =>
      at(box(.34 + (i % 2) * .032, .008, .014, ruling), x - .023, .091, z)),
  ];
}

export class CryptBookGalleryView {
  readonly group = new THREE.Group();
  private readonly clerk = new THREE.Group();
  private readonly clerkHead = new THREE.Group();
  private readonly sleeve = new THREE.Group();
  private readonly book = new THREE.Group();
  private readonly leaf = new THREE.Group();
  private readonly ribbon = new THREE.Group();

  constructor() {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = (pieces: THREE.BufferGeometry[]) => new THREE.Mesh(merge(pieces), mat);
    const fixed: THREE.BufferGeometry[] = [];
    for (const { name, center: c, size: s, color } of CRYPT_GALLERY_FIXTURES) {
      if (name === 'retired_shelf' || name === 'pressing_shelf') {
        const floor = c.y - s.y / 2;
        fixed.push(at(box(s.x, s.y, .12, color), c.x, c.y, c.z - s.z / 2 + .06));
        for (const side of [-1, 1]) {
          fixed.push(at(box(.12, s.y, s.z, color), c.x + side * (s.x / 2 - .06), c.y, c.z));
        }
        for (const y of [floor + .07, floor + s.y * .48, floor + s.y - .075]) {
          fixed.push(at(box(s.x - .16, .14, s.z, localWood), c.x, y, c.z));
        }
        for (let i = 0; i < 8; i++) {
          const h = [.65, .73, .58, .72][i % 4] * (s.y / 2);
          const hue = [hide, 0x627264, 0x7d674d, 0x657179][i % 4];
          fixed.push(...standingBook(c.x - 1.43 + .365 * i, floor + .145, c.z + .04, .290, h, hue));
        }
        for (const x of [c.x - .82, c.x + .87]) {
          for (let j = 0; j < 3; j++) {
            const y = floor + s.y * .48 + .137 + j * .117;
            fixed.push(at(box(1.23, .117, .55, j % 2 ? olive : hide), x, y, c.z + .03));
            fixed.push(at(box(1.10, .051, .025, paper), x, y + .017, c.z + .318));
          }
        }
      } else fixed.push(at(box(s.x, s.y, s.z, color), c.x, c.y, c.z));
    }

    const desk = CRYPT_GALLERY.desk;
    fixed.push(
      at(box(3.72, .069, 1.39, localWood), desk.x, desk.y + .026, desk.z),
      // Brass bookends stand on the north shelf; the cloth cradle keeps the broad volume flat.
      at(box(1.42, .056, .9, cloth), desk.x + .50, desk.y + .08, desk.z),
      at(box(.64, .108, .78, cloth), desk.x + .13, desk.y + .08, desk.z, 0, 0, -.24),
      at(box(.64, .108, .78, cloth), desk.x + .79, desk.y + .08, desk.z, 0, 0, .24),
      at(box(.06, .068, .96, brass), desk.x - .25, desk.y + .062, desk.z),
      at(box(.06, .068, .96, brass), desk.x + 1.23, desk.y + .062, desk.z),
      at(box(.14, .105, .68, brass), 514.68, .74, 345.92),
      at(box(.14, .105, .68, brass), 518.01, .73, 345.92),
      at(box(.10, .36, .12, brass), 518.01, .62, 345.98),
      at(box(.10, .36, .12, brass), 527.86, .62, 345.98),
    );
    for (const x of [518.43, 519.13, 520.01, 520.84]) {
      fixed.push(at(box(.67, .21, .034, 0x92745a), x, .62, 347.981),
        at(box(.21, .048, .047, brass), x, .64, 348.005));
    }
    const stand = CRYPT_GALLERY.upperStand;
    fixed.push(at(box(1.61, .08, .81, localWood), stand.x, stand.y + .04, stand.z));
    for (const part of [...openLeaves(true, ink), ...openLeaves(false, ink)]) {
      fixed.push(at(part, stand.x, stand.y + .095, stand.z));
    }
    for (const x of [520.99, 524.4, 527.74]) {
      fixed.push(at(box(.14, .15, .12, brass), x, 3.297, 352.02));
    }
    // Threshold scuffs make the two openings distinct without projecting into the trolley run.
    for (const [x, z, width] of [[512.67, 349.26, 2.32], [513.01, 354.43, 2.16]] as const) {
      const y = z > 352 ? (x - 512.08) * (2.5 / 8.75) + .025 : .023;
      fixed.push(at(box(.20, .028, width, brass), x, y, z, 0, 0, z > 352 ? .278 : 0));
    }
    this.group.add(mesh(fixed));

    this.book.add(mesh([...openLeaves(true, ink), at(box(.056, .13, .755, 0x633e36), 0, .026, 0)]));
    this.leaf.position.y = .116;
    this.leaf.add(mesh(openLeaves(false, ink)));
    this.ribbon.add(mesh([at(box(.036, .034, .69, 0xa27a5e), -.17, .008, 0)]));
    this.ribbon.position.y = .18;
    this.book.add(this.leaf, this.ribbon);

    const clerk = CRYPT_GALLERY.clerk;
    this.clerk.position.set(clerk.x, clerk.y, clerk.z);
    this.clerk.add(mesh([
      at(sph(.43, 0x9c9b82), 0, .68, 0, 0, 0, 0, 1.06, 1.38, .82),
      at(box(.56, .64, .089, 0x627567), 0, .645, .295),
      at(box(.32, .16, .05, 0xb5a983), .07, .825, .348),
      at(box(.21, .085, .044, 0x676853), .085, .832, .384),
      at(cyl(.099, .106, .19, 7, 0xabb09a), 0, 1.12, .01),
    ]));
    this.clerkHead.position.set(0, 1.39, .018);
    this.clerkHead.add(mesh([
      at(sph(.32, 0xbcb69a), 0, .008, 0, 0, 0, 0, .97, 1.02, .91),
      at(box(.41, .12, .35, 0x756b50), 0, .272, -.023, 0, 0, -.06),
      ...[-1, 1].map(side => at(sph(.052, 0x343a33), side * .107, .029, .272, 0, 0, 0, .75, 1.12, .55)),
      at(box(.178, .032, .031, 0x595045), 0, -.111, .28),
    ]));
    this.sleeve.position.set(.24, .951, .135);
    this.sleeve.add(mesh([
      at(cyl(.08, .103, .36, 7, 0x627567), 0, 0, .158, Math.PI / 2),
      at(cyl(.061, .061, .12, 6, paper), 0, .002, .379, Math.PI / 2),
      at(box(.118, .07, .13, 0xbbb195), .007, .005, .446),
    ]));
    this.clerk.add(this.clerkHead, this.sleeve);
    this.group.add(this.book, this.clerk);
    this.group.visible = false;
  }

  update(game: Game, time: number, title: boolean) {
    const pose = cryptBookGalleryPose(game);
    this.group.visible = !!pose && !title;
    if (!pose || title) return;

    const desk = CRYPT_GALLERY.desk;
    const slide = Math.min(1, pose.amount / .56);
    const turn = Math.max(0, (pose.amount - .38) / .62);
    this.book.position.set(desk.x - .74 + slide * 1.2, desk.y + .155 + Math.sin(slide * Math.PI) * .13, desk.z);
    this.book.rotation.y = -.15 * (1 - slide);
    this.leaf.rotation.z = (Math.PI - .09) * (1 - turn) + .18 * turn;
    this.leaf.position.y = .116 - .079 * turn;
    this.ribbon.visible = turn < .40;
    this.ribbon.position.z = -.29 * turn;

    const line = game.dialogue?.lines[game.dialogue.i];
    const speaking = line?.who === 'Ledger clerk';
    this.clerk.rotation.y = speaking ? -.24 : -Math.PI / 2;
    this.clerkHead.rotation.x = speaking ? 0 : .16;
    this.sleeve.rotation.y = speaking ? -.18 : pose.open ? -.43 + Math.sin(time * 2.7) * .18 : .09;
    this.sleeve.rotation.x = speaking ? -.32 : pose.open ? .17 + Math.sin(time * 2.7) * .09 : -.20;
  }
}
