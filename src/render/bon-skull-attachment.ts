import * as THREE from 'three/webgpu';
import { BONES } from '../data/defs';
import type { Game } from '../sim/game';
import { GB_CLAIM, GB_RECONCILED, GB_SKULL } from '../sim/great-beyond-finale';
import { lerp, smooth } from '../sim/math';

const DRAW_IN_SECONDS = .39;
const SETTLE_END_SECONDS = .64;

// Reused scratch values. The skull stays in its existing torso hierarchy.
const ledge = new THREE.Vector3();
const mount = new THREE.Vector3();
const worldToTorso = new THREE.Quaternion();
const seatRotation = new THREE.Quaternion();
const pitch = new THREE.Euler();

export class BonSkullAttachment {
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  update(game: Game, torso: THREE.Group, skull: THREE.Group, standing: number, time: number, speaking: boolean) {
    skull.visible = game.bones.has('skull');
    if (!skull.visible) return;

    const reduced = this.reducedMotion?.matches ?? false;
    const scale = lerp(.66, 1, standing);
    mount.set(0, lerp(.07, .66, standing), lerp(-.1, -.15, standing));
    skull.position.copy(mount);
    skull.scale.setScalar(scale);
    skull.rotation.set(0, 0, 0);

    const card = game.mode === 'card' ? game.card : null;
    const inClaimRange = Math.hypot(game.player.pos.x - GB_SKULL.x, game.player.pos.z - GB_SKULL.z) < 3.25;
    if (card?.boneName === BONES.skull.displayName && game.flags.has(GB_CLAIM)
        && inClaimRange && card.t < SETTLE_END_SECONDS) {
      if (!reduced && card.t < DRAW_IN_SECONDS) {
        const progress = smooth(card.t / DRAW_IN_SECONDS);
        // This matches the ledge skull's idle pose at the instant it is claimed.
        ledge.set(GB_SKULL.x, GB_SKULL.y + .7 + Math.sin(time * 2) * .07 + Math.sin(progress * Math.PI) * .30, GB_SKULL.z);
        torso.worldToLocal(ledge);
        torso.getWorldQuaternion(worldToTorso).invert();
        skull.position.lerpVectors(ledge, mount, progress);
        seatRotation.setFromEuler(pitch.set(-.12 * progress, 0, 0));
        skull.quaternion.copy(worldToTorso).slerp(seatRotation, progress);
        skull.scale.setScalar(lerp(1, scale, progress));
      } else {
        const settle = 1 - smooth((card.t - DRAW_IN_SECONDS) / (SETTLE_END_SECONDS - DRAW_IN_SECONDS));
        skull.rotation.x = -(reduced ? .043 : .12) * settle;
      }
    }

    const d = game.mode === 'dialogue' ? game.dialogue : null;
    const line = d?.lines[d.i];
    const syllable = d ? Math.sin(Math.PI * (d.shown % 3) / 3) : 0;
    const jaw = skull.getObjectByName('jaw');
    if (jaw) jaw.rotation.x = speaking ? (reduced ? .17 : .14 + .13 * syllable) : 0;

    // The reconciliation dialogue has no scene id. Its first line and the
    // existing cast order identify the beat without matching editable text.
    if (d && line?.who === 'You' && d.i === 0 && game.flags.has(GB_CLAIM) && !game.flags.has(GB_RECONCILED)
        && d.lines[1]?.who === 'Francis' && d.lines[2]?.who === 'Nose Fur Alpha 2' && d.lines[3]?.who === 'Lilith') {
      const cue = Math.sin(Math.PI * smooth(d.shown / 16));
      skull.rotation.x -= (reduced ? .048 : .16) * cue;
      skull.rotation.y += reduced ? 0 : .07 * cue;
    }
  }
}
