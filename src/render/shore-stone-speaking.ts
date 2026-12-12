import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { V3 } from '../sim/math';

export interface ShoreWorkSpeech {
  readonly who: string;
  readonly beat: string;
  readonly shown: number;
  readonly length: number;
}

export function activeShoreWorkSpeech(game: Game): ShoreWorkSpeech | undefined {
  const dialogue = game.mode === 'dialogue' ? game.dialogue : null;
  if (!dialogue) return;
  const line = dialogue.lines[dialogue.i];
  if (line && 'workBeat' in line && typeof line.workBeat === 'string') {
    return { who: line.who, beat: line.workBeat, shown: dialogue.shown, length: line.text.length };
  }
}

const down = new THREE.Vector3(0, -1, 0);
const aim = new THREE.Vector3();

// The rendered shoulder pivots start along -Y and these workers face world +Z.
export function poseShoreWorkHand(arm: THREE.Group, origin: V3, target?: V3, emphasis = 0) {
  if (!target) {
    arm.rotation.set(-.13, 0, 0);
    return;
  }
  const x = target.x - origin.x - arm.position.x;
  const z = target.z - origin.z - arm.position.z;
  const distance = Math.hypot(x, z);
  const relativeY = target.y - origin.y - arm.position.y;
  aim.set(x, THREE.MathUtils.clamp(relativeY, -.62 * distance, .12 * distance) + distance * emphasis, z);
  arm.quaternion.setFromUnitVectors(down, aim.normalize());
}

export function poseShoreWorkFace(head: THREE.Group, mouth: THREE.Object3D, speech: ShoreWorkSpeech | undefined,
  reduced: boolean, hold = 0) {
  const reading = speech && speech.shown < speech.length;
  head.rotation.x = speech ? hold + (reading && !reduced ? Math.sin(speech.shown * .32) * .037 : 0) : 0;
  mouth.scale.y = reading ? (reduced ? 1.65 : Math.floor(speech.shown / 3) % 2 === 0 ? 2.12 : 1.19) : 1;
}
