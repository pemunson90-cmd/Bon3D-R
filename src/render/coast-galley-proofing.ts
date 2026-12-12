import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { GALLEY_PROOFING as P, type coastGalleyWork } from '../sim/coast-galley';
import { smooth, type V3 } from '../sim/math';
import { at, box, cyl, merge, sph, torus } from './geo';

type Work = ReturnType<typeof coastGalleyWork>;
const dough = 0xe1bc86;
const pastry = 0xf0d4a2;
const wood = 0x80684e;
const tin = 0x576872;
const russet = 0xa67a63;
const cloth = 0xcac9a4;
const sage = 0x839981;
const flour = 0xf3dfb9;

const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

function round(sx: number, sy: number, sz: number, color: number) {
  return at(sph(.37, color, 0xbb9365, 10, 7), 0, sy * .29, 0, 0, 0, 0, sx, sy, sz);
}

function pan(x: number, y: number, z: number) {
  const center = at(cyl(.39, .35, .075, 12, tin), 0, .037);
  const rim = at(torus(.355, .037, 0xa2a598, Math.PI * 2, 5, 13), 0, .066, 0, Math.PI / 2);
  return [at(center, x, y, z), at(rim, x, y, z)];
}

function proofingFurniture() {
  const { bench } = P;
  const benchParts = [
    at(box(bench.width, .119, bench.depth, wood), 0, bench.top - .06, 0),
    at(box(bench.width - .10, .014, bench.depth - .07, 0xc2a779), 0, bench.top + .002, 0),
    ...[-1.31, 1.31].map(x => at(box(.18, bench.top - .12, .69, wood), x, (bench.top - .12) / 2, 0)),
    at(box(2.86, .13, .14, wood), 0, .43, .27),
    ...[-1, 1].map(s => at(box(2.8, .06, .062, tin), 0, bench.top - .119, s * .49)),
    ...pan(P.check.x - bench.x, bench.top, P.check.z - bench.z),
    ...pan(P.settled.x - bench.x, bench.top, P.settled.z - bench.z),
    ...pan(.87, bench.top, -.16),
    at(cyl(.081, .117, .221, 10, tin), -1.31, bench.top + .12, -.22),
    at(cyl(.098, .098, .027, 8, sage), -1.31, bench.top + .237, -.22),
    at(box(.31, .058, .184, sage), 1.32, bench.top + .04, .29, 0, .30),
    at(box(.67, .038, .38, tin), -.84, .50, -.34),
    at(box(.68, .038, .38, tin), .77, .50, -.34),
  ];
  const table = mesh(benchParts);
  table.position.set(bench.x, bench.y, bench.z);
  return table;
}

const pans = [P.check, P.settled, { x: P.bench.x + .87, y: P.bench.top + .2, z: P.bench.z - .16 }];

function balls(disturbed: boolean, settled: boolean) {
  const parts: THREE.BufferGeometry[] = [];
  for (const [i, p] of pans.entries()) {
    const y = P.bench.top + .055;
    if (disturbed && i < 2) {
      // The broken crust is separate lobes, with a dark opening and bare tin between them.
      parts.push(at(round(.65, .44, .92, russet), p.x - .105, y, p.z + .032, 0, .23),
        at(round(.28, .52, .69, pastry), p.x + .188, y, p.z - .056, 0, -.48),
        at(box(.18, .025, .12, tin), p.x + .048, y + .155, p.z + .02, 0, -.43));
      for (const [x, z] of [[-.24, .18], [-.13, -.15], [.195, .14], [.09, .24]]) {
        parts.push(at(sph(.036, flour), p.x + x, y + .08, p.z + z, 0, 0, 0, 1.35, .4, .8));
      }
    } else {
      const height = settled ? .61 : .49;
      parts.push(at(round(.9, height, .91, i === 2 ? pastry : dough), p.x, y, p.z));
      if (settled) {
        for (const x of [-.11, .035, .16]) {
          parts.push(at(box(.037, .018, .19, 0xa57553), p.x + x, y + height * .62, p.z, 0, -.45));
        }
      }
    }
  }
  const { bench: b } = P;
  if (disturbed) {
    parts.push(at(box(.67, .067, .39, cloth), b.x + 1.03, b.top + .06, b.z + .28, -.13, .26, .25),
      at(box(.52, .062, .29, sage), b.x + .98, b.top + .115, b.z + .18, -.13, -.35, .17),
      at(box(.28, .027, .17, 0x765b57), b.x + 1.32, b.top + .031, b.z + .18, 0, .45));
  } else if (settled) {
    parts.push(at(box(.56, .07, .28, cloth), b.x + 1.16, b.top + .045, b.z + .25),
      at(box(.43, .052, .247, sage), b.x + 1.1, b.top + .10, b.z + .245));
  } else {
    parts.push(at(box(.79, .066, .48, cloth), b.x + .87, b.top + .292, b.z - .17, -.02, -.16),
      at(box(.080, .029, .47, sage), b.x + .6, b.top + .324, b.z - .20, -.02, -.16),
      at(box(.16, .134, .46, cloth), b.x + 1.185, b.top + .25, b.z - .15, -.06, -.16));
  }
  return mesh(parts);
}

function statusCard(title: string, color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color; ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#ead2a7'; ctx.lineWidth = 2; ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#fff1cb'; ctx.font = 'bold 29px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, 32, 234);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.85, .229), new THREE.MeshBasicMaterial({ map: texture }));
  label.position.set(P.bench.x - P.bench.width / 2 - .012, P.bench.top - .19, P.bench.z);
  label.rotation.y = -Math.PI / 2;
  return label;
}

function starterArm(side: number) {
  return {
    start: new THREE.Vector3(side * .72, 1.99, .32), side,
    upper: mesh([cyl(.157, .215, 1, 7, 0xd6b88a)]),
    lower: mesh([cyl(.134, .17, 1, 7, 0xe0c394)]),
    palm: mesh([at(sph(.206, pastry), 0, 0, 0, 0, 0, 0, 1.01, .64, 1.03),
      at(sph(.087, pastry), side * .143, .019, .127)]),
  };
}

type Arm = ReturnType<typeof starterArm>;
const up = new THREE.Vector3(0, 1, 0);
const direction = new THREE.Vector3(), bend = new THREE.Vector3(), elbow = new THREE.Vector3(), linkAxis = new THREE.Vector3();
const left = new THREE.Vector3(), right = new THREE.Vector3(), look = new THREE.Vector3();
function placeLink(part: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) {
  linkAxis.subVectors(to, from);
  const length = linkAxis.length();
  part.position.copy(from).lerp(to, .5);
  part.scale.y = length;
  part.quaternion.setFromUnitVectors(up, linkAxis.multiplyScalar(1 / Math.max(.001, length)));
}

function setArm(arm: Arm, target: THREE.Vector3, palmRoll: number) {
  direction.subVectors(target, arm.start);
  const length = THREE.MathUtils.clamp(direction.length(), .08, 1.50);
  direction.normalize();
  bend.set(arm.side, -.58, -.24).addScaledVector(direction, -(arm.side * direction.x - .58 * direction.y - .24 * direction.z)).normalize();
  elbow.copy(arm.start).addScaledVector(direction, length * .48)
    .addScaledVector(bend, Math.sqrt(Math.max(.007, .758 * .758 - length * length * .25)));
  arm.palm.position.copy(arm.start).addScaledVector(direction, length);
  arm.palm.rotation.set(-.20, 0, palmRoll);
  placeLink(arm.upper, arm.start, elbow);
  placeLink(arm.lower, elbow, arm.palm.position);
}

export class GalleyProofingView {
  readonly group = new THREE.Group();
  private readonly starter = new THREE.Group();
  private readonly face = new THREE.Group();
  private readonly jaw = mesh([box(.36, .085, .126, pastry)]);
  private readonly left = starterArm(-1);
  private readonly right = starterArm(1);
  private readonly resting = balls(false, false);
  private readonly broken = balls(true, false);
  private readonly cleared = balls(false, true);
  private readonly cards = {
    resting: statusCard('RESTING', '#566a60'),
    disturbed: statusCard('BINS OPEN', '#794f48'),
    'awaiting-report': statusCard('REPORT AT COUNTER', '#684f47'),
    cleared: statusCard('RACK SET', '#486962'),
  };
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor() {
    const { mother, head } = P;
    this.starter.position.copy(mother);
    this.starter.add(mesh([
      at(cyl(1.1, .8, 1.2, 12, 0x809c9b), 0, .6),
      at(torus(1.1, .1, 0xe1d2ae), 0, 1.2, 0, Math.PI / 2),
      at(sph(1.05, 0xd9bc8a), 0, 1.5, 0, 0, 0, 0, 1, 1.2, .8),
      at(box(.6, .45, .12, 0x7b8981), 0, 2.2, .73),
      ...[0, 1, 2, 3, 4, 5].map(i => at(sph(.065, 0x86906a), -.4 + i * .16, 1.6 + i % 3 * .13, .82)),
    ]));
    this.face.position.set(0, head.y, head.z);
    this.face.add(mesh([
      at(sph(.7, 0xdfc99f), 0, 0, 0, 0, 0, 0, 1.15, .8, .8),
      at(box(.37, .142, .059, wood), 0, -.182, .493),
      ...[-1, 1].flatMap(side => [
        at(sph(.12, 0x3f4a45), side * .28, .10, .57),
        at(cyl(.07, .09, .6, 5, 0xcab38a), side * .34, .6, -.10, 0, 0, -side * .2),
      ]),
    ]));
    this.jaw.position.set(0, -.207, .522);
    this.face.add(this.jaw);
    this.starter.add(this.face);
    for (const arm of [this.left, this.right]) this.starter.add(arm.upper, arm.lower, arm.palm);
    this.group.add(proofingFurniture(), this.starter, this.resting, this.broken, this.cleared, ...Object.values(this.cards));
  }

  update(game: Game, time: number, work: Work) {
    const { stage, remaining } = work;
    this.resting.visible = stage === 'resting';
    this.broken.visible = stage === 'disturbed' || stage === 'awaiting-report';
    this.cleared.visible = stage === 'cleared';
    for (const [id, card] of Object.entries(this.cards)) card.visible = id === stage;

    const dialogue = game.mode === 'dialogue' ? game.dialogue : null;
    const line = dialogue?.lines[dialogue.i];
    const speech = line?.who === 'Mother Starter' && line.focus ? line : null;
    const reduced = this.reduced?.matches ?? false;
    const working = stage === 'resting' || stage === 'cleared';
    const target: V3 = stage === 'cleared' ? P.settled : P.check;
    const clue = remaining[0]?.pos ?? target;
    const yaw = Math.atan2(clue.x - P.mother.x, clue.z - P.mother.z);
    this.starter.rotation.y = speech?.focus?.yaw ?? yaw;
    const typing = !!speech && !!dialogue && dialogue.shown < speech.text.length;
    const phrase = speech && dialogue ? smooth(dialogue.shown / Math.max(1, speech.text.length)) : 0;
    this.jaw.position.y = -.207 - (typing && !reduced && dialogue ? .040 * (1 + Math.sin(dialogue.shown * .59)) : 0);
    this.face.rotation.set(speech ? .045 - .06 * phrase : working ? .20 : -.035, 0, speech ? .04 * phrase : 0);

    if (speech || !working) {
      // Point toward the live work area, or toward the settled pans when the room is cleared.
      look.set(clue.x, clue.y, clue.z);
      this.starter.worldToLocal(look);
      const angle = Math.atan2(look.x, look.z);
      const hand = angle < 0 ? this.left : this.right;
      const other = hand === this.left ? this.right : this.left;
      const watch = game.mode === 'play' ? (.5 + .5 * Math.cos(time * 1.15)) * .18 : 0;
      const amount = reduced ? 1 : speech ? phrase : .72 + watch;
      left.set(hand.side * (1.01 + .21 * amount), 1.53 + .46 * amount, .47 + .21 * Math.cos(angle) * amount);
      right.set(other.side * .79, working ? 1.38 : 1.67, .55);
      setArm(hand, left, .37 * hand.side);
      setArm(other, right, .24 * other.side);
      return;
    }

    // The hand lands on the round's upper edge. The other holds a rim beside it.
    // The old report/flag owns each dough state, never the decorative work cycle.
    const phase = !reduced && game.mode === 'play' ? (1 - Math.cos(time * (stage === 'cleared' ? 2.15 : 1.62))) / 2 : .15;
    left.set(target.x - .095, target.y + .17 + phase * .25, target.z);
    right.set(target.x + .35, P.bench.top + .12, target.z + .085);
    this.starter.worldToLocal(left);
    this.starter.worldToLocal(right);
    setArm(this.left, right, -.13);
    setArm(this.right, left, .11);
  }
}
