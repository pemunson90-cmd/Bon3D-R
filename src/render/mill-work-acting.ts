import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { sortingFanTimberView } from '../sim/forest-sorting-fan-timber';
import { MILL_BEAM_STAGED, millFreightPose, type MillFreightPose } from '../sim/forest-timber-mill-freight';
import { terrainHeight } from '../sim/terrain';
import { lerp, smooth, type V3 } from '../sim/math';
import { at, box, cyl, merge, sph } from './geo';
import { gripJointBend } from './bon-grip-pose';

const wood = 0x664533, iron = 0x394742, brass = 0xc39b58, paper = 0xe0c79b;
const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
const up = new THREE.Vector3(0, 1, 0);
const poseAngles = new THREE.Euler(0, 0, 0, 'YXZ');
const posePoint = new THREE.Vector3();

function timberPoint(pose: MillFreightPose, x: number, y: number, z: number, out: THREE.Vector3) {
  poseAngles.set(pose.pitch, pose.yaw, 0, 'YXZ');
  return out.set(x, y, z).applyEuler(poseAngles).add(pose.pos);
}

function groundAt(level: Level, terrainIds: readonly string[], x: number, z: number) {
  let highest: number | null = null;
  for (const id of terrainIds) {
    const terrain = level.colliders.find(c => c.id === id)?.terrain;
    const y = terrain ? terrainHeight(terrain, x, z) : null;
    if (y !== null) highest = highest === null ? y : Math.max(highest, y);
  }
  return highest;
}

class Workhand {
  readonly group = new THREE.Group();
  private readonly trunk = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly arms = [-1, 1].map(side => ({ side, joint: new THREE.Group(), elbow: new THREE.Group() }));
  private readonly footRig = [-1, 1].map(side => ({ side, hip: new THREE.Group(), knee: new THREE.Group() }));
  private readonly target = new THREE.Vector3();

  constructor(coat: number, hat: number) {
    const skin = 0x9ea887;
    this.trunk.add(mesh([
      at(box(.61, .60, .34, coat), 0, .33, 0),
      at(box(.38, .45, .071, wood), 0, .26, .19),
      at(box(.32, .07, .087, brass), 0, .13, .235),
    ]));
    this.head.position.set(0, .76, .015);
    this.head.add(mesh([
      sph(.216, skin),
      ...[-1, 1].map(s => at(sph(.037, iron), s * .073, .035, .199)),
      at(box(.12, .030, .06, iron), 0, -.083, .179),
      at(cyl(.276, .276, .062, 8, hat), 0, .164, .039),
      at(cyl(.183, .232, .17, 8, coat), 0, .246, 0),
      at(box(.255, .044, .09, brass), 0, .205, .194),
    ]));
    this.trunk.add(this.head);
    for (const arm of this.arms) {
      arm.joint.position.set(.324 * arm.side, .54, .045);
      arm.elbow.position.y = -.37;
      arm.joint.add(mesh([at(cyl(.106, .078, .37, 6, coat), 0, -.182, 0)]), arm.elbow);
      arm.elbow.add(mesh([
        at(cyl(.076, .065, .39, 6, coat), 0, -.195, 0),
        at(box(.147, .113, .128, wood), 0, -.40, .012),
      ]));
      this.trunk.add(arm.joint);
    }
    for (const leg of this.footRig) {
      leg.hip.position.x = leg.side * .19;
      leg.knee.position.y = -.35;
      leg.hip.add(mesh([at(cyl(.095, .081, .35, 7, iron), 0, -.175, 0)]), leg.knee);
      leg.knee.add(mesh([
        at(cyl(.08, .076, .34, 7, iron), 0, -.17, 0),
        at(box(.23, .127, .32, wood), 0, -.31, .061),
      ]));
      this.group.add(leg.hip);
    }
    this.group.add(this.trunk);
  }

  pose(load: number, mark: number, grip: THREE.Vector3 | null, left: THREE.Vector3 | null, reduced: boolean) {
    const amplitude = reduced ? .58 : 1;
    const sink = (.06 + .13 * load) * amplitude;
    this.trunk.position.set(0, .70 - sink, .06 + .15 * load);
    this.trunk.rotation.set((.10 + .35 * load) * amplitude, 0, -.08 * mark * amplitude);
    this.head.rotation.x = (.13 - .23 * mark) * amplitude;
    this.head.rotation.y = .19 * mark * amplitude;
    for (const leg of this.footRig) {
      leg.hip.position.y = this.trunk.position.y;
      const plant = gripJointBend(.026 - leg.hip.position.y, -leg.side * .12, .35, .34);
      leg.hip.rotation.x = plant.shoulder;
      leg.knee.rotation.x = plant.elbow;
    }

    for (const [i, arm] of this.arms.entries()) {
      // Only a reachable timber corner or handle replaces the working rest.
      // The worker yields the timber as soon as the contact passes the stance.
      const contact = i ? grip : left;
      let reach = 0;
      if (contact) {
        this.target.copy(contact);
        this.trunk.worldToLocal(this.target).sub(arm.joint.position);
        reach = smooth((.79 - this.target.length()) / .105);
      }
      const { x, y, z } = this.target;
      const bend = gripJointBend(y, Math.hypot(x, z), .37, .43);
      arm.joint.rotation.set(lerp(-.35 - mark * .43, bend.shoulder, reach),
        lerp(arm.side * .08, Math.atan2(x, z), reach), lerp(arm.side * .22, 0, reach), 'YXZ');
      arm.elbow.rotation.x = lerp(1.08 + .20 * load, bend.elbow, reach);
    }
  }
}

class BeamLanding {
  readonly group = new THREE.Group();
  private readonly worker: Workhand;
  private readonly lever = new THREE.Group();
  private readonly link = mesh([cyl(.052, .052, 1, 7, brass)]);
  private readonly handle = new THREE.Vector3();
  private readonly cargo = new THREE.Vector3();
  private readonly hinge = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();

  constructor(readonly frame: MillFreightPose, y: number, private readonly dock: boolean) {
    const side = dock ? -1 : 1;
    this.worker = new Workhand(dock ? 0x47596a : 0x4d644f, dock ? 0x788d9d : 0x939878);
    const stance = timberPoint(frame, side * 1.23, 0, dock ? .64 : -.38, new THREE.Vector3());
    this.worker.group.position.set(stance.x, y, stance.z);
    this.worker.group.rotation.y = frame.yaw - side * Math.PI / 2;

    // The rocker is fixed to a separate side post. The bottom pin stays
    // behind the existing stop; the original chock and beam never move here.
    const pivot = timberPoint(frame, side * 1.29, 0, dock ? 1.33 : -.94, new THREE.Vector3());
    this.lever.position.set(pivot.x, y + .83, pivot.z);
    this.lever.rotation.y = frame.yaw;
    this.lever.add(mesh([
      at(box(.105, .78, .11, iron), 0, .37, 0),
      at(cyl(.075, .075, .33, 7, brass), 0, .73, 0, 0, 0, Math.PI / 2),
      at(box(.32, .16, .09, paper), 0, .53, .07),
    ]));
    this.hinge.set(pivot.x, y + .22, pivot.z);
    this.group.add(this.worker.group, this.lever, this.link, mesh([
      at(box(.22, .83, .24, wood), pivot.x, y + .41, pivot.z),
      at(box(.29, .12, .30, iron), pivot.x, y + .06, pivot.z),
    ]));
  }

  update(pose: MillFreightPose | null, travel: THREE.Vector3 | null, staged: boolean, reduced: boolean) {
    // The stock must advance down this fixture, even if an explicit return
    // only moved it a few inches on the frame we observed.
    const moving = !!travel && travel.x * Math.sin(this.frame.yaw) + travel.z * Math.cos(this.frame.yaw) > .001;
    const gap = pose ? Math.hypot(pose.pos.x - this.frame.pos.x, pose.pos.z - this.frame.pos.z) : Infinity;
    const approach = smooth(1 - gap / (this.dock ? 6.8 : 3.1));
    const preparing = !this.dock && !staged && approach > .9;
    const receiving = this.dock && (staged || moving && approach > 0);
    const transfer = moving && approach > 0;
    const mark = this.dock ? (staged ? .62 : approach) : preparing ? .22 : approach;
    const load = transfer ? .39 + .52 * approach : receiving ? .36 + .38 * approach : preparing ? .48 : .12;
    const down = this.dock ? (staged ? .73 : transfer ? .43 * approach : 0) : transfer ? .75 : 0;
    this.lever.rotation.x = (this.dock ? -.32 : .36) - down;
    this.lever.localToWorld(this.handle.set(0, .73, 0));
    this.lever.localToWorld(this.direction.set(0, .34, 0));
    this.link.position.copy(this.hinge).lerp(this.direction, .5);
    this.direction.sub(this.hinge);
    this.link.scale.y = this.direction.length();
    this.link.quaternion.setFromUnitVectors(up, this.direction.normalize());
    if (pose) timberPoint(pose, (this.dock ? -1 : 1) * .43, .47, this.dock ? .49 : -.43, this.cargo);

    this.worker.pose(load, mark, pose && (preparing || receiving || transfer) ? this.cargo : null,
      (preparing || receiving || transfer) ? this.handle : null, reduced);
  }
}

function berthFrame(level: Level, id: 'mill' | 'tram'): MillFreightPose | null {
  const left = level.colliders.find(c => c.id === 'wood_mill_beam_rail_' + id + '_-1');
  const right = level.colliders.find(c => c.id === 'wood_mill_beam_rail_' + id + '_1');
  if (!left || !right) return null;
  // Undo Builder.ramp's half-thickness offset after averaging the two
  // lateral rails. This recovers the cargo origin used to author both rails.
  return {
    pos: {
      x: (left.c.x + right.c.x) / 2 + left.sp * left.sy * left.h.y,
      y: (left.c.y + right.c.y) / 2 + left.cp * left.h.y,
      z: (left.c.z + right.c.z) / 2 + left.sp * left.cy * left.h.y,
    },
    pitch: left.pitch, yaw: left.yaw,
  };
}

export class MillWorkActingView {
  readonly group = new THREE.Group();
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly fan = new Workhand(0x6a5746, 0xaaa183);
  private readonly landings: BeamLanding[] = [];
  private readonly timber = new THREE.Vector3();
  private readonly travel = new THREE.Vector3();
  private readonly latch = new THREE.Vector3();
  private lastBeam: V3 | null = null;
  private lastTime = 0;
  private moving = false;
  private readonly squareHome: V3 | undefined;

  constructor(level: Level) {
    const shed = level.colliders.find(c => c.id === 'mw_fan_shed_floor');
    this.squareHome = level.colliders.find(c => c.id === 'mw_fan_job_square_cradle')?.c;
    this.fan.group.visible = !!shed;
    if (shed) {
      this.fan.group.position.set(595.23, shed.c.y + shed.h.y, -255.72);
      this.fan.group.rotation.y = Math.PI;
      this.group.add(this.fan.group);
    }
    for (const id of ['mill', 'tram'] as const) {
      const frame = berthFrame(level, id);
      if (!frame) continue;
      const dock = id === 'tram';
      const foot = timberPoint(frame, dock ? -1.23 : 1.23, 0, dock ? .64 : -.38, posePoint);
      const y = groundAt(level, ['wood_mill_ground', 'wood_country_ground'], foot.x, foot.z);
      if (y === null) continue;
      const stage = new BeamLanding(frame, y, dock);
      this.landings.push(stage);
      this.group.add(stage.group);
    }
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    if (title || game.deadT > 0) {
      this.lastBeam = null;
      this.moving = false;
      if (title) return;
    }

    const reduced = this.reducedMotion?.matches ?? false;
    const fan = sortingFanTimberView(game);
    if (fan) {
      const round = fan.roundTravel > .015;
      const squareMoved = this.squareHome && Math.hypot(fan.square.pos.x - this.squareHome.x, fan.square.pos.z - this.squareHome.z) > .09;
      const square = !round && !!squareMoved && !fan.received && !fan.ready;
      const selected = round ? fan.round : fan.square;
      const local = Math.hypot(selected.pos.x - fan.gauge.x, selected.pos.z - fan.gauge.z) < 3;
      if (round) timberPoint(selected, -.265, .54, -.98, this.timber);
      else timberPoint(selected, -.194, .39, .77, this.timber);
      this.latch.set(fan.gauge.x + .76, fan.gauge.y + .47, fan.gauge.z + .27);
      this.fan.pose(round || square && local ? .62 : .23, round ? .77 : square && local ? .42 : .18,
        game.deadT <= 0 && (round || square && local) ? this.timber : null, this.latch, reduced);
    }

    const pose = game.deadT > 0 ? null : millFreightPose(game);
    const elapsed = game.time - this.lastTime;
    if (!pose || !this.lastBeam || elapsed < 0) this.moving = false;
    else if (elapsed > 0) {
      this.travel.set(pose.pos.x - this.lastBeam.x, 0, pose.pos.z - this.lastBeam.z);
      const distance = this.travel.length();
      this.moving = game.mode === 'play' && distance > .001 && distance <= .22 + elapsed * 6.2;
    }
    this.lastTime = game.time;
    this.lastBeam = pose ? { ...pose.pos } : null;
    for (const landing of this.landings) landing.update(pose, this.moving ? this.travel : null, game.flags.has(MILL_BEAM_STAGED), reduced);
  }
}
