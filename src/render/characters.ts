// Characters, second pass (PDD §7.2 asset manifest, §7.3 animation). Everything is still built in code:
// lathed and swept bodies, a painted texture atlas per character for clothing detail, and face plates
// that swap for expressions and for talking. Poses are driven procedurally from simulation state.
import { finalSkull } from './final-skull';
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
import { CART_BODY_BOXES, RAIL_HALF_GAUGE } from '../sim/cart';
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
    parts.push(bone(tube(pts, [0.034, 0.03, 0.022], 5, 2)));
  }
  for (let i = 0; i < 7; i++) {
    parts.push(bone(place(new THREE.CylinderGeometry(0.05, 0.056, 0.07, 7), 0, -0.28 + i * 0.105, -0.19)));
    parts.push(bone(place(new THREE.BoxGeometry(0.03, 0.04, 0.1), 0, -0.29 + i * 0.105, -0.26, 0.45)));
  }
  parts.push(bone(place(new THREE.CylinderGeometry(0.062, 0.03, 0.36, 6), 0, 0.055, 0.262, -0.29, 0, 0, 1, 1, 0.45)));
  parts.push(bone(place(blob(0.075, 0.05, 0.03, 6, 5), 0, 0.235, 0.215, -0.29)));
  for (const s of [1, -1]) {
    parts.push(bone(tube([[0, 0.27, 0.27], [s * 0.16, 0.31, 0.2], [s * 0.3, 0.3, 0.02]], [0.03, 0.026, 0.034], 5, 3)));
    parts.push(bone(place(blob(0.1, 0.13, 0.03, 7, 5), s * 0.25, 0.16, -0.2, 0.2, s * 0.5, 0)));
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
  // tattered membrane, sagging between the finger bones
  const P: number[] = [], Cc: number[] = [], N: number[] = [];
  const cc = new THREE.Color(0x5e2439), edge = new THREE.Color(0x2e1220);
  const tri = (a: number[], b: number[], c: number[], ea: number, eb: number, ec: number) => {
    for (const [p, e] of [[a, ea], [b, eb], [c, ec]] as [number[], number][]) { P.push(p[0], p[1] - 0.005, p[2]); N.push(0, 1, 0); const k = new THREE.Color().copy(cc).lerp(edge, e); Cc.push(k.r, k.g, k.b); }
  };
  const O = [0, 0, 0], Wp = [0.6, 0, 0], all = [...tips, [-0.08, 0, -0.5]];
  tri(O, Wp, tips[0], 0, 0, 0.5);
  for (let i = 0; i < all.length - 1; i++) {
    const a = all[i], b = all[i + 1], mid = [(a[0] + b[0]) / 2 * 0.86 + 0.04, 0, (a[2] + b[2]) / 2 * 0.84];
    tri(O, a, mid, 0, 0.6, 1); tri(O, mid, b, 0, 1, 0.6);
  }
  const mem = new THREE.BufferGeometry();
  mem.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mem.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); mem.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  parts.push(mem);
  return { arm, fore: merge(parts) };
}

export class PlayerView {
  root = new THREE.Group();
  torso = new THREE.Group();
  pelvis = new THREE.Group();
  swordPivot = new THREE.Group();
  ribs: THREE.Mesh; lumbar: THREE.Mesh; pelvisMesh: THREE.Mesh; sword: THREE.Mesh; kiss: THREE.Mesh; bundle: THREE.Mesh;
  legs: { hip: THREE.Group; knee: THREE.Group }[] = [];
  wings: { root: THREE.Group; fore: THREE.Group; side: number }[] = [];
  arms: ArmRig[] = [];
  skull: THREE.Group;
  visRoll = 0; lastRoll = 0; walk = 0; flapT = 0; lastAir = 0; rb = 0; heading = 0; glideK = 0; standK = 0; lastForm = '';
  assembleT = 0; idleT = 0; showK = 0;
  private startStandK = 0;
  private readonly gripPoint = new THREE.Vector3();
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
    this.kiss = mk([at(sph(0.06, 0xf03a58, 0xa01a34, 7, 5), -0.036, 0.1, 0.33, 0, 0, 0.3, 1.3, 0.62, 0.4), at(sph(0.06, 0xf03a58, 0xa01a34, 7, 5), 0.036, 0.1, 0.33, 0, 0, -0.3, 1.3, 0.62, 0.4),
      at(sph(0.05, 0xd02a48, 0x90162c, 7, 5), 0, 0.075, 0.33, 0, 0, 0, 1.5, 0.55, 0.4)], m.glow);
    const femur = () => bone(place(lathe([[0.001, 0], [0.058, 0.01], [0.07, 0.05], [0.045, 0.1], [0.035, 0.34], [0.05, 0.4], [0.066, 0.43], [0.03, 0.46], [0.001, 0.47]], 7), 0, 0, 0, Math.PI));
    this.bundle = mk([place(femur(), 0.17, 0.24, -0.31, 0, 0, 0.7), place(femur(), -0.17, 0.24, -0.33, 0, 0, -0.7)], m.vc);
    this.torso.add(this.ribs, this.kiss, this.bundle);
    this.skull=finalSkull(m.vc);this.torso.add(this.skull);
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
        ...[-0.036, 0, 0.036].map(x => bone(tube([[x * 0.5, -0.44, 0.01], [x, -0.455, 0.13], [x * 1.2, -0.46, 0.24]], [0.022, 0.018, 0.014], 4, 2)))], m.vc);
      const knee = grp(shin); knee.position.y = -0.46;
      const hip = grp(new THREE.Mesh(femur(), m.vc), knee); hip.position.set(0.17 * side, 0.5, 0);
      this.root.add(hip); this.legs.push({ hip, knee });
    }
    this.root.add(this.torso, this.pelvis);
  }

  fadeNearCamera(distance: number, upright: boolean, legacyPop = false) {
    const opacity = playerCameraOpacity(distance, upright, legacyPop);
    for (const mat of this.fadeMaterials) mat.opacity = opacity;
    if (opacity === 0) this.root.visible = false;
  }

  update(g: Game, dt: number, alpha: number, time: number, sp0: Speech | null = null) {
    const p = g.player;
    const has = (id: string) => g.bones.has(id);
    between(this.root, p.prev, p.pos, alpha);
    const upright = p.form === 'upright';
    const sp = p.speedH(), riding = g.cart.riding;
    if (riding) {
      // Boarding finishes the on-foot pose before seating; a tumble must not sweep through the tub.
      this.heading = p.yaw; this.rb = 0; this.visRoll = 0; this.lastRoll = p.rollPhase;
      this.glideK = 0; this.flapT = 0; this.assembleT = 0; this.showK = 0;
      for (const l of this.legs) { l.hip.rotation.x = 0; l.knee.rotation.x = 0; }
    }
    const rolling = !upright && !p.charging && p.thrustT <= 0 && sp > 0.65;
    this.heading = dampAngle(this.heading, rolling ? Math.atan2(p.vel.x, p.vel.z) : p.yaw, 18, dt);
    const handStrike = p.strikeKind === 'backhand' && p.thrustT > 0 && upright && !riding;
    if (handStrike) this.heading = p.yaw;
    this.root.rotation.set(0, this.heading, 0, 'YXZ');
    const blink = p.invuln > 0 && g.mode === 'play' && Math.floor(time * 18) % 2 === 0;
    this.root.visible = g.deadT <= 0 && !blink;
    const thrust = p.strikeKind === 'poke' && p.thrustT > 0 && !riding ? Math.sin((1 - p.thrustT / TUNE.thrustDuration) * Math.PI) : 0;
    this.sword.rotation.x = riding ? -1.1 : -0.16;
    if (p.form !== this.lastForm) {
      this.assembleT = this.lastForm && !riding ? 0.3 : 0;
      this.lastForm = p.form;
      this.startStandK = this.standK;
      for (const pose of this.assemblyPose) {
        pose.position.copy(pose.part.position);
        pose.rotation.copy(pose.part.quaternion);
      }
    }
    if (this.assembleT > 0) this.assembleT -= dt;
    const pop = this.assembleT > 0 ? 1 + Math.sin(this.assembleT / 0.3 * Math.PI) * 0.25 : 1;
    const previousWeight = smooth(this.assembleT / 0.3);
    this.standK = lerp(upright ? 1 : 0, this.startStandK, previousWeight);
    // restless when left alone: he looks about, fidgets, taps a foot (personality without a face, P19)
    this.idleT = (sp < 0.25 && p.grounded && g.mode === 'play' && !p.charging && thrust === 0) ? this.idleT + dt : 0;
    const fid = this.idleT > 3 ? Math.min(1, (this.idleT - 3) / 0.6) : 0;
    // when it is his "line", he rattles: the only way he can talk
    const rattle = !has('skull') && sp0 && sp0.who === 'You' && sp0.open ? 1 : 0;
    const look = fid * Math.sin(this.idleT * 1.7) * 0.55 + rattle * Math.sin(time * 40) * 0.12, hopF = fid * Math.max(0, Math.sin(this.idleT * 2.4 + 1) - 0.86) * 0.9 + rattle * Math.abs(Math.sin(time * 30)) * 0.03;

    this.skull.visible=has('skull');
    const skullAttach=g.mode==='card'&&g.card?.boneName==='Your Skull'?Math.max(0,1-g.card.t/1.2):0;
    this.skull.position.set(0,lerp(.07,.66,this.standK)+skullAttach*1.2,lerp(-.1,-.15,this.standK));
    this.skull.scale.setScalar(lerp(.66,1,this.standK));this.skull.rotation.y=skullAttach*Math.PI*2;
    this.skull.getObjectByName('jaw')!.rotation.x=sp0?.who==='You'&&sp0.open ? .12+Math.abs(Math.sin(time*16))*.2 : 0;
    this.lumbar.visible = has('lumbar');
    this.sword.visible = has('sword');
    this.kiss.visible = has('kissmark');
    this.bundle.visible = has('legs') && this.standK < 0.99;
    this.bundle.scale.setScalar(1 - this.standK);
    for (const l of this.legs) {
      l.hip.visible = has('legs') && this.standK > 0.01;
      l.hip.scale.setScalar(this.standK);
    }
    for (const w of this.wings) w.root.visible = has('wing');
    for (const arm of this.arms) {
      arm.shoulder.visible=has('arms');
      const standing=this.standK, holding=!!g.grips.hold;
      const show=g.mode==='card' && !!g.card && /Original Arms/.test(g.card.boneName);
      arm.shoulder.position.set(arm.side*lerp(.2,.35,standing),lerp(-.1,.29,standing),lerp(-.34,.01,standing));
      const swing=Math.sin(this.walk+(arm.side>0?Math.PI:0))*.45*clamp(sp/5,0,1);
      arm.shoulder.rotation.set(lerp(-2.7,holding?-1.05:show?-.8:swing,standing),0,arm.side*lerp(.3,show?.65:.1,standing));
      arm.elbow.rotation.x=lerp(-2.4,holding?-.65:show?-.9:-.18,standing);
      arm.hand.rotation.x=holding?.45:0;
    }

    if (p.airJumps > this.lastAir) this.flapT = 0.36;
    this.lastAir = p.airJumps;
    if (this.flapT > 0) this.flapT -= dt;
    this.glideK = damp(this.glideK, p.gliding ? 1 : 0, 12, dt);
    const flap = this.flapT > 0 ? Math.sin((1 - this.flapT / 0.36) * Math.PI * 2) : 0;
    // the acquisition card for the wing shows it off, spread and beating slowly
    this.showK = damp(this.showK, g.mode === 'card' && !!g.card && /wing/i.test(g.card.boneName) ? 1 : 0, 6, dt);
    for (const w of this.wings) {
      const open = Math.max(this.glideK, this.flapT > 0 ? 0.9 : 0, this.showK);
      const wob = this.glideK * Math.sin(time * 9 + w.side) * 0.06;
      // folded: upper bone hangs down the back, forearm doubles back up, membrane pleats shut
      // (the mirrored wing's own z and y turns are negated, or it would fold the opposite way)
      w.root.rotation.z = w.side * (lerp(-1.15, 0.12, open) + flap * 0.7 + wob + this.showK * Math.sin(time * 4.5) * 0.22);
      w.root.rotation.y = w.side * lerp(0.5, 0.0, open);
      w.fore.rotation.z = lerp(2.45, 0.1, open);
      w.fore.scale.set(lerp(0.62, 1, open), 1, lerp(0.42, 1, open));
      w.root.scale.set(w.side, 1, lerp(0.8, 1, open));
    }

    if (upright) {
      const air = !p.grounded && !riding;
      this.walk += sp * dt * 3.4;
      const stride = clamp(sp / 5, 0, 1);
      const bob = p.grounded ? Math.abs(Math.sin(this.walk)) * 0.05 * stride : 0;
      const lean = this.glideK * 1.05 + stride * 0.12 - thrust * 0.45;
      this.torso.position.set(0, 1.03 + bob - this.glideK * 0.25 + hopF, this.glideK * 0.3 - thrust * 0.1);
      this.torso.rotation.set(lean, look, Math.sin(this.walk) * 0.06 * stride + fid * Math.sin(this.idleT * 3.1) * 0.04);
      this.torso.scale.set(pop, (1 - p.landSquash * 0.15) * pop, pop);
      this.pelvis.position.set(0, 0.5 + bob * 0.6, thrust * 0.3);
      this.pelvis.rotation.set(-thrust * 0.55 + this.glideK * 0.5, 0, 0);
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
      const dRoll = p.rollPhase - this.lastRoll; this.lastRoll = p.rollPhase;
      const want = thrust > 0 ? 0 : smooth((sp - 0.4) / 1.8);
      this.rb = damp(this.rb, p.charging ? 1 : want, 10, dt);
      this.visRoll += dRoll + (p.charging ? dt * (12 + 34 * p.charge) : 0);
      if (this.rb < 0.98) this.visRoll = dampAngle(this.visRoll, 0, (1 - this.rb) * 14, dt);
      const squash = 1 - p.landSquash * 0.22 - (p.charging ? 0.1 : 0);
      const jig = p.charging ? Math.sin(time * 60) * 0.02 * p.charge : 0;
      this.torso.position.set(jig, lerp(0.1, 0, this.rb) - (1 - squash) * 0.3 + hopF, 0);
      this.torso.rotation.set(this.visRoll, look, fid * Math.sin(this.idleT * 2.9) * 0.08);
      this.torso.scale.set((1 + (1 - squash) * 0.5) * pop, squash * pop, pop);
      const oy = lerp(-0.3, -0.08, this.rb);
      this.pelvis.position.set(jig, oy * Math.cos(this.visRoll) - thrust * 0.02, oy * Math.sin(this.visRoll) + thrust * 0.32);
      this.pelvis.rotation.set(this.visRoll - thrust * 0.5, 0, 0);
      this.swordPivot.rotation.y = this.rb * Math.PI / 2;
      this.lumbar.scale.y = 0.6;
    }
    if (this.assembleT > 0) {
      for (const pose of this.assemblyPose) {
        pose.part.position.lerp(pose.position, previousWeight);
        pose.part.quaternion.slerp(pose.rotation, previousWeight);
      }
      for (const leg of this.legs) leg.hip.position.y = this.pelvis.position.y;
    }
    if (handStrike) {
      const pose = backhandPose(p.thrustT);
      this.torso.position.set(0, 1.03, 0); this.torso.rotation.set(0, 0, 0); this.torso.scale.setScalar(1);
      for (const arm of this.arms) {
        arm.shoulder.position.set(arm.side * .35, .29, .01);
        arm.shoulder.rotation.set(arm.side > 0 ? pose.shoulderX : -.7, arm.side > 0 ? pose.yaw : -.25, 0, 'YXZ');
        arm.elbow.rotation.x = arm.side > 0 ? pose.elbowX : -1.25;
        arm.hand.rotation.x = 0;
      }
    }
    if (g.grips.hold && upright) {
      const target=g.level.gripTargets.find(t=>t.id===g.grips.hold!.id)!;
      const handle=g.grips.handle(target);
      this.root.updateMatrixWorld(true);
      for (const arm of this.arms) {
        this.gripPoint.set(handle.x+Math.cos(this.heading)*arm.side*.35,handle.y,
          handle.z-Math.sin(this.heading)*arm.side*.35);
        this.torso.worldToLocal(this.gripPoint).sub(arm.shoulder.position);
        const dy=this.gripPoint.y,dz=this.gripPoint.z;
        const upper=.4,lower=.49,d=Math.min(upper+lower-.001,Math.hypot(dy,dz));
        const bend=Math.acos(clamp((upper*upper+lower*lower-d*d)/(2*upper*lower),-1,1));
        const elbow=Math.PI-bend;
        const shoulder=-Math.atan2(dz,-dy)-Math.atan2(lower*Math.sin(elbow),upper+lower*Math.cos(elbow));
        arm.shoulder.rotation.set(shoulder,0,0);arm.elbow.rotation.x=elbow;arm.hand.rotation.x=0;
      }
    }
  }
}

// ───────────────────────── Francis ─────────────────────────
export class FrancisView {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group();
  arms: THREE.Group[] = []; fore: THREE.Group[] = []; legs: THREE.Group[] = [];
  face: Face; walk = 0; sit = 0; blinkT = 2;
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
      const leg = grp(mk([w(place(capsule(0.27, 0.42), 0, -0.44, 0), 0x2f3344, 0x1e2130), w(place(new THREE.CylinderGeometry(0.31, 0.34, 0.42, 9), 0, -0.82, 0.02), dk, 0x0e0d12),
        w(place(blob(0.35, 0.21, 0.5), 0, -1.0, 0.16), 0x2a2628, 0x0e0d12), w(place(new THREE.BoxGeometry(0.66, 0.1, 0.98), 0, -1.12, 0.14), 0x0e0d12)], mat));
      leg.position.set(0.42 * s, 1.13, 0); this.root.add(leg); this.legs.push(leg);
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
  update(b: Francis, dt: number, time: number, sp: Speech | null = null, alpha = 1) {
    between(this.root, b.prev, b.pos, alpha);
    this.root.rotation.y = dampAngle(this.root.rotation.y, b.yaw, 14, dt);
    const st = b.state;
    let lean = 0, armX = [0.1, 0.1], armZ = [0.12, -0.12], foreX = [-0.15, -0.15], headX = 0, headZ = 0, bodyY = 1.1, legX = [0, 0], sitT = 0, face = 0;
    const breathe = Math.sin(time * 2) * 0.03;
    switch (st) {
      case 'teleCharge':
        lean = b.aimLocked ? 0.62 : 0.35;
        armX = b.aimLocked ? [-0.9, 0.65] : [0.9, 0.9];
        foreX = [-0.6, -0.6]; headX = -0.2; face = 2;
        legX = b.aimLocked ? [0, -0.38] : [Math.sin(time * 16) * 0.4, 0];
        break;
      case 'charge': lean = 0.6; armX = [-1.4, -1.4]; armZ = [0.5, -0.5]; this.walk += dt * 16; legX = [Math.sin(this.walk) * 0.9, -Math.sin(this.walk) * 0.9]; face = 2; break;
      case 'teleStomp': { const k = Math.sin(time * 20) * 0.05; lean = -0.2; armX = [-2.9 + k, -2.9 - k]; armZ = [0.3, -0.3]; legX = [-0.7, 0]; bodyY = 1.2; face = 2; break; }
      case 'tired': lean = 0.55; armX = [0.3, 0.3]; foreX = [-0.1, -0.1]; headX = 0.4 + Math.sin(time * 5) * 0.08; bodyY = 1.0 + Math.sin(time * 5) * 0.04; face = 1; break;
      case 'stunned': lean = Math.sin(time * 4) * 0.2; headZ = Math.sin(time * 6) * 0.35; armX = [0.2, 0.2]; armZ = [0.7, -0.7]; face = 3; break;
      case 'hurt': lean = -0.5; armX = [-1.0, -1.0]; armZ = [1.0, -1.0]; headX = -0.4; face = 3; break;
      case 'defeated': sitT = 1; armX = [-0.5, -0.5]; foreX = [-0.9, -0.9]; headX = 0.25; face = 0; break;
      case 'friend': { const wave = Math.sin(time * 1.3) > 0.82 ? Math.sin(time * 9) * 0.4 : 0; armX = [0.1, wave ? -2.6 : 0.1]; armZ = [0.12, -0.3 - wave]; headZ = Math.sin(time * 0.8) * 0.08; face = 4; break; }
      case 'dormant': armX = [0.5, 0.5]; armZ = [0.5, -0.5]; foreX = [-1.6, -1.6]; headX = 0.2; break;
    }
    if (sp && sp.who === 'Francis') { face = sp.open ? 1 : (st === 'friend' ? 4 : 0); headX += sp.open ? -0.06 : 0; }
    this.face.show(face);
    this.sit = damp(this.sit, sitT, 6, dt);
    bodyY = lerp(bodyY, 0.42, this.sit);
    const r = 12;
    this.body.position.y = damp(this.body.position.y, bodyY + breathe, r, dt);
    this.body.rotation.x = damp(this.body.rotation.x, lean, r, dt);
    this.head.rotation.x = damp(this.head.rotation.x, headX, r, dt); this.head.rotation.z = damp(this.head.rotation.z, headZ, r, dt);
    for (let i = 0; i < 2; i++) {
      this.arms[i].rotation.x = damp(this.arms[i].rotation.x, armX[i], r, dt); this.arms[i].rotation.z = damp(this.arms[i].rotation.z, armZ[i], r, dt);
      this.fore[i].rotation.x = damp(this.fore[i].rotation.x, foreX[i], r, dt);
      this.legs[i].rotation.x = damp(this.legs[i].rotation.x, lerp(legX[i], -1.5, this.sit), r, dt);
      this.legs[i].position.y = lerp(1.13, 0.5, this.sit);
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
  head = new THREE.Group(); jaw = new THREE.Group(); face: Face; ears: THREE.Mesh[] = []; lamp: THREE.Mesh;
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
      w(place(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 6), -0.2, -0.86, 0.05), dk), w(place(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 6), 0.2, -0.86, 0.05), dk),
      ...[-0.2, 0.2].flatMap(x => [-0.07, 0, 0.07].map(o => w(place(new THREE.ConeGeometry(0.04, 0.24, 4), x + o, -1.06, 0.13 - Math.abs(o) * 0.5, Math.PI - 0.6), cu, cud))),
      w(tube([[0, 0.2, -0.5], [0, 0.6, -0.86], [0, 1.0, -0.9]], [0.03, 0.02, 0.014], 4, 3), dk)], mat));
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
  update(b: Bat, dt: number, time: number, sp: Speech | null = null, alpha = 1) {
    between(this.root, b.prev, b.pos, alpha);
    this.root.rotation.y = dampAngle(this.root.rotation.y, b.yaw, 12, dt);
    const st = b.state;
    // wing pose: shoulder lift, shoulder sweep (back), elbow, wrist, finger spread
    let flapAmp = 0.5, flapSp = 11, lift = 0.12, sweep = 0.1, elbow = -0.25, wrist = -0.15, spread = 1;
    let pitch = 0, headZ = 0, headX = 0, face = 0, bob = Math.sin(time * 3) * 0.12, roll = 0, jaw = 0.05, ear = 0;
    const cloak = () => { flapAmp = 0.015; lift = -0.95; sweep = -0.3; elbow = -0.95; wrist = -2.55; spread = 0.3; bob = 0; };
    switch (st) {
      case 'sonar': face = 2; flapSp = 16; lift = 0.5; elbow = -0.1; pitch = 0.4; ear = 0.25; jaw = 0.5; break;
      case 'swoop': flapAmp = 0.06; lift = 0.05; sweep = 0.75; elbow = -0.35; wrist = -0.5; spread = 0.7; pitch = 1.0; bob = 0; ear = -0.3; jaw = 0.6; break;
      case 'stall': case 'overheat': flapAmp = 0.03; lift = -0.85; sweep = 0.15; elbow = -0.55; wrist = -0.4; spread = 0.8; pitch = 0.25; bob = 0; headZ = Math.sin(time * 5) * 0.4; face = 3; roll = Math.sin(time * 9) * 0.05; ear = -0.5; jaw = 0.5; break;
      case 'pulseTele': flapAmp = 0.08; lift = 0.95; elbow = 0.1; wrist = 0; face = Math.floor(time * 16) % 2 ? 2 : 0; bob = 0; jaw = 0.7; headX = -0.25; break;
      case 'toCenter': pitch = 0.6; flapSp = 15; sweep = 0.3; break;
      case 'hurt': flapAmp = 0.9; flapSp = 26; roll = Math.sin(time * 30) * 0.3; face = 3; jaw = 0.6; break;
      case 'defeated': case 'friend': cloak(); face = 4; headZ = Math.sin(time * 1.1) * 0.2; ear = Math.sin(time * 2.3) > 0.9 ? 0.3 : 0; break;
      case 'dormant': cloak(); headX = 0.12; break;
    }
    if (sp && sp.who === 'Nose Fur Alpha 2') { face = sp.open ? 1 : (st === 'friend' ? 4 : 0); jaw = sp.open ? 0.55 : 0.08; }
    this.face.show(face);
    this.lamp.visible = Math.floor(time * (st === 'overheat' || st === 'stall' ? 8 : 1.5)) % 2 === 0;
    const f = Math.sin(time * flapSp) * flapAmp, f2 = Math.sin(time * flapSp - 0.9) * flapAmp;
    for (const w of this.wings) {
      w.a.rotation.z = damp(w.a.rotation.z, w.s * (lift + f), 20, dt);
      w.a.rotation.y = damp(w.a.rotation.y, w.s * sweep, 12, dt);
      w.b.rotation.z = damp(w.b.rotation.z, elbow + f2 * 0.7, 20, dt);
      w.c.rotation.z = damp(w.c.rotation.z, wrist + f2 * 0.5, 20, dt);
      w.c.scale.z = damp(w.c.scale.z, spread, 10, dt);
    }
    this.ears.forEach((e, i) => { e.rotation.z = damp(e.rotation.z, (i ? 0.5 : -0.5) * (1 + ear), 10, dt); });
    this.jaw.rotation.x = damp(this.jaw.rotation.x, jaw, 18, dt);
    // near the floor the body rides up so he stands on his talons (the simulation rests him 0.9 m up, and his
    // legs reach 1.56 m below his centre: without this they, and the bottom of the boiler, were under the deck)
    const stand = Math.max(0, (1.56 - (b.pos.y - b.floorY)) / 1.35);
    this.body.position.y = damp(this.body.position.y, bob + stand, 8, dt);
    this.body.rotation.x = damp(this.body.rotation.x, pitch, 10, dt);
    this.body.rotation.z = roll;
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);
    this.head.rotation.x = damp(this.head.rotation.x, headX - this.body.rotation.x * 0.7, 12, dt);
  }
}

// ───────────────────────── Lilith ─────────────────────────
export class LilithView {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group();
  arms: THREE.Group[] = []; fore: THREE.Group[] = []; legs: THREE.Group[] = []; tail: THREE.Group[] = []; wings: THREE.Group[] = [];
  face: Face; spin = 0; walk = 0; blinkT = 0;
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
    const st = b.state;
    let lean = 0, armX = [0.3, 0.3], armZ = [0.6, -0.6], foreX = [-1.82, -1.82], foreZ = [-1.03, 1.03], headX = 0, headZ = Math.sin(time * 0.9) * 0.06, hover = 0, legX = [0, 0], tailCurl = 0.35, tailWag = 0.25, sway = Math.sin(time * 1.6) * 0.05, wing = 0.2, face = 0;
    let spinning = false;
    switch (st) {
      case 'approach': lean = 0.3; hover = 0.12; armX = [0.7, 0.7]; armZ = [0.3, -0.3]; foreX = [-0.4, -0.4]; foreZ = [0, 0]; this.walk += dt * 9; legX = [Math.sin(this.walk) * 0.5, -Math.sin(this.walk) * 0.5]; wing = 0.7; face = 2; break;
      case 'sweepTele': lean = -0.15; armX = [-0.6, 0.9]; armZ = [1.0, -0.4]; foreX = [-0.5, -0.5]; foreZ = [0, 0]; tailCurl = -0.5; tailWag = 0; headX = -0.1; face = 2; break;
      case 'sweep': spinning = true; tailCurl = 0; tailWag = 0; armX = [0, 0]; armZ = [1.4, -1.4]; foreX = [0, 0]; foreZ = [0, 0]; face = 2; break;
      case 'recover': lean = 0.5; armX = [0.6, 0.6]; armZ = [0.2, -0.2]; foreX = [-0.2, -0.2]; foreZ = [0, 0]; headX = 0.35 + Math.sin(time * 6) * 0.08; tailCurl = 0.7; hover = -0.06; face = 3; break;
      case 'toCenter': hover = 0.5; lean = 0.2; wing = 0.9; face = 2; break;
      case 'waveTele': hover = 0.9 + Math.sin(time * 20) * 0.03; armX = [-2.8, -2.8]; armZ = [0.4, -0.4]; foreX = [-0.3, -0.3]; foreZ = [0, 0]; headX = -0.3; wing = 1.0; tailCurl = -0.2; face = 2; break;
      case 'kissTele': armX = [-1.5, 0.3]; armZ = [0.2, -0.6]; foreX = [-1.6, -1.82]; foreZ = [0, 1.03]; headX = -0.15; lean = 0.15; face = 0; break;
      case 'blinkTele': lean = 0.45; armX = [0.9, 0.9]; armZ = [0.3, -0.3]; foreX = [-0.3, -0.3]; foreZ = [0, 0]; hover = 0.15; wing = 1.0; face = 2; break;
      case 'dash': lean = 1.2; armX = [1.4, 1.4]; armZ = [0.2, -0.2]; foreX = [0, 0]; foreZ = [0, 0]; hover = 0.5; legX = [0.9, 1.1]; wing = 1.0; tailCurl = 0.05; face = 2; break;
      case 'hurt': lean = -0.45; armX = [-0.8, -0.8]; armZ = [1.1, -1.1]; foreX = [-0.5, -0.5]; foreZ = [0, 0]; headX = -0.4; face = 3; break;
      case 'defeated': case 'friend': armX = [0.5, 0.5]; armZ = [0.25, -0.25]; foreX = [-1.75, -1.75]; foreZ = [-1.25, 1.25]; headZ = 0.14 + Math.sin(time * 0.7) * 0.06; sway = Math.sin(time * 1.2) * 0.07; tailWag = 0.5; face = 4; break;
    }
    if (sp && sp.who === 'Lilith') { face = sp.open ? 1 : (st === 'friend' ? 4 : 0); headX -= sp.open ? 0.05 : 0; }
    this.face.show(face);
    if (spinning) this.spin += dt * (Math.PI * 2 / 0.32); else this.spin = dampAngle(this.spin, 0, 14, dt);
    this.root.rotation.y = dampAngle(this.root.rotation.y, b.yaw, 14, dt);
    this.body.rotation.y = this.spin;
    const r = 13;
    this.body.position.y = damp(this.body.position.y, 1.0 + hover + Math.sin(time * 2.2) * 0.015, r, dt);
    this.body.rotation.x = damp(this.body.rotation.x, lean, r, dt);
    this.body.rotation.z = sway;
    this.head.rotation.x = damp(this.head.rotation.x, headX, r, dt); this.head.rotation.z = damp(this.head.rotation.z, headZ, r, dt);
    for (let i = 0; i < 2; i++) {
      this.arms[i].rotation.x = damp(this.arms[i].rotation.x, armX[i], r, dt); this.arms[i].rotation.z = damp(this.arms[i].rotation.z, armZ[i], r, dt);
      this.fore[i].rotation.x = damp(this.fore[i].rotation.x, foreX[i], r, dt); this.fore[i].rotation.z = damp(this.fore[i].rotation.z, foreZ[i], r, dt);
      this.legs[i].position.y = this.body.position.y + 0.03; this.legs[i].rotation.x = damp(this.legs[i].rotation.x, legX[i] + lean * 0.5, r, dt);
      this.legs[i].rotation.y = this.spin;
      this.legs[i].position.x = Math.cos(this.spin) * 0.11 * (i ? -1 : 1); this.legs[i].position.z = -Math.sin(this.spin) * 0.11 * (i ? -1 : 1);
      this.wings[i].rotation.y = (i ? 1 : -1) * (0.6 - wing * 0.5 + Math.sin(time * 14) * 0.15 * wing);
    }
    for (let i = 0; i < this.tail.length; i++) {
      this.tail[i].rotation.x = damp(this.tail[i].rotation.x, tailCurl * (i === 0 ? 1.4 : 0.55), 10, dt);
      this.tail[i].rotation.y = Math.sin(time * 3 - i * 0.6) * tailWag * 0.5;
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
export function cartModel(m: Mats): { cart: THREE.Group; wheels: THREE.Mesh } {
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
  cart.add(mk(parts, m.vc), mk([at(box(0.2, 0.24, 0.2, 0xffe0a0, 0xf2a03a), 0, 1.62, 1.15)], m.glow), wheels);
  return { cart, wheels };
}

export function villainModel(m: Mats): THREE.Group {
  const dk = 0x120e1c, d2 = 0x1e1630;
  const g = new THREE.Group();
  g.add(mk([at(cone(2.3, 7, 9, d2, dk), 0, 3.5, 0), at(sph(1.0, d2, dk, 9, 7), 0, 7.0, 0.1), at(cone(1.1, 1.6, 7, dk), 0, 7.9, -0.1),
    at(cone(0.22, 0.9, 4, 0x3a2a14), -0.5, 8.5, 0.1, 0, 0, 0.25), at(cone(0.22, 0.9, 4, 0x3a2a14), 0.5, 8.5, 0.1, 0, 0, -0.25), at(cone(0.26, 1.2, 4, 0x3a2a14), 0, 8.8, 0.1),
    at(cyl(0.22, 0.3, 3.2, 6, d2, dk), 2.0, 6.6, 0.6, 0.2, 0, -0.9)], m.vc));
  g.add(mk([at(sph(0.13, 0xff3a2a, 0xff3a2a, 5, 4), -0.36, 7.1, 0.92), at(sph(0.13, 0xff3a2a, 0xff3a2a, 5, 4), 0.36, 7.1, 0.92)], m.glow));
  // the skull he is walking off with
  const skull = mk([at(sph(0.34, 0xf4efd8, 0xc9c0a0, 8, 6), 0, 0, 0), at(box(0.34, 0.2, 0.3, 0xe9e2c8), 0, -0.3, 0.06), at(sph(0.09, 0x16141c, 0x16141c, 5, 4), -0.13, 0.02, 0.27), at(sph(0.09, 0x16141c, 0x16141c, 5, 4), 0.13, 0.02, 0.27)], m.glow);
  skull.position.set(3.3, 8.3, 1.2); skull.name = 'skull';
  g.add(skull);
  return g;
}
void cyl; void fit;
