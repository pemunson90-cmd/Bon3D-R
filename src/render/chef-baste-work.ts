import * as THREE from 'three/webgpu';
import { CK, CHEF_BASTE as chef, CHEF_HEAD_Y, CHEF_BASTE_DIALOGUE_FOCUS } from '../sim/coast-kitchen';
import type { Game } from '../sim/game';
import type { ActivityDef } from '../sim/expansion-types';
import type { HazardDef } from '../sim/level';
import { angleApproach, v3, type V3 } from '../sim/math';
import { at, box, cyl, merge, sph, torus } from './geo';

const flour = 0xefe2be, shade = 0xa99874, coat = 0x779990, skin = 0x91b29b;
const ink = 0x344946, metal = 0x788783, copper = 0xb68555, stain = 0xaa6d4d;
const material = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);

interface Arm {
  readonly shoulder: V3;
  readonly sleeve: THREE.Mesh;
  readonly forearm: THREE.Mesh;
  readonly hand: THREE.Group;
}
function arm(side: number): Arm {
  const hand = new THREE.Group();
  hand.add(mesh([
    at(box(.188, .112, .177, skin), 0, 0, 0),
    at(sph(.066, skin), -side * .091, .014, .030),
    ...[-.057, -.018, .022, .061].map(x => at(box(.029, .071, .062, 0xa4bfa2), x, .003, .099)),
  ]));
  return {
    shoulder: v3(side * .612, 1.54, .002), hand,
    sleeve: mesh([cyl(.127, .212, 1, 8, coat, 0x58796f)]),
    forearm: mesh([cyl(.074, .104, 1, 7, skin)]),
  };
}

const up = new THREE.Vector3(0, 1, 0), delta = new THREE.Vector3();
function segment(object: THREE.Object3D, a: V3, b: V3) {
  object.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  delta.set(b.x - a.x, b.y - a.y, b.z - a.z);
  object.scale.y = delta.length();
  object.quaternion.setFromUnitVectors(up, delta.normalize());
}
function setArm(a: Arm, elbow: V3, wrist: V3, pitch: number, turn = 0) {
  segment(a.sleeve, a.shoulder, elbow);
  segment(a.forearm, elbow, wrist);
  a.hand.position.set(wrist.x, wrist.y, wrist.z);
  a.hand.rotation.set(pitch, turn, 0);
}

type Work = 'order' | 'pass' | 'received' | 'stove' | 'wait' | 'pantry';
interface CookWork { kind: Work; aim: V3 }

export class ChefBasteWorkView {
  readonly group = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly mouth = mesh([box(.237, .047, .043, 0x4a3940)]);
  private readonly brow = mesh([box(.224, .045, .055, ink)]);
  private readonly guide = arm(-1);
  private readonly tool = arm(1);
  private readonly ladle: THREE.Mesh;
  private readonly docket: THREE.Mesh;
  private readonly breakfast?: ActivityDef;
  private readonly stove?: ActivityDef;
  private readonly hazards: readonly HazardDef[];
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private lastTime?: number;
  private wasAtPass = false;
  private acknowledgementEnd = -1;
  private hadMeal: boolean;

  constructor(game: Game, private readonly receivingDish: V3) {
    this.group.name = chef.name;
    this.group.position.set(chef.x, chef.y, chef.z);
    this.body.rotation.y = chef.yaw;
    this.breakfast = game.level.activities.find(a => a.id === 'ck_breakfast');
    this.stove = game.level.activities.find(a => a.id === 'ck_stove_round');
    this.hazards = game.level.hazards.filter(h => h.kind === 'steam' && h.id.startsWith('ck_steam_'));
    this.hadMeal = game.flags.has(CK.meal);

    this.body.add(mesh([
      at(cyl(.55, .74, 1.08, 9, coat, 0x516f65), 0, 1.01, 0),
      at(sph(.57, coat), 0, 1.46, -.012, 0, 0, 0, 1.18, .51, .80),
      at(box(.76, .91, .119, flour, shade), 0, .966, .461, -.10),
      at(box(.86, .112, .109, shade), 0, .536, .494),
      at(box(.23, .17, .049, 0xbfa47c), -.216, .856, .536, .06, 0, -.09),
      ...[-1, 1].flatMap(side => [
        at(box(.12, .289, .089, shade), side * .24, 1.492, .419, -.47, 0, side * .08),
        at(cyl(.126, .169, .42, 8, ink), side * .28, .29, -.018),
        at(box(.293, .167, .482, ink), side * .29, .110, .142, 0, side * .13),
      ]),
      ...[-.24, -.05, .13].map((x, i) => at(sph(.072 - i * .007, stain), x, .627 + i * .082, .530, 0, 0, 0, 1.2, .67, .17)),
    ]));
    this.head.position.set(0, CHEF_HEAD_Y, 0);
    this.head.add(mesh([
      at(sph(.401, skin, 0x678a78, 10, 8), 0, -.013, -.016, 0, 0, 0, .97, 1.103, .886),
      at(sph(.257, skin), .008, -.212, .159, 0, 0, 0, 1.04, .51, .76),
      at(sph(.107, 0x8aab90), .018, -.082, .335, 0, 0, 0, 1.04, .63, .88),
      at(cyl(.343, .368, .13, 10, flour, shade), 0, .272, -.053),
      at(cyl(.395, .309, .35, 10, flour, shade), 0, .449, -.056),
      ...[-.22, .003, .217].flatMap((x, i) => [
        at(sph(.188 - .009 * i, flour, 0xd5c49e), x, .595, -.046, 0, 0, .16 * x, 1.05, .72, 1.5),
        at(box(.036, .181, .030, 0xc9bc97), x * .9, .44, .266, 0, 0, -.19 * x),
      ]),
      ...[-1, 1].flatMap(side => [
        at(sph(.108, 0xc9d7ae), side * .151, .062, .288, 0, 0, 0, 1.04, .61, .47),
        at(sph(.047, ink), side * .153, .061, .337, 0, 0, 0, 1, 1, .56),
      ]),
      at(box(.207, .042, .054, ink), -.150, .176, .301, 0, 0, -.09),
    ]));
    this.brow.position.set(.148, .169, .303);
    this.brow.rotation.z = .22;
    this.mouth.position.set(.019, -.178, .348);
    this.head.add(this.brow, this.mouth);

    this.docket = mesh([
      at(box(.276, .335, .028, copper), 0, .026, .078, -.19),
      at(box(.212, .269, .017, flour), 0, .036, .092, -.21),
      ...[-.031, .020, .070].map(y => at(box(.143, .018, .017, shade), 0, y, .108)),
    ]);
    this.guide.hand.add(this.docket);
    this.ladle = mesh([
      at(cyl(.034, .042, .526, 7, copper), .014, 0, .258, Math.PI / 2),
      at(torus(.142, .024, metal, Math.PI * 2, 5, 9), .014, -.017, .553, Math.PI / 2),
      at(sph(.122, metal), .014, -.027, .553, 0, 0, 0, 1, .37, 1),
    ]);
    this.tool.hand.add(this.ladle);
    this.group.add(this.body);
    this.body.add(this.head);
    for (const a of [this.guide, this.tool]) this.body.add(a.sleeve, a.forearm, a.hand);
  }

  private work(game: Game, meal: boolean, atPass: boolean, time: number): CookWork {
    const current = game.activity;
    if (atPass) return { kind: 'pass', aim: this.receivingDish };
    if (meal && time < this.acknowledgementEnd) return { kind: 'received', aim: this.receivingDish };

    const stoveTarget = current && this.stove && current.id === this.stove.id ? this.stove.stages[current.stage]?.pos : undefined;
    if (stoveTarget) {
      const hazard = this.hazards.find(h => h.pos.x === stoveTarget.x && h.pos.z === stoveTarget.z);
      if (hazard && game.hazardHot[hazard.id] !== false) {
        return { kind: 'wait', aim: v3(hazard.pos.x, hazard.pos.y, hazard.pos.z - hazard.half.z - .80) };
      }
      return { kind: 'stove', aim: stoveTarget };
    }
    if (game.flags.has(CK.pantry)) {
      const stages = this.stove?.stages;
      return { kind: 'pantry', aim: !meal ? this.receivingDish : stages?.[stages.length - 1]?.pos ?? this.receivingDish };
    }
    if (!meal) return { kind: 'order', aim: this.receivingDish };
    return { kind: 'stove', aim: this.stove?.stages[0]?.pos ?? this.receivingDish };
  }

  update(game: Game, time: number) {
    const task = game.activity;
    const stages = this.breakfast?.stages;
    const pass = stages?.[stages.length - 1];
    const p = game.player.pos;
    const atPass = !!pass && !!task && !!this.breakfast && task.id === this.breakfast.id && task.stage === this.breakfast.stages.length - 1
      && Math.hypot(p.x - pass.pos.x, p.z - pass.pos.z) < 5
      && Math.abs(p.y - pass.pos.y) < 2.6;
    const meal = game.flags.has(CK.meal);
    if (this.lastTime !== undefined && time < this.lastTime) this.acknowledgementEnd = -1;
    if (!meal) this.acknowledgementEnd = -1;
    if (meal && !this.hadMeal && this.wasAtPass && pass
      && Math.hypot(p.x - pass.pos.x, p.z - pass.pos.z) <= pass.radius + .5
      && Math.abs(p.y - pass.pos.y) < 2.6) this.acknowledgementEnd = time + 1.15;
    this.hadMeal = meal;
    this.wasAtPass = atPass;

    const reduced = this.reducedMotion?.matches ?? false;
    const dialogue = game.mode === 'dialogue' ? game.dialogue : null;
    const line = dialogue?.lines[dialogue.i];
    const speaks = line?.who === chef.name;
    const shown = dialogue?.shown ?? 0;
    const reading = line?.who === chef.name && shown < line.text.length;
    const work = this.work(game, meal, atPass, time);
    const withinGreeting = Math.hypot(p.x - chef.x, p.z - chef.z) < 4.4 && Math.abs(p.y - chef.y) < 2.6;
    const greeting = work.kind === 'pantry' && game.mode === 'play' && withinGreeting;
    const target = greeting ? p : work.aim;
    const toward = speaks ? CHEF_BASTE_DIALOGUE_FOCUS.yaw : Math.atan2(target.x - chef.x, target.z - chef.z);
    const dt = this.lastTime === undefined ? .1 : Math.max(0, Math.min(.1, time - this.lastTime));
    this.lastTime = time;
    this.body.rotation.y = speaks || reduced ? toward : angleApproach(this.body.rotation.y, toward, dt * 5);

    const upToPass = work.kind === 'pass' || work.kind === 'received';
    this.head.rotation.x = speaks ? -.025 : upToPass ? -.21 : work.kind === 'wait' ? .10 : .045;
    this.head.rotation.z = speaks ? (reading && !reduced ? .035 * Math.sin(shown * .32) : -.045) : 0;
    this.brow.rotation.z = work.kind === 'wait' && !speaks ? -.36 : .22;
    this.mouth.scale.y = reading ? (reduced || Math.floor(shown / 3) % 2 === 0 ? 1.95 : 1.12) : 1;

    const salute = greeting && !reduced ? .068 * Math.sin(game.time * 4.4) : 0;
    const guideHigh = speaks || greeting || work.kind === 'received' || work.kind === 'wait';
    this.docket.visible = !guideHigh && (work.kind === 'order' || work.kind === 'pass');
    const palm = guideHigh ? v3(-.80, 1.55 + salute, .58) : this.docket.visible
      ? v3(-.36, 1.16, .531) : v3(-.63, .99, .22);
    setArm(this.guide, v3(-.76, 1.17, .245), palm, guideHigh ? -.96 : -.27, guideHigh ? -.24 : 0);

    const stowed = speaks || greeting || work.kind === 'wait' || work.kind === 'received';
    const brace = stowed ? v3(.64, 1.02, .38) : work.kind === 'stove'
      ? v3(.66, 1.33, .88) : v3(.64, 1.58, .74);
    setArm(this.tool, v3(.78, 1.19, .28), brace, stowed ? .75 : upToPass ? -.47 : .12, stowed ? .5 : -.16);
  }
}
