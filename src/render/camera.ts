// Third-person orbit camera with collision pull-in, boss lock-on, rail chase and scripted shots (PDD §4.4).
import * as THREE from 'three/webgpu';
import { Game } from '../sim/game';
import { sphereBlocked } from '../sim/colliders';
import { wrapAngle, clamp, smooth, lerp } from '../sim/math';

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
  private shake = 0; private sinceLook = 9; private look = new THREE.Vector3();
  private blend = 1; private fromP = new THREE.Vector3(); private fromL = new THREE.Vector3(); private lastMode = '';
  private curL = new THREE.Vector3();
  private lift = 0;   // extra pitch while something solid is right behind the hero
  private fwd = 0;    // how far in front of the hero the boom pivots while they are pressed against it
  private cardYaw = 0;   // which side the bone-card shot is taken from

  setAspect(a: number) {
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

  /** For the bone-card shot: the side of the hero with the clearest view (not inside a boss, a wall or a fence). */
  private pickCardYaw(g: Game, x: number, y: number, z: number, yaw0: number): number {
    let best = yaw0, bestScore = -1;
    const h0 = g.player.form === 'upright' ? 0.5 : -0.1;
    for (const off of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
      let free = 3.4;
      for (const sway of [-0.3, 0, 0.3]) {
        const a = yaw0 + off + sway, sx = Math.sin(a), cz = Math.cos(a);
        for (let d = 0.7; d <= 3.41 && d < free; d += 0.3) {
          // along the real line of sight, from the body out to where the lens will be
          const px = x + sx * d, py = y + h0 + (1.1 - h0) * (d / 3.4), pz = z + cz * d;
          // everything solid counts here, including props the orbit camera is allowed to pass through:
          // for this shot anything between the lens and the hero spoils it (the bone's own pedestal, for one)
          let hit = sphereBlocked(g.cols, px, py, pz, 0.3, false);
          if (!hit) for (const b of g.bossList) if (!(b as any).hidden && Math.abs(py - b.pos.y - 1.2) < 3 && Math.hypot(px - b.pos.x, pz - b.pos.z) < b.bodyR + 0.7) hit = true;
          if (hit) { free = d; break; }
        }
      }
      const score = free - Math.abs(off) * 0.06;   // prefer the front when it is just as clear
      if (score > bestScore) { bestScore = score; best = yaw0 + off; }
    }
    return best;
  }

  /** `alpha` is how far the display is between the last two simulation steps (the hero is drawn there too). */
  update(g: Game, lookX: number, lookY: number, dt: number, o: CamOpts, time: number, recenter: boolean, alpha = 1) {
    const p = g.player, cam = this.cam;
    const mode = g.mode === 'cutscene' ? 'cut' : g.mode === 'card' ? 'card' : g.mode === 'rail' ? 'rail' : 'orbit';
    // the hero where they are drawn: between the last two steps (a teleport is not interpolated)
    const ia = Math.hypot(p.pos.x - p.prev.x, p.pos.y - p.prev.y, p.pos.z - p.prev.z) > 2.5 ? 1 : alpha;
    const hx = lerp(p.prev.x, p.pos.x, ia), hy = lerp(p.prev.y, p.pos.y, ia), hz = lerp(p.prev.z, p.pos.z, ia);
    if (mode === 'card' && this.lastMode !== 'card') this.cardYaw = this.pickCardYaw(g, p.pos.x, p.pos.y, p.pos.z, p.yaw);
    if (mode !== this.lastMode) {
      // ease between camera modes instead of cutting
      this.fromP.copy(cam.position); this.fromL.copy(this.curL); this.blend = this.lastMode === 'title' || this.lastMode === '' ? 1 : 0;
      if (this.lastMode === 'rail' || this.lastMode === 'cut') { this.yaw = p.yaw; this.pitch = 0.36; }
      this.lastMode = mode;
    }
    const wantP = new THREE.Vector3(), wantL = new THREE.Vector3();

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
    } else if (mode === 'rail') {
      const c = g.cart;
      this.yaw += wrapAngle(c.yaw - this.yaw) * Math.min(1, dt * 3.2);
      this.pitch += (0.3 - this.pitch) * Math.min(1, dt * 3);
      const ca = Math.hypot(c.pos.x - c.prev.x, c.pos.z - c.prev.z) > 2.5 ? 1 : alpha;
      const cx = lerp(c.prev.x, c.pos.x, ca), cyy = lerp(c.prev.y, c.pos.y, ca), cz = lerp(c.prev.z, c.pos.z, ca);
      const lx = cx + Math.sin(c.yaw) * 4, lz = cz + Math.cos(c.yaw) * 4;
      this.target.lerp(new THREE.Vector3(lx, cyy + 1.5, lz), Math.min(1, dt * 8));
      const d = 9.5;
      wantL.copy(this.target);
      wantP.set(this.target.x - Math.sin(this.yaw) * d * Math.cos(this.pitch), this.target.y + d * Math.sin(this.pitch), this.target.z - Math.cos(this.yaw) * d * Math.cos(this.pitch));
    } else {
      const inMenu = g.mode !== 'play';
      const sx = (o.invertX ? -1 : 1) * lookX, sy = (o.invertY ? -1 : 1) * lookY;
      if (!inMenu && (Math.abs(sx) > 1e-4 || Math.abs(sy) > 1e-4)) { this.yaw = wrapAngle(this.yaw - sx * o.sens); this.pitch = clamp(this.pitch + sy * o.sens, -0.4, 1.3); this.sinceLook = 0; }
      else this.sinceLook += dt;
      if (recenter) { this.yaw = p.yaw; this.pitch = 0.36; this.sinceLook = 9; }
      const boss = g.activeBoss();
      // conversations: turn to put whoever is speaking in view (control is off while text is up)
      const line = g.mode === 'dialogue' && g.dialogue ? g.dialogue.lines[g.dialogue.i] : null;
      const speaker = line ? (g.bossList.find(b => b.name === line.who) ?? g.level.npcs.find(n => n.name === line.who) ?? null) : null;
      if (speaker && Math.hypot(speaker.pos.x - p.pos.x, speaker.pos.z - p.pos.z) > 0.8) {
        const want = Math.atan2(speaker.pos.x - p.pos.x, speaker.pos.z - p.pos.z);
        this.yaw += wrapAngle(want - this.yaw) * Math.min(1, dt * 2.2);
        this.pitch += (0.3 - this.pitch) * Math.min(1, dt * 2);
      } else if (o.lock && boss && !(boss as any).hidden) {
        const want = Math.atan2(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z);
        this.yaw += wrapAngle(want - this.yaw) * Math.min(1, dt * 6);
        const dy = boss.pos.y - p.pos.y, dh = Math.hypot(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z);
        const wp = clamp(0.42 - Math.atan2(dy, dh + 3) * 0.75, -0.2, 0.75);
        this.pitch += (wp - this.pitch) * Math.min(1, dt * 4);
      } else if (o.auto && !inMenu && this.sinceLook > 1.3 && p.speedH() > 1.6) {
        const d = wrapAngle(Math.atan2(p.vel.x, p.vel.z) - this.yaw);
        if (Math.abs(d) < 2.5) this.yaw = wrapAngle(this.yaw + Math.sin(d) * dt * 1.15);
        if (this.sinceLook > 3) this.pitch += (0.36 - this.pitch) * Math.min(1, dt * 0.6);
      }
      const ty = hy + (p.form === 'upright' ? 1.15 : 0.55);
      const k = Math.min(1, dt * 14);
      this.target.x += (hx - this.target.x) * k; this.target.z += (hz - this.target.z) * k;
      this.target.y += (ty - this.target.y) * Math.min(1, dt * 9);
      // how far the boom can reach at a given pitch before geometry is in the way, from a pivot `fw` metres in front of the hero
      const sy0 = Math.sin(this.yaw), cy0 = Math.cos(this.yaw);
      const reach = (fw: number, pitch: number): number => {
        const c = Math.cos(pitch), s = Math.sin(pitch), px = this.target.x + sy0 * fw, pz = this.target.z + cy0 * fw;
        const hit = (d: number): boolean => {
          const x = px - sy0 * c * d, z = pz - cy0 * c * d;
          // in a boss fight the camera also stays inside the arena ring, where nothing decorative can get in front of it
          return (!!boss && Math.hypot(x - boss.center.x, z - boss.center.z) > boss.arenaR) || sphereBlocked(g.cols, x, this.target.y + s * d, z, 0.3, true);
        };
        for (let d = 0.5; d <= o.dist + 0.01; d += 0.25) if (hit(d)) {
          // home in on where it is blocked, so the boom shortens smoothly as a wall approaches instead of in quarter-metre steps
          let lo = d - 0.25, hi = d;
          for (let i = 0; i < 3; i++) { const m = (lo + hi) / 2; if (hit(m)) hi = m; else lo = m; }
          return Math.max(0.9, lo - 0.08);
        }
        return o.dist;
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
          if (sphereBlocked(g.cols, this.target.x + sy0 * f, this.target.y, this.target.z + cy0 * f, 0.3, true)) break;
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
      if (free < this.distCur) this.distCur = free; else this.distCur += (free - this.distCur) * Math.min(1, dt * 3.5);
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
    }

    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt * 1.8);
      const k = smooth(this.blend);
      wantP.lerpVectors(this.fromP, wantP, k); wantL.lerpVectors(this.fromL, wantL, k);
    }
    this.curL.copy(wantL);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.4);
      const s = this.shake * this.shake * 0.35 * o.shakeScale;
      wantP.x += (Math.random() - 0.5) * s; wantP.y += (Math.random() - 0.5) * s; wantP.z += (Math.random() - 0.5) * s;
    }
    cam.position.copy(wantP);
    cam.lookAt(wantL);
    void this.look;
  }
}
