import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { ACTIVITIES, ACTIVITY_BUILD } from './defs';
import './style.css';

function label(text: string, width = 4): THREE.Sprite {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#17121ce8'; ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#efe6c9'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 48, 490);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map })); sprite.scale.set(width, width * 96 / 512, 1);
  return sprite;
}

/** Separate overlay: the baseline WorldView, terrain and collision shapes are untouched. */
export class ActivitiesView {
  root = new THREE.Group();
  private hud = document.createElement('div');
  private identity = document.createElement('div');
  private entries = ACTIVITIES.map(d => {
    const group = new THREE.Group(); this.root.add(group);
    const mat = new THREE.MeshBasicMaterial({ color: 0xe2aa3f });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2, 6), mat);
    pole.position.set(d.start.x + 0.9, d.start.y + 1, d.start.z); group.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.4, 0.035), mat);
    flag.position.set(d.start.x + 1.2, d.start.y + 1.8, d.start.z); group.add(flag);
    const title = label(d.name); title.position.set(d.start.x, d.start.y + 2.5, d.start.z); group.add(title);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.065, 5, 28), mat);
    ring.rotation.x = -Math.PI / 2; ring.position.set(d.start.x, d.start.y + 0.07, d.start.z); group.add(ring);
    const targets = d.targets.map((t, i) => {
      const m = new THREE.MeshBasicMaterial({ color: 0x7dffb0 });
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(t.radius, 0.09, 5, 28), m);
      mesh.position.set(t.pos.x, t.pos.y + (t.action === 'glide' ? 1 : 0.09), t.pos.z);
      if (t.action !== 'glide') mesh.rotation.x = -Math.PI / 2;
      const tag = label(t.action === 'brake' ? 'STOP' : d.id === 'wing' && i === 3 ? 'HOME' : String(i + 1), 0.9);
      tag.position.set(t.pos.x, t.pos.y + (t.action === 'glide' ? 3.3 : 1.3), t.pos.z);
      this.root.add(mesh, tag); return { mesh, tag };
    });
    return { d, group, mat, targets };
  });

  constructor(scene: THREE.Scene, ui: HTMLElement) {
    scene.add(this.root);
    this.hud.className = 'b3-hud'; this.identity.className = 'b3-identity';
    this.identity.textContent = `${ACTIVITY_BUILD} | isolated save | provisional flavor`;
    ui.append(this.identity, this.hud);
  }
  dispose() {
    this.root.removeFromParent(); this.hud.remove(); this.identity.remove();
    const materials = new Set<THREE.Material>();
    this.root.traverse(obj => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) materials.add(obj.material);
    });
    for (const m of materials) {
      if (m instanceof THREE.SpriteMaterial) m.map?.dispose();
      m.dispose();
    }
  }
  update(g: Game, visible: boolean) {
    const a = g.activities!;
    this.root.visible = visible; this.hud.hidden = !visible || g.mode !== 'play';
    const running = a.active;
    for (const { d, mat, targets } of this.entries) {
      mat.color.setHex(a.earned(g, d.id) ? 0x7dffb0 : a.available(g, d) ? 0xe2aa3f : 0xa2a4bc);
      targets.forEach(({ mesh, tag }, i) => {
        mesh.visible = tag.visible = running?.def.id === d.id && i >= running.index;
        mesh.material.color.setHex(i === running?.index ? 0x7dffb0 : 0x6b728e);
      });
    }
    const near = ACTIVITIES.find(d => a.near(g, d));
    const badgeLine = `Optional badges ${a.count(g)}/3`;
    let text = badgeLine;
    if (running) {
      const t = running.def.targets[running.index];
      const dist = Math.hypot(g.player.pos.x - t.pos.x, g.player.pos.z - t.pos.z);
      text = `${running.def.name} | ${Math.ceil(running.def.seconds - running.elapsed)}s | ${running.index}/${running.def.targets.length}\n${t.label} (${dist.toFixed(0)}m)\nPause to cancel. ${badgeLine}`;
    } else if (near) text = `${near.name}${a.earned(g, near.id) ? ' | Badge earned' : ''}\n${a.available(g, near) ? 'Use INTERACT at the pennant to read the trial and start.' : near.locked}\n${badgeLine}`;
    else if (a.message) text = `${a.message}\n${badgeLine}`;
    this.hud.textContent = text;
    this.hud.classList.toggle('b3-compact', !running && !near && !a.message);
  }
}
