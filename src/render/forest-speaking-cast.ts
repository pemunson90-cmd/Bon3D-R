import * as THREE from 'three/webgpu';
import type { Line } from '../data/defs';
import type { ForestSpeakerFocus } from '../sim/forest-canopy-house';
import type { Game } from '../sim/game';
import type { V3 } from '../sim/math';
import { at, box, cyl } from './geo';

type MeshParts = (parts: THREE.BufferGeometry[]) => THREE.Mesh;
type Point = readonly [number, number, number];

function arm(side: number, jacket: number, palm: number, mesh: MeshParts) {
  return {
    side, shoulder: new THREE.Vector3(side * .25, .87, .044),
    upper: mesh([cyl(.075, .091, 1, 6, jacket)]),
    lower: mesh([cyl(.069, .083, 1, 6, jacket)]),
    hand: mesh([at(box(.119, .088, .13, palm), 0, -.035, .021)]),
  };
}

export function makeForestSpeakingRig(root: THREE.Group, face: THREE.Group, jaw: THREE.Object3D,
  jacket: number, palm: number, mesh: MeshParts) {
  const left = arm(-1, jacket, palm, mesh);
  const right = arm(1, jacket, palm, mesh);
  for (const limb of [left, right]) root.add(limb.upper, limb.lower, limb.hand);
  return { root, face, jaw, left, right, jawRest: jaw.position.y };
}
type Rig = ReturnType<typeof makeForestSpeakingRig>;

const up = new THREE.Vector3(0, 1, 0);
const hand = new THREE.Vector3(), elbow = new THREE.Vector3(), forward = new THREE.Vector3();
const bend = new THREE.Vector3(), link = new THREE.Vector3();
const upper = .23, lower = .225;

function alignLink(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  link.subVectors(b, a);
  const length = link.length();
  mesh.position.copy(a).lerp(b, .5);
  mesh.scale.y = length;
  mesh.quaternion.setFromUnitVectors(up, link.multiplyScalar(1 / Math.max(.001, length)));
}

function poseArm(limb: Rig['left'], x: number, y: number, z: number, palmAngle: number) {
  const shoulder = limb.shoulder;
  forward.set(x - shoulder.x, y - shoulder.y, z - shoulder.z);
  const length = THREE.MathUtils.clamp(forward.length(), .10, upper + lower - .006);
  forward.normalize();
  hand.copy(shoulder).addScaledVector(forward, length);

  // Bend down and out, so bracing and reaching use the sleeve instead of sliding the hand off it.
  bend.set(limb.side, -.74, -.36).addScaledVector(forward, -(limb.side * forward.x - .74 * forward.y - .36 * forward.z)).normalize();
  const along = (upper * upper - lower * lower + length * length) / (2 * length);
  elbow.copy(shoulder).addScaledVector(forward, along).addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along)));
  alignLink(limb.upper, shoulder, elbow);
  alignLink(limb.lower, elbow, hand);
  limb.hand.position.copy(hand);
  limb.hand.rotation.set(-.22, limb.side * .24, palmAngle);
}

interface Pose { left: Point; right: Point; pitch: number; roll: number }
interface Acting { prepare: Pose; hold: Pose; aim?: true }

const pose = (left: Point, right: Point, pitch: number, roll: number): Pose => ({ left, right, pitch, roll });
const neutral = pose([-.29, .48, .15], [.28, .50, .16], .06, 0);
const cuff = pose([-.20, .68, .27], [.15, .69, .31], .16, -.055);
const touchFold = pose([-.15, .75, .32], [.20, .78, .30], .20, -.08);

const ACTING = {
  fitterSeam: { prepare: cuff,
    hold: pose([-.14, .79, .32], [.43, .85, .24], .10, .07), aim: true },
  fitterStair: { prepare: pose([-.20, .75, .28], [.19, .67, .31], .04, -.04),
    hold: pose([-.25, .57, .19], [.46, .80, .24], -.07, .05), aim: true },
  winderWait: { prepare: pose([-.31, .56, .22], [.16, .73, .31], .14, .05),
    hold: pose([-.44, .81, .25], [.18, .84, .29], -.07, -.07), aim: true },
  winderWheel: { prepare: pose([-.25, .60, .29], [.28, .93, .30], .10, -.07),
    hold: pose([-.26, .79, .35], [.33, .68, .32], .07, .05), aim: true },
  winderWelcome: { prepare: neutral,
    hold: pose([-.42, .63, .23], [.40, .66, .29], -.065, -.07), aim: true },
  keeperScar: { prepare: touchFold,
    hold: pose([-.17, .76, .29], [.46, .98, .20], -.10, .065), aim: true },
  keeperHollow: { prepare: touchFold,
    hold: pose([-.18, .75, .30], [.42, .54, .27], .14, -.09), aim: true },
  keeperMatch: { prepare: cuff,
    hold: pose([-.17, .80, .27], [.12, .86, .31], .11, .055) },
  keeperFold: { prepare: touchFold,
    hold: pose([-.16, .72, .30], [.12, .73, .29], .19, -.06) },
  keeperShelf: { prepare: touchFold,
    hold: pose([-.20, .72, .31], [.43, .74, .32], .06, -.035), aim: true },
} satisfies Record<string, Acting>;

type Cue = keyof typeof ACTING;

export function forestSpeech(game: Game, who: string, visible: boolean) {
  const dialogue = visible && game.mode === 'dialogue' ? game.dialogue : null;
  const line = dialogue?.lines[dialogue.i] as (Line & { focus?: ForestSpeakerFocus }) | undefined;
  if (!dialogue || line?.who !== who || !line.focus) return null;
  const reading = dialogue.shown < line.text.length;
  return { yaw: line.focus.yaw, page: dialogue.i, reading, shown: dialogue.shown,
    progress: dialogue.shown / Math.max(1, line.text.length) };
}
type Speech = NonNullable<ReturnType<typeof forestSpeech>>;

export function poseForestLine(rig: Rig, speech: Speech, cue: Cue, reduced: boolean, target?: V3) {
  const { prepare, hold } = ACTING[cue];
  const amount = reduced ? 1 : THREE.MathUtils.smoothstep(speech.progress, .08, .52);
  const emphasis = speech.reading && !reduced ? Math.sin(Math.PI * THREE.MathUtils.smoothstep(speech.progress, .30, .98)) : 0;
  rig.root.rotation.y = speech.yaw;
  rig.face.rotation.set(THREE.MathUtils.lerp(prepare.pitch, hold.pitch, amount) - .035 * emphasis,
    0, THREE.MathUtils.lerp(prepare.roll, hold.roll, amount));
  rig.jaw.position.y = rig.jawRest - (speech.reading && !reduced ? .018 + .016 * (1 + Math.sin(speech.shown * .59)) : 0);

  let side = 0, ahead = 0;
  if (target && 'aim' in ACTING[cue]) {
    const dx = target.x - rig.root.position.x, dz = target.z - rig.root.position.z;
    const length = Math.hypot(dx, dz) || 1;
    side = (dx * Math.cos(speech.yaw) - dz * Math.sin(speech.yaw)) / length;
    ahead = (dx * Math.sin(speech.yaw) + dz * Math.cos(speech.yaw)) / length;
    rig.face.rotation.y = .12 * side;
  }
  for (const key of ['left', 'right'] as const) {
    const from = prepare[key], to = hold[key], limb = rig[key];
    const aim = side * limb.side > 0 ? Math.abs(side) * amount : 0;
    poseArm(limb, THREE.MathUtils.lerp(from[0], to[0], amount) + limb.side * .075 * aim,
      THREE.MathUtils.lerp(from[1], to[1], amount) + .036 * emphasis,
      THREE.MathUtils.lerp(from[2], to[2], amount) + .083 * ahead * aim,
      limb.side * (.12 + .37 * amount));
  }
}

export function poseForestRest(rig: Rig, yaw: number, pitch: number, work: number) {
  rig.root.rotation.y = yaw;
  rig.face.rotation.set(pitch, 0, 0);
  rig.jaw.position.y = rig.jawRest;
  poseArm(rig.left, -.30, .49, .17, -.09);
  poseArm(rig.right, .26, .58 + .14 * work, .20 + .12 * work, .12);
}
