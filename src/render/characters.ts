// Characters built entirely from code: articulated hierarchies of vertex-coloured primitives,
// animated procedurally from simulation state (PDD §7.2, §7.3). No rigs, no imported models.
import * as THREE from 'three/webgpu';
import { box, cyl, sph, cone, torus, at, merge, shade } from './geo';
import { C } from './props';
import { Game } from '../sim/game';
import { Francis, Bat, Lilith, Boss } from '../sim/bosses';
import { lerp, clamp, smooth, wrapAngle } from '../sim/math';

export interface Mats { vc: THREE.Material; vc2: THREE.Material; glow: THREE.Material }

const mk = (parts: THREE.BufferGeometry[], mat: THREE.Material): THREE.Mesh => new THREE.Mesh(merge(parts), mat);
const grp = (...kids: THREE.Object3D[]): THREE.Group => { const g = new THREE.Group(); for (const k of kids) g.add(k); return g; };
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const dampAngle = (a: number, b: number, rate: number, dt: number) => a + wrapAngle(b - a) * (1 - Math.exp(-rate * dt));

// ───────────────────────── The protagonist ─────────────────────────
function wingGeo(): { arm: THREE.BufferGeometry; fore: THREE.BufferGeometry } {
  const bone = C.bone, mem = 0x5a2338;
  const arm = merge([at(cyl(0.035, 0.045, 0.5, 5, bone), 0.25, 0, 0, 0, 0, Math.PI / 2), at(sph(0.06, bone, shade(bone, 0.8), 6, 4), 0.5, 0, 0)]);
  const parts = [at(cyl(0.03, 0.04, 0.6, 5, bone), 0.3, 0, 0, 0, 0, Math.PI / 2)];
  // three finger bones fanning backwards with a tattered membrane between them
  const tips: number[][] = [[0.95, 0, -0.05], [0.8, 0, -0.5], [0.45, 0, -0.75]];
  for (const t of tips) {
    const len = Math.hypot(t[0] - 0.6, t[2]);
    const a = Math.atan2(-(t[2]), t[0] - 0.6);
    parts.push(at(cyl(0.015, 0.025, len, 4, bone), (0.6 + t[0]) / 2, 0, t[2] / 2, 0, a, Math.PI / 2));
  }
  const m = new THREE.BufferGeometry();
  const P = [0, 0, 0, 0.6, 0, 0, 0.45, 0, -0.75, 0.6, 0, 0, 0.8, 0, -0.5, 0.45, 0, -0.75, 0.6, 0, 0, 0.95, 0, -0.05, 0.8, 0, -0.5, 0, 0, 0, 0.45, 0, -0.75, -0.1, 0, -0.5];
  m.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  m.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(36).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const cc = new THREE.Color(mem); const col: number[] = [];
  for (let i = 0; i < 12; i++) { const k = 0.7 + (i % 3) * 0.2; col.push(cc.r * k, cc.g * k, cc.b * k); }
  m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  parts.push(m);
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
  visRoll = 0; lastRoll = 0; walk = 0; flapT = 0; lastAir = 0; rb = 0; heading = 0; glideK = 0; standK = 0; lastForm = '';
  assembleT = 0; idleT = 0;

  constructor(m: Mats) {
    const b = C.bone, bd = 0xb9ad8c;
    // ribcage
    const rp: THREE.BufferGeometry[] = [at(cyl(0.05, 0.055, 0.64, 6, b, bd), 0, 0, -0.2)];
    const R = [0.25, 0.32, 0.34, 0.3, 0.24], Y = [0.26, 0.13, 0, -0.13, -0.25];
    for (let i = 0; i < 5; i++) rp.push(at(torus(R[i], 0.034, b, Math.PI * 2, 4, 10), 0, Y[i], 0.02, Math.PI / 2, 0, 0, 1, 0.82, 1));
    rp.push(at(box(0.09, 0.42, 0.05, b, bd), 0, 0.05, 0.3), at(box(0.52, 0.05, 0.05, b, bd), 0, 0.3, 0.12), at(cyl(0.04, 0.05, 0.14, 5, b, bd), 0, 0.39, -0.2));
    this.ribs = mk(rp, m.vc);
    this.kiss = mk([at(sph(0.06, 0xe8304e, 0xa01a34, 6, 4), -0.035, 0.1, 0.33, 0, 0, 0.3, 1.3, 0.7, 0.4), at(sph(0.06, 0xe8304e, 0xa01a34, 6, 4), 0.035, 0.1, 0.33, 0, 0, -0.3, 1.3, 0.7, 0.4)], m.glow);
    this.bundle = mk([at(cyl(0.035, 0.035, 0.6, 5, b, bd), 0, 0, -0.3, 0, 0, 0.7), at(cyl(0.035, 0.035, 0.6, 5, b, bd), 0, 0, -0.32, 0, 0, -0.7),
      at(sph(0.055, b), 0.2, 0.23, -0.3), at(sph(0.055, b), -0.2, 0.23, -0.32), at(sph(0.055, b), -0.2, -0.23, -0.3), at(sph(0.055, b), 0.2, -0.23, -0.32)], m.vc);
    this.torso.add(this.ribs, this.kiss, this.bundle);
    const wg = wingGeo();
    for (const side of [1, -1]) {
      const fore = grp(new THREE.Mesh(wg.fore, m.vc2)); fore.position.x = 0.5;
      const root = grp(new THREE.Mesh(wg.arm, m.vc2), fore);
      root.position.set(0.1 * side, 0.18, -0.24); root.scale.x = side;
      this.torso.add(root); this.wings.push({ root, fore, side });
    }
    // pelvis + sword (hilt buried in the pelvis, blade pointing forward)
    this.pelvisMesh = mk([
      at(sph(0.2, b, bd, 7, 5), -0.14, 0.03, 0, 0, 0.35, 0.25, 1, 0.85, 0.45), at(sph(0.2, b, bd, 7, 5), 0.14, 0.03, 0, 0, -0.35, -0.25, 1, 0.85, 0.45),
      at(box(0.13, 0.2, 0.1, b, bd), 0, 0.02, -0.1), at(torus(0.1, 0.03, b, Math.PI, 4, 6), 0, -0.1, 0.06, 0, 0, Math.PI),
      at(sph(0.065, b), -0.2, -0.08, 0), at(sph(0.065, b), 0.2, -0.08, 0)], m.vc);
    this.lumbar = mk([0, 1, 2].map(i => at(cyl(0.065, 0.07, 0.07, 6, b, bd), 0, 0.14 + i * 0.1, -0.1)), m.vc);
    const steel = 0xd3dbe6;
    this.sword = mk([
      at(box(0.36, 0.07, 0.07, C.gold, 0x8a6424), 0, 0, 0.02), at(sph(0.045, C.gold), -0.19, 0, 0.02), at(sph(0.045, C.gold), 0.19, 0, 0.02),
      at(cone(0.075, 1.15, 4, steel, 0x8f9aab), 0, 0, 0.62, Math.PI / 2, 0, 0, 1, 1, 0.28),
      at(box(0.02, 0.012, 0.7, 0x8f9aab), 0, 0.012, 0.45)], m.vc);
    this.swordPivot.add(this.sword); this.swordPivot.position.set(0, -0.02, 0.1); this.sword.rotation.x = -0.16;
    this.pelvis.add(this.pelvisMesh, this.lumbar, this.swordPivot);
    // legs
    for (const side of [1, -1]) {
      const shin = mk([at(cyl(0.035, 0.045, 0.42, 5, b, bd), 0, -0.21, 0), at(sph(0.055, b), 0, 0, 0), at(box(0.1, 0.06, 0.24, b, bd), 0, -0.43, 0.06)], m.vc);
      const knee = grp(shin); knee.position.y = -0.44;
      const thigh = mk([at(cyl(0.045, 0.05, 0.44, 5, b, bd), 0, -0.22, 0), at(sph(0.065, b), 0, 0, 0)], m.vc);
      const hip = grp(thigh, knee); hip.position.set(0.17 * side, 0.48, 0);
      this.root.add(hip); this.legs.push({ hip, knee });
    }
    this.root.add(this.torso, this.pelvis);
  }

  update(g: Game, dt: number, alpha: number, time: number) {
    const p = g.player;
    const has = (id: string) => g.bones.has(id);
    const x = lerp(p.prev.x, p.pos.x, alpha), y = lerp(p.prev.y, p.pos.y, alpha), z = lerp(p.prev.z, p.pos.z, alpha);
    this.root.position.set(x, y, z);
    this.heading = dampAngle(this.heading, p.yaw, 18, dt);
    this.root.rotation.y = this.heading;
    const blink = p.invuln > 0 && g.mode === 'play' && Math.floor(time * 18) % 2 === 0;
    this.root.visible = g.deadT <= 0 && !blink;
    const upright = p.form === 'upright';
    const sp = p.speedH();
    const thrust = p.thrustT > 0 ? Math.sin((1 - p.thrustT / 0.28) * Math.PI) : 0;
    if (p.form !== this.lastForm) { this.assembleT = this.lastForm ? 0.3 : 0; this.lastForm = p.form; }
    if (this.assembleT > 0) this.assembleT -= dt;
    const pop = this.assembleT > 0 ? 1 + Math.sin(this.assembleT / 0.3 * Math.PI) * 0.25 : 1;
    this.standK = damp(this.standK, upright ? 1 : 0, 16, dt);
    // restless when left alone: he looks about, fidgets, taps a foot (personality without a face, P19)
    this.idleT = (sp < 0.25 && p.grounded && g.mode === 'play' && !p.charging && thrust === 0) ? this.idleT + dt : 0;
    const fid = this.idleT > 3 ? Math.min(1, (this.idleT - 3) / 0.6) : 0;
    const look = fid * Math.sin(this.idleT * 1.7) * 0.55, hopF = fid * Math.max(0, Math.sin(this.idleT * 2.4 + 1) - 0.86) * 0.9;

    this.lumbar.visible = has('lumbar');
    this.sword.visible = has('sword');
    this.kiss.visible = has('kissmark');
    this.bundle.visible = has('legs') && !upright;
    for (const l of this.legs) l.hip.visible = upright;
    for (const w of this.wings) w.root.visible = has('wing');

    // wings
    if (p.airJumps > this.lastAir) this.flapT = 0.36;
    this.lastAir = p.airJumps;
    if (this.flapT > 0) this.flapT -= dt;
    this.glideK = damp(this.glideK, p.gliding ? 1 : 0, 12, dt);
    const flap = this.flapT > 0 ? Math.sin((1 - this.flapT / 0.36) * Math.PI * 2) : 0;
    for (const w of this.wings) {
      const open = Math.max(this.glideK, this.flapT > 0 ? 0.9 : 0);
      const wob = this.glideK * Math.sin(time * 9 + w.side) * 0.06;
      // folded: upper bone hangs down the back, forearm doubles back up, membrane pleats shut
      w.root.rotation.z = lerp(-1.45, 0.12, open) + flap * 0.7 + wob;
      w.root.rotation.y = lerp(0.25, 0.0, open);
      w.fore.rotation.z = lerp(2.75, 0.1, open);
      w.fore.scale.z = lerp(0.22, 1, open);
      w.root.scale.set(w.side, 1, lerp(0.6, 1, open));
    }

    if (upright) {
      const air = !p.grounded;
      this.walk += sp * dt * 3.4;
      const stride = clamp(sp / 5, 0, 1);
      const bob = p.grounded ? Math.abs(Math.sin(this.walk)) * 0.05 * stride : 0;
      const lean = this.glideK * 1.05 + stride * 0.12 - thrust * 0.45;
      this.torso.position.set(0, 1.03 + bob - this.glideK * 0.25, this.glideK * 0.3 - thrust * 0.1);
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
        l.hip.position.y = 0.48 + bob * 0.6; l.hip.position.z = thrust * 0.26;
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
  }
}

// ───────────────────────── Francis ─────────────────────────
export class FrancisView {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group();
  arms: THREE.Group[] = []; fore: THREE.Group[] = []; legs: THREE.Group[] = [];
  walk = 0; sit = 0;
  constructor(m: Mats) {
    const skin = 0x86a85f, coat = 0x3a4a6a, dk = 0x1c1a22;
    for (const s of [1, -1]) {
      const leg = grp(mk([at(box(0.52, 0.95, 0.6, 0x2a2d3a), 0, -0.5, 0), at(box(0.64, 0.36, 0.9, dk), 0, -0.95, 0.12)], m.vc));
      leg.position.set(0.42 * s, 1.13, 0); this.root.add(leg); this.legs.push(leg);
    }
    this.body.add(mk([
      at(box(1.75, 1.5, 1.0, coat, 0x26324a), 0, 0.75, 0), at(box(0.5, 1.2, 0.08, 0xc9c2a8), 0, 0.8, 0.5), at(box(1.8, 0.18, 1.05, C.copper), 0, 0.12, 0),
      at(sph(0.46, coat, 0x26324a), -1.0, 1.42, 0), at(sph(0.46, coat, 0x26324a), 1.0, 1.42, 0),
      at(box(0.16, 0.16, 0.06, C.gold), 0, 0.95, 0.56), at(box(0.16, 0.16, 0.06, C.gold), 0, 0.55, 0.56),
      at(cyl(0.22, 0.26, 0.3, 6, skin), 0, 1.62, 0)], m.vc));
    this.body.position.y = 1.1;
    for (const s of [1, -1]) {
      const fore = grp(mk([at(box(0.38, 0.85, 0.38, skin, 0x5d7a40), 0, -0.42, 0), at(box(0.52, 0.5, 0.52, skin, 0x5d7a40), 0, -1.05, 0),
        at(box(0.4, 0.06, 0.4, dk), 0, -0.2, 0)], m.vc));
      fore.position.y = -0.9;
      const arm = grp(mk([at(box(0.44, 0.95, 0.44, coat, 0x26324a), 0, -0.45, 0)], m.vc), fore);
      arm.position.set(1.08 * s, 1.4, 0); this.body.add(arm); this.arms.push(arm); this.fore.push(fore);
    }
    this.head.add(mk([
      at(box(0.98, 0.86, 0.92, skin, 0x6a8a48), 0, 0.43, 0), at(box(1.04, 0.22, 0.98, dk), 0, 0.9, 0), at(box(1.02, 0.16, 0.22, 0x5d7a40), 0, 0.62, 0.42),
      at(cyl(0.09, 0.09, 0.32, 6, 0x9aa0a8), -0.6, 0.4, 0, 0, 0, Math.PI / 2), at(cyl(0.09, 0.09, 0.32, 6, 0x9aa0a8), 0.6, 0.4, 0, 0, 0, Math.PI / 2),
      at(box(0.42, 0.06, 0.05, dk), 0, 0.17, 0.47), at(box(0.04, 0.3, 0.03, dk), 0.3, 0.72, 0.47, 0, 0, 0.3),
      at(cyl(0.5, 0.52, 0.26, 8, 0x4a6a9a), 0, 1.12, -0.02), at(box(0.7, 0.06, 0.4, 0x4a6a9a), 0, 1.0, 0.5),
      at(cyl(0.51, 0.53, 0.07, 8, 0xe6e6e6), 0, 1.1, -0.02)], m.vc));
    this.head.add(mk([at(box(0.17, 0.11, 0.05, 0xffe27a), -0.22, 0.46, 0.47), at(box(0.17, 0.11, 0.05, 0xffe27a), 0.22, 0.46, 0.47)], m.glow));
    this.head.position.y = 1.72; this.body.add(this.head);
    this.root.add(this.body);
  }
  update(b: Francis, dt: number, time: number) {
    this.root.position.set(b.pos.x, b.pos.y, b.pos.z);
    this.root.rotation.y = dampAngle(this.root.rotation.y, b.yaw, 14, dt);
    const st = b.state;
    let lean = 0, armX = [0.1, 0.1], armZ = [0.12, -0.12], foreX = [-0.15, -0.15], headX = 0, headZ = 0, bodyY = 1.1, legX = [0, 0], sitT = 0;
    const breathe = Math.sin(time * 2) * 0.03;
    switch (st) {
      case 'teleCharge': lean = 0.35; armX = [0.9, 0.9]; foreX = [-0.6, -0.6]; legX = [Math.sin(time * 16) * 0.4, 0]; headX = -0.2; break;
      case 'charge': lean = 0.6; armX = [-1.4, -1.4]; armZ = [0.5, -0.5]; this.walk += dt * 16; legX = [Math.sin(this.walk) * 0.9, -Math.sin(this.walk) * 0.9]; break;
      case 'teleStomp': { const k = Math.sin(time * 20) * 0.05; lean = -0.2; armX = [-2.9 + k, -2.9 - k]; armZ = [0.3, -0.3]; legX = [-0.7, 0]; bodyY = 1.2; break; }
      case 'tired': lean = 0.55; armX = [0.3, 0.3]; foreX = [-0.1, -0.1]; headX = 0.4 + Math.sin(time * 5) * 0.08; bodyY = 1.0 + Math.sin(time * 5) * 0.04; break;
      case 'stunned': lean = Math.sin(time * 4) * 0.2; headZ = Math.sin(time * 6) * 0.35; armX = [0.2, 0.2]; armZ = [0.7, -0.7]; break;
      case 'hurt': lean = -0.5; armX = [-1.0, -1.0]; armZ = [1.0, -1.0]; headX = -0.4; break;
      case 'defeated': sitT = 1; armX = [-0.5, -0.5]; foreX = [-0.9, -0.9]; headX = 0.25; break;
      case 'friend': { const wave = Math.sin(time * 1.3) > 0.82 ? Math.sin(time * 9) * 0.4 : 0; armX = [0.1, wave ? -2.6 : 0.1]; armZ = [0.12, -0.3 - wave]; headZ = Math.sin(time * 0.8) * 0.08; break; }
      case 'dormant': armX = [0.5, 0.5]; armZ = [0.5, -0.5]; foreX = [-1.6, -1.6]; headX = 0.2; break;
    }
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
export class BatView {
  root = new THREE.Group(); body = new THREE.Group(); wings: { a: THREE.Group; b: THREE.Group; s: number }[] = [];
  visor: THREE.Mesh; visorMat: THREE.MeshBasicMaterial; head = new THREE.Group();
  constructor(m: Mats) {
    const st = 0x6f6c98, dk = 0x3d3b5c, cu = C.copper;
    this.body.add(mk([
      at(sph(0.62, st, dk, 9, 7), 0, 0, 0, 0, 0, 0, 1, 1.15, 0.9), at(torus(0.6, 0.06, cu, Math.PI * 2, 4, 12), 0, 0.05, 0, Math.PI / 2),
      at(box(0.4, 0.3, 0.1, 0x2a2940), 0, -0.1, 0.52), at(cone(0.09, 0.3, 4, cu), -0.2, -0.82, 0.1, Math.PI), at(cone(0.09, 0.3, 4, cu), 0.2, -0.82, 0.1, Math.PI)], m.vc));
    this.body.add(mk([at(box(0.1, 0.1, 0.04, 0x7dffb0), -0.1, -0.08, 0.58), at(box(0.1, 0.1, 0.04, 0xffd27a), 0.1, -0.08, 0.58)], m.glow));
    const hp: THREE.BufferGeometry[] = [at(sph(0.42, st, dk, 8, 6), 0, 0, 0), at(cone(0.18, 0.56, 6, cu, 0x7a4a26), -0.27, 0.42, -0.05, -0.2, 0, 0.45), at(cone(0.18, 0.56, 6, cu, 0x7a4a26), 0.27, 0.42, -0.05, -0.2, 0, -0.45),
      at(cone(0.1, 0.2, 5, dk), 0, -0.1, 0.44, Math.PI / 2)];
    // the nose fur. It is important that the nose fur is visible.
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.33; hp.push(at(cyl(0.008, 0.012, 0.3, 3, 0xe6dcc0), Math.sin(a) * 0.13, -0.2 - Math.abs(a) * 0.03, 0.52, 1.1, 0, -a)); }
    this.head.add(mk(hp, m.vc));
    this.visorMat = new THREE.MeshBasicMaterial({ color: 0xff4a4a });
    this.visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.13, 0.1), this.visorMat);
    this.visor.position.set(0, 0.07, 0.36); this.head.add(this.visor);
    this.head.position.set(0, 0.72, 0.22); this.body.add(this.head);
    for (const s of [1, -1]) {
      const b2 = grp(mk([at(box(0.9, 0.06, 0.08, st), 0.45, 0, 0), at(box(0.86, 0.025, 0.7, 0x3a2d50, 0x2a2040), 0.45, -0.01, -0.36), at(cone(0.05, 0.3, 4, cu), 0.92, 0, 0, 0, 0, -Math.PI / 2)], m.vc2));
      b2.position.x = 0.85;
      const a = grp(mk([at(box(0.85, 0.08, 0.1, st), 0.42, 0, 0), at(box(0.8, 0.025, 0.6, cu, 0x7a4a26), 0.42, -0.01, -0.32), at(sph(0.09, cu), 0.85, 0, 0)], m.vc2), b2);
      a.position.set(0.5 * s, 0.3, -0.1); a.scale.x = s;
      this.body.add(a); this.wings.push({ a, b: b2, s });
    }
    this.root.add(this.body); this.root.scale.setScalar(1.35);
  }
  update(b: Bat, dt: number, time: number) {
    this.root.position.set(b.pos.x, b.pos.y, b.pos.z);
    this.root.rotation.y = dampAngle(this.root.rotation.y, b.yaw, 12, dt);
    const st = b.state;
    let flapAmp = 0.55, flapSp = 11, base = 0.15, fold = 0.2, pitch = 0, headZ = 0, visor = 0xff4a4a, bob = Math.sin(time * 3) * 0.12, roll = 0;
    switch (st) {
      case 'sonar': visor = Math.floor(time * 14) % 2 ? 0x7dffff : 0xffffff; flapSp = 16; base = 0.5; pitch = 0.5; break;
      case 'swoop': flapAmp = 0.08; base = -0.5; fold = 0.9; pitch = 1.0; bob = 0; break;
      case 'stall': case 'overheat': flapAmp = 0.03; base = -1.0; fold = 0.4; pitch = 0.25; bob = 0; headZ = Math.sin(time * 5) * 0.4; visor = st === 'overheat' ? (Math.floor(time * 10) % 2 ? 0xff8a2a : 0x802a10) : 0x66305a; roll = Math.sin(time * 9) * 0.05; break;
      case 'pulseTele': flapAmp = 0.1; base = 0.9; visor = Math.floor(time * 16) % 2 ? 0xffe27a : 0xff4a4a; bob = 0; break;
      case 'toCenter': pitch = 0.6; flapSp = 15; break;
      case 'hurt': flapAmp = 0.9; flapSp = 26; roll = Math.sin(time * 30) * 0.3; visor = 0xffffff; break;
      case 'defeated': case 'friend': flapAmp = 0.04; base = -1.05; fold = 1.2; bob = 0; visor = 0x7dffb0; headZ = Math.sin(time * 1.1) * 0.25; break;
      case 'dormant': flapAmp = 0.02; base = -1.1; fold = 1.4; bob = 0; visor = 0x503050; pitch = 0; break;
    }
    this.visorMat.color.setHex(visor);
    const f = Math.sin(time * flapSp) * flapAmp;
    for (const w of this.wings) {
      w.a.rotation.z = damp(w.a.rotation.z, base + f, 20, dt);
      w.b.rotation.z = damp(w.b.rotation.z, -fold * 1.3 + f * 0.6, 20, dt);
    }
    this.body.position.y = damp(this.body.position.y, bob, 8, dt);
    this.body.rotation.x = damp(this.body.rotation.x, pitch, 10, dt);
    this.body.rotation.z = roll;
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);
    this.head.rotation.x = -this.body.rotation.x * 0.7;
  }
}

// ───────────────────────── Lilith ─────────────────────────
export class LilithView {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group();
  arms: THREE.Group[] = []; fore: THREE.Group[] = []; legs: THREE.Group[] = []; tail: THREE.Group[] = []; wings: THREE.Group[] = [];
  spin = 0; walk = 0;
  constructor(m: Mats) {
    const skin = 0xcba9dc, sk2 = 0x9a7fb4, coat = 0x8a2d46, cd = 0x4f1a2a, dk = 0x241a22, hair = 0x3a1232, hl = 0x9a2a66;
    for (const s of [1, -1]) {
      const leg = grp(mk([at(cyl(0.085, 0.105, 0.48, 6, skin, sk2), 0, -0.24, 0), at(cyl(0.06, 0.085, 0.5, 6, dk), 0, -0.72, 0), at(cyl(0.09, 0.09, 0.06, 6, C.gold), 0, -0.48, 0),
        at(box(0.11, 0.07, 0.24, dk), 0, -0.97, 0.05)], m.vc));
      leg.position.set(0.11 * s, 1.0, 0); this.root.add(leg); this.legs.push(leg);
    }
    this.body.add(mk([
      at(sph(0.2, cd, 0x2a0f18, 8, 6), 0, 0, 0, 0, 0, 0, 1.08, 0.78, 0.85), at(cyl(0.16, 0.125, 0.4, 7, coat, cd), 0, 0.28, 0),
      at(sph(0.19, coat, cd, 8, 6), 0, 0.46, 0.02, 0, 0, 0, 1.12, 0.78, 0.86), at(cyl(0.13, 0.13, 0.05, 7, C.gold), 0, 0.1, 0),
      at(box(0.3, 0.06, 0.1, C.gold), 0, 0.57, 0.08), at(cyl(0.05, 0.06, 0.12, 6, skin, sk2), 0, 0.64, 0)], m.vc));
    this.body.position.y = 1.0;
    for (const s of [1, -1]) {
      const fore = grp(mk([at(cyl(0.04, 0.045, 0.3, 5, skin, sk2), 0, -0.15, 0), at(sph(0.052, skin), 0, -0.32, 0), at(cyl(0.05, 0.05, 0.05, 5, C.gold), 0, -0.26, 0)], m.vc));
      fore.position.y = -0.31;
      const arm = grp(mk([at(cyl(0.045, 0.055, 0.31, 5, coat, cd), 0, -0.155, 0), at(sph(0.062, coat), 0, 0, 0)], m.vc), fore);
      arm.position.set(0.22 * s, 0.53, 0); this.body.add(arm); this.arms.push(arm); this.fore.push(fore);
      // small wings
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.5, 0.32, -0.06, 0.42, -0.1, -0.05, 0, 0, 0, 0.42, -0.1, -0.05, 0.16, -0.26, -0.03], 3));
      wg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
      const wc = new THREE.Color(0x5a1f3e); wg.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(i => [wc.r * (0.7 + i * 0.08), wc.g, wc.b]), 3));
      const wing = grp(new THREE.Mesh(wg, m.vc2)); wing.position.set(0.06 * s, 0.45, -0.17); wing.scale.x = s;
      this.body.add(wing); this.wings.push(wing);
    }
    this.head.add(mk([
      at(sph(0.2, skin, sk2, 9, 7), 0, 0, 0, 0, 0, 0, 1, 1.08, 1), at(sph(0.235, hair, 0x1c0818, 9, 7), 0, 0.04, -0.06, 0, 0, 0, 1.02, 1.02, 0.95),
      at(cone(0.21, 0.85, 7, hl, hair), 0, -0.4, -0.16, Math.PI - 0.12), at(box(0.34, 0.1, 0.12, hair), 0, 0.15, 0.14, 0.3),
      at(cone(0.045, 0.3, 5, 0x1c1418), -0.13, 0.28, 0, -0.3, 0, 0.5), at(cone(0.045, 0.3, 5, 0x1c1418), 0.13, 0.28, 0, -0.3, 0, -0.5),
      at(box(0.1, 0.02, 0.02, 0x7a1a30), 0.015, -0.1, 0.19, 0, 0, 0.12)], m.vc));
    this.head.add(mk([at(box(0.07, 0.045, 0.02, 0xffc04a), -0.075, 0.01, 0.185), at(box(0.07, 0.045, 0.02, 0xffc04a), 0.075, 0.01, 0.185)], m.glow));
    this.head.add(mk([at(box(0.085, 0.015, 0.02, 0x1c0818), -0.075, 0.045, 0.19, 0, 0, -0.25), at(box(0.085, 0.015, 0.02, 0x1c0818), 0.075, 0.045, 0.19, 0, 0, 0.25)], m.vc));
    this.head.position.y = 0.86; this.body.add(this.head);
    // tail: chain of segments ending in a heart
    let parent: THREE.Object3D = this.body;
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.Group();
      if (i < 6) seg.add(mk([at(cyl(0.022, 0.028, 0.17, 4, cd), 0, 0, -0.085, Math.PI / 2)], m.vc));
      else seg.add(mk([at(sph(0.055, 0xe8304e, 0xa01a34, 6, 4), -0.04, 0, -0.08), at(sph(0.055, 0xe8304e, 0xa01a34, 6, 4), 0.04, 0, -0.08), at(cone(0.085, 0.12, 4, 0xe8304e, 0xa01a34), 0, 0, -0.01, -Math.PI / 2, Math.PI / 4)], m.vc));
      seg.position.set(0, i === 0 ? -0.02 : 0, i === 0 ? -0.14 : -0.17);
      parent.add(seg); parent = seg; this.tail.push(seg);
    }
    this.root.add(this.body);
  }
  update(b: Lilith, dt: number, time: number) {
    this.root.position.set(b.pos.x, b.pos.y, b.pos.z);
    this.root.visible = !b.hidden;
    const st = b.state;
    let lean = 0, armX = [0.25, 0.25], armZ = [0.75, -0.75], foreX = [-1.5, -1.5], foreZ = [-0.9, 0.9], headX = 0, headZ = Math.sin(time * 0.9) * 0.06, hover = 0, legX = [0, 0], tailCurl = 0.35, tailWag = 0.25, sway = Math.sin(time * 1.6) * 0.05, wing = 0.2;
    let spinning = false;
    switch (st) {
      case 'approach': lean = 0.3; hover = 0.12; armX = [0.7, 0.7]; armZ = [0.3, -0.3]; foreX = [-0.4, -0.4]; foreZ = [0, 0]; this.walk += dt * 9; legX = [Math.sin(this.walk) * 0.5, -Math.sin(this.walk) * 0.5]; wing = 0.7; break;
      case 'sweepTele': lean = -0.15; armX = [-0.6, 0.9]; armZ = [1.0, -0.4]; foreX = [-0.5, -0.5]; foreZ = [0, 0]; tailCurl = -0.5; tailWag = 0; headX = -0.1; break;
      case 'sweep': spinning = true; tailCurl = 0; tailWag = 0; armX = [0, 0]; armZ = [1.4, -1.4]; foreX = [0, 0]; foreZ = [0, 0]; break;
      case 'recover': lean = 0.5; armX = [0.6, 0.6]; armZ = [0.2, -0.2]; foreX = [-0.2, -0.2]; foreZ = [0, 0]; headX = 0.35 + Math.sin(time * 6) * 0.08; tailCurl = 0.7; hover = -0.06; break;
      case 'toCenter': hover = 0.5; lean = 0.2; wing = 0.9; break;
      case 'waveTele': hover = 0.9 + Math.sin(time * 20) * 0.03; armX = [-2.8, -2.8]; armZ = [0.4, -0.4]; foreX = [-0.3, -0.3]; foreZ = [0, 0]; headX = -0.3; wing = 1.0; tailCurl = -0.2; break;
      case 'kissTele': armX = [-1.5, 0.2]; armZ = [0.2, -0.75]; foreX = [-1.6, -1.5]; foreZ = [0, 0.9]; headX = -0.15; lean = 0.15; break;
      case 'blinkTele': lean = 0.45; armX = [0.9, 0.9]; armZ = [0.3, -0.3]; foreX = [-0.3, -0.3]; foreZ = [0, 0]; hover = 0.15; wing = 1.0; break;
      case 'dash': lean = 1.2; armX = [1.4, 1.4]; armZ = [0.2, -0.2]; foreX = [0, 0]; foreZ = [0, 0]; hover = 0.5; legX = [0.9, 1.1]; wing = 1.0; tailCurl = 0.05; break;
      case 'hurt': lean = -0.45; armX = [-0.8, -0.8]; armZ = [1.1, -1.1]; foreX = [-0.5, -0.5]; foreZ = [0, 0]; headX = -0.4; break;
      case 'defeated': case 'friend': armX = [0.5, 0.5]; armZ = [0.25, -0.25]; foreX = [-1.75, -1.75]; foreZ = [-1.25, 1.25]; headZ = 0.14 + Math.sin(time * 0.7) * 0.06; sway = Math.sin(time * 1.2) * 0.07; tailWag = 0.5; break;
    }
    if (spinning) this.spin += dt * (Math.PI * 2 / 0.32); else this.spin = dampAngle(this.spin, 0, 14, dt);
    this.root.rotation.y = dampAngle(this.root.rotation.y, b.yaw, 14, dt) ;
    this.body.rotation.y = this.spin;
    const r = 13;
    this.body.position.y = damp(this.body.position.y, 1.0 + hover + Math.sin(time * 2.2) * 0.015, r, dt);
    this.body.rotation.x = damp(this.body.rotation.x, lean, r, dt);
    this.body.rotation.z = sway;
    this.head.rotation.x = damp(this.head.rotation.x, headX, r, dt); this.head.rotation.z = damp(this.head.rotation.z, headZ, r, dt);
    for (let i = 0; i < 2; i++) {
      this.arms[i].rotation.x = damp(this.arms[i].rotation.x, armX[i], r, dt); this.arms[i].rotation.z = damp(this.arms[i].rotation.z, armZ[i], r, dt);
      this.fore[i].rotation.x = damp(this.fore[i].rotation.x, foreX[i], r, dt); this.fore[i].rotation.z = damp(this.fore[i].rotation.z, foreZ[i], r, dt);
      this.legs[i].position.y = this.body.position.y; this.legs[i].rotation.x = damp(this.legs[i].rotation.x, legX[i] + lean * 0.5, r, dt);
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

export function bossTop(b: Boss): number { return b.id === 'francis' ? 4.5 : b.id === 'bat' ? 1.9 : 2.5; }

// ───────────────────────── Townsfolk (static merged models with a little bob) ─────────────────────────
export function npcModel(kind: string, m: Mats): THREE.Group {
  const g = new THREE.Group();
  const eyes = (x: number, y: number, z: number, c = 0xffe27a, s = 0.05) => mk([at(sph(s, c, c, 5, 4), -x, y, z), at(sph(s, c, c, 5, 4), x, y, z)], m.glow);
  switch (kind) {
    case 'ghoul': {
      const sk = 0x7f9a84, ov = 0x4a5a7a;
      g.add(mk([at(sph(0.42, ov, 0x2e3a52, 8, 6), 0, 0.62, 0, 0.25, 0, 0, 1, 1.15, 0.95), at(sph(0.3, sk, 0x56705c, 8, 6), 0, 1.18, 0.16), at(cone(0.09, 0.3, 4, sk), -0.3, 1.26, 0.1, 0, 0, 1.2), at(cone(0.09, 0.3, 4, sk), 0.3, 1.26, 0.1, 0, 0, -1.2),
        at(cyl(0.3, 0.32, 0.14, 8, ov), 0, 1.42, 0.14), at(box(0.34, 0.04, 0.24, ov), 0, 1.38, 0.4), at(cyl(0.07, 0.07, 0.5, 5, sk), -0.36, 0.7, 0.2, 0.6), at(cyl(0.07, 0.07, 0.5, 5, sk), 0.36, 0.7, 0.2, 0.6),
        at(cyl(0.03, 0.03, 1.7, 5, C.wood), 0.42, 0.85, 0.42, 0.12, 0, -0.1), at(box(0.42, 0.1, 0.14, 0xc9c2a8), 0.5, 0.06, 0.52), at(cyl(0.2, 0.16, 0.3, 7, C.iron), -0.6, 0.15, 0.3),
        at(cyl(0.1, 0.12, 0.3, 5, ov), -0.16, 0.15, 0), at(cyl(0.1, 0.12, 0.3, 5, ov), 0.16, 0.15, 0)], m.vc), eyes(0.11, 1.22, 0.42));
      break;
    }
    case 'ghost':
      g.add(mk([at(cyl(0.34, 0.52, 1.2, 9, 0xe8eef2, 0x9fb4c4), 0, 0.95, 0), at(sph(0.34, 0xe8eef2, 0xd0dce4, 9, 6), 0, 1.55, 0), at(sph(0.07, 0x16141c, 0x16141c, 5, 4), -0.12, 1.6, 0.3), at(sph(0.07, 0x16141c, 0x16141c, 5, 4), 0.12, 1.6, 0.3),
        at(sph(0.06, 0x16141c, 0x16141c, 5, 4), 0, 1.44, 0.32, 0, 0, 0, 1, 1.5, 1), at(cyl(0.025, 0.025, 1.5, 5, C.wood), 0.5, 1.0, 0.1), at(box(0.26, 0.3, 0.04, C.iron), 0.5, 0.26, 0.1),
        at(cyl(0.45, 0.5, 0.08, 8, 0x4a3524), 0, 1.86, 0), at(cyl(0.24, 0.26, 0.2, 8, 0x4a3524), 0, 1.98, 0)], m.vc));
      break;
    case 'zombie': {
      const sk = 0x8fae7a;
      g.add(mk([at(box(0.7, 0.95, 0.42, 0xd98aa4, 0x9a5a72), 0, 0.85, 0), at(box(0.5, 0.7, 0.04, 0xf2ead8), 0, 0.8, 0.23), at(box(0.26, 0.4, 0.3, 0x3a3340), -0.18, 0.2, 0), at(box(0.26, 0.4, 0.3, 0x3a3340), 0.18, 0.2, 0),
        at(sph(0.28, sk, 0x64805a, 8, 6), 0, 1.58, 0), at(sph(0.2, 0xd9a441, 0x9a7020, 7, 5), 0, 1.86, -0.1), at(box(0.2, 0.04, 0.03, 0x4a1f2e), 0.02, 1.48, 0.27),
        at(cyl(0.07, 0.07, 0.6, 5, sk), -0.42, 1.1, 0.26, 1.35), at(cyl(0.07, 0.07, 0.6, 5, sk), 0.42, 1.1, 0.26, 1.35), at(cyl(0.12, 0.1, 0.24, 7, C.wood), 0.42, 1.2, 0.6), at(cyl(0.125, 0.125, 0.05, 7, 0xf2ead8), 0.42, 1.34, 0.6)], m.vc), eyes(0.1, 1.62, 0.26, 0xf2f2d0, 0.055));
      break;
    }
    case 'pumpkin':
      g.add(mk([at(box(0.5, 0.9, 0.34, 0x2f5a3c, 0x1c3a26), 0, 0.85, 0), at(box(0.1, 0.7, 0.05, C.gold), 0, 0.9, 0.18), at(cyl(0.08, 0.1, 0.42, 5, 0x1c1a22), -0.13, 0.2, 0), at(cyl(0.08, 0.1, 0.42, 5, 0x1c1a22), 0.13, 0.2, 0),
        at(sph(0.36, C.orange, 0xa8521a, 9, 6), 0, 1.6, 0, 0, 0, 0, 1, 0.84, 1), at(cyl(0.3, 0.32, 0.16, 8, 0xa02a2a), 0, 1.92, 0), at(box(0.36, 0.04, 0.26, 0x1c1a22), 0, 1.86, 0.28),
        at(cyl(0.05, 0.05, 0.6, 5, 0x2f5a3c), -0.34, 1.0, 0.1, 0.3), at(cyl(0.05, 0.05, 0.6, 5, 0x2f5a3c), 0.34, 1.0, 0.16, 0.9), at(box(0.16, 0.22, 0.16, C.iron), 0.34, 0.78, 0.42)], m.vc),
        mk([at(cone(0.07, 0.1, 3, 0xffe27a), -0.13, 1.66, 0.33, Math.PI / 2), at(cone(0.07, 0.1, 3, 0xffe27a), 0.13, 1.66, 0.33, Math.PI / 2), at(box(0.26, 0.05, 0.04, 0xffe27a), 0, 1.5, 0.34), at(box(0.1, 0.14, 0.1, 0xffc04a), 0.34, 0.78, 0.42)], m.glow));
      break;
    case 'vampire':
      g.add(mk([at(cone(0.5, 1.0, 7, 0x2a1830, 0x16101c), 0, 0.95, -0.02), at(box(0.34, 0.5, 0.26, 0x1c1a22), 0, 0.85, 0.06), at(box(0.12, 0.3, 0.04, 0xa02a2a), 0, 0.92, 0.2),
        at(sph(0.24, 0xd8dce6, 0xa8aec0, 8, 6), 0, 1.42, 0.06), at(sph(0.25, 0x16141c, 0x16141c, 8, 6), 0, 1.5, -0.02, 0, 0, 0, 1, 0.8, 0.95), at(cone(0.08, 0.16, 3, 0x16141c), 0, 1.5, 0.22, Math.PI * 0.6),
        at(box(0.7, 0.5, 0.06, 0x7a1a2a), 0, 1.25, -0.2, 0.3), at(box(0.3, 0.14, 0.5, 0x1c1a22), -0.14, 0.5, 0.26), at(box(0.3, 0.14, 0.5, 0x1c1a22), 0.14, 0.5, 0.26),
        at(box(0.12, 0.4, 0.12, 0x1c1a22), -0.14, 0.25, 0.5), at(box(0.12, 0.4, 0.12, 0x1c1a22), 0.14, 0.25, 0.5)], m.vc), eyes(0.09, 1.44, 0.28, 0xff5a5a, 0.035));
      break;
  }
  return g;
}

// ───────────────────────── Small pests ─────────────────────────
export class EnemyView {
  root = new THREE.Group(); upper = new THREE.Group();
  constructor(kind: string, m: Mats) {
    const gum = kind === 'rat' ? 0x4a4d58 : 0xd9788a, tooth = kind === 'rat' ? C.copper : 0xf4f0e0, g2 = shade(gum, 0.6);
    const jaw = (flip: number) => {
      const parts = [at(torus(0.3, 0.09, gum, Math.PI, 4, 8), 0, 0, 0, Math.PI / 2 * 1, 0, 0), at(box(0.1, 0.1, 0.1, g2), 0, 0, 0)];
      for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI; parts.push(at(cone(0.06, 0.16, 4, tooth), Math.cos(a) * 0.3, 0.1 * flip, Math.sin(a) * 0.3, flip < 0 ? Math.PI : 0)); }
      return mk(parts, m.vc);
    };
    const lower = jaw(1); lower.position.y = 0.18;
    this.upper.add(jaw(-1)); this.upper.position.set(0, 0.5, -0.02);
    this.root.add(lower, this.upper);
    if (kind === 'rat') this.root.add(mk([at(cyl(0.03, 0.03, 0.3, 4, C.copper), 0, 0.4, -0.2, 1.2), at(torus(0.1, 0.03, C.copper, Math.PI * 2, 3, 6), 0, 0.5, -0.36)], m.vc));
    this.root.add(mk([at(sph(0.05, 0xffe27a, 0xffe27a, 5, 4), -0.12, 0.62, 0.22), at(sph(0.05, 0xffe27a, 0xffe27a, 5, 4), 0.12, 0.62, 0.22)], m.glow));
  }
  update(e: { pos: { x: number; y: number; z: number }; yaw: number; state: string; hop: number; alive: boolean }, visible: boolean, time: number) {
    this.root.visible = visible && e.alive;
    if (!this.root.visible) return;
    const hopH = e.state === 'stun' ? 0 : Math.abs(Math.sin(e.hop)) * (e.state === 'lunge' ? 0.5 : 0.2);
    this.root.position.set(e.pos.x, e.pos.y + hopH, e.pos.z);
    this.root.rotation.y = e.yaw;
    this.root.rotation.z = e.state === 'stun' ? Math.sin(time * 14) * 0.3 : 0;
    const open = e.state === 'tele' ? 0.9 : e.state === 'lunge' ? 0.2 : e.state === 'stun' ? 0.5 : Math.abs(Math.sin(time * 9 + e.pos.x)) * 0.55;
    this.upper.rotation.x = -open;
    const s = e.state === 'tele' ? 1 + Math.sin(time * 40) * 0.08 : 1;
    this.root.scale.setScalar(s * 1.15);
  }
}

// ───────────────────────── Mine cart, villain ─────────────────────────
export function cartModel(m: Mats): THREE.Group {
  const ir = 0x4a4d58, cu = C.copper;
  const g = new THREE.Group();
  const parts = [at(box(1.5, 0.12, 2.1, ir), 0, 0.42, 0), at(box(0.1, 0.7, 2.1, cu, 0x7a4a26), -0.74, 0.8, 0), at(box(0.1, 0.7, 2.1, cu, 0x7a4a26), 0.74, 0.8, 0),
    at(box(1.5, 0.7, 0.1, cu, 0x7a4a26), 0, 0.8, 1.04), at(box(1.5, 0.7, 0.1, cu, 0x7a4a26), 0, 0.8, -1.04),
    // open-topped tub: a rim of four strips, not a lid
    at(box(0.14, 0.1, 2.3, ir), -0.76, 1.18, 0), at(box(0.14, 0.1, 2.3, ir), 0.76, 1.18, 0), at(box(1.66, 0.1, 0.14, ir), 0, 1.18, 1.08), at(box(1.66, 0.1, 0.14, ir), 0, 1.18, -1.08),
    at(cyl(0.05, 0.05, 0.4, 5, ir), 0, 1.3, 1.15), at(cyl(0.07, 0.07, 0.3, 6, 0x9aa0a8), -0.82, 0.86, 0.6, 0, 0, Math.PI / 2), at(cyl(0.07, 0.07, 0.3, 6, 0x9aa0a8), 0.82, 0.86, 0.6, 0, 0, Math.PI / 2)];
  for (const [x, z] of [[-0.7, 0.7], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7]]) parts.push(at(cyl(0.3, 0.3, 0.12, 9, 0x2a2c34), x, 0.3, z, 0, 0, Math.PI / 2));
  g.add(mk(parts, m.vc), mk([at(box(0.2, 0.24, 0.2, 0xffe0a0, 0xf2a03a), 0, 1.62, 1.15)], m.glow));
  return g;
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
