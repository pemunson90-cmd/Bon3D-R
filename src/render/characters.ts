// Characters, second pass (PDD §7.2 asset manifest, §7.3 animation). Everything is still built in code:
// lathed and swept bodies, a painted texture atlas per character for clothing detail, and face plates
// that swap for expressions and for talking. Poses are driven procedurally from simulation state.
import { finalSkull } from './final-skull';
import { attachSkullHolder } from './skull-holder-acting';
import { STRIDE_RADIANS } from '../sim/locomotion';
import { BonPersonality } from './bon-personality';
import { RecoveryAct, spareRibMesh } from './recovery-act';
import type { BonState } from './bon-state';
import { BonGait } from './bon-gait';
import { BonSkullAttachment } from './bon-skull-attachment';
import * as THREE from 'three/webgpu';
import { box, cyl, sph, cone, torus, at, merge, shade, paint } from './geo';
import { Atlas, Face, fit, skin, place, lathe, tube, blob, capsule, eye, brow, mouth, faceBase, spiral, arcEye } from './model';
import { C } from './props';
import { originalArm, type ArmRig } from './arms';
import { Game } from '../sim/game';
import { Francis, Bat, Lilith, Boss } from '../sim/bosses';
import { lerp, clamp, smooth, wrapAngle } from '../sim/math';
import { TUNE } from '../sim/player';
import { backhandPose } from '../sim/arms-combat';
import { heelDropPose } from '../sim/strike-motor';
import { BonGripActing, gripJointBend } from './bon-grip-pose';
import { setGripHandPoint } from './bon-grip-sockets';
import { BonWingActing, boneWingPose } from './bon-wing-acting';
import { BonBallastActing } from './bon-ballast-acting';
import { francisActingPose } from './francis-reunion-pose';
import { LilithActing } from './lilith-reunion-pose';
import { batActingPose } from './bat-reunion-pose';
import { BON_FORM_SECONDS, BON_REV_ACCENT_SECONDS, bonGroundedFormPose, bonRevPose } from './bon-locomotion-pose';
import { CART_BODY_BOXES, RAIL_HALF_GAUGE } from '../sim/cart';
import { fitFrankenCart, type FrankenCartArt } from './franken-line-cart-acting';
export { CART_RIDER_HEIGHT, RAIL_HALF_GAUGE, RAIL_HEIGHT } from '../sim/cart';

export interface Mats { vc: THREE.Material; vc2: THREE.Material; glow: THREE.Material }
/** Who is talking right now, and whether their mouth is open this instant. */
export interface Speech { who: string; open: boolean }

export function playerCameraOpacity(distance: number, upright: boolean, legacyPop = false): number {
  const opacity = smooth(upright ? (distance - 0.55) / 1.25 : (distance - 0.42) / 1.16);
  // The old cutoff made the hero disappear completely. A sudden dim keeps their outline readable.
  return legacyPop && distance < 1.15 ? Math.min(opacity, 0.32) : opacity;
}

const mk = (parts: THREE.BufferGeometry[], mat: THREE.Material): THREE.Mesh => new THREE.Mesh(merge(parts), mat);
const grp = (...kids: THREE.Object3D[]): THREE.Group => { const g = new THREE.Group(); for (const k of kids) g.add(k); return g; };
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const dampAngle = (a: number, b: number, rate: number, dt: number) => a + wrapAngle(b - a) * (1 - Math.exp(-rate * dt));
const bone = (g: THREE.BufferGeometry) => paint(g, 0xf2ebd4, 0xb5a988);
type P3 = { x: number; y: number; z: number };
/** Put a simulated body where it is between its last two steps (a teleport is not interpolated). */
function between(root: THREE.Object3D, prev: P3, pos: P3, alpha: number, dy = 0) {
  const a = Math.hypot(pos.x - prev.x, pos.y - prev.y, pos.z - prev.z) > 2.5 ? 1 : alpha;
  root.position.set(prev.x + (pos.x - prev.x) * a, prev.y + (pos.y - prev.y) * a + dy, prev.z + (pos.z - prev.z) * a);
}
const gold = (g: THREE.BufferGeometry) => paint(g, 0xf4c84e, 0x8a6424);

// ───────────────────────── The protagonist ─────────────────────────
function ribcage(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const Y = [0.27, 0.17, 0.07, -0.03, -0.13, -0.22], RX = [0.2, 0.27, 0.31, 0.32, 0.3, 0.25], RZ = [0.2, 0.25, 0.28, 0.29, 0.27, 0.23];
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) {
    const end = i < 4 ? 0.94 : 0.66;                       // the lowest ribs float free at the front
    const pts: number[][] = [];
    for (let k = 0; k <= 6; k++) { const t = (k / 6) * end * Math.PI; pts.push([s * RX[i] * Math.sin(t), Y[i] - 0.08 * (t / Math.PI) - 0.02 * Math.sin(t), -RZ[i] * Math.cos(t) + 0.02]); }
    parts.push(bone(tube(pts, [.042, .036, .028, .034, .022], 7, 3)));
  }
  // The upper facets catch the key light as each vertebra comes over the wheel.
  // Shaded discs and tapering processes keep the spine legible from the rear.
  for (let i = 0; i < 7; i++) {
    const y = -.28 + i * .105;
    const z = -.185 - Math.sin(i * Math.PI / 6) * .04;
    parts.push(bone(place(lathe([[.005,-.042],[.064,-.035],[.048,0],[.061,.036],[.009,.044]], 8), 0, y, z)));
    if (i !== 6) parts.push(at(cyl(.043,.046,.034,8,0xa58764,0x776152),0,y+.052,z));
    parts.push(bone(tube([[0,y,z],[0,y-.019,z-.069],[0,y-.042,z-.114]], [.044,.028,.012],6,2)));
    for (const side of [-1,1]) {
      parts.push(bone(tube([[0,y,z],[side*.053,y+.012,z-.029],[side*.091,y+.027,z-.026]], [.032,.024,.016],5,2)));
    }
  }
  parts.push(bone(place(new THREE.CylinderGeometry(0.062, 0.03, 0.36, 6), 0, 0.055, 0.262, -0.29, 0, 0, 1, 1, 0.45)));
  parts.push(bone(place(blob(0.075, 0.05, 0.03, 6, 5), 0, 0.235, 0.215, -0.29)));
  for (const s of [1, -1]) {
    parts.push(bone(tube([[0, 0.27, 0.27], [s * 0.16, 0.31, 0.2], [s * 0.3, 0.3, 0.02]], [0.03, 0.026, 0.034], 5, 3)));
    parts.push(bone(place(blob(.105, .137, .038, 9, 6), s*.235, .164, -.208, .2, s*.5, 0)));
    parts.push(bone(tube([[s*.147,.214,-.253],[s*.23,.203,-.252],[s*.32,.257,-.184]], [.014,.025,.032], 6, 2)));
    parts.push(bone(tube([[s*.25,.21,-.211],[s*.31,.29,-.121],[s*.31,.30,.01]], [.034,.041,.032], 7, 2)));
    parts.push(bone(place(blob(0.05, 0.05, 0.05, 6, 5), s * 0.31, 0.3, 0.01)));
  }
  parts.push(bone(place(new THREE.CylinderGeometry(0.04, 0.05, 0.07, 6), 0.01, 0.43, -0.18, 0, 0, 0.15)));
  parts.push(bone(place(new THREE.CylinderGeometry(0.036, 0.04, 0.06, 6), 0.026, 0.5, -0.175, 0, 0, 0.3)));
  return parts;
}

function heroWing(): { arm: THREE.BufferGeometry; fore: THREE.BufferGeometry } {
  const arm = merge([bone(tube([[0, 0, 0], [0.26, 0.04, 0], [0.5, 0, 0]], [0.045, 0.034, 0.04], 5, 2)), bone(place(blob(0.06, 0.06, 0.06, 6, 5), 0.5, 0, 0))]);
  const tips: number[][] = [[1.0, 0, -0.06], [0.84, 0, -0.52], [0.46, 0, -0.78]];
  const parts: THREE.BufferGeometry[] = [bone(tube([[0, 0, 0], [0.3, 0.03, 0], [0.6, 0, 0]], [0.04, 0.03, 0.03], 5, 2))];
  for (const t of tips) parts.push(bone(tube([[0.6, 0, 0], [(0.6 + t[0]) / 2, 0.02, t[2] / 2], t], [0.026, 0.02, 0.012], 4, 2)));
  // The membrane cups between each pair of spread fingers. Alternating
  // folds and a ragged trailing edge share the original wrist draw call.
  const points: number[] = [], colors: number[] = [];
  const root = new THREE.Color(0x421936), light = new THREE.Color(0xc65561), edge = new THREE.Color(0x601e36);
  const all = [...tips, [-.08, 0, -.5]];
  points.push(0, -.008, 0, .6, -.008, 0, 1, -.008, -.06);
  colors.push(root.r, root.g, root.b, root.r, root.g, root.b, edge.r, edge.g, edge.b);
  const cell = (i: number, u: number, v: number) => {
    const a = all[i], b = all[i + 1];
    const fold = Math.sin(Math.PI * u);
    const cut = .17 * fold + .067 * Math.pow(Math.sin(3 * Math.PI * u), 6);
    const reach = v * (1 - cut * v);
    const bulge = Math.sin(Math.PI * v) * fold;
    points.push(lerp(a[0], b[0], u) * reach,
      -.008 - .096 * bulge + .018 * Math.sin(3 * Math.PI * u) * v,
      lerp(a[2], b[2], u) * reach);
    const tint = root.clone().lerp(light, .35 * fold + .65 * bulge).lerp(edge, v ** 6);
    colors.push(tint.r, tint.g, tint.b);
  };
  for (let i = 0; i < all.length - 1; ++i) {
    for (let j = 0; j < 8; ++j) for (let k = 0; k < 4; ++k) {
      const u = j / 8, v = k / 4;
      if (k) { cell(i,u,v); cell(i,u,v+.25); cell(i,u+.125,v); }
      cell(i,u+.125,v); cell(i,u,v+.25); cell(i,u+.125,v+.25);
    }
  }
  const mem = new THREE.BufferGeometry();
  mem.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  mem.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  mem.computeVertexNormals();
  parts.push(mem);
  return { arm, fore: merge(parts) };
}

export class PlayerView {
  root = new THREE.Group();
  torso = new THREE.Group();
  pelvis = new THREE.Group();
  swordPivot = new THREE.Group();
  ribs: THREE.Mesh; lumbar: THREE.Mesh; pelvisMesh: THREE.Mesh; sword: THREE.Mesh; kiss: THREE.Mesh; bundle: THREE.Mesh;
  legs: { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group }[] = [];
  private readonly gait = new BonGait();
  private readonly personality = new BonPersonality();
  private readonly recovery = new RecoveryAct();
  spareRib: THREE.Mesh;
  wings: { root: THREE.Group; fore: THREE.Group; side: number }[] = [];
  arms: ArmRig[] = [];
  skull: THREE.Group;
  private readonly skullAttachment = new BonSkullAttachment();
  visRoll = 0; lastRoll = 0; walk = 0; rb = 0; heading = 0; standK = 0; lastForm = '';
  assembleT = 0; idleT = 0; showK = 0;
  private readonly wingActing = new BonWingActing();
  readonly ballastActing: BonBallastActing;
  private startStandK = 0;
  private legK = 0;
  private bundleK = 1;
  private startLegK = 0;
  private startBundleK = 1;
  private groundedAssembly = false;
  private lastBoostT = 0;
  private revT = 0;
  private revStrength = 0;
  private readonly gripPoint = new THREE.Vector3();
  private readonly gripEuler = new THREE.Euler();
  private readonly gripRotation = new THREE.Quaternion();
  private readonly gripActing = new BonGripActing();
  private assemblyPose = [this.torso, this.pelvis, this.swordPivot].map(part => ({
    part, position: new THREE.Vector3(), rotation: new THREE.Quaternion(),
  }));
  private fadeMaterials: THREE.Material[];

  constructor(m: Mats) {
    // The hero owns the materials whose opacity changes. Other characters and the cart stay opaque.
    m = { vc: m.vc.clone(), vc2: m.vc2.clone(), glow: m.glow.clone() };
    this.fadeMaterials = Object.values(m);
    for (const mat of this.fadeMaterials) mat.alphaHash = true;
    this.ribs = mk(ribcage(), m.vc);
    this.spareRib = spareRibMesh(m.vc);
    this.torso.add(this.spareRib);
    this.kiss = mk([at(sph(0.06, 0xf03a58, 0xa01a34, 7, 5), -0.036, 0.1, 0.33, 0, 0, 0.3, 1.3, 0.62, 0.4), at(sph(0.06, 0xf03a58, 0xa01a34, 7, 5), 0.036, 0.1, 0.33, 0, 0, -0.3, 1.3, 0.62, 0.4),
      at(sph(0.05, 0xd02a48, 0x90162c, 7, 5), 0, 0.075, 0.33, 0, 0, 0, 1.5, 0.55, 0.4)], m.glow);
    const femur = () => bone(place(lathe([[0.001, 0], [0.058, 0.01], [0.07, 0.05], [0.045, 0.1], [0.035, 0.34], [0.05, 0.4], [0.066, 0.43], [0.03, 0.46], [0.001, 0.47]], 7), 0, 0, 0, Math.PI));
    this.bundle = mk([place(femur(), 0.17, 0.24, -0.31, 0, 0, 0.7), place(femur(), -0.17, 0.24, -0.33, 0, 0, -0.7)], m.vc);
    this.torso.add(this.ribs, this.kiss, this.bundle);
    this.skull=finalSkull(m.vc);this.torso.add(this.skull);
    this.ballastActing = new BonBallastActing(this.torso, m.vc);
    for (const side of [-1,1]) {
      const arm=originalArm(m.vc,side);arm.shoulder.position.set(side*.35,.29,.01);
      this.torso.add(arm.shoulder);this.arms.push(arm);
    }
    const wg = heroWing();
    for (const side of [1, -1]) {
      const fore = grp(new THREE.Mesh(wg.fore, m.vc2)); fore.position.x = 0.5;
      const root = grp(new THREE.Mesh(wg.arm, m.vc2), fore);
      root.position.set(0.1 * side, 0.18, -0.24); root.scale.x = side;
      this.torso.add(root); this.wings.push({ root, fore, side });
    }
    // pelvis + sword (the hilt is buried in the pelvis; only the guard and the blade show, blade forward)
    this.pelvisMesh = mk([
      bone(place(blob(0.2, 0.17, 0.07, 8, 6), -0.15, 0.04, -0.02, 0.25, 0.5, 0.25)), bone(place(blob(0.2, 0.17, 0.07, 8, 6), 0.15, 0.04, -0.02, 0.25, -0.5, -0.25)),
      bone(place(new THREE.BoxGeometry(0.13, 0.2, 0.09), 0, 0.03, -0.11, -0.2)),
      bone(tube([[-0.17, -0.07, 0.05], [-0.08, -0.14, 0.11], [0, -0.16, 0.13], [0.08, -0.14, 0.11], [0.17, -0.07, 0.05]], 0.032, 5, 2)),
      bone(place(blob(0.066, 0.066, 0.066, 7, 5), -0.2, -0.08, 0)), bone(place(blob(0.066, 0.066, 0.066, 7, 5), 0.2, -0.08, 0))], m.vc);
    this.lumbar = mk([0, 1, 2].map(i => bone(place(new THREE.CylinderGeometry(0.062, 0.068, 0.075, 7), 0, 0.14 + i * 0.1, -0.1))), m.vc);
    this.sword = mk([
      gold(tube([[-0.22, 0.06, 0.0], [-0.1, 0.005, 0.025], [0, -0.01, 0.03], [0.1, 0.005, 0.025], [0.22, 0.06, 0.0]], [0.04, 0.03, 0.042, 0.03, 0.04], 5, 2)),
      gold(place(blob(0.052, 0.052, 0.052, 6, 5), -0.22, 0.06, 0)), gold(place(blob(0.052, 0.052, 0.052, 6, 5), 0.22, 0.06, 0)),
      gold(place(new THREE.BoxGeometry(0.11, 0.055, 0.09), 0, 0, 0.07)),
      place(paint(new THREE.ConeGeometry(0.078, 1.2, 4), 0xf4f8ff, 0x93a0b4), 0, 0, 0.7, Math.PI / 2, 0, 0, 1, 1, 0.3),
      place(paint(new THREE.BoxGeometry(0.018, 0.012, 0.74), 0x7f8a9b), 0, 0.015, 0.5), place(paint(new THREE.BoxGeometry(0.018, 0.012, 0.74), 0x7f8a9b), 0, -0.015, 0.5)], m.vc);
    this.swordPivot.add(this.sword); this.swordPivot.position.set(0, -0.02, 0.1); this.sword.rotation.x = -0.16;
    this.pelvis.add(this.pelvisMesh, this.lumbar, this.swordPivot);
    for (const side of [1, -1]) {
      const shin = mk([bone(tube([[0, 0, 0], [0.005, -0.21, 0.012], [0, -0.42, 0]], [0.036, 0.03, 0.03], 5, 2)), bone(tube([[0.04 * side, -0.03, -0.01], [0.045 * side, -0.4, -0.01]], 0.016, 4, 2)),
        bone(place(blob(0.058, 0.058, 0.058, 6, 5), 0, 0, 0)), bone(place(blob(0.05, 0.045, 0.06, 6, 5), 0, -0.43, 0)),
        bone(place(blob(.043,.052,.026,7,5),0,.001,.041))], m.vc);
      const toes = [bone(place(blob(.059,.044,.077,8,5),0,-.006,.012))];
      for (let i = -2; i <= 2; ++i) {
        const x = i * .038;
        const length = .225 - .014 * (side * i + 2);
        const tip = x * 1.17;
        toes.push(bone(tube([[x*.27,0,.012],[x,-.017,.087],[tip,-.024,length]], [.022,.015,.019], 5, 2)));
        toes.push(bone(place(blob(.021,.024,.034,6,4),tip,-.026,length+.018)));
      }
      const ankle = grp(mk(toes,m.vc)); ankle.position.y = -.43;
      const knee = grp(shin,ankle); knee.position.y = -.46;
      const hip = grp(new THREE.Mesh(femur(), m.vc), knee); hip.position.set(0.17 * side, 0.5, 0);
      this.root.add(hip); this.legs.push({ hip, knee, ankle });
    }
    this.root.add(this.torso, this.pelvis);
  }

  fadeNearCamera(distance: number, upright: boolean, legacyPop = false) {
    const opacity = playerCameraOpacity(distance, upright, legacyPop);
    for (const mat of this.fadeMaterials) mat.opacity = opacity;
    if (opacity === 0) this.root.visible = false;
  }

  update(g: BonState, dt: number, alpha: number, time: number, sp0: Speech | null = null, occupied = false) {
    this.recovery.clear();
    const p = g.player;
    const has = (id: string) => g.bones.has(id);
    const jumpedLocation = this.lastForm !== '' && Math.hypot(
      p.pos.x - this.root.position.x, p.pos.y - this.root.position.y, p.pos.z - this.root.position.z,
    ) > 2.5;
    between(this.root, p.prev, p.pos, alpha);
    const upright = p.form === 'upright';
    const wet = p.diveState !== null;
    const sp = wet ? 0 : p.speedH(), riding = g.cart.riding;
    if (riding || jumpedLocation) {
      // Start from a clean pose after travel or boarding.
      this.heading = p.yaw; this.rb = 0; this.visRoll = 0; this.lastRoll = p.rollPhase;
      this.assembleT = 0; this.showK = 0;
      for (const l of this.legs) { l.hip.rotation.x = 0; l.knee.rotation.x = 0; }
    }
    const rolling = !upright && !p.charging && p.thrustT <= 0 && sp > 0.65;
    this.heading = dampAngle(this.heading, rolling ? Math.atan2(p.vel.x, p.vel.z) : p.yaw, 18, dt);
    const handStrike = p.strikeKind === 'backhand' && p.thrustT > 0 && upright && !riding;
    if (p.thrustT > 0 && !riding) this.heading = p.strikeYaw;
    this.root.rotation.set(0, this.heading, 0, 'YXZ');
    const blink = p.hurtFlash > 0 && g.mode === 'play' && Math.floor(time * 18) % 2 === 0;
    this.root.visible = g.deadT <= 0 && !blink;
    const thrust = p.strikeKind === 'poke' && p.thrustT > 0 && !riding ? Math.sin((1 - p.thrustT / TUNE.thrustDuration) * Math.PI) : 0;
    this.sword.rotation.x = riding ? -1.1 : -0.16;
    const poseOccupied = riding || jumpedLocation || p.thrustT > 0 || p.heelDescentT > 0 || p.heelImpactT > 0
      || p.gliding || !!g.grips.hold || !!p.diveState || p.knockT > 0 || p.frozen || g.deadT > 0;
    if (p.form !== this.lastForm) {
      const oldRadius = this.lastForm === 'upright' ? TUNE.uprightR : TUNE.torsoR;
      this.assembleT = this.lastForm && !poseOccupied ? BON_FORM_SECONDS : 0;
      this.groundedAssembly = p.grounded && g.mode === 'play' && has('legs');
      this.lastForm = p.form;
      this.startStandK = this.standK;
      this.startLegK = this.legK;
      this.startBundleK = this.bundleK;
      for (const pose of this.assemblyPose) {
        pose.position.copy(pose.part.position);
        if (pose.part !== this.swordPivot) pose.position.y += oldRadius - p.r;
        pose.rotation.copy(pose.part.quaternion);
      }
    }
    if (poseOccupied) this.assembleT = 0;
    this.assembleT = Math.max(0, this.assembleT - dt);
    const progress = 1 - this.assembleT / BON_FORM_SECONDS;
    const formPose = this.assembleT > 0 && this.groundedAssembly && p.grounded
      ? bonGroundedFormPose(progress, upright, sp) : null;
    const previousWeight = 1 - (formPose?.weight ?? smooth(progress));
    this.standK = lerp(this.startStandK, upright ? 1 : 0, 1 - previousWeight);
    this.legK = formPose ? lerp(this.startLegK, upright ? 1 : 0, upright ? formPose.legs : 1 - formPose.legs) : this.standK;
    this.bundleK = formPose ? lerp(this.startBundleK, upright ? 0 : 1, upright ? 1 - formPose.bundle : formPose.bundle) : 1 - this.standK;

    this.revT = Math.max(0, this.revT - dt);
    if (upright || poseOccupied || p.charging || p.boostT <= 0) this.revT = 0;
    else if (p.boostT > this.lastBoostT + .04 && sp >= TUNE.chargeMin * .8) {
      this.revT = BON_REV_ACCENT_SECONDS;
      this.revStrength = .4 + .6 * clamp((p.boostT - .5) / .8, 0, 1);
    }
    this.lastBoostT = p.boostT;
    // restless when left alone: he looks about, fidgets, taps a foot (personality without a face, P19)
    this.idleT = (!wet && sp < 0.25 && p.grounded && g.mode === 'play' && !p.charging && !g.grips.hold && thrust === 0) ? this.idleT + dt : 0;
    const fid = this.idleT > 3 ? Math.min(1, (this.idleT - 3) / 0.6) : 0;
    // when it is his "line", he rattles: the only way he can talk
    const rattle = !has('skull') && sp0 && sp0.who === 'You' && sp0.open ? 1 : 0;
    const look = rattle * Math.sin(time * 40) * .12, hopF = rattle * Math.abs(Math.sin(time * 30)) * .03;

    this.lumbar.visible = has('lumbar');
    this.sword.visible = has('sword');
    this.kiss.visible = has('kissmark');
    this.kiss.scale.setScalar(1);
    this.walk = p.motion.stride * STRIDE_RADIANS;
    this.bundle.rotation.z = 0;
    this.bundle.visible = has('legs') && this.bundleK > .01;
    this.bundle.scale.setScalar(this.bundleK);
    for (const l of this.legs) {
      l.hip.position.x = l === this.legs[0] ? .17 : -.17;
      l.hip.rotation.z = 0;
      l.ankle.rotation.set(0, 0, 0);
      l.hip.visible = has('legs') && this.legK > .01;
      l.hip.scale.setScalar(this.legK);
    }
    for (const w of this.wings) w.root.visible = has('wing');
    for (const arm of this.arms) {
      arm.shoulder.visible=has('arms');
      const standing=this.standK;
      const show=g.mode==='card' && !!g.card && g.card.boneId === 'arms';
      arm.shoulder.position.set(arm.side*lerp(.2,.35,standing),lerp(-.1,.29,standing),lerp(-.34,.01,standing));
      const swing=Math.sin(this.walk+(arm.side>0?Math.PI:0))*.45*clamp(sp/5,0,1);
      arm.shoulder.rotation.set(lerp(-2.7,show?-.8:swing,standing),0,arm.side*lerp(.3,show?.65:.1,standing));
      arm.elbow.rotation.x=lerp(-2.4,show?-.9:-.18,standing);
      arm.hand.rotation.x=0;
    }

    const wingAvailable = has('wing') && g.mode === 'play' && !riding && !jumpedLocation
      && p.thrustT <= 0 && p.heelDescentT <= 0 && p.heelImpactT <= 0 && !g.grips.hold
      && !p.diveState && p.knockT <= 0 && !p.frozen && g.deadT <= 0;
    const flight = this.wingActing.update(p, dt, wingAvailable);
    // The Wing card has a display pose even when gameplay poses are suspended.
    const wingCard = g.mode === 'card' && !!g.card && g.card.boneId === 'wing';
    this.showK = wingCard || wingAvailable ? damp(this.showK, wingCard ? 1 : 0, 6, dt) : 0;
    for (const w of this.wings) {
      const pose = boneWingPose(flight, this.showK, w.side, time);
      w.root.rotation.z = pose.shoulderZ;
      w.root.rotation.y = pose.shoulderY;
      w.fore.rotation.z = pose.wristZ;
      // A shallow delayed pitch at the wrist keeps the web trailing the
      // leading edge. Folded wings keep their authored pitch.
      w.fore.rotation.x = flight.motion * flight.glide * (.064 * Math.sin(time * 9 + w.side - .85)
        + .095 * flight.flutter + .072 * flight.bank * w.side);
      w.fore.scale.set(pose.span, 1, pose.membrane);
      w.root.scale.set(w.side, 1, pose.rootDepth);
    }

    if (upright) {
      const air = !p.grounded && !riding;
      const stride = clamp(sp / 5, 0, 1);
      const bob = p.grounded ? Math.abs(Math.sin(this.walk)) * 0.05 * stride : 0;
      const lean = flight.glide * 1.05 + stride * 0.12 - thrust * 0.45 - flight.catchWing * .08;
      this.torso.position.set(0, 1.03 + bob - flight.glide * 0.25 + hopF, flight.glide * 0.3 - thrust * 0.1);
      this.torso.rotation.set(lean, look, Math.sin(this.walk) * 0.06 * stride + fid * Math.sin(this.idleT * 3.1) * 0.04 - flight.bank * .12);
      this.torso.scale.set(1, 1 - p.landSquash * 0.15, 1);
      this.pelvis.position.set(0, 0.5 + bob * 0.6, thrust * 0.3);
      this.pelvis.rotation.set(-thrust * 0.55 + flight.glide * 0.5, 0, 0);
      this.swordPivot.rotation.y = 0;
      this.lumbar.scale.y = 1.25;
      for (let i = 0; i < 2; i++) {
        const l = this.legs[i], ph = this.walk + (i ? Math.PI : 0);
        let hipR = Math.sin(ph) * 0.75 * stride, kneeR = Math.max(0, -Math.cos(ph)) * 1.0 * stride;
        if (air) { hipR = p.gliding ? 0.9 : -0.7 + i * 0.25; kneeR = p.gliding ? 0.2 : 1.1; }
        hipR -= thrust * 0.35;
        if (fid > 0 && i === 0 && !air) kneeR = Math.max(0, Math.sin(this.idleT * 9)) * 0.5 * fid;   // foot tap
        l.hip.rotation.x = damp(l.hip.rotation.x, -hipR, 22, dt); l.knee.rotation.x = damp(l.knee.rotation.x, kneeR, 22, dt);
        l.hip.position.y = 0.5 + bob * 0.6; l.hip.position.z = thrust * 0.26;
      }
      this.rb = 0; this.visRoll = 0; this.lastRoll = p.rollPhase;
    } else {
      // torso: sits upright when still, tumbles as a ball when moving, sword swings sideways to become the axle
      const dRoll = wet ? 0 : p.rollPhase - this.lastRoll; this.lastRoll = p.rollPhase;
      const want = thrust > 0 ? 0 : smooth((sp - 0.4) / 1.8);
      const chargingPose = p.charging && !poseOccupied;
      const rev = bonRevPose(chargingPose ? p.charge : 0, this.revT, this.revStrength);
      this.rb = damp(this.rb, chargingPose ? .5 + .5 * rev.coil : want, this.revT > 0 ? 18 : 10, dt);
      if (chargingPose) this.visRoll = dampAngle(this.visRoll, rev.pitch, 18, dt);
      else {
        this.visRoll += dRoll;
        if (this.rb < .98 && this.revT <= 0) this.visRoll = dampAngle(this.visRoll, 0, (1 - this.rb) * 14, dt);
      }
      const squash = 1 - p.landSquash * .22 - rev.compression;
      this.torso.position.set(0, lerp(.1, 0, this.rb) - p.landSquash * .066 + rev.clearance + hopF, rev.surge);
      this.torso.rotation.set(this.visRoll, look, fid * Math.sin(this.idleT * 2.9) * .08);
      this.torso.scale.set(1 + (1 - squash) * .5, squash, 1 + rev.stretch);
      const oy = lerp(-.3, -.08, this.rb);
      this.pelvis.position.set(0, oy * Math.cos(this.visRoll) - thrust * .02 + rev.clearance,
        oy * Math.sin(this.visRoll) + thrust * .32 + rev.surge * .35);
      this.pelvis.rotation.set(this.visRoll - thrust * .5, 0, 0);
      this.swordPivot.rotation.y = this.rb * Math.PI / 2;
      this.lumbar.scale.y = 0.6;
    }
    this.gait.pose(this, g, dt, time, poseOccupied, hopF);
    if (this.assembleT > 0) {
      for (const pose of this.assemblyPose) {
        pose.part.position.lerp(pose.position, previousWeight);
        pose.part.quaternion.slerp(pose.rotation, previousWeight);
      }
      if (formPose) {
        this.pelvis.position.y -= formPose.sink * .72;
        this.pelvis.position.z -= formPose.reach * .25;
        this.torso.position.y -= formPose.sink;
        this.torso.position.z += formPose.reach;
        this.torso.rotateX(formPose.pitch);
      }
      for (const leg of this.legs) {
        leg.hip.position.y = this.pelvis.position.y;
        leg.hip.position.z = this.pelvis.position.z;
        if (formPose && this.legK > .01) {
          const bend = Math.acos(clamp((this.pelvis.position.y + p.r - .018) / (.92 * this.legK), .22, 1));
          leg.hip.rotation.x = lerp(leg.hip.rotation.x, lerp(-bend, -1.32, formPose.fold), formPose.plant);
          leg.knee.rotation.x = lerp(leg.knee.rotation.x, lerp(2 * bend, 1.76, formPose.fold), formPose.plant);
        }
      }
    }
    if (handStrike) {
      const pose = backhandPose(p.thrustT, p.strikeSide);
      this.torso.position.set(0, 1.03 - pose.crouch, 0);
      this.pelvis.position.y = .5 - pose.crouch;
      for (const leg of this.legs) {
        leg.hip.position.y = this.pelvis.position.y;
        const bend = Math.acos(clamp((.90 - pose.crouch) / .92, 0, 1));
        leg.hip.rotation.x = -bend; leg.knee.rotation.x = 2 * bend;
      }
      this.torso.rotation.set(0, 0, 0); this.torso.scale.setScalar(1);
      for (const arm of this.arms) {
        arm.shoulder.position.set(arm.side * .35, .29, .01);
        const striking = arm.side === pose.side;
        arm.shoulder.rotation.set(striking ? pose.shoulderX : pose.braceShoulderX, striking ? pose.yaw : pose.braceYaw, 0, 'YXZ');
        arm.elbow.rotation.x = striking ? pose.elbowX : pose.braceElbowX;
        arm.hand.rotation.x = 0;
      }
    }
    if (upright && !riding && (p.heelDescentT > 0 || p.heelImpactT > 0)) {
      const pose = heelDropPose(p.heelDescentT, p.heelImpactT);
      this.pelvis.rotation.x = pose.pelvisPitch;
      this.torso.position.y -= pose.torsoLower;
      this.pelvis.position.y -= pose.torsoLower;
      for (const leg of this.legs) {
        leg.hip.position.y = this.pelvis.position.y;
        leg.hip.rotation.x = pose.hipPitch; leg.knee.rotation.x = pose.kneePitch;
      }
    }
    const canPoseGrip = upright && has('arms') && p.caps.has('ac_grip') && p.grounded
      && !riding && !jumpedLocation && !p.gliding && !p.diveState && !p.frozen && p.knockT <= 0
      && p.thrustT <= 0 && p.heelDescentT <= 0 && p.heelImpactT <= 0 && g.mode === 'play' && g.deadT <= 0;
    const grip = this.gripActing.update(g, dt, canPoseGrip);
    if (grip) {
      const cos = Math.cos(this.heading), sin = Math.sin(this.heading);
      const alongX = grip.target.axis.x * cos - grip.target.axis.z * sin;
      const alongZ = grip.target.axis.x * sin + grip.target.axis.z * cos;
      const sink = grip.crouch + grip.settle;
      this.torso.position.lerp(this.gripPoint.set(0, 1.03, 0), grip.weight);
      this.torso.position.x += alongX * grip.shift + alongZ * grip.side;
      this.torso.position.y -= sink;
      this.torso.position.z += alongZ * grip.shift - alongX * grip.side;
      this.torso.rotation.x = lerp(this.torso.rotation.x, 0, grip.weight) + .14 * alongZ * grip.weight;
      this.torso.rotation.y *= 1 - grip.weight;
      this.torso.rotation.z = lerp(this.torso.rotation.z, 0, grip.weight) - .14 * alongX * grip.weight;
      this.pelvis.position.y = lerp(this.pelvis.position.y, .5, grip.weight) - sink;
      this.pelvis.position.z *= 1 - grip.weight;
      for (const [i, leg] of this.legs.entries()) {
        const phase = grip.phase + i * Math.PI;
        const footZ = (i ? -.055 : .055) - Math.sin(phase) * alongZ * .12 * grip.stride;
        const lift = .065 * grip.stride * Math.max(0, -Math.cos(phase) * grip.direction);
        leg.hip.position.y = this.pelvis.position.y;
        leg.hip.position.z = this.pelvis.position.z;
        const knee = gripJointBend(-p.r + .018 + lift - leg.hip.position.y, footZ, .46, .455);
        leg.hip.rotation.x = lerp(leg.hip.rotation.x, knee.shoulder, grip.weight);
        leg.knee.rotation.x = lerp(leg.knee.rotation.x, knee.elbow, grip.weight);
      }

      this.root.updateMatrixWorld(true);
      for (const arm of this.arms) {
        setGripHandPoint(this.gripPoint, grip.target, grip.handle, grip.sockets, arm.side, cos, sin);
        this.torso.worldToLocal(this.gripPoint).sub(arm.shoulder.position);
        const { x, y, z } = this.gripPoint;
        const pitch = gripJointBend(y, Math.hypot(x, z), .4, .49);
        this.gripEuler.set(pitch.shoulder, Math.atan2(x, z), 0, 'YXZ');
        arm.shoulder.quaternion.slerp(this.gripRotation.setFromEuler(this.gripEuler), grip.hands);
        arm.elbow.rotation.x = lerp(arm.elbow.rotation.x, pitch.elbow, grip.hands);
        arm.hand.rotation.x = grip.weight * (1 - grip.hands) * .22;
      }
    }
    this.ballastActing.update(g, this, dt, !riding && !jumpedLocation);
    this.skullAttachment.update(g, this.torso, this.skull, this.standK, time, sp0?.who === 'You' && sp0.open);
    if (!poseOccupied && this.assembleT <= 0) this.gait.finish(this, g, time);
    this.personality.update(this, g, dt, time, occupied || poseOccupied || !!grip || this.assembleT > 0);
    this.recovery.update(this, g, dt);
  }
}

// ───────────────────────── Francis ─────────────────────────
export class FrancisView {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group();
  arms: THREE.Group[] = []; fore: THREE.Group[] = []; legs: THREE.Group[] = [];
  face: Face;
  private readonly boots: THREE.Group[] = [];
  private sit = 0;
  private lastState = '';
  private reunionSpeech = false;
  private greetingAge = 1;
  constructor(_m: Mats) {
    const A = new Atlas(256), c = A.c, Wt = A.white();
    const SK = '#86a85f', skinC = 0x86a85f, skinD = 0x5d7a40, coat = 0x3a4a6a, coatD = 0x26324a, dk = 0x1c1a22;
    // ── faces: neutral, talking, angry, dizzy, happy ──
    for (let k = 0; k < 5; k++) {
      const x0 = (k % 4) * 64, y0 = Math.floor(k / 4) * 64 + (k >= 4 ? 128 : 0);   // fifth cell sits under the coat block
      const ox = k < 4 ? x0 : 128, oy = k < 4 ? 0 : 192;
      c.save(); c.translate(ox, oy);
      faceBase(c, 0, 0, 64, SK, k === 4 ? 'rgba(210,120,90,0.45)' : undefined);
      c.fillStyle = 'rgba(38,58,28,0.5)'; c.fillRect(5, 15, 54, 7);
      c.strokeStyle = '#33442a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(38, 3); c.lineTo(52, 12); c.stroke();
      for (let s = 0; s < 4; s++) { c.beginPath(); c.moveTo(40 + s * 3.4, 1.5 + s * 2.2); c.lineTo(38 + s * 3.4, 5.5 + s * 2.2); c.stroke(); }
      c.beginPath(); c.moveTo(8, 40); c.lineTo(15, 52); c.stroke(); for (let s = 0; s < 3; s++) { c.beginPath(); c.moveTo(7.5 + s * 2.4, 43 + s * 3.4); c.lineTo(12 + s * 2.4, 41.5 + s * 3.4); c.stroke(); }
      const ey = 29, ex = [21, 43];
      if (k === 3) { for (const e of ex) spiral(c, e, ey, 7, '#2a3a22'); mouth(c, 32, 49, 22, 'wavy', '#2a3a22'); }
      else if (k === 4) { for (const e of ex) arcEye(c, e, ey, 13, '#2a3a22'); mouth(c, 32, 46, 26, 'smile', '#2a3a22'); }
      else {
        const lid = k === 2 ? 0.1 : 0.4;
        for (const e of ex) eye(c, e, ey, 7.5, 6, '#f2d24a', { lid, lash: '#33442a', white: '#f4f0c8' });
        if (k === 2) { brow(c, 21, 19, 17, 0.42, '#1c1a22', 4.4); brow(c, 43, 19, 17, -0.42, '#1c1a22', 4.4); mouth(c, 32, 49, 26, 'grit', '#2a3a22'); }
        else { brow(c, 21, 18, 17, -0.14, '#1c1a22', 4.2); brow(c, 43, 18, 17, 0.14, '#1c1a22', 4.2); mouth(c, 32, 49, k === 1 ? 20 : 22, k === 1 ? 'open' : 'frown', '#2a3a22'); }
      }
      c.restore(); void x0; void y0;
    }
    const faces = [A.rect(0, 0, 64, 64), A.rect(64, 0, 64, 64), A.rect(128, 0, 64, 64), A.rect(192, 0, 64, 64), A.rect(128, 192, 64, 64)];
    // ── engineer's coat (front in the middle of the block, seam at the back) ──
    const cx = 0, cy = 64;
    c.fillStyle = '#3a4a6a'; c.fillRect(cx, cy, 128, 128);
    for (let k = 0; k < 500; k++) { c.fillStyle = k % 2 ? 'rgba(20,28,48,0.25)' : 'rgba(90,110,150,0.16)'; c.fillRect(cx + Math.random() * 128, cy + Math.random() * 128, 2, 2); }
    c.fillStyle = '#d9d2b8'; c.beginPath(); c.moveTo(cx + 50, cy); c.lineTo(cx + 78, cy); c.lineTo(cx + 64, cy + 42); c.fill();              // shirt
    c.fillStyle = '#4e6088'; c.beginPath(); c.moveTo(cx + 40, cy); c.lineTo(cx + 52, cy); c.lineTo(cx + 64, cy + 44); c.lineTo(cx + 46, cy + 30); c.fill();   // lapels
    c.beginPath(); c.moveTo(cx + 88, cy); c.lineTo(cx + 76, cy); c.lineTo(cx + 64, cy + 44); c.lineTo(cx + 82, cy + 30); c.fill();
    c.strokeStyle = '#1e2740'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx + 64, cy + 44); c.lineTo(cx + 64, cy + 112); c.stroke();
    for (const by of [56, 74, 92]) { c.fillStyle = '#e2aa3f'; c.beginPath(); c.arc(cx + 69, cy + by, 3.2, 0, 6.3); c.fill(); c.fillStyle = '#8a6424'; c.beginPath(); c.arc(cx + 69.6, cy + by + 0.6, 1.2, 0, 6.3); c.fill(); }
    c.fillStyle = '#2a3654'; c.fillRect(cx + 20, cy + 46, 24, 22); c.strokeStyle = '#8a9cc8'; c.setLineDash([2, 2]); c.lineWidth = 1; c.strokeRect(cx + 21.5, cy + 47.5, 21, 19); c.setLineDash([]);
    c.fillStyle = '#b8bcc8'; c.fillRect(cx + 29, cy + 36, 5, 14); c.beginPath(); c.arc(cx + 31.5, cy + 35, 5, 0, 6.3); c.fill(); c.fillStyle = '#2a3654'; c.fillRect(cx + 30, cy + 30, 3, 5);   // wrench in the pocket
    c.fillStyle = '#7a5a3a'; c.fillRect(cx + 86, cy + 70, 20, 18); c.strokeStyle = '#e6dcb8'; c.setLineDash([2, 2]); c.strokeRect(cx + 87.5, cy + 71.5, 17, 15); c.setLineDash([]);          // patch
    c.fillStyle = '#b26c3c'; c.fillRect(cx, cy + 110, 128, 10); c.fillStyle = '#e2aa3f'; c.fillRect(cx + 57, cy + 108, 14, 14); c.fillStyle = '#b26c3c'; c.fillRect(cx + 61, cy + 112, 6, 6);
    c.fillStyle = '#26324a'; c.fillRect(cx, cy + 120, 128, 8);
    const coatR = A.rect(cx, cy, 128, 128);
    // ── striped cap ──
    for (let s = 0; s < 8; s++) { c.fillStyle = s % 2 ? '#e8ecf4' : '#4a6a9a'; c.fillRect(192 + s * 8, 64, 8, 32); }
    const capR = A.rect(192, 64, 64, 32);
    A.done();
    const mat = new THREE.MeshLambertMaterial({ map: A.tex, vertexColors: true });
    const w = (g: THREE.BufferGeometry, top: number, bot: number = shade(top, 0.68)) => skin(g, Wt, top, bot);

    for (const s of [1, -1]) {
      const boot = grp(mk([
        w(place(new THREE.CylinderGeometry(0.31, 0.34, 0.42, 9), 0, 0, 0), dk, 0x0e0d12),
        w(place(blob(0.35, 0.21, 0.5), 0, -.18, .14), 0x2a2628, 0x0e0d12),
        w(place(new THREE.BoxGeometry(0.66, 0.1, 0.98), 0, -.30, .12), 0x0e0d12),
      ], mat));
      boot.position.set(0, -.82, .02);
      const leg = grp(mk([w(place(capsule(0.27, 0.42), 0, -0.44, 0), 0x2f3344, 0x1e2130)], mat), boot);
      leg.position.set(0.42 * s, 1.13, 0);
      this.root.add(leg); this.legs.push(leg); this.boots.push(boot);
    }
    this.body.add(mk([
      fit(paint(place(lathe([[0.001, 0], [0.6, 0.0], [0.74, 0.18], [0.88, 0.75], [0.98, 1.22], [0.86, 1.48], [0.5, 1.64], [0.28, 1.7], [0.001, 1.72]], 14), 0, 0, 0, 0, 0, 0, 1, 1, 0.62), 0xffffff, 0xa8a8a8), coatR),
      w(place(blob(0.46, 0.42, 0.44), -1.0, 1.42, 0), coat, coatD), w(place(blob(0.46, 0.42, 0.44), 1.0, 1.42, 0), coat, coatD),
      w(place(new THREE.CylinderGeometry(0.24, 0.28, 0.3, 8), 0, 1.72, 0), skinC, skinD)], mat));
    this.body.position.y = 1.1;
    for (const s of [1, -1]) {
      const hand: THREE.BufferGeometry[] = [w(place(blob(0.27, 0.25, 0.2), 0, -1.0, 0.02), skinC, skinD)];
      for (let f = 0; f < 4; f++) hand.push(w(place(capsule(0.07, 0.15, 6), -0.17 + f * 0.113, -1.24, 0.03, 0.2), skinC, skinD));
      hand.push(w(place(capsule(0.075, 0.13, 6), 0.27 * s, -0.98, 0.1, 0.3, 0, s * 0.9), skinC, skinD));
      const fore = grp(mk([w(place(capsule(0.2, 0.46), 0, -0.4, 0), skinC, skinD), w(place(new THREE.TorusGeometry(0.2, 0.026, 4, 10), 0, -0.2, 0, Math.PI / 2), 0x33442a),
        w(place(new THREE.TorusGeometry(0.19, 0.026, 4, 10), 0, -0.62, 0, Math.PI / 2), 0x33442a), w(place(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 9), 0, 0.0, 0), coatD), ...hand], mat));
      fore.position.y = -0.9;
      const arm = grp(mk([w(place(capsule(0.23, 0.5), 0, -0.45, 0), coat, coatD)], mat), fore);
      arm.position.set(1.08 * s, 1.4, 0); this.body.add(arm); this.arms.push(arm); this.fore.push(fore);
    }
    const hp: THREE.BufferGeometry[] = [
      w(place(lathe([[0.001, 0], [0.36, 0.02], [0.47, 0.2], [0.5, 0.48], [0.49, 0.76], [0.42, 0.88], [0.001, 0.9]], 8), 0, 0, 0, 0, Math.PI / 8, 0, 1, 1, 0.94), skinC, skinD),
      w(place(new THREE.CylinderGeometry(0.5, 0.52, 0.17, 8), 0, 0.89, 0, 0, Math.PI / 8), dk), w(place(new THREE.BoxGeometry(0.92, 0.14, 0.22), 0, 0.66, 0.4), 0x6a8a48, skinD),
      w(place(blob(0.3, 0.14, 0.24), 0, 0.07, 0.2), skinC, skinD), w(place(blob(0.1, 0.14, 0.06), -0.5, 0.42, 0), skinC, skinD), w(place(blob(0.1, 0.14, 0.06), 0.5, 0.42, 0), skinC, skinD),
      fit(paint(place(lathe([[0.5, 0], [0.57, 0.1], [0.52, 0.24], [0.3, 0.33], [0.001, 0.34]], 12), 0, 0.97, -0.02), 0xffffff, 0xc0c0c0), capR),
      w(place(new THREE.BoxGeometry(0.72, 0.06, 0.4), 0, 0.99, 0.5, 0.08), 0x4a6a9a, 0x2e4468)];
    for (let k = 0; k < 7; k++) hp.push(w(place(new THREE.ConeGeometry(0.09, 0.2, 4), -0.42 + k * 0.14, 0.76, 0.46 - Math.abs(k - 3) * 0.02, Math.PI), dk));
    for (const s of [1, -1]) hp.push(w(place(new THREE.CylinderGeometry(0.085, 0.085, 0.3, 6), 0.6 * s, 0.34, 0, 0, 0, Math.PI / 2), 0xb0b6c0, 0x70767e), w(place(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 6), 0.75 * s, 0.34, 0, 0, 0, Math.PI / 2), 0x9aa0a8, 0x5a6068));
    this.head.add(mk(hp, mat));
    this.face = new Face(this.head, mat, 0.5, 1.5, 1.2, faces, 0, 0.42, 0.0, 1, 1, 0.96);
    this.head.position.y = 1.72; this.body.add(this.head);
    this.root.add(this.body);
  }
  update(b: Francis, dt: number, _time: number, sp: Speech | null = null, alpha = 1) {
    between(this.root, b.prev, b.pos, alpha);
    const state = b.state;
    this.root.rotation.y = state === 'charge' ? b.yaw
      : dampAngle(this.root.rotation.y, b.yaw, b.aimLocked ? 24 : 14, dt);

    const speaking = sp?.who === 'Francis';
    const reunion = state === 'defeated' || state === 'friend';
    const reunionSpeech = reunion && speaking;
    if ((reunionSpeech && !this.reunionSpeech) || (state === 'friend' && this.lastState === 'defeated')) {
      this.greetingAge = 0;
    } else this.greetingAge = reunion ? Math.min(1, this.greetingAge + dt) : 1;
    this.lastState = state;
    this.reunionSpeech = reunionSpeech;

    const remaining = (b.chargeStop.x - this.root.position.x) * b.dirX
      + (b.chargeStop.z - this.root.position.z) * b.dirZ;
    const traveled = state === 'charge' ? clamp(b.chargeTravel - remaining, 0, b.chargeTravel) : 0;
    const pose = francisActingPose(b, traveled, this.greetingAge);
    if (speaking) {
      if (sp?.open) { pose.face = 1; pose.headPitch -= .06; }
      else if (reunion) pose.face = state === 'friend' ? 4 : 0;
    }
    this.face.show(pose.face);
    this.sit = damp(this.sit, pose.seat, 6, dt);
    const breathe = reunion || state === 'idle' || state === 'dormant' ? Math.sin(b.animT * 1.8) * .018 : 0;
    const rate = state === 'tired' || state === 'hurt' ? 24 : 12;
    this.body.position.y = damp(this.body.position.y, lerp(1.1 - pose.drop, .42, this.sit) + breathe, rate, dt);
    this.body.rotation.x = damp(this.body.rotation.x, pose.pitch, rate, dt);
    this.body.rotation.z = damp(this.body.rotation.z, pose.roll, rate, dt);
    this.head.rotation.x = damp(this.head.rotation.x, pose.headPitch, rate, dt);
    this.head.rotation.z = damp(this.head.rotation.z, pose.headRoll, rate, dt);
    const stompBoots = state === 'teleStomp' || state === 'tired';
    for (let i = 0; i < 2; i++) {
      this.arms[i].rotation.x = damp(this.arms[i].rotation.x, pose.armX[i], rate, dt);
      this.arms[i].rotation.z = damp(this.arms[i].rotation.z, pose.armZ[i], rate, dt);
      this.fore[i].rotation.x = damp(this.fore[i].rotation.x, pose.elbow[i], rate, dt);
      const hip = this.legs[i];
      const target = lerp(pose.legX[i], -1.5, this.sit);
      const angle = stompBoots ? target : damp(hip.rotation.x, target, rate, dt);
      hip.rotation.x = angle;
      const plant = pose.plant[i] * (1 - this.sit);
      const ankle = this.boots[i];
      ankle.rotation.x = -angle * plant;
      // Counter-rotate the boot and compensate its hip arc to keep the sole on the same ground plane.
      const support = -(1 - Math.cos(angle)) * .82 + .02 * Math.sin(angle);
      hip.position.y = lerp(1.13, .5, this.sit) + support * plant + pose.lift[i];
    }
  }
}

// ───────────────────────── Nose Fur Alpha 2 ─────────────────────────
// A mechanical bat built like a walking boiler, with Nosferatu's silhouette: tall bald dome, huge
// pointed ears, two long front fangs, a high collar, wings worn like a coat when he lands, and
// (it matters) a visible tuft of wire nose fur.
export class BatView {
  root = new THREE.Group(); body = new THREE.Group();
  wings: { a: THREE.Group; b: THREE.Group; c: THREE.Group; s: number }[] = [];
  head = new THREE.Group(); jaw = new THREE.Group(); face: Face; ears: THREE.Mesh[] = [];
  lamp: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly feet: { joint: THREE.Group; toes: THREE.Vector3[] }[] = [];
  private readonly toeProbe = new THREE.Vector3();
  private reunionAge = 1;
  private lastState = '';
  private reunionSpeech = false;
  constructor(m: Mats) {
    const A = new Atlas(256), c = A.c, Wt = A.white();
    const st = 0x7a78a6, dk = 0x403e62, cu = C.copper, cud = 0x6a3a20;
    // ── eye plate: neutral scowl, talking, scanning, overheated, pleased ──
    for (let k = 0; k < 5; k++) {
      const ox = k < 4 ? k * 64 : 128, oy = k < 4 ? 0 : 192;
      c.save(); c.translate(ox, oy);
      c.fillStyle = '#1d1b30'; c.fillRect(0, 0, 64, 64);
      c.strokeStyle = '#5a5888'; c.lineWidth = 2; c.strokeRect(2, 10, 60, 44);
      for (const rx of [5.5, 58.5]) for (const ry of [14, 50]) { c.fillStyle = '#8c8ab8'; c.beginPath(); c.arc(rx, ry, 1.7, 0, 6.3); c.fill(); }
      c.fillStyle = '#5a5888'; c.fillRect(30.5, 12, 3, 40);
      for (const ex of [18, 46]) {
        const glowC = k === 2 ? '#7dffff' : k === 3 ? '#ff5a2a' : k === 4 ? '#8dffb4' : '#ffd24a';
        c.fillStyle = '#07060e'; c.beginPath(); c.arc(ex, 33, 12.5, 0, 6.3); c.fill();
        if (k === 4) { arcEye(c, ex, 36, 17, glowC); continue; }
        if (k === 3) { c.strokeStyle = glowC; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - 7, 26); c.lineTo(ex + 7, 40); c.moveTo(ex + 7, 26); c.lineTo(ex - 7, 40); c.stroke(); continue; }
        const g = c.createRadialGradient(ex, 33, 1, ex, 33, 11); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, glowC); g.addColorStop(0.8, glowC); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.beginPath(); c.arc(ex, 33, 11, 0, 6.3); c.fill();
        if (k === 2) { c.strokeStyle = '#07060e'; c.lineWidth = 1.6; for (const rr of [3.5, 7]) { c.beginPath(); c.arc(ex, 33, rr, 0, 6.3); c.stroke(); } continue; }
        // pin-prick pupils and a hooded, sunken stare
        c.fillStyle = '#1a0f0a'; c.beginPath(); c.arc(ex + (ex < 32 ? 2 : -2), 34, k === 1 ? 2.2 : 2.8, 0, 6.3); c.fill();
        const s = ex < 32 ? 1 : -1, drop = k === 1 ? 3 : 9;
        c.fillStyle = '#07060e'; c.beginPath(); c.moveTo(ex - 14, 18); c.lineTo(ex + 14, 18); c.lineTo(ex + 14, 20 + (s > 0 ? drop : 2)); c.lineTo(ex - 14, 20 + (s > 0 ? 2 : drop)); c.fill();
      }
      c.restore();
    }
    const faces = [A.rect(0, 0, 64, 64), A.rect(64, 0, 64, 64), A.rect(128, 0, 64, 64), A.rect(192, 0, 64, 64), A.rect(128, 192, 64, 64)];
    // ── boiler chest: stencilled designation, pressure gauge, rivets (rows map to height) ──
    const cx = 0, cy = 64;
    c.fillStyle = '#7a78a6'; c.fillRect(cx, cy, 128, 128);
    for (let k = 0; k < 420; k++) { c.fillStyle = k % 2 ? 'rgba(30,28,60,0.22)' : 'rgba(200,198,240,0.14)'; c.fillRect(cx + Math.random() * 128, cy + Math.random() * 128, 2, 1.4); }
    for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(120,70,44,0.25)'; c.fillRect(cx + Math.random() * 128, cy + Math.random() * 100, 1.5, 8 + Math.random() * 18); }
    c.fillStyle = '#5c5a86'; c.fillRect(cx + 38, cy + 30, 52, 46);
    c.strokeStyle = '#34325a'; c.lineWidth = 2; c.strokeRect(cx + 38, cy + 30, 52, 46);
    for (let k = 0; k < 5; k++) for (const rx of [42, 86]) { c.fillStyle = '#b8b6e0'; c.beginPath(); c.arc(cx + rx, cy + 35 + k * 9, 1.7, 0, 6.3); c.fill(); }
    c.fillStyle = '#f6ecb8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 18px "Courier New", monospace'; c.fillText('NF', cx + 64, cy + 43);
    c.font = 'bold 20px "Courier New", monospace'; c.fillText('α2', cx + 64, cy + 62);
    c.fillStyle = '#e8e2c8'; c.beginPath(); c.arc(cx + 64, cy + 97, 11, 0, 6.3); c.fill(); c.strokeStyle = '#3a2a1c'; c.lineWidth = 2.4; c.beginPath(); c.arc(cx + 64, cy + 97, 11, 0, 6.3); c.stroke();
    c.strokeStyle = '#c23a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + 64, cy + 97); c.lineTo(cx + 71, cy + 90); c.stroke();
    for (let s = 0; s < 16; s++) { c.fillStyle = s % 2 ? '#e2b43a' : '#23213a'; c.fillRect(cx + s * 8, cy + 112, 8, 6); }
    c.fillStyle = '#4a4870'; c.fillRect(cx, cy + 118, 128, 10);
    const chestR = A.rect(cx, cy, 128, 128);
    // ── wing membrane: dark leather with spreading veins ──
    c.fillStyle = '#4c3c74'; c.fillRect(192, 64, 64, 64);
    for (let k = 0; k < 9; k++) { c.strokeStyle = k % 2 ? '#7462a4' : '#2e2248'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(192, 64); c.quadraticCurveTo(192 + 30 + k * 3, 64 + 10 + k * 4, 256, 64 + k * 8); c.stroke(); }
    for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(20,12,40,0.3)'; c.fillRect(192 + Math.random() * 62, 64 + Math.random() * 62, 2, 2); }
    const wingR = A.rect(192, 64, 64, 64);
    A.done();
    const mat = new THREE.MeshLambertMaterial({ map: A.tex, vertexColors: true });
    const matDS = new THREE.MeshLambertMaterial({ map: A.tex, vertexColors: true, side: THREE.DoubleSide });
    const lit = new THREE.MeshBasicMaterial({ map: A.tex });
    const w = (g: THREE.BufferGeometry, top: number, bot: number = shade(top, 0.62)) => skin(g, Wt, top, bot);

    this.body.add(mk([
      fit(paint(place(lathe([[0.001, -0.78], [0.3, -0.72], [0.52, -0.42], [0.6, 0.0], [0.56, 0.34], [0.4, 0.54], [0.22, 0.62], [0.001, 0.64]], 14), 0, 0, 0, 0, 0, 0, 1, 1, 0.9), 0xffffff, 0x9a98b8), chestR),
      w(place(new THREE.TorusGeometry(0.565, 0.045, 5, 16), 0, -0.3, 0, Math.PI / 2, 0, 0, 1, 0.9, 1), cu), w(place(new THREE.TorusGeometry(0.55, 0.045, 5, 16), 0, 0.38, 0, Math.PI / 2, 0, 0, 1, 0.9, 1), cu),
      w(place(blob(0.2, 0.17, 0.2, 8, 6), -0.47, 0.36, -0.06), dk), w(place(blob(0.2, 0.17, 0.2, 8, 6), 0.47, 0.36, -0.06), dk),
      w(place(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 7), -0.2, 0.5, -0.42, -0.6), dk), w(place(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 7), 0.2, 0.5, -0.42, -0.6), dk),
      w(tube([[0, 0.2, -0.5], [0, 0.6, -0.86], [0, 1.0, -0.9]], [0.03, 0.02, 0.014], 4, 3), dk)], mat));
    for (const x of [-.2, .2]) {
      const toeAngle = Math.PI - .6;
      const offsets = [-.07, 0, .07];
      const joint = grp(mk([
        w(place(new THREE.CylinderGeometry(.05, .05, .34, 6), 0, -.17, 0), dk),
        ...offsets.map(o => w(place(new THREE.ConeGeometry(.04, .24, 4),
          o, -.37, .08 - Math.abs(o) * .5, toeAngle), cu, cud)),
      ], mat));
      joint.position.set(x, -.69, .05);
      const toes = offsets.map(o => new THREE.Vector3(o, -.37 + .12 * Math.cos(toeAngle),
        .08 - Math.abs(o) * .5 + .12 * Math.sin(toeAngle)));
      this.feet.push({ joint, toes });
      this.body.add(joint);
    }
    // the high collar: dark outside, copper lining
    this.body.add(mk([
      w(lathe([[0.4, 0.5], [0.47, 0.72], [0.6, 1.08], [0.64, 1.3]], 12, Math.PI - 2.05, 4.1), 0x2c2748, 0x16122a),
      w(lathe([[0.385, 0.5], [0.455, 0.72], [0.585, 1.08], [0.625, 1.29]], 12, Math.PI - 2.03, 4.06), cu, cud)], matDS));
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); this.lamp.position.set(0, 1.02, -0.9); this.body.add(this.lamp);
    // head: a tall bald riveted dome with a short muzzle
    const hp: THREE.BufferGeometry[] = [
      w(place(blob(0.36, 0.5, 0.4, 12, 9), 0, 0.1, 0), 0x8684b2, dk), w(place(blob(0.2, 0.14, 0.21), 0, -0.14, 0.31), 0x6a6890, dk),
      w(place(new THREE.ConeGeometry(0.075, 0.15, 4), 0, -0.03, 0.535, 0.75, Math.PI / 4), 0x1c1a28),
      w(place(new THREE.BoxGeometry(0.31, 0.08, 0.12), -0.165, 0.3, 0.33, 0, 0, -0.3), dk), w(place(new THREE.BoxGeometry(0.31, 0.08, 0.12), 0.165, 0.3, 0.33, 0, 0, 0.3), dk),
      w(place(new THREE.TorusGeometry(0.385, 0.02, 4, 14, Math.PI), 0, 0.1, 0, 0, Math.PI / 2, 0, 1, 1.3, 1), 0x5a5888)];
    for (let k = 0; k < 7; k++) { const a = (k / 6) * Math.PI; hp.push(w(place(blob(0.026, 0.026, 0.026, 5, 4), 0.045, 0.1 + Math.sin(a) * 0.5, Math.cos(a) * 0.385), 0xc8c6ee)); }
    // the nose fur: two wiry tufts, one from each nostril. It is important that the nose fur is visible.
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
      const out = 0.1 + i * 0.05, dn = 0.12 + (i % 2) * 0.07 + i * 0.012;
      hp.push(w(tube([[s * 0.045, -0.07, 0.55], [s * (0.06 + out * 0.5), -0.09, 0.62], [s * (0.07 + out), -0.07 - dn * 0.7, 0.63], [s * (0.08 + out * 1.3), -0.07 - dn, 0.56]], [0.013, 0.011, 0.009, 0.005], 3, 2), 0xf4ecd2, 0xb8ac88));
    }
    // two long front fangs, side by side
    for (const s of [1, -1]) hp.push(w(place(new THREE.ConeGeometry(0.044, 0.36, 5), 0.05 * s, -0.36, 0.485, Math.PI - 0.08), 0xfffbea, 0xd8d0b0));
    this.head.add(mk(hp, mat));
    for (const s of [1, -1]) {
      const ear = mk([w(place(new THREE.ConeGeometry(0.25, 1.0, 5), 0, 0.5, 0, 0, 0, 0, 1, 1, 0.34), st, dk), w(place(new THREE.ConeGeometry(0.16, 0.74, 4), 0, 0.42, 0.055, 0, Math.PI / 4, 0, 1, 1, 0.2), cu, cud),
        w(place(blob(0.1, 0.09, 0.08, 6, 5), 0, 0.02, 0), dk)], mat);
      ear.position.set(0.27 * s, 0.34, -0.06); ear.rotation.set(-0.12, 0, -0.5 * s); this.head.add(ear); this.ears.push(ear);
    }
    this.jaw.add(mk([w(place(blob(0.17, 0.065, 0.17), 0, -0.04, 0.12), 0x6a6890, dk), w(place(new THREE.BoxGeometry(0.2, 0.035, 0.03), 0, 0.012, 0.26), 0xf8f3e2)], mat));
    this.jaw.position.set(0, -0.22, 0.1); this.head.add(this.jaw);
    this.face = new Face(this.head, lit, 0.415, 1.5, 0.84, faces, 0, 0.1, 0.0, 0.93, 1, 1);
    this.head.position.set(0, 0.8, 0.22); this.body.add(this.head);
    // wings: upper arm, forearm and a clawed hand of long finger bones, each carrying a leather panel
    const memGeo = (pts: number[][]): THREE.BufferGeometry => {
      const P: number[] = [], U: number[] = [], N: number[] = [];
      const O = pts[0];
      for (let i = 1; i < pts.length - 1; i++) for (const p of [O, pts[i], pts[i + 1]]) { P.push(p[0], p[1], p[2]); N.push(0, 1, 0); U.push(Math.min(1, Math.hypot(p[0], p[2]) / 1.2), Math.min(1, Math.max(0, -p[2] / 0.9))); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      return fit(paint(g, 0xffffff, 0xffffff), wingR);
    };
    for (const s of [1, -1]) {
      const tips = [[0.86, 0, -0.1], [0.7, 0, -0.62], [0.3, 0, -0.9]];
      const hand = grp(mk([
        ...tips.map(t => w(tube([[0, 0, 0], [t[0] / 2, 0.03, t[2] / 2], t], [0.034, 0.026, 0.012], 4, 2), st, dk)),
        ...tips.map(t => w(place(new THREE.ConeGeometry(0.03, 0.16, 4), t[0] + 0.03, 0, t[2] - 0.05, -Math.PI / 2, 0, -0.5), cu, cud)),
        w(place(new THREE.ConeGeometry(0.04, 0.24, 4), 0.06, 0.03, 0.12, Math.PI / 2 - 0.3), cu, cud), w(place(blob(0.07, 0.07, 0.07, 6, 5), 0, 0, 0), cu, cud),
        memGeo([[0, -0.01, 0], ...tips.map(t => [t[0], -0.01, t[2]]), [-0.1, -0.01, -0.78]])], matDS));
      hand.position.x = 0.9;
      const fore = grp(mk([w(tube([[0, 0, 0], [0.45, 0.04, 0], [0.9, 0, 0]], [0.05, 0.04, 0.04], 5, 2), st, dk),
        memGeo([[0, -0.01, 0], [0.9, -0.01, 0], [0.8, -0.01, -0.78], [0, -0.01, -0.8]])], matDS), hand);
      fore.position.x = 0.85;
      const a = grp(mk([w(tube([[0, 0, 0], [0.42, 0.06, 0], [0.85, 0, 0]], [0.065, 0.048, 0.055], 5, 2), st, dk), w(place(blob(0.085, 0.085, 0.085, 6, 5), 0.85, 0, 0), cu, cud),
        memGeo([[0, -0.01, 0], [0.85, -0.01, 0], [0.85, -0.01, -0.8], [0, -0.01, -0.62]])], matDS), fore);
      a.position.set(0.5 * s, 0.34, -0.1); a.scale.x = s;
      this.body.add(a); this.wings.push({ a, b: fore, c: hand, s });
    }
    this.root.add(this.body); this.root.scale.setScalar(1.35);
    void m;
  }
  update(b: Bat, dt: number, _time: number, sp: Speech | null = null, alpha = 1) {
    between(this.root, b.prev, b.pos, alpha);
    const state = b.state;
    // During the dangerous dive, the lead follows the committed target, not visual banking.
    const tx = b.target.x - b.pos.x, tz = b.target.z - b.pos.z;
    const diveYaw = Math.hypot(tx, tz) > .05 ? Math.atan2(tx, tz) : b.yaw;
    this.root.rotation.y = state === 'swoop' ? diveYaw
      : dampAngle(this.root.rotation.y, b.yaw, state === 'sonar' && b.t <= .35 ? 21 : 12, dt);
    const speaking = sp?.who === 'Nose Fur Alpha 2';
    const reunion = state === 'friend' || state === 'defeated';
    const reunionSpeech = reunion && speaking;
    if ((reunionSpeech && !this.reunionSpeech) || (state === 'friend' && this.lastState === 'defeated')) {
      this.reunionAge = 0;
    } else this.reunionAge = reunion ? Math.min(1, this.reunionAge + dt) : 1;
    this.lastState = state;
    this.reunionSpeech = reunionSpeech;

    const pose = batActingPose(b, this.reunionAge);
    if (speaking) {
      if (sp?.open) { pose.face = 1; pose.jaw = .55; }
      else if (reunion) { pose.face = 4; pose.jaw = .08; }
    }
    this.face.show(pose.face);
    this.lamp.material.color.setHex(pose.lamp);

    // Free flight may flap; the locked and grounded poses are legible without a pulse or flash.
    const phase = b.animT * pose.rate;
    const up = Math.sin(phase) * pose.flap, follow = Math.sin(phase - .9) * pose.flap;
    const rate = state === 'swoop' || state === 'stall' || state === 'overheat' ? 24 : 16;
    for (const w of this.wings) {
      w.a.rotation.z = damp(w.a.rotation.z, w.s * (pose.lift + up) + pose.bias, rate, dt);
      w.a.rotation.y = damp(w.a.rotation.y, w.s * pose.sweep, rate, dt);
      w.b.rotation.z = damp(w.b.rotation.z, pose.elbow + follow * .7, rate, dt);
      w.c.rotation.z = damp(w.c.rotation.z, pose.wrist + follow * .5, rate, dt);
      w.c.scale.z = damp(w.c.scale.z, pose.spread, rate, dt);
    }
    this.ears.forEach((ear, i) => {
      ear.rotation.z = damp(ear.rotation.z, (i ? .5 : -.5) * (1 + pose.ear), 10, dt);
    });
    this.jaw.rotation.x = damp(this.jaw.rotation.x, pose.jaw, 18, dt);
    this.body.rotation.x = damp(this.body.rotation.x, pose.pitch, rate, dt);
    this.body.rotation.z = damp(this.body.rotation.z, pose.roll, rate, dt);
    this.head.rotation.z = damp(this.head.rotation.z, pose.headRoll, 12, dt);
    this.head.rotation.x = damp(this.head.rotation.x, pose.headPitch - this.body.rotation.x * .7, 12, dt);

    let lowest = Infinity;
    for (const { joint, toes } of this.feet) {
      joint.rotation.x = damp(joint.rotation.x, pose.claw - this.body.rotation.x * pose.brace, rate, dt);
      joint.rotation.z = damp(joint.rotation.z, -this.body.rotation.z * pose.brace, rate, dt);
      for (const toe of toes) {
        this.toeProbe.copy(toe).applyEuler(joint.rotation).add(joint.position).applyEuler(this.body.rotation);
        lowest = Math.min(lowest, this.toeProbe.y);
      }
    }
    const footClearance = (b.floorY - this.root.position.y) / this.root.scale.y - lowest;
    this.body.position.y = Math.max(footClearance, damp(this.body.position.y, pose.bob, 9, dt));
  }
}

// ───────────────────────── Lilith ─────────────────────────
export class LilithView {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group();
  arms: THREE.Group[] = []; fore: THREE.Group[] = []; legs: THREE.Group[] = []; tail: THREE.Group[] = []; wings: THREE.Group[] = [];
  face: Face; spin = 0;
  private readonly acting = new LilithActing();
  constructor(_m: Mats) {
    const A = new Atlas(256), c = A.c, Wt = A.white();
    const SK = '#cba9dc', skinC = 0xcba9dc, sk2 = 0x9a7fb4, coat = 0x8f2f49, cd = 0x4f1a2a, dk = 0x241a22, hair = 0x3a1232, hl = 0x9a2a66;
    // ── faces: smirk, talking, angry, hurt, soft ──
    for (let k = 0; k < 5; k++) {
      const ox = k < 4 ? k * 64 : 128, oy = k < 4 ? 0 : 192;
      c.save(); c.translate(ox, oy);
      faceBase(c, 0, 0, 64, SK, k === 4 ? 'rgba(232,90,130,0.6)' : 'rgba(232,90,130,0.28)');
      const ex = [20, 44], ey = 30;
      if (k === 3) {
        c.strokeStyle = '#1c0818'; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(13, 25); c.lineTo(26, 31); c.lineTo(13, 36); c.moveTo(51, 25); c.lineTo(38, 31); c.lineTo(51, 36); c.stroke();
        mouth(c, 32, 48, 18, 'wavy', '#7a1a30');
      } else {
        const lid = k === 0 ? 0.36 : k === 2 ? 0.22 : k === 4 ? 0.28 : 0.3;
        for (let i = 0; i < 2; i++) {
          eye(c, ex[i], ey, 9, k === 2 ? 6.4 : 7.6, '#ffb62e', { lid, tilt: (i ? -1 : 1) * (k === 2 ? 0.22 : -0.1), lash: '#1c0818', pupil: 0.3 });
          // lashes flick up at the outer corner
          c.strokeStyle = '#1c0818'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); const s = i ? 1 : -1; c.moveTo(ex[i] + s * 8, ey - 3); c.lineTo(ex[i] + s * 13, ey - 8); c.stroke();
        }
        if (k === 2) { brow(c, 20, 18, 16, 0.5, '#2a0f24', 3.4); brow(c, 44, 18, 16, -0.5, '#2a0f24', 3.4); mouth(c, 32, 48, 20, 'shout', '#5a1226'); c.fillStyle = '#f8f3e2'; c.beginPath(); c.moveTo(25, 42.5); c.lineTo(28, 42.5); c.lineTo(26.5, 47); c.fill(); }
        else if (k === 4) { brow(c, 20, 19, 15, -0.2, '#2a0f24', 2.8); brow(c, 44, 19, 15, 0.2, '#2a0f24', 2.8); mouth(c, 32, 46, 15, 'smile', '#7a1a30'); }
        else { brow(c, 20, 19, 15, 0.12, '#2a0f24', 3); brow(c, 44, 16.5, 15, -0.3, '#2a0f24', 3); mouth(c, 33, 46, k === 1 ? 13 : 17, k === 1 ? 'open' : 'smirk', '#7a1a30'); }
      }
      c.fillStyle = 'rgba(120,70,130,0.5)'; c.beginPath(); c.arc(32, 38.5, 1.3, 0, 6.3); c.fill();
      c.restore();
    }
    const faces = [A.rect(0, 0, 64, 64), A.rect(64, 0, 64, 64), A.rect(128, 0, 64, 64), A.rect(192, 0, 64, 64), A.rect(128, 192, 64, 64)];
    // ── jacket and shorts (front in the middle of the block) ──
    const cx = 0, cy = 64;
    c.fillStyle = '#8f2f49'; c.fillRect(cx, cy, 128, 128);
    for (let k = 0; k < 400; k++) { c.fillStyle = k % 2 ? 'rgba(50,12,24,0.24)' : 'rgba(210,110,130,0.14)'; c.fillRect(cx + Math.random() * 128, cy + Math.random() * 128, 2, 2); }
    c.fillStyle = SK; c.beginPath(); c.moveTo(cx + 54, cy); c.lineTo(cx + 74, cy); c.lineTo(cx + 64, cy + 20); c.fill();                       // collarbone
    c.fillStyle = '#b24a62'; c.beginPath(); c.moveTo(cx + 42, cy); c.lineTo(cx + 55, cy); c.lineTo(cx + 64, cy + 24); c.lineTo(cx + 48, cy + 18); c.fill();   // collar
    c.beginPath(); c.moveTo(cx + 86, cy); c.lineTo(cx + 73, cy); c.lineTo(cx + 64, cy + 24); c.lineTo(cx + 80, cy + 18); c.fill();
    c.strokeStyle = '#e2aa3f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(cx + 64, cy + 24); c.lineTo(cx + 64, cy + 66); c.stroke();          // zip
    c.fillStyle = '#e2aa3f'; c.fillRect(cx + 61.5, cy + 62, 5, 7);
    c.strokeStyle = '#5a1a2c'; c.lineWidth = 1.4; for (const px of [38, 90]) { c.beginPath(); c.moveTo(cx + px - 8, cy + 44); c.lineTo(cx + px + 8, cy + 48); c.stroke(); }
    c.fillStyle = '#4f1a2a'; c.fillRect(cx, cy + 68, 128, 4);                                                                               // jacket hem
    c.fillStyle = '#2a1420'; c.fillRect(cx, cy + 72, 128, 56);                                                                              // shorts
    c.fillStyle = '#e2aa3f'; c.fillRect(cx, cy + 84, 128, 6);                                                                               // belt
    c.fillStyle = '#ff5a8a'; c.beginPath(); c.arc(cx + 60.5, cy + 86, 4, 0, 6.3); c.arc(cx + 67.5, cy + 86, 4, 0, 6.3); c.fill(); c.beginPath(); c.moveTo(cx + 56.6, cy + 87.5); c.lineTo(cx + 64, cy + 96); c.lineTo(cx + 71.4, cy + 87.5); c.fill();
    const coatR = A.rect(cx, cy, 128, 128);
    A.done();
    const mat = new THREE.MeshLambertMaterial({ map: A.tex, vertexColors: true });
    const matDS = new THREE.MeshLambertMaterial({ map: A.tex, vertexColors: true, side: THREE.DoubleSide });
    const w = (g: THREE.BufferGeometry, top: number, bot: number = shade(top, 0.66)) => skin(g, Wt, top, bot);

    for (const s of [1, -1]) {
      const leg = grp(mk([w(place(lathe([[0.001, 0], [0.075, -0.01], [0.105, -0.12], [0.1, -0.3], [0.08, -0.5], [0.001, -0.52]].reverse(), 8), 0, 0, 0), skinC, sk2),
        w(place(lathe([[0.001, -1.0], [0.05, -0.99], [0.058, -0.88], [0.082, -0.6], [0.094, -0.46], [0.001, -0.44]], 8), 0, 0, 0), 0x3a2630, dk),
        w(place(new THREE.TorusGeometry(0.094, 0.018, 4, 10), 0, -0.46, 0, Math.PI / 2), 0xe2aa3f),
        w(place(blob(0.06, 0.045, 0.14), 0, -0.99, 0.06), dk), w(place(new THREE.CylinderGeometry(0.02, 0.015, 0.09, 5), 0, -1.0, -0.05), dk)], mat));
      leg.position.set(0.11 * s, 1.03, 0); this.root.add(leg); this.legs.push(leg);
    }
    this.body.add(mk([
      fit(paint(place(lathe([[0.001, -0.08], [0.2, -0.06], [0.215, 0.02], [0.19, 0.1], [0.135, 0.24], [0.15, 0.34], [0.185, 0.44], [0.17, 0.52], [0.1, 0.6], [0.062, 0.68], [0.001, 0.7]], 12), 0, 0, 0, 0, 0, 0, 1, 1, 0.8), 0xffffff, 0xb0b0b0), coatR),
      w(place(new THREE.CylinderGeometry(0.05, 0.062, 0.12, 7), 0, 0.7, 0), skinC, sk2)], mat));
    this.body.position.y = 1.0;
    for (const s of [1, -1]) {
      const fore = grp(mk([w(place(capsule(0.04, 0.24, 6), 0, -0.16, 0), skinC, sk2), w(place(blob(0.05, 0.062, 0.04), 0, -0.34, 0), skinC, sk2), w(place(capsule(0.016, 0.04, 4), 0.035 * s, -0.33, 0.03, 0, 0, s * 0.8), skinC),
        w(place(new THREE.TorusGeometry(0.046, 0.014, 4, 8), 0, -0.26, 0, Math.PI / 2), 0xe2aa3f)], mat));
      fore.position.y = -0.31;
      const arm = grp(mk([w(place(capsule(0.052, 0.22, 6), 0, -0.16, 0), coat, cd), w(place(blob(0.07, 0.07, 0.07, 7, 5), 0, 0, 0), coat, cd)], mat), fore);
      arm.position.set(0.22 * s, 0.53, 0); this.body.add(arm); this.arms.push(arm); this.fore.push(fore);
      // small bat wings on the lower back
      const P: number[] = [], N: number[] = [], Cc: number[] = [];
      const wc = new THREE.Color(0x6a2446), we = new THREE.Color(0x2e0f20);
      const fin = [[0.52, 0.34, -0.05], [0.5, 0.0, -0.04], [0.26, -0.22, -0.03]];
      for (let i = 0; i < fin.length - 1; i++) { const mid = [(fin[i][0] + fin[i + 1][0]) * 0.42, (fin[i][1] + fin[i + 1][1]) * 0.44, -0.04];
        for (const [p, e] of [[[0, 0, 0], 0], [fin[i], 0.7], [mid, 1], [[0, 0, 0], 0], [mid, 1], [fin[i + 1], 0.7]] as [number[], number][]) { P.push(p[0], p[1], p[2]); N.push(0, 0, -1); const kc = new THREE.Color().copy(wc).lerp(we, e); Cc.push(kc.r, kc.g, kc.b); } }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
      wg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2));
      const wing = grp(mk([fit(wg, Wt), ...fin.map(t => w(tube([[0, 0, 0], [t[0] * 0.5, t[1] * 0.5 + 0.03, t[2] * 0.5], t], [0.016, 0.012, 0.006], 4, 2), dk))], matDS));
      wing.position.set(0.06 * s, 0.4, -0.15); wing.scale.x = s;
      this.body.add(wing); this.wings.push(wing);
    }
    // head: hair first (back volume, fringe, side locks), then horns and ears
    const hp: THREE.BufferGeometry[] = [
      w(place(blob(0.19, 0.21, 0.2, 12, 9), 0, 0, 0), skinC, 0xb292c6),
      w(place(blob(0.2, 0.09, 0.19, 10, 6), 0, 0.165, -0.01), hl, hair)];
    for (let k = 0; k < 5; k++) hp.push(w(place(new THREE.ConeGeometry(0.055, 0.17, 4), -0.13 + k * 0.065, 0.12 - Math.abs(k - 2) * 0.012, 0.17 - Math.abs(k - 2) * 0.014, Math.PI - 0.25, 0, (k - 2) * 0.12, 1, 1, 0.5), hl, hair));
    for (const s of [1, -1]) {
      hp.push(w(tube([[0.17 * s, 0.1, 0.08], [0.22 * s, -0.08, 0.1], [0.19 * s, -0.3, 0.08], [0.21 * s, -0.46, 0.05]], [0.045, 0.04, 0.03, 0.012], 5, 2), hl, hair));
      hp.push(w(tube([[0.11 * s, 0.17, 0.02], [0.19 * s, 0.3, -0.02], [0.24 * s, 0.4, -0.08], [0.2 * s, 0.47, -0.02], [0.14 * s, 0.46, 0.05]], [0.05, 0.042, 0.032, 0.02, 0.008], 5, 2), 0x2a1c22, 0x120c10));
      hp.push(w(place(new THREE.TorusGeometry(0.046, 0.012, 4, 8), 0.175 * s, 0.27, -0.01, Math.PI / 2 - 0.3, 0, s * 0.6), 0xe2aa3f));
      hp.push(w(place(new THREE.ConeGeometry(0.035, 0.13, 4), 0.2 * s, 0.01, -0.01, 0, 0, -s * 1.25, 1, 1, 0.5), skinC, sk2));
    }
    this.head.add(mk(hp, mat));
    // the back hair is an open shell that is seen from inside (front view) and outside (back view): two-sided
    this.head.add(mk([w(place(lathe([[0.001, -0.74], [0.07, -0.7], [0.16, -0.46], [0.21, -0.22], [0.24, -0.04], [0.225, 0.09], [0.14, 0.2], [0.001, 0.235]], 12, Math.PI - 2.15, 4.3), 0, 0, -0.01, 0, 0, 0, 1, 1, 0.92), hl, hair)], matDS));
    this.face = new Face(this.head, mat, 0.2, 1.7, 1.5, faces, 0, 0.0, 0.004, 0.97, 1.06, 1);
    this.head.position.y = 0.9; this.body.add(this.head);
    // tail: tapered segments ending in a heart
    let parent: THREE.Object3D = this.body;
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.Group();
      if (i < 6) seg.add(mk([w(tube([[0, 0, 0], [0, 0, -0.085], [0, 0, -0.17]], [0.03 - i * 0.003, 0.028 - i * 0.003, 0.026 - i * 0.003], 5, 1), 0x6a2238, cd)], mat));
      else seg.add(mk([w(place(blob(0.058, 0.058, 0.03, 7, 5), -0.042, 0.02, -0.08), 0xf03a58, 0xa01a34), w(place(blob(0.058, 0.058, 0.03, 7, 5), 0.042, 0.02, -0.08), 0xf03a58, 0xa01a34), w(place(new THREE.ConeGeometry(0.088, 0.13, 4), 0, -0.055, -0.08, Math.PI, Math.PI / 4, 0, 1, 1, 0.34), 0xf03a58, 0xa01a34)], mat));
      seg.position.set(0, i === 0 ? -0.02 : 0, i === 0 ? -0.14 : -0.17);
      parent.add(seg); parent = seg; this.tail.push(seg);
    }
    this.root.add(this.body);
  }
  update(b: Lilith, dt: number, time: number, sp: Speech | null = null, alpha = 1) {
    between(this.root, b.prev, b.pos, alpha);
    this.root.visible = !b.hidden;
    const speaker = sp?.who === 'Lilith';
    const p = this.acting.sample(b, dt, time, speaker, speaker && sp?.open === true);
    this.face.show(p.face);
    this.spin = p.spin ?? dampAngle(this.spin, 0, 14, dt);
    this.root.rotation.y = dampAngle(this.root.rotation.y, b.yaw, 14, dt);
    this.body.rotation.y = this.spin;
    const r = 13;
    this.body.position.y = damp(this.body.position.y, 1 + p.hover, r, dt);
    this.body.rotation.x = damp(this.body.rotation.x, p.lean, r, dt);
    this.body.rotation.z = damp(this.body.rotation.z, p.sway, r, dt);
    this.head.rotation.x = damp(this.head.rotation.x, p.headX, r, dt);
    this.head.rotation.y = damp(this.head.rotation.y, p.headY, r, dt);
    this.head.rotation.z = damp(this.head.rotation.z, p.headZ, r, dt);
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1;
      this.arms[i].rotation.x = damp(this.arms[i].rotation.x, p.armX[i], r, dt);
      this.arms[i].rotation.z = damp(this.arms[i].rotation.z, p.armZ[i], r, dt);
      this.fore[i].rotation.x = damp(this.fore[i].rotation.x, p.foreX[i], r, dt);
      this.fore[i].rotation.z = damp(this.fore[i].rotation.z, p.foreZ[i], r, dt);
      this.legs[i].position.y = this.body.position.y + .03;
      this.legs[i].rotation.x = damp(this.legs[i].rotation.x, p.legX[i] + p.lean * .5, r, dt);
      this.legs[i].rotation.y = this.spin;
      this.legs[i].position.x = Math.cos(this.spin) * .11 * side;
      this.legs[i].position.z = -Math.sin(this.spin) * .11 * side;
      this.wings[i].rotation.y = damp(this.wings[i].rotation.y, -side * (.68 - .56 * p.wing[i]), r, dt);
    }
    for (let i = 0; i < this.tail.length; i++) {
      this.tail[i].rotation.x = damp(this.tail[i].rotation.x, p.tailCurl * (i === 0 ? 1.4 : .55), 10, dt);
      this.tail[i].rotation.y = damp(this.tail[i].rotation.y, p.tailSide * (i === 0 ? .5 : 1), 9 - i * .6, dt);
    }
  }
}

export function vulnerableStars(m: Mats): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(merge([at(cone(0.16, 0.3, 4, 0xffe27a), 0, 0.13, 0), at(cone(0.16, 0.3, 4, 0xffe27a), 0, -0.13, 0, Math.PI)]), m.glow);
    s.position.set(Math.cos(i * 2.094) * 0.8, 0, Math.sin(i * 2.094) * 0.8);
    g.add(s);
  }
  return g;
}

export function bossTop(b: Boss): number { return b.id === 'francis' ? 4.6 : b.id === 'bat' ? 2.3 : 2.6; }

// ───────────────────────── Townsfolk ─────────────────────────
let npcAtlas: { A: Atlas; mat: THREE.Material; W: number[]; cells: Record<string, number[][]> } | null = null;
function npcKit() {
  if (npcAtlas) return npcAtlas;
  const A = new Atlas(256), c = A.c, W = A.white();
  const cell = (i: number) => [(i % 4) * 64, Math.floor(i / 4) * 64];
  const draw = (i: number, fn: () => void) => { const [x, y] = cell(i); c.save(); c.translate(x, y); fn(); c.restore(); };
  for (let t = 0; t < 2; t++) {
    draw(t, () => { faceBase(c, 0, 0, 64, '#7f9a84'); for (const ex of [20, 44]) eye(c, ex, 28, 8, 7, '#ffd24a', { lid: 0.34, white: '#f4f0c8', lash: '#33442a' }); brow(c, 20, 17, 16, -0.2, '#2e3a30', 3.4); brow(c, 44, 17, 16, 0.2, '#2e3a30', 3.4); mouth(c, 32, 48, 20, t ? 'open' : 'frown', '#2a3a2e'); });
    draw(2 + t, () => { faceBase(c, 0, 0, 64, '#8fae7a', 'rgba(200,100,120,0.35)'); eye(c, 20, 28, 8, 8, '#6a4a2a', { lid: 0.2 }); eye(c, 44, 29, 6, 6, '#6a4a2a', { lid: 0.1 }); brow(c, 20, 16, 16, 0.1, '#5a4a20', 3); brow(c, 44, 18, 14, -0.1, '#5a4a20', 3); mouth(c, 32, 48, 22, t ? 'open' : 'smile', '#4a1f2e'); c.strokeStyle = '#4a5e3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(50, 40); c.lineTo(57, 50); c.stroke(); });
    draw(4 + t, () => { faceBase(c, 0, 0, 64, '#d8dce6'); for (const ex of [20, 44]) eye(c, ex, 29, 7.5, 6, '#c22a3a', { lid: 0.46, lash: '#16141c' }); brow(c, 20, 19, 16, -0.34, '#16141c', 3); brow(c, 44, 19, 16, 0.34, '#16141c', 3); mouth(c, 32, 48, 18, t ? 'open' : 'frown', '#5a1226'); c.fillStyle = '#f8f3e2'; for (const fx of [27, 35]) { c.beginPath(); c.moveTo(fx, 49); c.lineTo(fx + 3, 49); c.lineTo(fx + 1.5, 54); c.fill(); } });
  }
  A.done();
  const R = (i: number) => { const [x, y] = cell(i); return A.rect(x, y, 64, 64); };
  npcAtlas = { A, W, mat: new THREE.MeshLambertMaterial({ map: A.tex, vertexColors: true }), cells: { ghoul: [R(0), R(1)], zombie: [R(2), R(3)], vampire: [R(4), R(5)] } };
  return npcAtlas;
}

/** A townsperson. `userData.talk(open)` flaps the mouth; pumpkin-heads flicker instead. */
export function npcModel(kind: string, m: Mats): THREE.Group {
  const g = new THREE.Group();
  const K = npcKit(), mat = K.mat;
  const w = (geo: THREE.BufferGeometry, top: number, bot: number = shade(top, 0.66)) => skin(geo, K.W, top, bot);
  let face: Face | null = null;
  switch (kind) {
    case 'lunar_witch': {
      const felt = 0x3e3a64, brass = 0xd8b677, skinColor = 0xb6a6bb;
      g.add(mk([
        w(place(lathe([[.48, 0], [.44, .48], [.27, 1.18], [.17, 1.32]], 12), 0, 0, 0), felt),
        w(place(blob(.25, .26, .24), 0, 1.51, 0), skinColor),
        w(place(new THREE.CylinderGeometry(.47, .46, .07, 14), 0, 1.75, 0), felt),
        w(place(new THREE.ConeGeometry(.28, .64, 12), -.06, 2.05, 0, 0, 0, .18), felt),
        w(place(new THREE.CylinderGeometry(.26, .28, .07, 12), -.01, 1.81, 0), brass),
        ...[-1, 1].map(side => w(place(capsule(.085, .46, 6), side * .32, .94, .12, .28, 0, side * .13), felt)),
      ], mat));
      face = new Face(g, mat, .25, 1.6, 1.5, K.cells.zombie, 0, 1.51, .008, 1, 1, .97);
      break;
    }
    case 'ghoul': {
      const sk = 0x7f9a84, ov = 0x4a5a7a;
      g.add(mk([w(place(blob(0.42, 0.5, 0.4), 0, 0.62, 0, 0.25), ov, 0x2e3a52), w(place(blob(0.3, 0.3, 0.29, 10, 8), 0, 1.18, 0.16), sk, 0x6c8672),
        w(place(new THREE.ConeGeometry(0.09, 0.32, 4), -0.3, 1.26, 0.1, 0, 0, 1.2, 1, 1, 0.5), sk), w(place(new THREE.ConeGeometry(0.09, 0.32, 4), 0.3, 1.26, 0.1, 0, 0, -1.2, 1, 1, 0.5), sk),
        w(place(lathe([[0.3, 0], [0.33, 0.06], [0.28, 0.14], [0.001, 0.17]], 9), 0, 1.36, 0.14), ov, 0x2e3a52), w(place(new THREE.BoxGeometry(0.36, 0.04, 0.24), 0, 1.38, 0.42), ov),
        w(place(capsule(0.07, 0.36, 6), -0.38, 0.72, 0.2, 0.6), sk, 0x56705c), w(place(capsule(0.07, 0.36, 6), 0.38, 0.72, 0.2, 0.6), sk, 0x56705c),
        w(place(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 5), 0.42, 0.85, 0.42, 0.12, 0, -0.1), 0x6b4a2a), w(place(new THREE.BoxGeometry(0.44, 0.12, 0.16), 0.5, 0.07, 0.52), 0xd8d0b4, 0x9a9278),
        w(place(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 8), -0.6, 0.15, 0.3), 0x6a6e7c, 0x3a3d46),
        w(place(capsule(0.1, 0.14, 6), -0.16, 0.16, 0), ov, 0x2e3a52), w(place(capsule(0.1, 0.14, 6), 0.16, 0.16, 0), ov, 0x2e3a52)], mat));
      face = new Face(g, mat, 0.3, 1.7, 1.5, K.cells.ghoul, 0, 1.18, 0.168, 1, 1, 0.97);
      break;
    }
    case 'ghost': {
      g.add(mk([w(place(lathe([[0.001, 0.3], [0.5, 0.32], [0.54, 0.5], [0.42, 1.1], [0.36, 1.5], [0.26, 1.78], [0.001, 1.9]], 12), 0, 0, 0), 0xf2f6fa, 0x9fb4c8),
        ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => w(place(new THREE.ConeGeometry(0.13, 0.26, 4), Math.cos(i * 0.785) * 0.42, 0.24, Math.sin(i * 0.785) * 0.42, Math.PI), 0xdfe8f0, 0x9fb4c8)),
        w(place(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 5), 0.56, 1.0, 0.1), 0x6b4a2a), w(place(new THREE.BoxGeometry(0.26, 0.3, 0.04), 0.56, 0.26, 0.1), 0x8a8f9c, 0x4a4d58),
        w(place(lathe([[0.48, 0], [0.5, 0.04], [0.27, 0.07], [0.25, 0.26], [0.001, 0.28]], 10), 0, 1.84, 0), 0x5a4030, 0x30201a)], mat));
      // a sheet ghost's face is three holes: two eyes, and a mouth that stretches when he talks
      const hole = (rx: number, ry: number, x: number, y: number, z: number, turn: number) => {
        const o = mk([w(blob(rx, ry, 0.03, 8, 6), 0x16141c), w(place(blob(rx * 0.3, rx * 0.3, 0.01, 5, 4), -rx * 0.3, ry * 0.4, 0.026), 0xffffff)], mat);
        o.position.set(x, y, z); o.rotation.set(-0.16, turn, 0); return o;
      };
      const gm = hole(0.05, 0.04, 0, 1.3, 0.392, 0);
      g.add(hole(0.055, 0.085, -0.12, 1.52, 0.335, -0.35), hole(0.055, 0.085, 0.12, 1.52, 0.335, 0.35), gm);
      g.userData.talk = (open: boolean) => { gm.scale.set(open ? 1.2 : 1, open ? 2.3 : 1, 1); };
      break;
    }
    case 'zombie': {
      const sk = 0x8fae7a;
      g.add(mk([w(place(lathe([[0.001, 0.36], [0.36, 0.38], [0.38, 0.8], [0.34, 1.24], [0.18, 1.36], [0.001, 1.38]], 10), 0, 0, 0, 0, 0, 0, 1, 1, 0.66), 0xd98aa4, 0x9a5a72),
        w(place(new THREE.BoxGeometry(0.5, 0.74, 0.04), 0, 0.82, 0.25), 0xf2ead8, 0xc0b89c), w(place(capsule(0.12, 0.2, 6), -0.18, 0.2, 0), 0x3a3340), w(place(capsule(0.12, 0.2, 6), 0.18, 0.2, 0), 0x3a3340),
        w(place(blob(0.28, 0.28, 0.27, 10, 8), 0, 1.58, 0), sk, 0x7a9868), w(place(blob(0.2, 0.18, 0.2), 0, 1.86, -0.1), 0xe2b04a, 0x9a7020), w(place(blob(0.29, 0.14, 0.27), 0, 1.72, -0.04), 0xe2b04a, 0x9a7020),
        w(place(capsule(0.07, 0.46, 6), -0.42, 1.1, 0.26, 1.35), sk, 0x64805a), w(place(capsule(0.07, 0.46, 6), 0.42, 1.1, 0.26, 1.35), sk, 0x64805a),
        w(place(new THREE.CylinderGeometry(0.12, 0.1, 0.24, 8), 0.42, 1.2, 0.6), 0x8a5a36), w(place(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 8), 0.42, 1.34, 0.6), 0xf2ead8)], mat));
      face = new Face(g, mat, 0.28, 1.7, 1.5, K.cells.zombie, 0, 1.58, 0.008, 1, 1, 0.97);
      break;
    }
    case 'pumpkin': {
      g.add(mk([w(place(lathe([[0.001, 0.4], [0.24, 0.42], [0.27, 0.9], [0.2, 1.28], [0.001, 1.3]], 8), 0, 0, 0, 0, 0, 0, 1, 1, 0.7), 0x2f5a3c, 0x1c3a26), w(place(new THREE.BoxGeometry(0.1, 0.7, 0.05), 0, 0.9, 0.19), 0xe2aa3f),
        w(place(capsule(0.08, 0.28, 6), -0.13, 0.22, 0), 0x1c1a22), w(place(capsule(0.08, 0.28, 6), 0.13, 0.22, 0), 0x1c1a22),
        w(place(blob(0.37, 0.31, 0.37, 12, 8), 0, 1.6, 0), 0xf08c2a, 0xa8521a), ...[0, 1, 2, 3, 4, 5].map(i => w(place(new THREE.TorusGeometry(0.34, 0.03, 3, 8, Math.PI), 0, 1.6, 0, 0, i * 0.52, Math.PI / 2, 1, 0.9, 1), 0xc8681c)),
        w(place(lathe([[0.3, 0], [0.33, 0.06], [0.3, 0.16], [0.001, 0.18]], 9), 0, 1.86, 0), 0xa02a2a, 0x601818), w(place(new THREE.BoxGeometry(0.36, 0.04, 0.26), 0, 1.88, 0.28), 0x1c1a22),
        w(place(capsule(0.05, 0.5, 5), -0.34, 1.0, 0.1, 0.3), 0x2f5a3c), w(place(capsule(0.05, 0.5, 5), 0.34, 1.0, 0.16, 0.9), 0x2f5a3c), w(place(new THREE.BoxGeometry(0.16, 0.22, 0.16), 0.34, 0.78, 0.42), 0x565a68)], mat));
      const fa = mk([at(cone(0.075, 0.11, 3, 0xffe27a), -0.13, 1.66, 0.34, Math.PI / 2), at(cone(0.075, 0.11, 3, 0xffe27a), 0.13, 1.66, 0.34, Math.PI / 2), at(box(0.28, 0.05, 0.04, 0xffe27a), 0, 1.5, 0.35), at(box(0.1, 0.14, 0.1, 0xffc04a), 0.34, 0.78, 0.42)], m.glow);
      const fb = mk([at(cone(0.075, 0.11, 3, 0xffe27a), -0.13, 1.66, 0.34, Math.PI / 2), at(cone(0.075, 0.11, 3, 0xffe27a), 0.13, 1.66, 0.34, Math.PI / 2), at(box(0.26, 0.13, 0.04, 0xffe27a), 0, 1.48, 0.35), at(box(0.1, 0.14, 0.1, 0xffc04a), 0.34, 0.78, 0.42)], m.glow);
      fb.visible = false; g.add(fa, fb);
      g.userData.talk = (open: boolean) => { fa.visible = !open; fb.visible = open; };
      break;
    }
    case 'vampire':
      g.add(mk([w(place(lathe([[0.5, 0.42], [0.46, 0.6], [0.3, 1.1], [0.2, 1.36], [0.001, 1.38]], 9), 0, 0, -0.02), 0x3a2044, 0x16101c), w(place(new THREE.BoxGeometry(0.34, 0.5, 0.26), 0, 0.85, 0.06), 0x1c1a22),
        w(place(new THREE.BoxGeometry(0.12, 0.3, 0.04), 0, 0.92, 0.2), 0xa02a2a), w(place(blob(0.24, 0.26, 0.24, 10, 8), 0, 1.42, 0.06), 0xd8dce6, 0xbcc2d2),
        w(place(blob(0.25, 0.2, 0.24), 0, 1.5, -0.02), 0x16141c), w(place(new THREE.ConeGeometry(0.08, 0.16, 3), 0, 1.5, 0.22, Math.PI * 0.6), 0x16141c),
        w(place(new THREE.BoxGeometry(0.72, 0.52, 0.06), 0, 1.25, -0.2, 0.3), 0x8a1a2e, 0x4a0e1a), w(place(new THREE.BoxGeometry(0.3, 0.14, 0.5), -0.14, 0.5, 0.26), 0x1c1a22), w(place(new THREE.BoxGeometry(0.3, 0.14, 0.5), 0.14, 0.5, 0.26), 0x1c1a22),
        w(place(new THREE.BoxGeometry(0.12, 0.4, 0.12), -0.14, 0.25, 0.5), 0x1c1a22), w(place(new THREE.BoxGeometry(0.12, 0.4, 0.12), 0.14, 0.25, 0.5), 0x1c1a22)], mat));
      face = new Face(g, mat, 0.24, 1.6, 1.5, K.cells.vampire, 0, 1.42, 0.068, 1, 1.08, 0.97);
      break;
  }
  if (face) { const f = face; g.userData.talk = (open: boolean) => f.show(open ? 1 : 0); }
  return g;
}

// ───────────────────────── Small pests ─────────────────────────
export class EnemyView {
  root = new THREE.Group(); upper = new THREE.Group();
  constructor(kind: string, m: Mats) {
    const gum = kind === 'rat' ? 0x565a68 : 0xe07890, tooth = kind === 'rat' ? C.copper : 0xf8f4e4, g2 = shade(gum, 0.6);
    const jaw = (flip: number) => {
      const parts = [at(torus(0.3, 0.1, gum, Math.PI, 5, 10), 0, 0, 0, Math.PI / 2, 0, 0), at(sph(0.12, g2), 0, 0, -0.02)];
      for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * Math.PI; parts.push(at(box(0.075, 0.15, 0.06, tooth, shade(tooth, 0.8)), Math.cos(a) * 0.3, 0.1 * flip, Math.sin(a) * 0.3, 0, -a + Math.PI / 2, 0)); }
      return mk(parts, m.vc);
    };
    const lower = jaw(1); lower.position.y = 0.18;
    this.upper.add(jaw(-1)); this.upper.position.set(0, 0.5, -0.02);
    this.root.add(lower, this.upper);
    if (kind === 'rat') this.root.add(mk([at(cyl(0.03, 0.03, 0.3, 5, C.copper), 0, 0.4, -0.2, 1.2), at(torus(0.1, 0.03, C.copper, Math.PI * 2, 4, 8), 0, 0.5, -0.36)], m.vc));
    this.upper.add(mk([at(sph(0.075, 0xffffff, 0xd0d0d0, 7, 5), -0.13, 0.14, 0.2), at(sph(0.075, 0xffffff, 0xd0d0d0, 7, 5), 0.13, 0.14, 0.2), at(sph(0.035, 0x16141c, 0x16141c, 5, 4), -0.13, 0.15, 0.265), at(sph(0.035, 0x16141c, 0x16141c, 5, 4), 0.13, 0.15, 0.265)], m.glow));
  }
  update(e: { pos: P3; prev: P3; yaw: number; state: string; hop: number; alive: boolean }, visible: boolean, time: number, alpha = 1) {
    this.root.visible = visible && e.alive;
    if (!this.root.visible) return;
    const hopH = e.state === 'stun' ? 0 : Math.abs(Math.sin(e.hop)) * (e.state === 'lunge' ? 0.5 : 0.2);
    between(this.root, e.prev, e.pos, alpha, hopH);
    this.root.rotation.y = e.yaw;
    this.root.rotation.z = e.state === 'stun' ? Math.sin(time * 14) * 0.3 : 0;
    const open = e.state === 'tele' ? 0.9 : e.state === 'lunge' ? 0.2 : e.state === 'stun' ? 0.5 : Math.abs(Math.sin(time * 9 + e.pos.x)) * 0.55;
    this.upper.rotation.x = -open;
    const s = e.state === 'tele' ? 1 + Math.sin(time * 40) * 0.08 : 1;
    this.root.scale.setScalar(s * 1.15);
  }
}

// ───────────────────────── Mine cart, villain ─────────────────────────
export function cartModel(m: Mats): FrankenCartArt {
  const ir = 0x565a68, cu = C.copper;
  const cart = new THREE.Group();
  const parts = [...CART_BODY_BOXES.map(b => at(box(b.w, b.h, b.d, b.copper ? cu : ir, b.copper ? 0x7a4a26 : undefined), b.x, b.y, b.z)),
    at(cyl(0.05, 0.05, 0.4, 5, ir), 0, 1.3, 1.15), at(cyl(0.07, 0.07, 0.3, 6, 0x9aa0a8), -0.82, 0.86, 0.6, 0, 0, Math.PI / 2), at(cyl(0.07, 0.07, 0.3, 6, 0x9aa0a8), 0.82, 0.86, 0.6, 0, 0, Math.PI / 2)];
  const wheelParts: THREE.BufferGeometry[] = [];
  for (const z of [-0.7, 0.7]) {
    wheelParts.push(at(cyl(0.06, 0.06, 1.14, 6, ir), 0, 0.3, z, 0, 0, Math.PI / 2));
    for (const x of [-RAIL_HALF_GAUGE, RAIL_HALF_GAUGE]) wheelParts.push(at(cyl(0.3, 0.3, 0.12, 10, 0x3a3d46), x, 0.3, z, 0, 0, Math.PI / 2), at(cyl(0.1, 0.1, 0.14, 6, 0x9aa0a8), x, 0.3, z, 0, 0, Math.PI / 2));
  }
  const wheels = mk(wheelParts, m.vc);
  const tub = grp(mk(parts, m.vc), mk([at(box(0.2, 0.24, 0.2, 0xffe0a0, 0xf2a03a), 0, 1.62, 1.15)], m.glow));
  return fitFrankenCart(cart, wheels, tub, m.vc);
}

export function villainModel(m: Mats): THREE.Group {
  const velvet = 0x572647, ink = 0x1b142b, brass = 0xf9b25b, piping = 0xb47051;
  const g = new THREE.Group();
  // A pleated mourning coat. Each ridge travels from the clasp to a separate
  // point on the hem. Keep the centre front open around the brass fastenings.
  const coat: THREE.BufferGeometry[] = [];
  const folds = 52;
  const cloth = new THREE.CylinderGeometry(1,1,1,folds,6,true).toNonIndexed();
  const pos = cloth.getAttribute('position');
  const rows = [[6.58,1.09],[6.12,1.46],[5.38,.98],[4.6,.8],[3.3,1.19],[1.27,1.8],[.27,2.19]];
  for (let i=0;i<pos.count;i++) {
    const u=cloth.getAttribute('uv').getX(i), theta=u*Math.PI*2;
    const row=Math.round((.5-pos.getY(i))*6);
    const [y,r]=rows[row];
    const ripple=Math.cos(theta*13);
    const wide=r*(1+.11*ripple);
    const hem=row===6 ? .26*ripple : 0;
    pos.setXYZ(i,Math.sin(theta)*wide,y+hem,Math.cos(theta)*wide*.77-(row/6)**3*.35);
  }
  cloth.computeVertexNormals();
  coat.push(paint(cloth,0x693956,ink));
  // High folded collar, hood, crescent brow, three points on the old crown.
  coat.push(at(cyl(1.46,.82,.91,12,velvet,ink),0,6.68,-.24,.32,0,0,1,1,.84),
    at(torus(1.46,.062,piping,Math.PI*2,5,20),0,7.11,-.1,Math.PI/2+.32,0,0,1,.84,1),
    at(sph(1,0x392749,ink,12,9),0,7.14,.1,0,0,0,1,1.12,1),
    at(sph(.84,0x170f25,0x100a18,10,9),0,7.06,.53,0,0,0,1,1,.82),
    at(cyl(.94,.86,.36,12,brass,0x844434),0,7.95,.04,.05,0,-.1),
    at(cyl(.92,.94,.15,12,0x942b49,velvet),0,7.98,.04,.05,0,-.1));
  for(const side of [-1,0,1]) {
    const h=side ? .99 : 1.42, z=side ? .46 : .84;
    coat.push(at(cone(.34,h,4,brass,0x975035),side*.78,8.04+h/2-.08*side,z,.04,Math.PI/4,-side*.24),
      at(sph(.11,brass),side*.9,8.04+h-.08*side,z+.04));
  }
  for(const s of [-1,1]) {
    coat.push(at(sph(.47,0x50304e,ink,7,5),s*.44,7.28,1,0,0,s*.32,1,.29,.47),
      at(sph(.68,velvet,ink,8,6),s*1.08,6.24,.06,0,0,-s*.28,1.12,.63,1.07),
      at(torus(.67,.055,piping),s*1.08,6.2,.06,Math.PI/2,0,-s*.27,1.12,1.04,1));
    coat.push(paint(tube([[s*1.24,6.47,.52],[s*.9,6.08,.89],[s*.49,5.91,1.12],[0,5.99,1.18]],
      [.05,.067,.055,.048],6,4),brass,0x934839));
    coat.push(paint(tube([[s*.54,5.99,1.07],[s*.28,5.36,.82],[s*.17,4.63,.64],
      [s*.38,3.31,.87],[s*.82,1.32,1.08],[s*1.16,.35,1.21]],[.08,.064,.045,.064,.086,.032],6,4),piping,velvet));
  }
  for(let i=0;i<4;i++) coat.push(at(sph(.097,brass),0,5.53-i*.31,.91-i*.075));
  coat.push(at(torus(.23,.069,brass),0,6,1.21),at(sph(.19,0xd74c5b,0x651629),0,6,1.22));
  g.add(mk(coat,m.vc));
  const eyes = [-1,1].map(s=>at(sph(.176,0xffd77d,0xff3620,7,5),s*.345,7.07,1.13,0,s*.31,s*.3,1.25,.6,.53));
  g.add(mk(eyes,m.glow));
  attachSkullHolder(g, m.vc, m.glow);
  return g;
}
void cyl; void fit;
