import * as THREE from 'three/webgpu';
import type { ChunkAdapter, ChunkData, DisposableChunk, PlayerState, Point, Prop, RegionDef } from './contracts.ts';
import { heightAt } from './regions.ts';

export interface ResourceMetrics {
  chunks: number; activeChunks: number; geometries: number; materials: number; meshes: number;
  geometryBytes: number; createdGeometries: number; disposedGeometries: number;
  createdMaterials: number; disposedMaterials: number; createdMeshes: number; disposedMeshes: number;
}

// Only CPU attribute storage is measured here. GPU allocation and browser heap are not inferred.
function geometryBytes(geometry: THREE.BufferGeometry): number {
  const arrays = new Set<ArrayBufferLike>();
  for (const attr of Object.values(geometry.attributes)) {
    const array = (attr as THREE.BufferAttribute).array;
    if (array) arrays.add(array.buffer);
  }
  if (geometry.index) arrays.add(geometry.index.array.buffer);
  return [...arrays].reduce((sum, array) => sum + array.byteLength, 0);
}

class Resources {
  live = { geometries: 0, materials: 0, meshes: 0, geometryBytes: 0,
    createdGeometries: 0, disposedGeometries: 0, createdMaterials: 0, disposedMaterials: 0,
    createdMeshes: 0, disposedMeshes: 0 };
}

class Scope {
  group = new THREE.Group();
  private geometries = new Map<string, THREE.BufferGeometry>();
  private materials = new Map<string, THREE.MeshBasicMaterial>();
  private meshCount = 0;
  private dead = false;
  private resources: Resources;
  constructor(resources: Resources) { this.resources = resources; }
  geometry(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let geometry = this.geometries.get(key);
    if (!geometry) {
      geometry = make(); this.geometries.set(key, geometry);
      this.resources.live.geometries++; this.resources.live.createdGeometries++;
      this.resources.live.geometryBytes += geometryBytes(geometry);
    }
    return geometry;
  }
  material(color: number, vertexColors = false, opacity = 1): THREE.MeshBasicMaterial {
    const key = `${color}/${vertexColors}/${opacity}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new THREE.MeshBasicMaterial({ color, vertexColors, transparent: opacity < 1,
        opacity, depthWrite: opacity === 1, side: THREE.DoubleSide });
      this.materials.set(key, material);
      this.resources.live.materials++; this.resources.live.createdMaterials++;
    }
    return material;
  }
  mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = this.group): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material); parent.add(mesh);
    this.meshCount++; this.resources.live.meshes++; this.resources.live.createdMeshes++;
    return mesh;
  }
  box(color: number, x: number, y: number, z: number, sx: number, sy: number, sz: number,
    parent: THREE.Object3D = this.group): THREE.Mesh {
    const mesh = this.mesh(this.geometry('box', () => new THREE.BoxGeometry(1, 1, 1)), this.material(color), parent);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); return mesh;
  }
  dispose(): void {
    if (this.dead) return; this.dead = true;
    this.group.removeFromParent(); this.group.clear();
    for (const geometry of this.geometries.values()) {
      this.resources.live.geometryBytes -= geometryBytes(geometry);
      geometry.dispose(); this.resources.live.geometries--; this.resources.live.disposedGeometries++;
    }
    for (const material of this.materials.values()) {
      material.dispose(); this.resources.live.materials--; this.resources.live.disposedMaterials++;
    }
    this.resources.live.meshes -= this.meshCount;
    this.resources.live.disposedMeshes += this.meshCount;
    this.geometries.clear(); this.materials.clear(); this.meshCount = 0;
  }
}

interface LiveChunk { scope: Scope; active: boolean; pickups: { id: string; mesh: THREE.Mesh; y: number }[]; dispose(): void }

class SceneAdapter implements ChunkAdapter {
  readonly scene = new THREE.Scene();
  readonly resources = new Resources();
  readonly chunks = new Map<string, LiveChunk>();
  private dead = false;
  create(data: ChunkData, region: RegionDef): DisposableChunk {
    if (this.dead) throw new Error('Scene adapter has been disposed');
    const key = data.key;
    if (this.chunks.has(key)) throw new Error(`Chunk already mounted: ${key}`);
    const scope = new Scope(this.resources);
    scope.group.name = key;
    try {
      const geometry = scope.geometry('terrain', () => {
        const geometry = new THREE.BufferGeometry();
        // Arrays are owned by the chunk data and referenced directly, not silently copied.
        geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
        geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
        geometry.computeBoundingSphere(); return geometry;
      });
      scope.mesh(geometry, scope.material(0xffffff, true));
      for (const prop of data.props) this.addProp(scope, prop, region);
      for (const portal of data.portals) {
        const y = heightAt(region, portal.x, portal.z);
        const color = portal.kind === 'rail' ? 0xffb74d : portal.kind === 'interior' ? 0xc99dff : region.accent;
        scope.box(color, portal.x - 1.8, y + 2, portal.z, .38, 4, .45);
        scope.box(color, portal.x + 1.8, y + 2, portal.z, .38, 4, .45);
        scope.box(color, portal.x, y + 4, portal.z, 4, .45, .5);
        scope.box(0x25283d, portal.x, y + .08, portal.z, 4.4, .16, 3.8);
        const pad = scope.mesh(scope.geometry('portal-ring', () => new THREE.RingGeometry(1.25, 1.45, 24)), scope.material(color));
        pad.rotation.x = -Math.PI / 2; pad.position.set(portal.x, y + .18, portal.z);
        if (portal.kind === 'rail') {
          for (const dx of [-.6, .6]) scope.box(0x9cabb7, portal.x + dx, y + .13, portal.z + 2, .12, .12, 5);
          for (let dz = 0; dz < 5; dz++) scope.box(0x514438, portal.x, y + .07, portal.z + dz, 1.7, .12, .2);
        }
      }
      const pickups = data.pickups.map(pickup => {
        const mesh = scope.mesh(scope.geometry('gem', () => new THREE.OctahedronGeometry(.52)), scope.material(region.accent));
        mesh.userData.cameraIgnore = true;
        const y = heightAt(region, pickup.x, pickup.z) + 1.3;
        mesh.position.set(pickup.x, y, pickup.z); return { id: pickup.id, mesh, y };
      });
      // The authored region module assigns each landmark prop to exactly one chunk.
      this.scene.add(scope.group);
      let released = false;
      const live: LiveChunk = {
        scope, active: true, pickups,
        dispose: () => {
          if (released) return; released = true;
          scope.dispose(); live.pickups.length = 0;
          if (this.chunks.get(key) === live) this.chunks.delete(key);
        },
      };
      this.chunks.set(key, live);
      return {
        dispose: () => live.dispose(),
        setActive: active => { if (!released) { live.active = active; scope.group.visible = active; } },
      };
    } catch (error) { scope.dispose(); throw error; }
  }
  private addProp(scope: Scope, prop: Prop, region: RegionDef): void {
    const { x, z, scale: s } = prop;
    const y = heightAt(region, x, z);
    const color = prop.color ?? region.accent;
    if (x === region.landmark.x && z === region.landmark.z && this.addLandmark(scope, region, x, y, z)) return;
    switch (prop.kind) {
      case 'tree': {
        const trunk = scope.mesh(scope.geometry('trunk', () => new THREE.CylinderGeometry(.3, .55, 4, 6)), scope.material(0x695044));
        trunk.position.set(x, y + 2 * s, z); trunk.scale.setScalar(s);
        const top = scope.mesh(scope.geometry('canopy', () => new THREE.IcosahedronGeometry(2.1, 0)), scope.material(color));
        top.position.set(x, y + 4.7 * s, z); top.scale.set(s, 1.2 * s, s); break;
      }
      case 'tower': {
        scope.box(color, x, y + 3 * s, z, 2.6 * s, 6 * s, 2.4 * s);
        const roof = scope.mesh(scope.geometry('roof', () => new THREE.ConeGeometry(2, 2.5, 4)), scope.material(0x48445c));
        roof.position.set(x, y + 7.2 * s, z); roof.scale.setScalar(s); roof.rotation.y = Math.PI / 4;
        for (const dy of [1.5, 3.5, 5]) scope.box(0xffdc99, x, y + dy * s, z + 1.21 * s, .65 * s, .8 * s, .04); break;
      }
      case 'mushroom': {
        const stem = scope.mesh(scope.geometry('stem', () => new THREE.CylinderGeometry(.24, .4, 1.8, 6)), scope.material(0xf4dabb));
        stem.position.set(x, y + .9 * s, z); stem.scale.setScalar(s);
        const cap = scope.mesh(scope.geometry('cap', () => new THREE.SphereGeometry(1.3, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)), scope.material(color));
        cap.position.set(x, y + 1.7 * s, z); cap.scale.set(s, .65 * s, s); break;
      }
      case 'arch':
        scope.box(color, x - 1.3 * s, y + 2 * s, z, .6 * s, 4 * s, .7 * s);
        scope.box(color, x + 1.3 * s, y + 2 * s, z, .6 * s, 4 * s, .7 * s);
        scope.box(color, x, y + 4 * s, z, 3.2 * s, .7 * s, .8 * s); break;
      case 'crate':
        scope.box(color, x, y + .65 * s, z, 1.3 * s, 1.3 * s, 1.3 * s);
        scope.box(0x41392f, x, y + 1.32 * s, z, 1.4 * s, .12 * s, .22 * s); break;
      case 'rock': {
        const rock = scope.mesh(scope.geometry('rock', () => new THREE.IcosahedronGeometry(1, 0)), scope.material(color));
        rock.position.set(x, y + .45 * s, z); rock.scale.set(1.3 * s, .8 * s, s); rock.rotation.y = x + z; break;
      }
    }
  }
  private addLandmark(scope: Scope, region: RegionDef, x: number, y: number, z: number): boolean {
    const accent = region.accent;
    if (region.id === 'scareground') {
      scope.box(0x54486a, x - 2, y + 3.5, z, .5, 7, .5); scope.box(0x54486a, x + 2, y + 3.5, z, .5, 7, .5);
      const rim = scope.mesh(scope.geometry('fair-wheel', () => new THREE.TorusGeometry(4, .18, 5, 24)), scope.material(accent));
      rim.position.set(x, y + 6, z);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const spoke = scope.box(0xd7ba7f, x + Math.cos(angle) * 2, y + 6 + Math.sin(angle) * 2, z, 4, .13, .13);
        spoke.rotation.z = angle;
        scope.box(i % 2 ? 0x64bcb5 : 0xbd668b, x + Math.cos(angle) * 4, y + 6 + Math.sin(angle) * 4, z, .8, .65, .7);
      }
    } else if (region.id === 'heights') {
      const crystal = scope.mesh(scope.geometry('ice-spire', () => new THREE.OctahedronGeometry(2.2)), scope.material(0xc4edf2));
      crystal.position.set(x, y + 5.5, z); crystal.scale.set(.65, 2.5, .65);
      scope.box(0x8dabb7, x, y + .3, z, 1.8, .6, 1.8);
    } else if (region.id === 'de-nile') {
      for (let layer = 0; layer < 4; layer++) {
        const side = 6.2 - layer * 1.4;
        scope.box(layer % 2 ? 0xc39b62 : 0xe2bd79, x, y + .8 + layer * 1.6, z, side, 1.6, side);
      }
    } else if (region.id === 'industry') {
      for (let i = -1; i <= 1; i++) {
        const stack = scope.mesh(scope.geometry('chimney', () => new THREE.CylinderGeometry(.55, .8, 7, 8)), scope.material(0x607573));
        stack.position.set(x + i * 1.9, y + 3.5, z);
        const rim = scope.mesh(scope.geometry('stack-rim', () => new THREE.TorusGeometry(.7, .18, 5, 10)), scope.material(accent));
        rim.rotation.x = Math.PI / 2; rim.position.set(x + i * 1.9, y + 7, z);
      }
      scope.box(0x3d4f5e, x, y + .5, z, 5.8, 1, 2);
    } else if (region.id === 'kitchen') {
      const pot = scope.mesh(scope.geometry('stock-pot', () => new THREE.SphereGeometry(2.2, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), scope.material(0x4e6570));
      pot.position.set(x, y + 2.6, z);
      const rim = scope.mesh(scope.geometry('pot-rim', () => new THREE.TorusGeometry(2.2, .18, 6, 16)), scope.material(0xc7c4ad));
      rim.rotation.x = Math.PI / 2; rim.position.set(x, y + 2.6, z);
      scope.box(accent, x, y + .2, z, 2, .4, 2);
    } else if (region.id === 'beyond') {
      scope.box(0x77698e, x, y + 3, z, .5, 6, .5);
      for (let i = 0; i < 3; i++) {
        const orbit = scope.mesh(scope.geometry('orbit-ring', () => new THREE.TorusGeometry(3.6, .12, 5, 24)), scope.material(i % 2 ? 0xd2bde9 : accent));
        orbit.position.set(x, y + 7, z); orbit.rotation.set(i * Math.PI / 3, Math.PI / 5, i * Math.PI / 4);
      }
    } else return false;
    return true;
  }
  animate(collected: ReadonlySet<string>, seconds: number): void {
    for (const chunk of this.chunks.values()) {
      if (!chunk.active) continue;
      for (const pickup of chunk.pickups) {
        pickup.mesh.visible = !collected.has(pickup.id);
        pickup.mesh.rotation.y = seconds * 1.4;
        pickup.mesh.position.y = pickup.y + Math.sin(seconds * 2.5) * .2;
      }
    }
  }
  metrics(): ResourceMetrics {
    return { chunks: this.chunks.size, activeChunks: [...this.chunks.values()].filter(chunk => chunk.active).length,
      ...this.resources.live };
  }
  dispose(): void {
    if (this.dead) return; this.dead = true;
    for (const chunk of [...this.chunks.values()]) chunk.dispose();
  }
}

/** CPU scene construction only. This does not initialize or measure either GPU backend. */
export function createSceneAdapter(): { adapter: ChunkAdapter; scene: THREE.Scene; metrics(): ResourceMetrics; dispose(): void } {
  const adapter = new SceneAdapter();
  return { adapter, scene: adapter.scene, metrics: () => adapter.metrics(), dispose: () => adapter.dispose() };
}

export class WorldView implements ChunkAdapter {
  readonly scene: THREE.Scene;
  readonly camera = new THREE.PerspectiveCamera(58, 1, .15, 180);
  readonly backend: string;
  onLost?: (message: string) => void;
  private adapter = new SceneAdapter();
  private heroScope = new Scope(this.adapter.resources);
  private torso = new THREE.Group();
  private legs = new THREE.Group();
  private shadow: THREE.Mesh | null;
  private taskBeacon: THREE.Mesh | null = null;
  private taskTarget: (Point & { form?: 'torso' | 'upright' }) | null = null;
  private yaw = 0;
  private pitch = .42;
  private roll = 0;
  private previous = new THREE.Vector3();
  private target = new THREE.Vector3();
  private desiredTarget = new THREE.Vector3();
  private direction = new THREE.Vector3();
  private obstacles: THREE.Object3D[] = [];
  private intersections: THREE.Intersection[] = [];
  private cameraDistance = 12;
  private region?: RegionDef;
  private hasPosition = false;
  private dead = false;
  private ray = new THREE.Raycaster();
  private onContextLost: (event: Event) => void;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGPURenderer;
  private constructor(canvas: HTMLCanvasElement, renderer: THREE.WebGPURenderer) {
    this.canvas = canvas; this.renderer = renderer;
    this.scene = this.adapter.scene;
    this.backend = (renderer.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2';
    this.shadow = this.makeHero();
    this.taskBeacon = this.heroScope.mesh(this.heroScope.geometry('activity-ring', () => new THREE.TorusGeometry(1.5, .12, 5, 24)), this.heroScope.material(0x68edda, false, .85), this.scene);
    this.taskBeacon.rotation.x = Math.PI / 2; this.taskBeacon.visible = false; this.taskBeacon.userData.cameraIgnore = true;
    this.onContextLost = event => { event.preventDefault(); this.onLost?.('WebGL context lost. Reload the candidate to restore graphics.'); };
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    const existingLost = renderer.onDeviceLost.bind(renderer);
    renderer.onDeviceLost = info => {
      existingLost(info);
      this.onLost?.(`Graphics device lost (${info.api}: ${info.message}). Reload the candidate to restore graphics.`);
    };
  }
  static async create(canvas: HTMLCanvasElement, forceWebGL: boolean): Promise<WorldView> {
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL, powerPreference: 'high-performance' });
    try { await renderer.init(); } catch (error) { renderer.dispose(); throw error; }
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
    const view = new WorldView(canvas, renderer); view.resize(); return view;
  }
  create(data: ChunkData, region: RegionDef): DisposableChunk {
    if (this.dead) throw new Error('Renderer has been disposed');
    return this.adapter.create(data, region);
  }
  setRegion(region: RegionDef): void {
    this.region = region; this.scene.background = new THREE.Color(region.sky);
    this.scene.fog = new THREE.Fog(region.sky, 18, 48);
    this.hasPosition = false; this.cameraDistance = 12;
  }
  setTask(target: (Point & { form?: 'torso' | 'upright' }) | null): void { this.taskTarget = target ? { ...target } : null; }
  orbit(deltaYaw: number, deltaPitch: number): void {
    this.yaw += deltaYaw; this.pitch = THREE.MathUtils.clamp(this.pitch + deltaPitch, .16, 1.05);
  }
  recenter(): void { this.yaw = 0; this.pitch = .42; }
  private makeHero(): THREE.Mesh {
    const scope = this.heroScope;
    scope.group.name = 'candidate-headless-hero'; this.scene.add(scope.group);
    scope.group.add(this.torso, this.legs);
    scope.box(0xffedcb, 0, .15, 0, .65, .25, .4, this.torso);
    scope.box(0xffedcb, 0, .65, .12, .13, 1, .13, this.torso);
    for (let i = 0; i < 4; i++) {
      const rib = scope.mesh(scope.geometry('rib', () => new THREE.TorusGeometry(.36, .055, 4, 10, Math.PI * 1.8)), scope.material(0xffedcb), this.torso);
      rib.rotation.x = Math.PI / 2; rib.rotation.z = .1 * Math.PI;
      rib.position.set(0, .35 + i * .19, 0); rib.scale.set(1, .7, 1);
    }
    // Sword hilt enters the pelvis, blade points outward. The hero remains headless.
    scope.box(0xb5becb, 0, .2, -.55, .12, .12, .65, this.torso);
    scope.box(0xebbc61, 0, .2, -.27, .4, .14, .12, this.torso);
    for (const side of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.x = side * .22; this.legs.add(leg);
      scope.box(0xffedcb, 0, -.38, 0, .13, .74, .13, leg);
      scope.box(0xffedcb, 0, -.78, -.11, .24, .15, .4, leg);
    }
    const shadow = scope.mesh(scope.geometry('shadow', () => new THREE.CircleGeometry(.7, 16)), scope.material(0x171e2e, false, .27), this.scene);
    shadow.rotation.x = -Math.PI / 2; return shadow;
  }
  frame(player: PlayerState, collected: ReadonlySet<string>, seconds: number, dt: number): void {
    if (this.dead) return;
    this.adapter.animate(collected, seconds);
    const floor = this.region ? heightAt(this.region, player.x, player.z) : 0;
    if (this.taskBeacon) {
      this.taskBeacon.visible = !!this.taskTarget;
      if (this.taskTarget && this.region) {
        const point = this.taskTarget;
        this.taskBeacon.position.set(point.x, heightAt(this.region, point.x, point.z) + .17, point.z);
        this.taskBeacon.scale.setScalar(1 + Math.sin(seconds * 3) * .07);
        (this.taskBeacon.material as THREE.MeshBasicMaterial).color.setHex(point.form === 'torso' ? 0xffba64 : 0x68edda);
      }
    }
    const distanceMoved = this.hasPosition ? Math.hypot(player.x - this.previous.x, player.z - this.previous.z) : 0;
    this.previous.set(player.x, player.y, player.z);
    this.roll += Math.min(distanceMoved, 1) * 1.9;
    const upright = player.form === 'upright';
    this.heroScope.group.position.set(player.x, player.y + (upright ? .92 : .45), player.z);
    // The authored feet and blade face local -Z; simulation yaw faces local +Z.
    this.heroScope.group.rotation.y = player.yaw + Math.PI;
    this.torso.rotation.x = upright ? 0 : -this.roll;
    this.legs.visible = upright;
    for (let i = 0; i < this.legs.children.length; i++) {
      this.legs.children[i].rotation.x = upright && distanceMoved > .002 ? Math.sin(this.roll * 2 + i * Math.PI) * .5 : 0;
    }
    this.shadow!.position.set(player.x, floor + .055, player.z);
    const altitude = Math.max(0, player.y - floor);
    this.shadow!.scale.setScalar(Math.max(.35, 1 - altitude * .09));
    const desiredTarget = this.desiredTarget.set(player.x, player.y + 1, player.z);
    if (!this.hasPosition) { this.target.copy(desiredTarget); this.hasPosition = true; }
    else this.target.lerp(desiredTarget, 1 - Math.exp(-Math.max(0, dt) * 12));
    const direction = this.direction.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    this.ray.set(this.target, direction); this.ray.near = .5; this.ray.far = 12;
    this.scene.updateMatrixWorld(true);
    this.obstacles.length = 0; this.intersections.length = 0;
    for (const chunk of this.adapter.chunks.values()) if (chunk.active) this.obstacles.push(chunk.scope.group);
    const hit = this.ray.intersectObjects(this.obstacles, true, this.intersections).find(hit => !hit.object.userData.cameraIgnore);
    const distance = hit ? Math.max(1.5, hit.distance - .4) : 12;
    this.cameraDistance = distance < this.cameraDistance ? distance : THREE.MathUtils.lerp(this.cameraDistance, distance, 1 - Math.exp(-Math.max(0, dt) * 6));
    this.camera.position.copy(this.target).addScaledVector(direction, this.cameraDistance);
    if (this.region) this.camera.position.y = Math.max(this.camera.position.y, heightAt(this.region, this.camera.position.x, this.camera.position.z) + .7);
    this.camera.lookAt(this.target); this.renderer.render(this.scene, this.camera);
  }
  resize(): void {
    if (this.dead) return;
    const width = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height; this.camera.updateProjectionMatrix();
  }
  metrics(): ResourceMetrics & { backend: string; renderer: unknown } {
    return { ...this.adapter.metrics(), backend: this.backend,
      renderer: { memory: this.renderer.info.memory, render: this.renderer.info.render } };
  }
  dispose(): void {
    if (this.dead) return; this.dead = true;
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.shadow?.removeFromParent(); this.shadow = null;
    this.taskBeacon?.removeFromParent(); this.taskBeacon = null; this.taskTarget = null;
    this.obstacles.length = 0; this.intersections.length = 0;
    this.heroScope.dispose(); this.torso.clear(); this.legs.clear(); this.adapter.dispose();
    this.renderer.dispose(); this.scene.clear();
  }
}
