import * as THREE from 'three/webgpu';
import { Position, Region } from './regions';

/** A small, separate batch of noninteractive motes. No lights, fog, camera or world mutation. */
export class AtmosphereView {
  private mesh: THREE.InstancedMesh | null = null;
  private transform = new THREE.Object3D();
  private time = 0;
  constructor(private scene: THREE.Scene) {}

  update(region: Region | null, p: Position, dt: number) {
    if (!region) { if (this.mesh) this.mesh.visible = false; return; }
    if (!this.mesh) {
      this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0),
        new THREE.MeshBasicMaterial({ color: region.color, transparent: true, opacity: 0.38, depthWrite: false }), 32);
      this.mesh.name = 'B4 atmosphere (cosmetic)'; this.mesh.frustumCulled = false;
      this.scene.add(this.mesh);
    }
    const mesh = this.mesh, material = mesh.material as THREE.MeshBasicMaterial;
    mesh.visible = true; material.color.setHex(region.color);
    this.time += Math.max(0, Math.min(dt, 0.1));
    const wrap = (v: number) => ((v % 16) + 16) % 16 - 8;
    for (let i = 0; i < mesh.count; i++) {
      const phase = i * 2.39996, drift = this.time * region.drift;
      const x = p.x + wrap(Math.sin(phase) * 13 + drift - p.x);
      const z = p.z + wrap(Math.cos(phase) * 13 + drift * 0.23 - p.z);
      const y = p.y + 0.35 + (i % 7) * 0.48 + Math.sin(this.time * 0.35 + phase) * 0.3;
      this.transform.position.set(x, y, z);
      this.transform.rotation.set(phase, this.time * 0.1, phase);
      const s = 0.023 + (i % 3) * 0.009;
      this.transform.scale.set(s * (region.id === 'deeper' ? 2.5 : 1), s, s);
      this.transform.updateMatrix(); mesh.setMatrixAt(i, this.transform.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    if (!this.mesh) return;
    this.scene.remove(this.mesh); this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); this.mesh = null;
  }
}
