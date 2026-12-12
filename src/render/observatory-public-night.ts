import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { PUBLIC_NIGHT, observatoryPublicNightState } from '../sim/observatory-public-night';
import type { V3 } from '../sim/math';
import { at, box, cone, cyl, merge, sph, torus } from './geo';

const copper = 0xb98453;
const blue = 0x657d84;
const ink = 0x353849;
const paper = 0xe6d4a9;
const canvas = 0x936b59;
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .91 });
const shape = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

function placed(group: THREE.Group, p: V3) {
  group.position.set(p.x, p.y, p.z);
  return group;
}

function notice() {
  const card = document.createElement('canvas');
  card.width = 256;
  card.height = 128;
  const ctx = card.getContext('2d')!;
  ctx.fillStyle = '#303e50';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#b48c63';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#ffe6b1';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px serif';
  ctx.fillText('PUBLIC NIGHT', 128, 42);
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('REGISTER & WATCH RAIL', 128, 76);
  ctx.fillText('STAIR AND GRADE BOTH OPEN', 128, 103);
  const map = new THREE.CanvasTexture(card);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.32), new THREE.MeshBasicMaterial({ map }));
}

function clerkFigure() {
  const body = new THREE.Group();
  body.add(shape([
    at(cyl(.24, .42, .85, 7, blue), 0, .69),
    at(cyl(.14, .13, .23, 7, paper), 0, 1.15),
    at(box(.27, .58, .16, paper), .35, .86, .2, -.48, 0, .29),
    at(box(.55, .69, .087, copper), -.24, 1.02, .30, -.34),
    at(box(.49, .55, .03, paper), -.24, 1.06, .347, -.34),
    ...[-.2, .2].map(x => at(box(.24, .23, .46, ink), x, .115, .055)),
  ]));
  const head = shape([
    at(sph(.35, paper), 0, .22),
    at(cyl(.35, .39, .15, 8, blue), 0, .47, .02, 0, 0, .09),
    at(box(.53, .08, .43, blue), 0, .43, .21),
    at(torus(.13, .025, copper), -.14, .22, .306),
    at(torus(.13, .025, copper), .14, .22, .306),
    at(box(.07, .034, .04, copper), 0, .22, .33),
  ]);
  head.position.y = 1.23;
  body.add(head);
  return { body, head };
}

function visitorFigure() {
  const body = new THREE.Group();
  body.add(shape([
    at(cyl(.35, .46, .91, 7, canvas), 0, .68),
    at(cyl(.35, .29, .17, 8, 0xaca390), 0, 1.14),
    at(box(.36, .47, .17, paper), .42, .91, .17, -.45, 0, -.28),
    at(box(.55, .12, .37, ink), .25, 1.12, .40, -.23),
    ...[-.2, .2].map(x => at(box(.25, .2, .47, ink), x, .1, .07)),
  ]));
  const head = shape([
    at(sph(.33, 0xbcbfa5), 0, .19),
    at(cone(.32, .34, 7, 0xa1875d), 0, .48, -.018, 0, 0, -.16),
    at(box(.54, .055, .31, ink), 0, .29, .29, -.16),
    at(sph(.065, ink), -.13, .21, .29),
    at(sph(.065, ink), .13, .21, .29),
  ]);
  head.position.y = 1.22;
  body.add(head);
  return { body, head };
}

function registerBook() {
  const pages = new THREE.Group();
  const writing = shape([
    at(box(.46, .029, .51, paper), -.24, .037, 0, 0, 0, -.04),
    at(box(.46, .029, .51, 0xdcc99a), .24, .037, 0, 0, 0, .04),
    ...[-.14, -.04, .06, .16].map((z, i) => at(box(i % 2 ? .33 : .24, .003, .017, blue), .22, .057, z)),
    ...[-.12, -.02, .08].map(z => at(box(.31, .003, .017, ink), -.24, .057, z)),
  ]);
  pages.add(shape([
    at(box(.99, .049, .54, canvas), 0, .021),
    at(box(.61, .042, .04, copper), -.20, .079, -.275, 0, .34),
    at(box(.04, .038, .05, ink), .09, .079, -.40),
  ]), writing);
  pages.position.set(PUBLIC_NIGHT.register.x, PUBLIC_NIGHT.lamp.y + .004, PUBLIC_NIGHT.desk.at.z - .015);
  return pages;
}

export class ObservatoryPublicNightView {
  readonly group = new THREE.Group();
  private readonly hood = new THREE.Group();
  private readonly wick = new THREE.Mesh(
    new THREE.CylinderGeometry(.084, .12, .29, 7),
    new THREE.MeshBasicMaterial({ color: 0xffc86c }),
  );
  private readonly light = new THREE.PointLight(0xffb76e, 2.8, 3.1, 2);
  private readonly clerk = clerkFigure();
  private readonly visitor = visitorFigure();
  private readonly register = registerBook();
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private openness = 1;
  private lastTime: number | undefined;

  constructor() {
    const { lamp, board, bench, clerk, visitor, room } = PUBLIC_NIGHT;
    const post = new THREE.Group();
    post.add(shape([
      at(cyl(.12, .22, .13, 9, copper), 0, .065),
      at(cyl(.032, .065, .38, 8, copper), 0, .27),
      at(torus(.16, .036, copper), 0, .24, 0, Math.PI / 2),
      at(torus(.16, .035, copper), 0, .53, 0, Math.PI / 2),
      at(cyl(.04, .04, .31, 8, ink), .17, .38, .027),
    ]));
    this.hood.position.set(0, .575, -.115);
    this.hood.add(shape([
      at(box(.40, .081, .32, copper), 0, 0, .10),
      at(box(.40, .30, .065, ink), 0, -.14, .264, -.10),
      at(box(.079, .29, .27, copper), -.196, -.12, .11, 0, 0, .08),
      at(box(.079, .29, .27, copper), .196, -.12, .11, 0, 0, -.08),
      at(box(.065, .17, .28, blue), .23, -.15, .25, -.48),
    ]));
    this.wick.position.y = .39;
    this.light.position.set(-.16, .47, .11);
    post.add(this.hood, this.wick, this.light);
    const sign = notice();
    sign.position.set(board.x, board.y + 1.63, board.z + .102);
    const finishDetails = shape([
      at(box(2.77, 1.40, .12, ink), board.x, board.y + 1.63, board.z),
      at(box(.12, 1.8, .15, copper), board.x - 1.16, board.y + .9, board.z - .04),
      at(box(.12, 1.8, .15, copper), board.x + 1.16, board.y + .9, board.z - .04),
      at(box(bench.width - .14, .046, bench.depth - .08, canvas), bench.at.x, bench.at.y + .495, bench.at.z),
      at(box(6.36, .12, .27, blue), 2113.6, room.y + 2.15, room.north + .09),
      at(box(2.58, .075, .24, copper), PUBLIC_NIGHT.railView.x, room.y + .914, room.south + .115),
    ]);
    this.group.add(placed(post, lamp), placed(this.clerk.body, clerk), placed(this.visitor.body, visitor),
      this.register, finishDetails, sign);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title && game.zone === 'gb_observatory';
    if (!this.group.visible) { this.lastTime = undefined; return; }

    const state = observatoryPublicNightState(game);
    const dt = this.lastTime === undefined ? -1 : game.time - this.lastTime;
    this.lastTime = game.time;
    const target = state.hooded ? 0 : 1;
    const reduced = this.reduced?.matches ?? false;
    if (dt < 0 || dt > .25 || reduced) this.openness = target;
    else this.openness = THREE.MathUtils.lerp(this.openness, target, Math.min(1, dt * 10));
    this.hood.rotation.x = -this.openness * 1.28;
    this.light.intensity = .18 + this.openness * 2.65;
    this.wick.visible = this.openness > .16;

    const { pos, r } = game.player;
    for (const actor of [this.clerk, this.visitor]) {
      const from = actor.body.position;
      const close = Math.abs(pos.y - r - from.y) < 1.8 && Math.hypot(pos.x - from.x, pos.z - from.z) < 3;
      const look = close ? pos : actor === this.clerk ? PUBLIC_NIGHT.register : state.target;
      actor.body.rotation.y = Math.atan2(look.x - from.x, look.z - from.z);
      actor.head.rotation.x = close ? .08 : actor === this.clerk ? .28 : state.aligned ? -.25 : -.07;
    }
  }
}
