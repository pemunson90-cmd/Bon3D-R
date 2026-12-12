import * as THREE from 'three/webgpu';
import { forestFieldKeepsakeState, forestFieldSite } from '../sim/forest-field-keepsake';
import { FOREST_SPEAKER_HEADS } from '../sim/forest-canopy-house';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import type { V3 } from '../sim/math';
import { forestSpeech, makeForestSpeakingRig, poseForestLine, poseForestRest } from './forest-speaking-cast';
import { at, box, cyl, merge, paint, sph } from './geo';

type Pt = readonly [number, number];
const outline: readonly Pt[] = [[-.24, -.61], [-.48, -.32], [-.50, .09], [-.61, .37], [-.40, .57],
  [-.12, .63], [.09, .51], [.40, .53], [.55, .28], [.41, .05], [.31, -.21], [.15, -.32], [.12, -.6]];
const split: readonly Pt[] = [[-.24, -.55], [-.16, -.22], [.08, -.04], [-.10, .18], [.03, .39], [.12, .54]];
const twig: readonly Pt[] = [[-.10, .18], [-.29, .26], [-.37, .47]];
const holes: readonly Pt[] = [[.27, .32], [.40, .27], [.25, .15]];
const grain: readonly Pt[][] = [
  [[-.40, -.32], [-.31, -.14], [-.36, .08], [-.52, .22]],
  [[.03, -.45], [.16, -.26], [.30, -.16], [.38, .05]],
  [[-.45, .38], [-.23, .43], [-.17, .56]],
];

const bark = 0x7b6047;
const skin = 0xbaa075;
const splitDark = 0x4a3225;
const cream = 0xe3d1a4;
const cord = 0xad744d;
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 });

function place(group: THREE.Object3D, p: V3) { group.position.set(p.x, p.y, p.z); }

function cutSlab(points: readonly Pt[], depth: number, color: number, shade: number) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const p of points.slice(1)) shape.lineTo(...p);
  shape.closePath();
  return paint(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), color, shade);
}

function stroke(points: readonly Pt[], z: number, width: number, color: number) {
  return points.slice(1).map(([x, y], i) => {
    const [ax, ay] = points[i];
    return at(box(Math.hypot(x - ax, y - ay) + width * .4, width, .014, color), (x + ax) / 2, (y + ay) / 2,
      z, 0, 0, Math.atan2(y - ay, x - ax));
  });
}

function barkFace(scar: boolean) {
  const depth = scar ? .045 : .13;
  const face = [
    cutSlab(outline, depth, scar ? skin : bark, scar ? 0x99754e : 0x594332),
    at(cutSlab(outline, .012, scar ? 0xb39769 : 0xb89563, skin), 0, 0, depth, 0, 0, 0, .88, .91, 1),
    ...stroke(split, depth + .024, .039, splitDark),
    ...stroke(twig, depth + .024, .031, splitDark),
    ...grain.flatMap(path => stroke(path, depth + .02, .013, 0x8d6b48)),
    ...holes.map(([x, y]) => at(cyl(.038, .038, .019, 7, splitDark), x, y, depth + .023, Math.PI / 2)),
  ];
  return new THREE.Mesh(merge(face), mat);
}

function pressing() {
  const packet = new THREE.Group();
  packet.add(new THREE.Mesh(merge([
    at(box(1.24, .086, .98, 0x9a8460), 0, 0, -.04),
    at(box(1.17, .039, .91, cream), 0, .047, -.044),
    at(box(.10, .09, .97, cord), .457, .06, -.042, 0, .16),
    at(box(.13, .041, .15, 0xb69161), .46, .112, -.17, 0, .26),
    at(box(.27, .013, .28, cream), -.365, .085, .225, 0, .11),
  ]), mat));
  const nested = barkFace(true);
  nested.rotation.x = -Math.PI / 2;
  nested.scale.setScalar(.56);
  nested.position.set(-.02, .078, -.025);
  packet.add(nested);
  packet.rotation.y = -.17;
  packet.scale.setScalar(.69);
  return packet;
}

function fieldKeeper() {
  const root = new THREE.Group();
  const face = new THREE.Group();
  const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
  root.add(mesh([
    at(cyl(.24, .34, .75, 7, 0x647759), 0, .58),
    at(cyl(.10, .15, .29, 7, skin), 0, 1.03),
    at(box(.32, .36, .10, 0x857859), -.26, .90, .25, -.30, 0, .31),
    at(box(.224, .26, .025, cream), -.254, .927, .302, -.30, 0, .31),
    ...[-.17, .17].map(x => at(box(.20, .20, .35, splitDark), x, .10, .035)),
  ]));
  const head = FOREST_SPEAKER_HEADS.keeper;
  face.position.set(0, head.y, head.z);
  face.add(mesh([
    sph(.29, bark),
    at(box(.67, .076, .42, cream), 0, .20, .13, -.16, 0, .05),
    at(cyl(.25, .31, .16, 7, 0x78634d), 0, .28, -.02),
    at(sph(.046, splitDark), -.11, .01, .228),
    at(sph(.046, splitDark), .11, .01, .228),
    at(box(.145, .056, .022, splitDark), 0, -.094, .230),
  ]));
  const jaw = mesh([box(.146, .045, .045, bark)]);
  jaw.position.set(0, -.117, .25);
  face.add(jaw);
  root.add(face);
  return makeForestSpeakingRig(root, face, jaw, 0x647759, skin, mesh);
}

export class ForestFieldKeepsakeView {
  readonly group = new THREE.Group();
  private readonly packet = pressing();
  private readonly keeper = fieldKeeper();
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly installed: ReturnType<typeof forestFieldSite>;

  constructor(level: Level) {
    this.installed = forestFieldSite(level);
    const site = this.installed;
    if (!site) return;

    const trace = barkFace(false);
    place(trace, { ...site.lower, y: site.lower.y + .26 });
    trace.rotation.set(-1.00, .06, -.31);
    trace.scale.setScalar(1.18);
    const chip = new THREE.Group();
    place(chip, site.lower);
    chip.add(new THREE.Mesh(merge([
      at(sph(.46, 0x514b3a), -.31, .08, -.17, 0, 0, 0, 1.14, .27, .77),
      at(sph(.37, 0x655948), .33, .08, -.03, 0, 0, 0, .89, .31, .82),
      at(box(.12, .65, .13, bark), -.71, .30, -.21, 0, 0, -.14),
      at(box(.28, .23, .030, skin), -.68, .58, -.13, 0, .04, -.14),
      ...stroke([[0, -.064], [0, .062]], .0, .026, splitDark).map(g => at(g, -.68, .57, -.105)),
      ...stroke([[-.063, .013], [0, .066], [.06, .014]], .0, .023, splitDark).map(g => at(g, -.68, .57, -.105)),
    ]), mat));

    const scar = barkFace(true);
    place(scar, site.scar);
    scar.rotation.y = site.scarYaw;
    scar.scale.set(1.04, 1.16, 1);
    const shelf = new THREE.Group();
    place(shelf, site.shelf);
    shelf.add(new THREE.Mesh(merge([
      at(box(.88, .14, 1.32, bark), 0, .83),
      at(box(.79, .11, 1.23, skin), 0, .90),
      ...[-.47, .47].map(z => at(box(.72, .78, .14, bark), 0, .39, z)),
      at(box(.031, .115, .42, cream), -.446, .747, 0),
      ...[-.095, 0, .095].map(z => at(cyl(.019, .019, .014, 6, splitDark), -.467, .753, z, 0, 0, Math.PI / 2)),
    ]), mat));
    place(this.packet, site.memo.pos);
    place(this.keeper.root, site.keeper);
    this.group.add(chip, trace, scar, shelf, this.packet, this.keeper.root);
  }

  update(game: Game, title: boolean) {
    const site = this.installed;
    this.group.visible = !!site && !title && game.zone === 'ac_grove';
    if (!this.group.visible || !site) {
      poseForestRest(this.keeper, -2.34, .12, 0);
      return;
    }
    const state = forestFieldKeepsakeState(game);
    this.packet.visible = state !== 'kept';
    const reduced = this.reduced?.matches ?? false;
    const speech = forestSpeech(game, 'Field keeper', true);
    if (speech) {
      const cue = speech.page === 0 ? state === 'kept' ? 'keeperFold' : 'keeperScar'
        : state === 'unread' ? 'keeperHollow' : state === 'traced' ? 'keeperShelf' : 'keeperMatch';
      const target = cue === 'keeperScar' ? site.scar : cue === 'keeperHollow' ? site.lower : site.shelf;
      poseForestLine(this.keeper, speech, cue, reduced, target);
      return;
    }
    const p = game.player;
    const dx = p.pos.x - site.keeper.x, dz = p.pos.z - site.keeper.z;
    const yaw = Math.abs(p.pos.y - p.r - site.keeper.y) < .75 && Math.hypot(dx, dz) < 3.3
      ? Math.atan2(dx, dz) : -2.34;
    poseForestRest(this.keeper, yaw, .12, .16);
  }
}

let miniature: string | undefined;

/** Local image for the existing Bones & Memories entry. Uses the same cut and holes as the world item. */
export function forestFieldKeepsakeMiniature(): string {
  if (miniature !== undefined) return miniature;
  const art = document.createElement('canvas');
  art.width = 192;
  art.height = 144;
  const ctx = art.getContext('2d')!;
  ctx.translate(95, 72);
  ctx.rotate(-.13);
  ctx.fillStyle = '#8e7855';
  ctx.fillRect(-74, -52, 146, 107);
  ctx.fillStyle = '#ebd9aa';
  ctx.fillRect(-69, -48, 137, 97);
  ctx.fillStyle = '#cbb787';
  ctx.fillRect(-69, -48, 13, 97);
  const path = (points: readonly Pt[]) => {
    ctx.beginPath();
    ctx.moveTo(points[0][0] * 67 - 8, -points[0][1] * 65);
    points.slice(1).forEach(([x, y]) => ctx.lineTo(x * 67 - 8, -y * 65));
  };
  path(outline);
  ctx.closePath();
  ctx.fillStyle = '#a38457';
  ctx.fill();
  ctx.strokeStyle = '#685238';
  ctx.lineWidth = 2.3;
  ctx.stroke();
  ctx.strokeStyle = '#6d5036';
  ctx.lineWidth = 1;
  for (const line of grain) { path(line); ctx.stroke(); }
  ctx.strokeStyle = '#463225';
  ctx.lineWidth = 2.6;
  for (const line of [split, twig]) { path(line); ctx.stroke(); }
  ctx.fillStyle = '#493327';
  for (const [x, y] of holes) {
    ctx.beginPath();
    ctx.arc(x * 67 - 8, -y * 65, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#a36f48';
  ctx.fillRect(49, -51, 7, 102);
  ctx.fillStyle = '#b4885a';
  ctx.fillRect(46, -21, 13, 13);
  miniature = art.toDataURL('image/png');
  return miniature;
}
