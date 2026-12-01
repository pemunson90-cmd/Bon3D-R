// Two cached scenes, authored collision meshes and existing procedural character assets.
import * as THREE from 'three/webgpu';
import { InteriorDef, PUB_BELLS, INTERIORS_BUILD } from '../data/interiors';
import { InteriorGame } from '../sim/interior-game';
import { Mats, PlayerView, npcModel } from './characters';
import { worldTexture } from './paint';
import { textTexture } from './textures';
import { Shadows } from './effects';
import { surfaceBelow } from '../sim/colliders';
import { v3, angleApproach } from '../sim/math';

interface RoomView {
  scene: THREE.Scene; player: PlayerView; guide: THREE.Group; reward: THREE.Group;
  bells: THREE.Mesh[]; doors: THREE.Mesh[]; shadows: Shadows; heart: THREE.Mesh;
}
export class InteriorView {
  readonly rooms = new Map<string, RoomView>();
  readonly portals = new THREE.Group();
  private textures = new Set<THREE.Texture>();
  private hud = document.createElement('div');
  private badge = document.createElement('div');
  private materials = new Map<string, THREE.MeshLambertMaterial>();
  private ownedMaterials = new Set<THREE.Material>();
  private normal = v3(0, 1, 0);

  constructor(game: InteriorGame, private mats: Mats, outdoorScene: THREE.Scene, root: HTMLElement) {
    for (const room of game.rooms) {
      this.rooms.set(room.id, this.build(room));
      const portal = new THREE.Group();
      this.door(portal, 0x2d674e);
      this.label(portal, room.id === 'stiff-upper-lip' ? 'PUB / ENTER' : 'LODGINGS / ENTER', 0, 3.1, 0.12, 2.8, 0.42);
      portal.position.set(room.entrance.pos.x, room.entrance.pos.y, room.entrance.pos.z);
      portal.rotation.y = room.entrance.yaw;
      this.portals.add(portal);
    }
    outdoorScene.add(this.portals);
    this.hud.style.cssText = 'position:absolute;top:106px;left:50%;transform:translateX(-50%);max-width:72%;padding:7px 14px;border:1px solid #c5a55d;border-radius:6px;background:#17121cdd;color:#f5e5bc;text-align:center;font:14px Trebuchet MS,sans-serif;pointer-events:none;display:none';
    this.badge.textContent = INTERIORS_BUILD + ' / separate save';
    this.badge.style.cssText = 'position:absolute;top:6px;left:50%;transform:translateX(-50%);color:#f5e5bc;background:#17121cdd;padding:3px 9px;font:12px Trebuchet MS,sans-serif;pointer-events:none';
    root.append(this.hud, this.badge);
  }

  private material(key: string) {
    let m = this.materials.get(key);
    if (!m) { m = new THREE.MeshLambertMaterial({ map: worldTexture(key) }); this.materials.set(key, m); this.ownedMaterials.add(m); }
    return m;
  }
  private cube(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    this.ownedMaterials.add(m.material);
    m.position.set(x, y, z); parent.add(m); return m;
  }
  private label(parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, yaw = 0) {
    const tex = textTexture(text, { w: 768, h: Math.round(768 * h / w), bg: '#252132', fg: '#ffe4a4', border: '#b38a47' });
    this.textures.add(tex);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    this.ownedMaterials.add(mesh.material);
    mesh.position.set(x, y, z); mesh.rotation.y = yaw; parent.add(mesh); return mesh;
  }
  private door(parent: THREE.Object3D, color: number) {
    this.cube(parent, -1.08, 1.45, 0, 0.18, 2.9, 0.22, 0xcaa66b);
    this.cube(parent, 1.08, 1.45, 0, 0.18, 2.9, 0.22, 0xcaa66b);
    this.cube(parent, 0, 2.85, 0, 2.3, 0.2, 0.22, 0xcaa66b);
    const panel = this.cube(parent, 0, 1.38, 0, 2, 2.75, 0.1, color);
    this.cube(parent, 0.65, 1.25, 0.12, 0.12, 0.12, 0.12, 0xf4d17d);
    return panel;
  }
  private build(room: InteriorDef): RoomView {
    const pub = room.id === 'stiff-upper-lip';
    const scene = new THREE.Scene(); scene.background = new THREE.Color(pub ? 0x251b19 : 0x201f35);
    scene.add(new THREE.HemisphereLight(pub ? 0xffdfac : 0xd9daff, 0x51465b, 2.8));
    const key = new THREE.DirectionalLight(pub ? 0xffc68a : 0xd4deff, 2.2); key.position.set(2, 10, 5); scene.add(key);
    for (const c of room.colliders) {
      if (c.hidden) continue;
      const geo = new THREE.BoxGeometry(c.h.x * 2, c.h.y * 2, c.h.z * 2);
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, c.h.x), uv.getY(i) * Math.max(1, c.h.y));
      const mesh = new THREE.Mesh(geo, this.material(c.mat));
      mesh.position.set(c.c.x, c.c.y, c.c.z); mesh.rotation.set(c.pitch, c.yaw, 0, 'YXZ'); scene.add(mesh);
    }
    // Wall trim and high windows stay against the collision walls, outside the walking space.
    for (const x of [-9.62, 9.62]) for (const z of [-9, -3, 3, 9]) {
      this.cube(scene, x, 3.2, z, 0.12, 6.4, 0.22, pub ? 0x53311e : 0x575273);
      this.cube(scene, x, 5.4, z - 1.2, 0.08, 1.7, 1.5, pub ? 0xe49c44 : 0x8ea7d9);
    }
    this.label(scene, room.name.toUpperCase(), 0, 7.6, -12.62, 10, 1.1);
    this.label(scene, room.subtitle, 0, 6.4, -12.61, 8, 0.65);
    const doors = room.doors.map((d, i) => {
      const group = new THREE.Group(); const panel = this.door(group, i ? 0x714c38 : 0x2d674e);
      this.label(group, i ? (pub ? 'YARD ROAD / HOUSE TAB' : 'PUB LANE / LATCHKEY') : 'DEAD END / RETURN', 0, 3.1, 0.12, i ? 3.8 : 3.5, 0.45);
      group.position.set(d.pos.x, d.pos.y, i ? d.pos.z - 0.55 : 12.62); group.rotation.y = d.yaw;
      scene.add(group); return panel;
    });
    const guide = npcModel(room.guideKind, this.mats);
    guide.position.set(room.guide.x, room.guide.y, room.guide.z); guide.rotation.y = Math.PI / 2; scene.add(guide);
    this.label(scene, room.guideName, room.guide.x, 2.8, room.guide.z, 2.4, 0.45);
    const player = new PlayerView(this.mats); scene.add(player.root);
    const shadows = new Shadows(2); scene.add(shadows.mesh);
    const shadowMaterial = shadows.mesh.material as THREE.MeshBasicMaterial;
    this.ownedMaterials.add(shadowMaterial); this.textures.add(shadowMaterial.map!);
    const heart = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff88b9, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    this.ownedMaterials.add(heart.material); heart.visible = false; scene.add(heart);
    const reward = new THREE.Group();
    const token = new THREE.Mesh(pub ? new THREE.TorusGeometry(0.32, 0.1, 6, 16) : new THREE.TorusGeometry(0.23, 0.07, 6, 12), new THREE.MeshBasicMaterial({ color: 0xffd56a }));
    this.ownedMaterials.add(token.material);
    reward.add(token);
    if (!pub) { this.cube(reward, 0, -0.4, 0, 0.1, 0.5, 0.1, 0xffd56a); this.cube(reward, 0.1, -0.6, 0, 0.28, 0.1, 0.1, 0xffd56a); }
    reward.position.set(room.rewardPoint.x, room.rewardPoint.y + 1.35, room.rewardPoint.z); scene.add(reward);
    this.label(scene, room.rewardName.toUpperCase(), room.rewardPoint.x, room.rewardPoint.y + 2.4, room.rewardPoint.z, 3, 0.45);
    const bells: THREE.Mesh[] = [];
    if (pub) {
      this.label(scene, 'FOLD / REV / THREE BELLS', 0, 3, 3.5, 4.4, 0.5);
      this.label(scene, 'START HERE', 0, 0.035, 4.5, 3, 0.5).rotation.x = -Math.PI / 2;
      for (let i = 0; i < PUB_BELLS.length; i++) {
        const b = PUB_BELLS[i];
        const bell = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 6, 18), new THREE.MeshBasicMaterial({ color: 0xe0ac44 }));
        this.ownedMaterials.add(bell.material);
        bell.position.set(b.x, b.y, b.z); scene.add(bell); bells.push(bell);
        this.label(scene, String(i + 1), -2.18, 2.3, b.z, 0.65, 0.65);
      }
      for (const z of [-8, -5, -2]) for (const y of [1.6, 2.2]) for (let x = 5.8; x < 7.8; x += 0.65) {
        this.cube(scene, x, y, z, 0.18, 0.35, 0.18, 0x4a9b7e);
      }
      this.label(scene, 'NO STANDING ORDERS', -6, 2.7, -12.6, 4, 0.6);
    } else {
      this.label(scene, 'UP THE LEFT RAMP', -6.4, 2.6, 5.1, 3.3, 0.55);
      this.label(scene, 'STAND + JUMP ACROSS', -6.4, 5.1, -3.8, 3.5, 0.55);
      this.label(scene, 'MISSED? FLOOR BELOW. TRY AGAIN.', 0, 2.4, -8, 6, 0.55);
      this.cube(scene, 6.8, 0.96, 5.5, 2, 0.12, 2.6, 0x70527e);
      this.cube(scene, 6.8, 1.03, 3.6, 1.7, 0.2, 0.6, 0xe9dfbb);
    }
    return { scene, player, guide, reward, bells, doors, shadows, heart };
  }
  update(game: InteriorGame, dt: number, alpha: number, time: number, inGame: boolean, menuOpen: boolean, camera: THREE.Camera) {
    this.hud.style.display = inGame && game.room && !menuOpen ? '' : 'none';
    if (game.room) this.hud.textContent = game.objective();
    const room = game.room, view = room ? this.rooms.get(room.id) : null;
    if (!view || !room) return;
    view.player.update(game, dt, alpha, time);
    // Same close-camera visibility rule as the baseline outdoor renderer.
    const p = game.player, at = view.player.root.position;
    if (Math.hypot(camera.position.x - at.x, camera.position.y - at.y - (p.form === 'upright' ? 1 : 0.3), camera.position.z - at.z) < 1.15) view.player.root.visible = false;
    const ground = surfaceBelow(game.cols, at.x, at.y, at.z, 20, this.normal);
    view.shadows.begin(); view.shadows.put(at.x, ground, at.z, 1.4, at.y - (ground ?? 0), this.normal.x, this.normal.y, this.normal.z); view.shadows.end();
    const pulse = 1.2 - p.heartCd;
    view.heart.visible = p.heartCd > 0.4;
    view.heart.position.set(at.x, at.y - p.r + 0.08, at.z); view.heart.scale.setScalar(0.5 + pulse * 7);
    (view.heart.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 - pulse);
    const owned = game.flags.has(room.reward);
    view.reward.visible = !owned;
    view.reward.rotation.y = time * 1.7;
    view.reward.position.y = room.rewardPoint.y + 1.35 + Math.sin(time * 2) * 0.12;
    view.guide.position.y = room.guide.y + (room.guideKind === 'ghost' ? 0.12 + Math.sin(time * 2) * 0.08 : 0);
    view.guide.rotation.y = angleApproach(view.guide.rotation.y, Math.atan2(p.pos.x - room.guide.x, p.pos.z - room.guide.z), dt * 4);
    const d = game.dialogue, line = d?.lines[d.i];
    view.guide.userData.talk?.(!!d && line?.who === room.guideName && d.shown < line.text.length && Math.floor(d.shown / 3) % 2 === 0);
    view.bells.forEach((b, i) => (b.material as THREE.MeshBasicMaterial).color.setHex(owned || game.bellCount > i ? 0x8bffb0 : 0xe0ac44));
    (view.doors[1].material as THREE.MeshLambertMaterial).color.setHex(owned ? 0x2d674e : 0x714c38);
  }
  scene(id: string): THREE.Scene { return this.rooms.get(id)!.scene; }
  /** Integration teardown seam. Rooms are built once, never appended on re-entry. */
  dispose() {
    this.portals.removeFromParent(); this.hud.remove(); this.badge.remove();
    const geometries = new Set<THREE.BufferGeometry>();
    for (const root of [this.portals, ...[...this.rooms.values()].map(v => v.scene)]) root.traverse(o => {
      if (o instanceof THREE.Mesh) geometries.add(o.geometry);
    });
    geometries.forEach(g => g.dispose()); this.ownedMaterials.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose());
    this.ownedMaterials.clear(); this.textures.clear(); this.materials.clear();
    this.rooms.clear();
  }
}
