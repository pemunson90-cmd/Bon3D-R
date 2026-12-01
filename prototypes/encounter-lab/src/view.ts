import * as THREE from 'three/webgpu';
import { createGfx, type Gfx } from './renderer';
import type { LabModel, Hazard, Target } from './contracts';
import { surfaceBelow } from './motor/colliders';
import { GauntletArt } from './gauntlet-art';

const C = { ink: 0x111c29, slate: 0x314153, bone: 0xf4e5bc, amber: 0xffc365,
  mint: 0x79f4ca, danger: 0xff5e6d, teal: 0x64dcd3, rose: 0xf4a0ce };
const labelTextures = new Map<string, THREE.CanvasTexture>();
const labelMaterials = new Map<string, THREE.SpriteMaterial>();
type Solid = { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial; id: string };
type TargetView = { root: THREE.Group; core: THREE.Mesh; halo: THREE.Mesh; label: THREE.Sprite; mat: THREE.MeshStandardMaterial; status: THREE.Sprite[]; shell: THREE.Group };
type HazardView = { root: THREE.Group; fill: THREE.Mesh; rims: THREE.Mesh[]; mat: THREE.MeshBasicMaterial; lineMat: THREE.MeshBasicMaterial; kind: string };

function standard(color: number) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.12, flatShading: true });
}
function basic(color: number, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1,
    side: THREE.DoubleSide });
}
function box(w: number, h: number, d: number, mat: THREE.Material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}
function put<T extends THREE.Object3D>(parent: THREE.Object3D, obj: T, x: number, y: number, z: number): T {
  obj.position.set(x, y, z); parent.add(obj); return obj;
}
function textSprite(text: string, tint = '#f3e9cf', width = 6, size = 34): THREE.Sprite {
  const key = text + tint + size;
  let texture = labelTextures.get(key);
  if (!texture) {
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 112;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(12,22,33,0.92)'; ctx.fillRect(0, 0, 768, 112);
    ctx.fillStyle = tint; ctx.fillRect(0, 0, 6, 112);
    ctx.font = `700 ${size}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 384, 57, 718);
    texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    labelTextures.set(key, texture);
  }
  let material = labelMaterials.get(key);
  if (!material) {
    material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    labelMaterials.set(key, material);
  }
  const obj = new THREE.Sprite(material);
  obj.scale.set(width, width * 112 / 768, 1); return obj;
}
function ring(inner: number, outer: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 64), mat); m.rotation.x = -Math.PI / 2; return m;
}

/** Draws the simulation's actual collision and hazard geometry. No encounter rule lives here. */
export class LabView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(54, 1, 0.1, 220);
  readonly backend: string;
  yaw = Math.PI;
  private pitch = 0.62;
  private clock = 0;
  private solids: Solid[] = [];
  private targets = new Map<string, TargetView>();
  private hazards = new Map<string, HazardView>();
  private hero = new THREE.Group();
  private ribs = new THREE.Group();
  private legs = new THREE.Group();
  private legL = new THREE.Group();
  private legR = new THREE.Group();
  private wing = new THREE.Group();
  private sword = new THREE.Group();
  private trail: THREE.Mesh;
  private shadow: THREE.Mesh;
  private marker = new THREE.Group();
  private markerArrow: THREE.Mesh;
  private markerRing: THREE.Mesh;
  private chargeRing: THREE.Mesh;
  private boneMaterial = standard(C.bone);
  private floorEdgeMaterial = new THREE.LineBasicMaterial({ color: 0x9eacb5, transparent: true, opacity: 0.18 });
  private cameraAim = new THREE.Vector3();
  private smoothPlayer = new THREE.Vector3();
  private cast = new THREE.Raycaster();
  private temp = new THREE.Vector3();
  private started = false;
  private zoneLamps: THREE.Mesh[] = [];
  private art: GauntletArt;

  static async create(canvas: HTMLCanvasElement, model: LabModel): Promise<LabView> {
    const gfx = await createGfx(canvas, new URLSearchParams(location.search).get('gl') === '1');
    return new LabView(gfx, model);
  }

  private constructor(private gfx: Gfx, private model: LabModel) {
    this.backend = gfx.info.backend;
    this.scene.background = new THREE.Color(0x101e30);
    this.scene.fog = new THREE.FogExp2(0x101e30, 0.012);
    this.scene.add(new THREE.HemisphereLight(0xc6e5ff, 0x384051, 2.0));
    const sun = put(this.scene, new THREE.DirectionalLight(0xffe1af, 2.5), -18, 35, 12);
    sun.target.position.set(30, 0, 0); this.scene.add(sun.target);
    const rim = put(this.scene, new THREE.DirectionalLight(0x85b9ff, 1.5), 44, 15, -25);
    rim.target.position.set(32, 0, 0); this.scene.add(rim.target);
    this.buildGround(); this.buildScenery();
    this.art = new GauntletArt(this.scene, model, this.solids, textSprite);
    this.buildHero();
    this.shadow = ring(0, 0.7, basic(0x07121a, 0.3)); this.scene.add(this.shadow);
    this.chargeRing = ring(0.55, 0.64, basic(C.amber, 0.8)); this.scene.add(this.chargeRing);
    this.trail = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.65, 8), basic(C.mint, 0.32));
    this.trail.rotation.x = Math.PI / 2; this.trail.position.z = 1.35; this.hero.add(this.trail);
    this.markerArrow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 4), basic(C.mint));
    this.markerArrow.rotation.z = Math.PI; this.marker.add(this.markerArrow);
    this.markerRing = ring(0.8, 0.9, basic(C.mint, 0.7)); this.marker.add(this.markerRing);
    this.scene.add(this.marker);
    this.resize();
  }

  private buildGround() {
    for (const col of this.model.colliders) {
      const zone = Math.min(2, Math.max(0, Math.round(col.c.x / 32)));
      const colors = [0x6b5b48, 0x405e62, 0x5b4e69];
      const color = /wall|roof/i.test(col.mat) ? [0x8d7960, 0x567c7c, 0x806783][zone]
        : /bridge|path/i.test(col.id) ? 0x536477 : colors[zone];
      const mat = standard(color); mat.transparent = true;
      const geo = col.kind === 'cyl' ? new THREE.CylinderGeometry(col.h.x, col.h.x, col.h.y * 2, 24)
        : new THREE.BoxGeometry(col.h.x * 2, col.h.y * 2, col.h.z * 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.set(col.pitch, col.yaw, 0, 'YXZ'); mesh.position.set(col.c.x, col.c.y, col.c.z);
      mesh.visible = col.on && !col.hidden; this.scene.add(mesh);
      this.solids.push({ mesh, material: mat, id: col.id });
      if (col.kind === 'box' && col.h.y > 0.2 && !/roof|wall/.test(col.id)) {
        const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), this.floorEdgeMaterial);
        mesh.add(edge);
      }
    }
  }

  private buildScenery() {
    const colors = [C.amber, C.teal, C.rose];
    this.model.encounters.forEach((enc, i) => {
      const x = enc.center.x, color = colors[i];
      const sign = textSprite(`${String(i + 1).padStart(2, '0')}  /  ${enc.title.toUpperCase()}`, '#' + color.toString(16), 10, 36);
      put(this.scene, sign, x, 5.9, -11.9);
      // Exterior fixtures sit beyond the playable slabs. Their lights orient the player without adding walls.
      for (const side of [-1, 1]) {
        const post = new THREE.Group();
        put(post, box(0.55, 4.8, 0.55, standard(0x253747)), 0, 2.4, 0);
        put(post, box(1.1, 0.18, 1.1, standard(0x617183)), 0, 4.6, 0);
        put(post, new THREE.Mesh(new THREE.OctahedronGeometry(0.45), basic(color)), 0, 4.95, 0);
        put(this.scene, post, x + side * 12, -0.3, -10.7);
      }
      const pad = ring(1.15, 1.3, basic(color, 0.65));
      put(this.scene, pad, enc.spawn.x, 0.045, enc.spawn.z);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), basic(color));
      put(this.scene, lamp, enc.spawn.x, 0.2, enc.spawn.z + 1.7); this.zoneLamps.push(lamp);
      put(this.scene, textSprite('SAFE / ACT TO BEGIN', '#b9d7de', 4.4, 32), enc.spawn.x, 1.8, enc.spawn.z + 1.8);
    });
    const stars = new Float32Array(150 * 3);
    for (let i = 0; i < 150; i++) {
      const n = Math.sin(i * 127.1 + 11.3) * 43758.5453, m = Math.sin(i * 311.7 + 29.1) * 15731.743;
      stars[i * 3] = (n - Math.floor(n)) * 190 - 55;
      stars[i * 3 + 1] = 20 + (m - Math.floor(m)) * 70;
      stars[i * 3 + 2] = -80 - (i % 9) * 6;
    }
    const sky = new THREE.BufferGeometry(); sky.setAttribute('position', new THREE.BufferAttribute(stars, 3));
    this.scene.add(new THREE.Points(sky, new THREE.PointsMaterial({ color: 0xb8c9dd, size: 0.22, transparent: true, opacity: 0.55 })));
  }

  private buildHero() {
    this.scene.add(this.hero); this.hero.add(this.ribs, this.legs, this.sword, this.wing);
    const bone = this.boneMaterial, brass = standard(0xc8a366);
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.32 - i * 0.025, 0.045, 5, 12, Math.PI * 1.6), bone);
      rib.rotation.x = Math.PI / 2; rib.rotation.z = -Math.PI * 0.3;
      put(this.ribs, rib, 0, i * 0.145 - 0.1, 0);
    }
    put(this.ribs, box(0.10, 0.64, 0.10, bone), 0, 0.12, -0.25);
    put(this.ribs, box(0.13, 0.42, 0.12, bone), 0, 0.12, 0.28);
    const pelvis = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.09, 5, 10), bone);
    pelvis.rotation.x = Math.PI / 2; put(this.ribs, pelvis, 0, -0.26, 0);
    put(this.ribs, box(0.1, 0.12, 0.1, bone), 0, 0.50, -0.17);
    this.legs.add(this.legL, this.legR);
    for (const [leg, x] of [[this.legL, -0.19], [this.legR, 0.19]] as const) {
      leg.position.set(x, 0.42, 0);
      put(leg, box(0.11, 0.58, 0.12, bone), 0, -0.29, 0);
      put(leg, new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), bone), 0, -0.29, 0.025);
      put(leg, box(0.18, 0.12, 0.35, bone), 0, -0.64, 0.09);
    }
    // Guard at the pelvis, blade pointing forward: the hilt is embedded first.
    put(this.sword, box(0.55, 0.09, 0.12, brass), 0, 0, 0.31);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.0, 4), standard(0xd9edf0));
    blade.rotation.x = Math.PI / 2; put(this.sword, blade, 0, 0, 0.86);
    this.wing.position.set(-0.16, 0.25, -0.22);
    for (let i = 0; i < 3; i++) {
      const strut = box(0.07, 0.07, 1.1 - i * 0.18, bone);
      strut.position.set(-0.42 - i * 0.18, 0.18, -0.25); strut.rotation.y = -0.5 - i * 0.28; this.wing.add(strut);
    }
    const web = new THREE.Mesh(new THREE.ConeGeometry(0.70, 0.07, 3), new THREE.MeshStandardMaterial({ color: 0x84c4c4, side: THREE.DoubleSide, roughness: 1 }));
    web.rotation.z = 0.2; put(this.wing, web, -0.55, 0.16, -0.2);
  }

  private makeTarget(target: Target): TargetView {
    const root = new THREE.Group(), mat = standard(C.amber);
    const vent = target.routeId === 'maintenance', counterweight = target.routeId === 'scaffold';
    const coreShape = vent ? new THREE.TorusGeometry(target.radius * 0.72, target.radius * 0.14, 6, 16)
      : counterweight ? new THREE.BoxGeometry(target.radius * 1.1, target.radius * 1.2, target.radius * 0.8)
      : target.encounter === 0
      ? new THREE.CylinderGeometry(target.radius * 0.48, target.radius * 0.85, target.radius * 1.2, 12)
      : target.encounter === 1 ? new THREE.CylinderGeometry(target.radius * 0.75, target.radius * 0.75, target.radius * 1.3, 8)
      : new THREE.OctahedronGeometry(target.radius * 0.8, 0);
    const core = new THREE.Mesh(coreShape, mat);
    root.add(core);
    const shell = new THREE.Group(); root.add(shell);
    if (target.encounter !== 1 && !target.routeId) for (const side of [-1, 1]) {
      const jaw = box(target.radius * 0.25, target.radius * 1.4, target.radius * 0.9, standard(0x8c99a5));
      put(shell, jaw, side * target.radius * 0.72, 0, 0);
    }
    if (target.encounter === 0) {
      const lip = new THREE.Mesh(new THREE.TorusGeometry(target.radius * 0.85, 0.065, 5, 18), mat);
      lip.rotation.x = Math.PI / 2; put(core, lip, 0, -target.radius * 0.6, 0);
    }
    if (vent) {
      for (let i = 0; i < 3; i++) {
        const blade = box(target.radius * 1.35, target.radius * 0.14, target.radius * 0.12, mat);
        blade.rotation.z = i * Math.PI / 3; core.add(blade);
      }
      core.rotation.y = Math.PI / 2;
    }
    if (counterweight) {
      put(core, box(target.radius * 0.18, target.radius * 0.75, target.radius * 0.15, standard(0xa4b6ba)), 0, target.radius * 0.62, 0);
      put(core, new THREE.Mesh(new THREE.TorusGeometry(target.radius * 0.23, 0.045, 5, 12), mat), 0, target.radius * 0.88, 0);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(target.radius + 0.17, 0.055, 5, 24), basic(C.amber));
    root.add(halo);
    const label = textSprite(target.label.toUpperCase(), '#f3e9cf', 3.6, 32);
    put(root, label, 0, target.radius + 1.1, 0);
    const status = [textSprite('WAIT / GUARDED', '#ffd088', 2.3, 31), textSprite(vent ? 'POKE / VENT' : counterweight ? 'POKE / RELEASE' : 'POKE / OPEN', '#79f4ca', 2.3, 31),
      textSprite(vent ? 'PRESSURE REDUCED' : counterweight ? 'HIGH RETRY READY' : 'LATCHED', '#79f4ca', 2.3, 31)];
    for (const sprite of status) put(root, sprite, 0, target.radius + 0.65, 0);
    this.scene.add(root); return { root, core, halo, label, mat, status, shell };
  }

  private makeHazard(h: Hazard): HazardView {
    const root = new THREE.Group(), mat = basic(C.amber, 0.16), lineMat = basic(C.amber, 0.9);
    let fill: THREE.Mesh; const rims: THREE.Mesh[] = [];
    if (h.kind === 'box') {
      fill = box(1, 1, 1, mat); root.add(fill);
      for (let i = 0; i < 8; i++) { const edge = box(1, 1, 1, lineMat); root.add(edge); rims.push(edge); }
    } else {
      fill = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true), mat); root.add(fill);
      for (let i = 0; i < 2; i++) { const rim = ring(0.98, 1.02, lineMat); root.add(rim); rims.push(rim); }
    }
    this.scene.add(root); return { root, fill, rims, mat, lineMat, kind: h.kind };
  }

  private syncHazards() {
    for (const v of this.hazards.values()) v.root.visible = false;
    for (const h of this.model.hazards) {
      let v = this.hazards.get(h.id);
      if (!v) { v = this.makeHazard(h); this.hazards.set(h.id, v); }
      v.root.visible = true; v.root.position.set(h.pos.x, h.pos.y + 0.025, h.pos.z);
      const active = h.state === 'active', color = active ? C.danger : C.amber;
      v.mat.color.setHex(color); v.lineMat.color.setHex(color);
      v.mat.opacity = active ? 0.28 : 0.10 + Math.min(1, h.progress) * 0.08;
      v.lineMat.opacity = active ? 1 : 0.65 + 0.2 * Math.sin(this.clock * 5);
      const height = active || h.kind === 'ring' ? h.height : 0.06;
      if (h.kind === 'box') {
        v.fill.scale.set(h.halfX * 2, height, h.halfZ * 2); v.fill.position.y = height / 2;
        for (let i = 0; i < 8; i++) {
          const rim = v.rims[i], axis = i % 4, top = i < 4 ? 0 : height;
          rim.scale.set(axis < 2 ? h.halfX * 2 : 0.07, 0.045, axis < 2 ? 0.07 : h.halfZ * 2);
          rim.position.set(axis < 2 ? 0 : (axis === 2 ? -h.halfX : h.halfX), top,
            axis < 2 ? (axis === 0 ? -h.halfZ : h.halfZ) : 0);
        }
      } else {
        // Only Double Take's waves stop at its safe apron. Optional-route hazards retain their full volumes.
        const capZ = h.encounter === 2 ? 6 - h.pos.z : Infinity;
        const wall = v.fill.geometry.attributes.position as THREE.BufferAttribute;
        for (let j = 0; j < wall.count; j++) {
          const a = (j % 65) / 64 * Math.PI * 2;
          wall.setXYZ(j, Math.sin(a) * h.radius, j < 65 ? 0.5 : -0.5, Math.min(capZ, Math.cos(a) * h.radius));
        }
        wall.needsUpdate = true; v.fill.geometry.computeBoundingSphere();
        v.fill.scale.set(1, height, 1); v.fill.position.y = height / 2;
        for (let i = 0; i < 2; i++) {
          const rim = v.rims[i];
          // The annulus edges use the exact collision thickness, not a decorative enlarged radius.
          const geometry = rim.geometry as THREE.RingGeometry;
          const inner = Math.max(0, h.radius - h.thickness / 2), outer = h.radius + h.thickness / 2;
          const position = geometry.attributes.position as THREE.BufferAttribute;
          for (let j = 0; j < position.count; j++) {
            const a = (j % 65) / 64 * Math.PI * 2, radius = j < 65 ? inner : outer;
            position.setXYZ(j, Math.cos(a) * radius, Math.max(-capZ, Math.sin(a) * radius), 0);
          }
          position.needsUpdate = true; geometry.computeBoundingSphere(); rim.position.y = i === 0 ? 0 : height;
        }
      }
    }
  }

  aim(dt: number, lookX: number, lookY: number, lock: boolean, recenter: boolean) {
    const p = this.model.player;
    this.yaw -= lookX; this.pitch = Math.max(0.32, Math.min(1.1, this.pitch + lookY));
    if (recenter) this.yaw = p.yaw;
    if (lock) {
      const goal = this.model.objective().pos;
      if (Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z) > 1.2) {
        const wanted = Math.atan2(goal.x - p.pos.x, goal.z - p.pos.z);
        this.yaw += Math.atan2(Math.sin(wanted - this.yaw), Math.cos(wanted - this.yaw)) * Math.min(1, dt * 6);
      }
    }
  }

  update(dt: number, lookX: number, lookY: number, lock: boolean, recenter: boolean) {
    this.clock += dt;
    this.aim(dt, lookX, lookY, lock, recenter);
    const p = this.model.player;
    this.hero.position.set(p.pos.x, p.pos.y, p.pos.z); this.hero.rotation.y = p.yaw;
    const upright = p.form === 'upright', gait = Math.sin(p.rollPhase + this.clock * p.speedH() * 1.8) * Math.min(0.45, p.speedH() * 0.08);
    this.ribs.position.y = upright ? 0.75 : 0; this.ribs.rotation.x = upright ? 0 : -p.rollPhase;
    this.legs.visible = upright; this.legL.rotation.x = gait; this.legR.rotation.x = -gait;
    this.wing.visible = upright; this.wing.position.y = upright ? 1.0 : 0.2;
    this.wing.rotation.z = p.gliding ? -0.15 + Math.sin(this.clock * 6) * 0.08 : 1.05;
    this.sword.position.y = upright ? 0.45 : -0.12;
    this.sword.position.z = p.thrustT > 0 ? Math.sin(p.thrustT / 0.28 * Math.PI) * 0.35 : 0;
    this.trail.visible = p.thrustT > 0; this.trail.position.y = upright ? 0.45 : -0.12;
    this.boneMaterial.emissive.setHex(p.hurtFlash > 0 ? C.danger : p.invuln > 0 ? 0x176354 : 0);
    const ground = surfaceBelow(this.model.colliders, p.pos.x, p.pos.y, p.pos.z);
    this.shadow.visible = ground !== null;
    this.shadow.position.set(p.pos.x, (ground ?? 0) + 0.035, p.pos.z);
    this.shadow.scale.setScalar(1 + Math.min(3, Math.max(0, p.pos.y - (ground ?? 0))) * 0.12);
    this.chargeRing.visible = p.charging; this.chargeRing.position.copy(this.shadow.position); this.chargeRing.position.y += 0.012;
    this.chargeRing.scale.setScalar(1 + p.charge * 0.5);
    for (const [id, v] of this.targets) v.root.visible = this.model.targets.some(t => t.id === id);
    for (const target of this.model.targets) {
      let view = this.targets.get(target.id);
      if (!view) { view = this.makeTarget(target); this.targets.set(target.id, view); }
      view.root.position.set(target.pos.x, target.pos.y, target.pos.z);
      const color = target.complete ? C.mint : target.available ? C.mint : C.amber;
      view.mat.color.setHex(color); view.mat.emissive.setHex(color); view.mat.emissiveIntensity = target.available ? 0.5 : 0.12;
      (view.halo.material as THREE.MeshBasicMaterial).color.setHex(color);
      if (target.routeId === 'maintenance') {
        view.core.rotation.y = Math.PI / 2;
        view.core.rotation.z = this.clock * (target.complete ? 0.15 : 1.1);
      } else view.core.rotation.y = this.clock * (target.available ? 1.4 : 0.3);
      view.halo.rotation.y = this.yaw; view.halo.rotation.z = target.available ? this.clock * 0.6 : 0;
      view.core.scale.setScalar(target.complete ? 0.55 : 1 + (target.available ? Math.sin(this.clock * 5) * 0.08 : 0));
      view.label.visible = Math.hypot(target.pos.x - p.pos.x, target.pos.z - p.pos.z) < 20;
      const status = target.complete ? 2 : target.available ? 1 : 0;
      view.status.forEach((sprite, i) => { sprite.visible = view.label.visible && i === status; });
      view.shell.visible = !target.complete;
      view.shell.scale.x = target.available ? 1.75 : 1;
    }
    this.syncHazards();
    const objective = this.model.objective();
    this.marker.position.set(objective.pos.x, objective.pos.y, objective.pos.z);
    this.markerArrow.position.y = 2.1 + Math.sin(this.clock * 3) * 0.15;
    this.markerArrow.rotation.y = this.clock * 0.8;
    const markerGround = surfaceBelow(this.model.colliders, objective.pos.x, objective.pos.y + 0.4, objective.pos.z);
    this.markerRing.position.y = (markerGround ?? objective.pos.y) - objective.pos.y + 0.05;
    for (let i = 0; i < this.zoneLamps.length; i++) {
      const mat = this.zoneLamps[i].material as THREE.MeshBasicMaterial;
      mat.color.setHex(this.model.states[i]?.complete ? C.mint : i === this.model.active ? C.amber : C.slate);
    }
    const playerPoint = this.temp.set(p.pos.x, p.pos.y, p.pos.z);
    if (!this.started || this.smoothPlayer.distanceTo(playerPoint) > 15) { this.smoothPlayer.copy(playerPoint); this.started = true; }
    else this.smoothPlayer.lerp(playerPoint, 1 - Math.exp(-dt * 10));
    this.cameraAim.copy(this.smoothPlayer).add(new THREE.Vector3(Math.sin(this.yaw) * 1.6, 0.7, Math.cos(this.yaw) * 1.6));
    const distance = 16;
    this.camera.position.set(this.smoothPlayer.x - Math.sin(this.yaw) * Math.cos(this.pitch) * distance,
      this.smoothPlayer.y + Math.sin(this.pitch) * distance,
      this.smoothPlayer.z - Math.cos(this.yaw) * Math.cos(this.pitch) * distance);
    this.camera.lookAt(this.cameraAim);
    this.scene.updateMatrixWorld(true); this.camera.updateMatrixWorld(true);
    for (const s of this.solids) {
      const c = this.model.colliders.find(c => c.id === s.id); s.mesh.visible = !!c?.on && !c.hidden;
      s.material.opacity = 1; s.material.depthWrite = true;
    }
    // Fade only geometry between camera and upper body, preserving floor and obstacle silhouettes.
    const focal = new THREE.Vector3(p.pos.x, p.pos.y + (upright ? 0.65 : 0.1), p.pos.z);
    const direction = focal.clone().sub(this.camera.position), range = direction.length(); direction.normalize();
    this.cast.set(this.camera.position, direction); this.cast.far = Math.max(0, range - 0.2);
    const hits = this.cast.intersectObjects(this.solids.filter(s => s.mesh.visible).map(s => s.mesh), false);
    for (const hit of hits) {
      const solid = this.solids.find(s => s.mesh === hit.object);
      if (solid) { solid.material.opacity = 0.16; solid.material.depthWrite = false; }
    }
    this.art.update(this.clock);
    this.scene.updateMatrixWorld(true);
  }

  render() { this.gfx.renderer.render(this.scene, this.camera); }
  resize() {
    const size = this.gfx.resize(); this.camera.aspect = size.w / size.h; this.camera.updateProjectionMatrix();
  }
  /** Normalized viewport coordinates; hidden means behind camera or beyond the viewport. */
  projectObjective(): { x: number; y: number; visible: boolean } {
    const pos = this.model.objective().pos;
    const projected = new THREE.Vector3(pos.x, pos.y + 2.5, pos.z).project(this.camera);
    return { x: (projected.x + 1) / 2, y: (1 - projected.y) / 2,
      visible: projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < 0.95 && Math.abs(projected.y) < 0.95 };
  }
}
