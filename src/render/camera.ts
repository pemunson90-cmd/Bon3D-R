// Third-person orbit camera with collision pull-in, boss lock-on, rail chase and scripted shots (PDD §4.4).
import * as THREE from 'three/webgpu';
import { Game } from '../sim/game';
import { wrapAngle, clamp, smooth, lerp } from '../sim/math';
import type { V3 } from '../sim/math';
import { cameraBlocked, cameraObstacles, clearBoom, clearTo } from './camera-obstacles';

/** `overhead`: the optional style that swings up over a cornered hero. Off (the default), the camera keeps the angle the player chose and only comes closer, as most third-person games do. */
export interface CamOpts { sens: number; invertY: boolean; invertX: boolean; auto: boolean; lock: boolean; shakeScale: number; dist: number; overhead?: boolean }

const OPENING: { t: number; p: number[]; l: number[] }[] = [
  { t: 0, p: [14, 20, 34], l: [0, 6, -6] },
  { t: 3.2, p: [7, 10, 24], l: [-4, 6, -2] },
  // stay inside the rim wall once the camera drops below its top
  { t: 5.6, p: [8, 6.5, 14.5], l: [-14, 6, 2] },
  { t: 8.2, p: [4, 3.6, 16.2], l: [-18, 5, 4] },
  { t: 9.6, p: [1.2, 2.8, 17.0], l: [0, 0.8, 13] },
  { t: 11, p: [0, 2.6, 17.4], l: [0, 1.1, 13] },
];

export class CameraRig {
  cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.15, 900);
  yaw = Math.PI; pitch = 0.36; distCur = 5;
  target = new THREE.Vector3(0, 1, 13);
  private quayLookOverridden = false;
  private shake = 0; private sinceLook = 9;
  private blend = 1; private fromP = new THREE.Vector3(); private fromL = new THREE.Vector3(); private lastMode = '';
  private curL = new THREE.Vector3();
  private lift = 0;   // extra pitch while something solid is right behind the hero
  private fwd = 0;    // how far in front of the hero the boom pivots while they are pressed against it
  private extendDelay = 0;
  private cardYaw = 0;   // which side the bone-card shot is taken from
  private dialogueShot: { speaker: object; position: THREE.Vector3; look: THREE.Vector3; clear: boolean } | null = null;

  setAspect(a: number) {
    if (this.cam.aspect !== a) this.dialogueShot = null;
    this.cam.aspect = a;
    this.cam.fov = a < 1.25 ? clamp(62 * Math.pow(1.25 / a, 0.62), 62, 96) : 62;
    this.cam.updateProjectionMatrix();
  }
  addShake(a: number) { this.shake = Math.min(1.2, this.shake + a); }
  snapBehind(yaw: number) { this.yaw = yaw; this.pitch = 0.36; this.sinceLook = 9; }
  /** Forward (x, z) of the camera on the ground plane, for camera-relative movement. */
  forward(): [number, number] { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }

  title(time: number) {
    const a = time * 0.07 + 0.6;
    this.cam.position.set(Math.sin(a) * 36, 13 + Math.sin(time * 0.11) * 2, Math.cos(a) * 36);
    this.cam.lookAt(-2, 7, -3);
    this.lastMode = 'title';
  }

  private clearance(): number {
    const t = Math.tan(this.cam.fov * Math.PI / 360);
    return Math.max(0.3, this.cam.near * Math.sqrt(1 + t * t * (1 + this.cam.aspect ** 2)) + 0.025);
  }

  /** For the bone-card shot: the side of the hero with the clearest view (not inside a boss, a wall or a fence). */
  private pickCardYaw(g: Game, x: number, y: number, z: number, yaw0: number): number {
    let best = yaw0, bestScore = -1;
    const h0 = g.player.form === 'upright' ? 0.5 : -0.1;
    const obstacles = cameraObstacles(g.level, g.cols, { x, y, z }, 5, true);
    for (const off of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
      let free = 3.4;
      for (const sway of [-0.3, 0, 0.3]) {
        const a = yaw0 + off + sway, sx = Math.sin(a), cz = Math.cos(a);
        for (let d = 0.7; d <= 3.41 && d < free; d += 0.3) {
          // along the real line of sight, from the body out to where the lens will be
          const px = x + sx * d, py = y + h0 + (1.1 - h0) * (d / 3.4), pz = z + cz * d;
          // everything solid counts here, including props the orbit camera is allowed to pass through:
          // for this shot anything between the lens and the hero spoils it (the bone's own pedestal, for one)
          let hit = cameraBlocked(obstacles, px, py, pz, 0.3);
          if (!hit) for (const b of g.bossList) if (!('hidden' in b && b.hidden) && Math.abs(py - b.pos.y - 1.2) < 3 && Math.hypot(px - b.pos.x, pz - b.pos.z) < b.bodyR + 0.7) hit = true;
          if (hit) { free = d; break; }
        }
      }
      const score = free - Math.abs(off) * 0.06;   // prefer the front when it is just as clear
      if (score > bestScore) { bestScore = score; best = yaw0 + off; }
    }
    return best;
  }

  private pickDialogueShot(g: Game, hero: V3, face: V3, speaker: object, facing: number) {
    const obstacles = cameraObstacles(g.level, g.cols, hero, 22, true);
    const mid = new THREE.Vector3(lerp(hero.x, face.x, 0.52), lerp(hero.y, face.y, 0.52) - 0.35, lerp(hero.z, face.z, 0.52));
    const dx = face.x - hero.x, dz = face.z - hero.z, span = Math.hypot(dx, dz);
    const base = span > 0.4 ? Math.atan2(dx, dz) : this.yaw;
    const clearance = this.clearance();
    const tanV = Math.tan(this.cam.fov * Math.PI / 360), tanH = tanV * this.cam.aspect;
    // Leave room for both bodies in a side view on the narrow cover screen.
    const distance = clamp(Math.max(4.15 + span * 0.39, (span * 0.5 + 0.7) / (tanH * 0.78)), 4.15, 13);
    const faceX = Math.sin(facing), faceZ = Math.cos(facing);
    let bestScore = -Infinity;
    let position = new THREE.Vector3(), look = mid;
    let clear = false, frontView = false;
    for (const off of [facing + Math.PI - base, 0.45, -0.45, 0, 0.85, -0.85, 1.2, -1.2, 1.65, -1.65, 2.2, -2.2, Math.PI]) {
      const a = base + off;
      for (const pitch of [0.22, 0.43, 0.62]) {
        const d = distance * Math.cos(pitch);
        const p = new THREE.Vector3(mid.x - Math.sin(a) * d, mid.y + Math.sin(pitch) * distance, mid.z - Math.cos(a) * d);
        if (cameraBlocked(obstacles, p.x, p.y, p.z, clearance)) continue;
        const forward = mid.clone().sub(p).normalize(), right = new THREE.Vector3(forward.z, 0, -forward.x).normalize();
        const up = forward.clone().cross(right);
        const framed = (point: V3) => {
          const diff = new THREE.Vector3(point.x - p.x, point.y - p.y, point.z - p.z);
          const depth = diff.dot(forward), height = diff.dot(up);
          return depth > 0 && Math.abs(diff.dot(right)) < 0.75 * depth * tanH && height < 0.82 * depth * tanV && height > -0.60 * depth * tanV;
        };
        const speakerVisible = framed(face) && clearTo(obstacles, p, face, 0.14) === 1;
        const heroVisible = framed(hero) && clearTo(obstacles, p, hero, 0.12) === 1;
        // A clear ray to the back of a speaker's head still misses the performance.
        const vx = p.x - face.x, vz = p.z - face.z;
        const front = (vx * faceX + vz * faceZ) / (Math.hypot(vx, vz) || 1);
        const separation = Math.min(1, Math.abs(dx * right.x + dz * right.z) / 1.8);
        const score = (speakerVisible ? 16 : 0) + (heroVisible ? 3 : 0)
          + (front > 0.12 ? 5 : 0) + front + separation - pitch * 0.4 - this.cam.position.distanceTo(p) * 0.025;
        if (score > bestScore) { bestScore = score; position = p; clear = speakerVisible; frontView = front > 0.12; }
      }
    }
    // Tight rooms can fit a close-up even when the two-shot is obstructed.
    if (!clear || !frontView) {
      for (const off of [0, 0.5, -0.5, 1.1, -1.1, 1.7, -1.7, Math.PI]) {
        const a = facing + off, p = new THREE.Vector3(face.x + Math.sin(a) * 3.2, face.y + 0.65, face.z + Math.cos(a) * 3.2);
        if (cameraBlocked(obstacles, p.x, p.y, p.z, clearance) || clearTo(obstacles, p, face, 0.14) < 1) continue;
        position = p;
        look = new THREE.Vector3(face.x, face.y - 0.3, face.z);
        clear = true;
        break;
      }
    }
    return { speaker, position, look, clear };
  }

  /** `alpha` is how far the display is between the last two simulation steps (the hero is drawn there too). */
  update(g: Game, lookX: number, lookY: number, dt: number, o: CamOpts, time: number, recenter: boolean, alpha = 1) {
    const p = g.player, cam = this.cam;
    const dialogue = g.mode === 'dialogue' ? g.dialogue : null;
    let speaker = null;
    if (dialogue) for (let i = dialogue.i; i >= 0 && !speaker; i--) {
      const who = dialogue.lines[i]?.who;
      speaker = g.bossList.find(b => b.name === who && !('hidden' in b && b.hidden)) ?? g.level.npcs.find(n => n.name === who) ?? null;
    }
    if (!speaker) this.dialogueShot = null;
    const mode = g.mode === 'cutscene' ? 'cut' : g.mode === 'card' ? 'card' : g.mode === 'rail' ? 'rail' : speaker ? 'dialogue' : 'orbit';
    // the hero where they are drawn: between the last two steps (a teleport is not interpolated)
    const ia = Math.hypot(p.pos.x - p.prev.x, p.pos.y - p.prev.y, p.pos.z - p.prev.z) > 2.5 ? 1 : alpha;
    const hx = lerp(p.prev.x, p.pos.x, ia), hy = lerp(p.prev.y, p.pos.y, ia), hz = lerp(p.prev.z, p.pos.z, ia);
    const hero = new THREE.Vector3(hx, hy + (p.form === 'upright' ? 1.15 : 0.55), hz);
    const subject = hero.clone();
    const clearance = this.clearance();
    const boss = g.activeBoss();
    const outsideArena = boss ? (x: number, z: number) => Math.hypot(x - boss.center.x, z - boss.center.z) > boss.arenaR : undefined;
    if (mode === 'card' && this.lastMode !== 'card') this.cardYaw = this.pickCardYaw(g, p.pos.x, p.pos.y, p.pos.z, p.yaw);
    if (mode !== this.lastMode) {
      this.extendDelay = 0;
      // ease between camera modes instead of cutting
      this.fromP.copy(cam.position); this.fromL.copy(this.curL);
      this.blend = this.lastMode === 'title' || this.lastMode === '' || cam.position.distanceTo(hero) > 14 ? 1 : 0;
      if (this.lastMode === 'rail' || this.lastMode === 'cut') { this.yaw = p.yaw; this.pitch = 0.36; }
      this.lastMode = mode;
    }
    const wantP = new THREE.Vector3(), wantL = new THREE.Vector3();
    const obstacles = mode === 'cut' || mode === 'rail' ? [] : cameraObstacles(g.level, g.cols, hero, 17, mode !== 'orbit');

    if (mode === 'cut' && g.cutscene) {
      const t = g.cutscene.t;
      let i = 0; while (i < OPENING.length - 2 && OPENING[i + 1].t <= t) i++;
      const a = OPENING[i], b = OPENING[i + 1], k = smooth((t - a.t) / (b.t - a.t));
      wantP.set(lerp(a.p[0], b.p[0], k), lerp(a.p[1], b.p[1], k), lerp(a.p[2], b.p[2], k));
      wantL.set(lerp(a.l[0], b.l[0], k), lerp(a.l[1], b.l[1], k), lerp(a.l[2], b.l[2], k));
      this.yaw = Math.PI; this.pitch = 0.36; this.distCur = 5;
      this.target.set(hx, hy + 0.6, hz);
    } else if (mode === 'card') {
      // the card sits in the lower part of the screen, so frame the body in the upper half
      const a = this.cardYaw + Math.sin(time * 0.6) * 0.3;
      wantL.set(hx, hy + (p.form === 'upright' ? 0.2 : -0.5), hz);
      wantP.set(hx + Math.sin(a) * 3.4, hy + 1.1, hz + Math.cos(a) * 3.4);
      subject.set(hx, hy + (p.form === 'upright' ? 0.5 : -0.1), hz);
    } else if (mode === 'rail') {
      const c = g.cart;
      this.yaw += wrapAngle(c.yaw - this.yaw) * Math.min(1, dt * 3.2);
      this.pitch += (0.3 - this.pitch) * Math.min(1, dt * 3);
      const ca = Math.hypot(c.pos.x - c.prev.x, c.pos.z - c.prev.z) > 2.5 ? 1 : alpha;
      const cx = lerp(c.prev.x, c.pos.x, ca), cyy = lerp(c.prev.y, c.pos.y, ca), cz = lerp(c.prev.z, c.pos.z, ca);
      subject.set(cx, cyy + 1.3 + lerp(c.prevHop, c.hopY, ca), cz);
      const lx = cx + Math.sin(c.yaw) * 4, lz = cz + Math.cos(c.yaw) * 4;
      if (this.target.distanceTo(subject) > 10) this.target.set(lx, cyy + 1.5, lz);
      else this.target.lerp(new THREE.Vector3(lx, cyy + 1.5, lz), Math.min(1, dt * 8));
      const d = 9.5;
      wantL.copy(this.target);
      wantP.set(this.target.x - Math.sin(this.yaw) * d * Math.cos(this.pitch), this.target.y + d * Math.sin(this.pitch), this.target.z - Math.cos(this.yaw) * d * Math.cos(this.pitch));
    } else if (speaker) {
      const face = { x: speaker.pos.x, y: speaker.pos.y + ('bodyR' in speaker ? Math.max(1.65, speaker.bodyR * 1.9) : 1.4), z: speaker.pos.z };
      if (!this.dialogueShot || this.dialogueShot.speaker !== speaker) {
        const dx = hero.x - face.x, dz = hero.z - face.z;
        // Nearby townsfolk turn to the hero. The seated Count and bosses retain their authored heading.
        const facing = 'kind' in speaker && speaker.kind !== 'vampire' && dx * dx + dz * dz < 49
          ? Math.atan2(dx, dz) : speaker.yaw;
        this.dialogueShot = this.pickDialogueShot(g, hero, face, speaker, facing);
      }
      if (this.dialogueShot.clear) {
        wantP.copy(this.dialogueShot.position); wantL.copy(this.dialogueShot.look);
        subject.copy(face);
      } else {
        wantP.copy(cam.position); wantL.copy(face);
      }
    } else {
      const inMenu = g.mode !== 'play';
      const atQuay = p.pos.x > 174 && p.pos.x < 178.5 && p.pos.z < -77.5 && p.pos.z > -85 && p.pos.y < 2;
      if (!atQuay) this.quayLookOverridden = false;
      else if (recenter || Math.abs(lookX) > 1e-4 || Math.abs(lookY) > 1e-4) this.quayLookOverridden = true;
      const sx = (o.invertX ? -1 : 1) * lookX, sy = (o.invertY ? -1 : 1) * lookY;
      if (!inMenu && (Math.abs(sx) > 1e-4 || Math.abs(sy) > 1e-4)) { this.yaw = wrapAngle(this.yaw - sx * o.sens); this.pitch = clamp(this.pitch + sy * o.sens, -0.4, 1.3); this.sinceLook = 0; }
      else this.sinceLook += dt;
      if (recenter) { this.yaw = p.yaw; this.pitch = 0.36; this.sinceLook = 9; }
      if (o.lock && boss && !('hidden' in boss && boss.hidden)) {
        const want = Math.atan2(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z);
        this.yaw += wrapAngle(want - this.yaw) * Math.min(1, dt * 6);
        const dy = boss.pos.y - p.pos.y, dh = Math.hypot(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z);
        const wp = clamp(0.42 - Math.atan2(dy, dh + 3) * 0.75, -0.2, 0.75);
        this.pitch += (wp - this.pitch) * Math.min(1, dt * 4);
      } else if (o.auto && !inMenu && !recenter && this.sinceLook > 1.3
        && atQuay && !this.quayLookOverridden && p.speedH() < 1.6) {
        // Resting at the planter reveals the roof across the gap. Manual look still wins.
        this.yaw += wrapAngle(-1.78 - this.yaw) * Math.min(1, dt * 1.8);
        this.pitch += (0.12 - this.pitch) * Math.min(1, dt * 1.8);
      } else if (o.auto && !inMenu && this.sinceLook > 1.3 && p.speedH() > 1.6) {
        const d = wrapAngle(Math.atan2(p.vel.x, p.vel.z) - this.yaw);
        if (Math.abs(d) < 2.5) this.yaw = wrapAngle(this.yaw + Math.sin(d) * dt * 1.15);
        if (this.sinceLook > 3) this.pitch += (0.36 - this.pitch) * Math.min(1, dt * 0.6);
      }
      if (this.target.distanceTo(hero) > 2.5) this.target.copy(hero);
      else {
        const k = Math.min(1, dt * 14);
        this.target.x += (hx - this.target.x) * k; this.target.z += (hz - this.target.z) * k;
        this.target.y += (hero.y - this.target.y) * Math.min(1, dt * 9);
        if (clearTo(obstacles, hero, this.target, 0.1) < 1) this.target.copy(hero);
      }
      // how far the boom can reach at a given pitch before geometry is in the way, from a pivot `fw` metres in front of the hero
      const sy0 = Math.sin(this.yaw), cy0 = Math.cos(this.yaw);
      const reach = (fw: number, pitch: number): number => {
        const c = Math.cos(pitch), s = Math.sin(pitch);
        const pivot = { x: this.target.x + sy0 * fw, y: this.target.y, z: this.target.z + cy0 * fw };
        return clearBoom(obstacles, pivot, -sy0 * c, s, -cy0 * c, o.dist, clearance, outsideArena);
      };
      // backed against a wall: rather than sitting inside the hero, swing the boom up and look down over them
      const swing = (fw: number): [number, number] => {
        let lift = 0, best = reach(fw, this.pitch);
        if (best < 2.4) for (const up of [0.3, 0.6, 0.9, 1.2, 1.5]) {
          const pt = Math.min(1.35, this.pitch + up), f = reach(fw, pt);
          if (f > best + 0.3) { best = f; lift = pt - this.pitch; if (f >= 2.4) break; }
          if (pt >= 1.35) break;
        }
        return [best, lift];
      };
      let [best, wantLift] = o.overhead ? swing(0) : [o.dist, 0];
      // touching the wall there is no room even for that (the hero used to vanish): as the room runs out, stand the
      // boom a little in front of the hero, where it can go straight up. Decided from the hero's own position, so
      // it cannot flip-flop.
      let wantFwd = 0;
      if (best < 2.4) {
        const want = 0.7 * clamp((2.4 - best) / 1.1, 0, 1);
        for (let f = 0.1; f <= 0.701; f += 0.1) {
          if (cameraBlocked(obstacles, this.target.x + sy0 * f, this.target.y, this.target.z + cy0 * f, clearance)) break;
          wantFwd = Math.min(want, f);
        }
      }
      this.fwd += (wantFwd - this.fwd) * Math.min(1, dt * (wantFwd > this.fwd ? 7 : 2.5));
      if (o.overhead && this.fwd > 0.01) [best, wantLift] = swing(this.fwd);
      this.lift += (wantLift - this.lift) * Math.min(1, dt * (wantLift > this.lift ? 7 : 2.5));
      const ep = Math.min(1.4, this.pitch + this.lift);
      // pull in when geometry is in the way; ease back out
      // (swung up, the boom stays shorter: straight overhead from five metres the hero is a dot)
      const free = Math.min(reach(this.fwd, ep), o.dist - Math.max(0, o.dist - 3.4) * clamp(this.lift / 0.9, 0, 1));
      const cp = Math.cos(ep), spv = Math.sin(ep);
      const dx = -sy0 * cp, dy = spv, dz = -cy0 * cp;
      // Retract immediately. Brief gaps between supports should not pump the view in and out.
      if (free < this.distCur - 0.02) this.extendDelay = 0.14;
      this.extendDelay = Math.max(0, this.extendDelay - dt);
      if (free < this.distCur) this.distCur = free;
      else if (this.extendDelay === 0) this.distCur += (free - this.distCur) * Math.min(1, dt * 3.5);
      const pvx = this.target.x + sy0 * this.fwd, pvz = this.target.z + cy0 * this.fwd;
      wantP.set(pvx + dx * this.distCur, this.target.y + dy * this.distCur, pvz + dz * this.distCur);
      // looking down from above, aim ahead of the hero rather than at their head: they sit low in the frame and the
      // ground in front (a boss, usually) stays in view. Never aim straight down, where "up" has no meaning.
      let ahead = 0;
      const bF = (this.target.x - wantP.x) * sy0 + (this.target.z - wantP.z) * cy0, H = wantP.y - this.target.y;
      if (H > 0.3) {
        // (no further than keeps their feet well on the screen; measured to the hero as drawn, who runs ahead of the eased target)
        const bH = (hx - wantP.x) * sy0 + (hz - wantP.z) * cy0;
        const a = Math.atan2(H, Math.max(bF, 0.01)), feet = Math.atan2(wantP.y - (hy - 0.5), Math.max(bH, 0.01));
        const th = Math.min(1.25, Math.max(a - 0.35 * clamp(this.lift / 0.6, 0, 1), feet - 0.4));
        if (th > 0.2 && th < a - 1e-3) ahead = H / Math.tan(th) - bF;
      }
      wantL.set(this.target.x + sy0 * ahead, this.target.y, this.target.z + cy0 * ahead);
      if (wantP.distanceToSquared(wantL) < 0.01) wantL.set(wantP.x - dx, wantP.y - dy, wantP.z - dz);
    }

    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt * 1.8);
      const k = smooth(this.blend);
      // A straight blend between two clear dialogue shots may pass through a pillar.
      const blended = new THREE.Vector3().lerpVectors(this.fromP, wantP, k);
      if (mode !== 'dialogue' || clearTo(obstacles, subject, blended, clearance) === 1) {
        wantP.copy(blended); wantL.lerpVectors(this.fromL, wantL, k);
      } else this.blend = 1;
    }
    this.curL.copy(wantL);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.4);
      const s = mode === 'dialogue' ? 0 : this.shake * this.shake * 0.35 * o.shakeScale;
      wantP.x += (Math.random() - 0.5) * s; wantP.y += (Math.random() - 0.5) * s; wantP.z += (Math.random() - 0.5) * s;
    }
    if (mode !== 'cut' && mode !== 'dialogue') {
      const cols = mode === 'rail' ? cameraObstacles(g.level, g.cols, subject, 17) : obstacles;
      const stayInside = mode === 'orbit' && !outsideArena?.(hero.x, hero.z) ? outsideArena : undefined;
      if (mode === 'orbit' && boss && outsideArena?.(wantP.x, wantP.z)) {
        const vx = wantP.x - boss.center.x, vz = wantP.z - boss.center.z;
        const r = (boss.arenaR - 0.025) / Math.hypot(vx, vz);
        wantP.x = boss.center.x + vx * r; wantP.z = boss.center.z + vz * r;
      }
      wantP.lerpVectors(subject, wantP, clearTo(cols, subject, wantP, clearance, stayInside));
    }
    if (wantP.distanceToSquared(wantL) < 0.0001) wantL.set(wantP.x + Math.sin(this.yaw), wantP.y - 0.13, wantP.z + Math.cos(this.yaw));
    cam.position.copy(wantP);
    cam.lookAt(wantL);
  }
}
