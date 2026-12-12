import * as THREE from 'three/webgpu';
import { Francis, Bat, Lilith } from '../sim/bosses';
import type { Game } from '../sim/game';
import { GB_DEFEATED, GB_FRIENDS, GB_HOME, GB_RECONCILED } from '../sim/great-beyond-finale';
import { clamp, v3, wrapAngle, type V3 } from '../sim/math';
import { FrancisView, BatView, LilithView, type Mats, type Speech } from './characters';

const names = ['Francis', 'Nose Fur Alpha 2', 'Lilith'] as const;
const yawTo = (from: V3, to: V3) => Math.atan2(to.x - from.x, to.z - from.z);

function currentSpeech(game: Game): Speech | null {
  if (game.mode !== 'dialogue') return null;
  const dialogue = game.dialogue;
  const line = dialogue?.lines[dialogue.i];
  if (!line || !dialogue) return null;
  return { who: line.who, open: dialogue.shown < line.text.length && Math.floor(dialogue.shown / 3) % 2 === 0 };
}

/** Private pose inputs use the existing character updates without advancing any boss. */
class ReunionCast {
  readonly group = new THREE.Group();
  private readonly francis: FrancisView;
  private readonly bat: BatView;
  private readonly lilith: LilithView;
  private readonly poseInputs = [new Francis(), new Bat(), new Lilith()] as const;
  private readonly feet: V3[];
  private readonly orientations: number[];
  private readonly turns = [0, 0, 0];
  private readonly reactions = [0, 0, 0];
  private readonly center: V3;
  private lastTime: number | null = null;

  constructor(game: Game, materials: Mats, private readonly home: boolean) {
    this.francis = new FrancisView(materials);
    this.bat = new BatView(materials);
    this.lilith = new LilithView(materials);
    this.group.add(this.francis.root, this.bat.root, this.lilith.root);
    this.group.visible = false;
    this.center = home ? GB_HOME : GB_FRIENDS;
    const fallback = home
      ? [10, 13, 16].map(z => v3(GB_HOME.x - 4, GB_HOME.y, GB_HOME.z + z - 12))
      : [2234, 2238, 2242].map(x => v3(x, GB_FRIENDS.y, 413));
    const prefix = home ? 'gb_friend_home_' : 'gb_friend_end_';
    this.feet = fallback.map((position, i) => {
      const body = game.level.colliders.find(c => c.id === prefix + i);
      return body ? v3(body.c.x, body.c.y - body.h.y, body.c.z) : position;
    });
    const restFacing = home ? [-.22, .28, -.28] : [.11, -.09, .15];
    this.orientations = this.feet.map((position, i) => yawTo(position, this.center) + restFacing[i]);

    for (const [i, input] of this.poseInputs.entries()) {
      input.pos = this.feet[i];
      input.prev = this.feet[i];
      input.floorY = this.feet[i].y;
      input.state = 'friend';
    }
  }

  update(game: Game, time: number, reducedMotion: boolean) {
    this.group.visible = game.flags.has(this.home ? GB_RECONCILED : GB_DEFEATED);
    if (!this.group.visible) {
      this.lastTime = null;
      return;
    }

    const elapsed = this.lastTime === null ? Infinity : time - this.lastTime;
    this.lastTime = time;
    const discontinuity = elapsed < 0 || elapsed > .2;
    const dt = discontinuity ? .5 : elapsed;
    const mix = 1 - Math.exp(-9 * dt);
    const player = game.player.pos;
    const nearby = Math.hypot(player.x - this.center.x, player.z - this.center.z) < 17;
    const line = nearby ? currentSpeech(game) : null;
    const speaker = names.findIndex(name => name === line?.who);
    const participant = speaker >= 0 || line?.who === 'You';
    const address = speaker >= 0 ? this.feet[speaker] : player;

    for (const [i, input] of this.poseInputs.entries()) {
      const isSpeaking = i === speaker;
      const attention = participant ? (isSpeaking ? player : address) : this.center;
      const relative = wrapAngle(yawTo(this.feet[i], attention) - this.orientations[i]);
      const turn = participant ? clamp(relative, -.90, .90) : 0;
      const listening = participant && !isSpeaking ? 1 : 0;
      this.turns[i] += (turn - this.turns[i]) * mix;
      this.reactions[i] += (listening - this.reactions[i]) * mix;
      const bodyShare = this.home ? [.38, .26, .56] : [.56, .36, .72];
      input.yaw = this.orientations[i] + this.turns[i] * bodyShare[i] * (reducedMotion ? .56 : 1);
      input.animT = reducedMotion || this.home ? 0 : time;
    }

    const speech = participant && !reducedMotion ? line : null;
    this.francis.update(this.poseInputs[0], dt, time, speech);
    this.bat.update(this.poseInputs[1], dt, time, speech);
    this.lilith.update(this.poseInputs[2], dt, reducedMotion || this.home ? 0 : time, speech);
    if (reducedMotion && speaker >= 0) {
      [this.francis, this.bat, this.lilith][speaker].face.show(line?.open ? 1 : 4);
    }

    // Keep the existing planted boot, toe and reconciliation mechanics. These
    // secondary joints are independent of the base rigs' speech poses.
    const amplitude = reducedMotion ? .32 : 1;
    this.francis.head.rotation.y = this.turns[0] * .36 * amplitude;
    this.francis.body.rotation.y = (this.home ? -.13 : -.04) + this.turns[0] * .08 * amplitude;
    this.francis.fore[0].rotation.y = (this.home ? -.28 : -.12) * (1 - this.reactions[0] * .53 * amplitude);
    this.bat.head.rotation.y = this.turns[1] * .47 * amplitude;
    for (const wing of this.bat.wings) {
      wing.a.rotation.x = -.09 - (this.home ? .14 : .05)
        + wing.s * this.turns[1] * this.reactions[1] * .18 * amplitude;
    }
    this.lilith.fore[1].rotation.y = (this.home ? .34 : .18) - .21 * this.reactions[2] * amplitude;
    this.lilith.wings[0].rotation.z = (this.home ? -.19 : -.08) + .20 * this.reactions[2] * amplitude;
    this.lilith.wings[1].rotation.z = this.home ? .16 : .065;
    this.lilith.tail[0].rotation.z = .14 * (this.home ? -1 : 1) + this.turns[2] * .16 * amplitude;
    for (const leg of this.lilith.legs) {
      leg.rotation.x = 0;
      leg.position.y = 1.045;
    }
  }
}

export class GreatBeyondEndingEnsemble {
  readonly group = new THREE.Group();
  private readonly terrace: ReunionCast;
  private readonly home: ReunionCast;
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(game: Game, materials: Mats) {
    this.terrace = new ReunionCast(game, materials, false);
    this.home = new ReunionCast(game, materials, true);
    this.group.add(this.terrace.group, this.home.group);
  }

  update(game: Game, time: number) {
    const reduced = this.reducedMotion?.matches ?? false;
    this.terrace.update(game, time, reduced);
    this.home.update(game, time, reduced);
  }
}
