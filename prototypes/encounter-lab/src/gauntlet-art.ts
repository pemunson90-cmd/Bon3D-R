import * as THREE from 'three/webgpu';
import type { LabModel, Hazard, GauntletRoute } from './contracts';
import { surfaceBelow } from './motor/colliders';
import type { V3 } from './motor/math';

type Solid = { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial; id: string };
type LabelFactory = (text: string, tint?: string, width?: number, size?: number) => THREE.Sprite;
type Gauge = { id: string; shuttle: THREE.Mesh; lamp: THREE.Mesh; mat: THREE.MeshBasicMaterial; originY: number };
type Steam = { root: THREE.Group; particles: THREE.Mesh[]; mat: THREE.MeshBasicMaterial };
const PALETTE = { iron: 0x263746, steel: 0x7e999f, copper: 0xa76a3e, amber: 0xffc365,
  mint: 0x79f4ca, teal: 0x64dcd3, violet: 0xc9a0ff, red: 0xff5e6d, paint: 0xc5d3ca };

/** Environment detail is paint, effects, collider-face cladding, or scenery outside playable surfaces. */
export class GauntletArt {
  readonly root = new THREE.Group();
  private geometry = new Map<string, THREE.BufferGeometry>();
  private materials = new Map<string, THREE.Material>();
  private cladding: { detail: THREE.Group; solid: Solid }[] = [];
  private gauges: Gauge[] = [];
  private routePaint = new Map<string, THREE.InstancedMesh>();
  private routeSymbols = new Map<string, THREE.Group>();
  private steam = new Map<string, Steam>();
  private labels: { sprite: THREE.Sprite; range: number }[] = [];
  private pennants: THREE.Mesh[] = [];
  private retryPad = new THREE.Group();
  private retryGlow = new THREE.MeshBasicMaterial({ color: PALETTE.amber });
  private retryDiamond: THREE.Mesh;
  private retryWaiting: THREE.Sprite;
  private retrySaved: THREE.Sprite;
  private activeRetry = new THREE.Group();
  private highPad = new THREE.Group();
  private highGlow = new THREE.MeshBasicMaterial({ color: PALETTE.violet, transparent: true, opacity: 0.5 });
  private highLabels: THREE.Sprite[] = [];
  private bell = new THREE.Group();
  private clapper = new THREE.Group();
  private bellLamp = new THREE.MeshBasicMaterial({ color: PALETTE.amber });
  private waveRings: THREE.Mesh[] = [];
  private waveLamps: THREE.MeshBasicMaterial[] = [];
  private readonly steel = this.standard(PALETTE.steel);
  private readonly iron = this.standard(PALETTE.iron);
  private readonly copper = this.standard(PALETTE.copper);

  constructor(private scene: THREE.Scene, private model: LabModel, private solids: Solid[], private makeLabel: LabelFactory) {
    this.root.name = 'gauntlet-environment'; scene.add(this.root);
    this.surfaceDetail();
    this.paintPaths();
    this.buildFoundry();
    this.buildPressureGauges();
    this.buildScaffoldSilhouette();
    this.retryDiamond = this.makeRetryPad(this.retryPad, this.retryGlow);
    this.retryPad.name = 'central-retry-beacon'; this.root.add(this.retryPad);
    this.retryWaiting = this.makeLabel('ACT / SET RETRY', '#ffd088', 3, 32);
    this.retrySaved = this.makeLabel('RETRY SAVED', '#79f4ca', 3, 32);
    this.retryWaiting.position.y = this.retrySaved.position.y = 2.0;
    this.retryPad.add(this.retryWaiting, this.retrySaved);
    const service = model.tells?.find(tell => tell.id === 'service-beacon')?.pos;
    if (service) {
      const y = surfaceBelow(model.colliders, service.x, service.y + 0.5, service.z, 2);
      this.retryPad.position.set(service.x, (y ?? service.y) + 0.04, service.z);
    } else this.retryPad.visible = false;
    this.ring(this.activeRetry, 0.62, this.paint(PALETTE.mint));
    this.activeRetry.name = 'active-retry-ground-mark'; this.root.add(this.activeRetry);
    this.makeRetryPad(this.highPad, this.highGlow); this.highPad.name = 'high-retry-beacon'; this.root.add(this.highPad);
    const high = model.tells?.find(tell => tell.id === 'high-retry')?.pos
      ?? model.routes?.find(route => route.id === 'scaffold')?.points.at(-1);
    if (high) {
      const y = surfaceBelow(model.colliders, high.x, high.y + 0.5, high.z, 2);
      this.highPad.position.set(high.x, (y ?? high.y) + 0.04, high.z);
    } else this.highPad.visible = false;
    for (const title of ['COUNTERWEIGHT REQUIRED', 'ACT / HIGH RETRY', 'HIGH RETRY SAVED']) {
      const sprite = this.makeLabel(title, '#c9b7ff', 3.5, 32); sprite.position.y = 2.0;
      this.highPad.add(sprite); this.highLabels.push(sprite);
    }
    this.buildTells();
  }

  private geo(key: string, make: () => THREE.BufferGeometry) {
    let g = this.geometry.get(key); if (!g) { g = make(); this.geometry.set(key, g); } return g;
  }
  private standard(color: number): THREE.MeshStandardMaterial {
    const key = 's' + color; let mat = this.materials.get(key);
    if (!mat) { mat = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.75, flatShading: true }); this.materials.set(key, mat); }
    return mat as THREE.MeshStandardMaterial;
  }
  private paint(color: number): THREE.MeshBasicMaterial {
    const key = 'p' + color; let mat = this.materials.get(key);
    if (!mat) { mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }); this.materials.set(key, mat); }
    return mat as THREE.MeshBasicMaterial;
  }
  private box(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) {
    const obj = new THREE.Mesh(this.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), mat);
    obj.position.set(x, y, z); obj.scale.set(w, h, d); parent.add(obj); return obj;
  }
  private cylinder(parent: THREE.Object3D, x: number, y: number, z: number, r: number, h: number, mat: THREE.Material) {
    const obj = new THREE.Mesh(this.geo('cylinder', () => new THREE.CylinderGeometry(1, 1, 1, 12)), mat);
    obj.position.set(x, y, z); obj.scale.set(r, h, r); parent.add(obj); return obj;
  }
  private ring(parent: THREE.Object3D, radius: number, mat: THREE.Material, y = 0) {
    const obj = new THREE.Mesh(this.geo('paint-ring', () => new THREE.RingGeometry(0.93, 1, 48)), mat);
    obj.scale.setScalar(radius); obj.rotation.x = -Math.PI / 2; obj.position.y = y; parent.add(obj); return obj;
  }
  private wire(parent: THREE.Object3D, from: V3, to: V3, width: number, mat: THREE.Material) {
    const a = new THREE.Vector3(from.x, from.y, from.z), b = new THREE.Vector3(to.x, to.y, to.z), delta = b.clone().sub(a);
    const obj = this.cylinder(parent, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, width, delta.length(), mat);
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); return obj;
  }
  private addLabel(text: string, color: number, pos: V3, width = 4, range = 18) {
    const sprite = this.makeLabel(text, '#' + color.toString(16).padStart(6, '0'), width, 32);
    sprite.position.set(pos.x, pos.y, pos.z); this.root.add(sprite); this.labels.push({ sprite, range }); return sprite;
  }

  private surfaceDetail() {
    // One small generated atlas is shared by all decks and walls, including the original three courts.
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#b7b7ae'; ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = '#717c7b'; ctx.fillRect(x, y, 64, 2); ctx.fillRect(x, y, 2, 64);
      ctx.fillStyle = '#e0d8ba';
      for (const dx of [6, 55]) for (const dy of [6, 55]) ctx.fillRect(x + dx, y + dy, 2, 2);
      ctx.fillStyle = '#999c91'; ctx.fillRect(x + 12, y + 28, 35, 2);
    }
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = i % 3 ? '#a1a398' : '#9a8068';
      ctx.fillRect((i * 83) % 256, (i * 47) % 256, 2 + i % 5, 1);
    }
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter; texture.anisotropy = 4;
    for (const solid of this.solids) {
      const col = this.model.colliders.find(c => c.id === solid.id)!;
      solid.material.map = texture;
      if (col.kind !== 'box') continue;
      const detail = new THREE.Group(); detail.name = `cladding:${col.id}`; solid.mesh.add(detail);
      this.cladding.push({ detail, solid });
      const wall = /wall|roof/i.test(col.mat);
      const route = /maintenance|scaffold|high-retry|return/i.test(col.id);
      const color = /maintenance/i.test(col.id) ? PALETTE.teal : route ? PALETTE.violet : PALETTE.paint;
      const mat = this.paint(color), { x: hx, y: hy, z: hz } = col.h;
      if (!wall) {
        this.box(detail, 0, hy + 0.012, -hz + 0.1, Math.max(0.1, hx * 2 - 0.2), 0.012, 0.06, mat);
        this.box(detail, 0, hy + 0.012, hz - 0.1, Math.max(0.1, hx * 2 - 0.2), 0.012, 0.06, mat);
        this.box(detail, -hx + 0.1, hy + 0.012, 0, 0.06, 0.012, Math.max(0.1, hz * 2 - 0.2), mat);
        this.box(detail, hx - 0.1, hy + 0.012, 0, 0.06, 0.012, Math.max(0.1, hz * 2 - 0.2), mat);
        // Structural ribs sit on the existing solid side faces; their silhouettes add no walkable surfaces.
        if (hy > 0.35) for (let x = -hx + 0.3; x < hx; x += route ? 1.1 : 2.6) {
          this.box(detail, x, 0, hz + 0.008, 0.1, hy * 1.8, 0.012, this.steel);
          this.box(detail, x, 0, -hz - 0.008, 0.1, hy * 1.8, 0.012, this.steel);
        }
      } else {
        const stripeMat = this.paint(PALETTE.amber);
        // Low-roof stripes make the standing collision height legible before entering a throat.
        for (let x = -hx + 0.13; x < hx; x += 0.46) {
          this.box(detail, x, -hy + 0.13, hz + 0.008, Math.min(0.22, hx), 0.16, 0.012, stripeMat);
          this.box(detail, x, -hy + 0.13, -hz - 0.008, Math.min(0.22, hx), 0.16, 0.012, stripeMat);
        }
        if (/maintenance/.test(col.id)) for (let z = -hz + 0.13; z < hz; z += 0.46) {
          this.box(detail, -hx - 0.008, -hy + 0.13, z, 0.012, 0.16, 0.22, stripeMat);
          this.box(detail, hx + 0.008, -hy + 0.13, z, 0.012, 0.16, 0.22, stripeMat);
        }
      }
    }
  }

  private arrowGeometry() {
    return this.geo('chevron', () => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([
        -0.38, 0, -0.25, 0, 0, 0.30, 0, 0, 0.05,
        -0.38, 0, -0.25, 0, 0, 0.05, -0.25, 0, -0.3,
        0.38, 0, -0.25, 0, 0, 0.05, 0, 0, 0.30,
        0.38, 0, -0.25, 0.25, 0, -0.3, 0, 0, 0.05,
      ], 3)); geometry.computeVertexNormals(); return geometry;
    });
  }
  private path(points: V3[], color: number): THREE.InstancedMesh {
    const positions: { x: number; y: number; z: number; yaw: number }[] = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], distance = Math.hypot(b.x - a.x, b.z - a.z);
      const count = Math.max(1, Math.floor(distance / 1.45));
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        const y = surfaceBelow(this.model.colliders, x, a.y + (b.y - a.y) * t + 0.3, z, 1.75);
        if (y === null) continue;
        positions.push({ x, y: y + 0.04, z, yaw: Math.atan2(b.x - a.x, b.z - a.z) });
      }
    }
    const mesh = new THREE.InstancedMesh(this.arrowGeometry(), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), positions.length);
    const dummy = new THREE.Object3D();
    positions.forEach((p, i) => { dummy.position.set(p.x, p.y, p.z); dummy.rotation.y = p.yaw; dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); this.root.add(mesh); return mesh;
  }
  private paintPaths() {
    const direct = this.path([{ x: 4, y: 0.2, z: 8 }, { x: 72, y: 0.2, z: 8 }], PALETTE.paint);
    direct.name = 'direct-route-stencils';
    for (const route of this.model.routes ?? []) {
      const line = this.path(route.points, route.color); line.name = `route-stencils:${route.id}`; this.routePaint.set(route.id, line);
      const entry = route.points[0]; if (!entry) continue;
      const icon = this.routeSymbol(route); icon.name = `route-symbol:${route.id}`;
      icon.position.set(entry.x, (surfaceBelow(this.model.colliders, entry.x, entry.y + 0.5, entry.z) ?? 0) + 0.035, entry.z);
      this.root.add(icon); this.routeSymbols.set(route.id, icon);
      this.addLabel(route.title.toUpperCase(), route.color, { x: entry.x, y: icon.position.y + 2.0, z: entry.z }, 4.5, 16);
    }
    // The bright apron boundary is only in the three courts. Branch pressure machinery is explicitly outside it.
    for (const encounter of this.model.encounters) for (let x = -9.5; x <= 9.5; x += 1.3) {
      const y = surfaceBelow(this.model.colliders, encounter.center.x + x, 0.2, 6.08, 1);
      if (y !== null) this.box(this.root, encounter.center.x + x, y + 0.035, 6.08, 0.8, 0.012, 0.08, this.paint(PALETTE.mint));
    }
  }
  private routeSymbol(route: GauntletRoute) {
    const group = new THREE.Group(), mat = this.paint(route.color);
    this.ring(group, 0.8, mat);
    if (route.id === 'maintenance') {
      this.ring(group, 0.34, mat, 0.006);
      this.box(group, 0, 0.009, -0.47, 0.8, 0.008, 0.07, mat);
      this.box(group, -0.38, 0.009, -0.3, 0.07, 0.008, 0.35, mat);
      this.box(group, 0.38, 0.009, -0.3, 0.07, 0.008, 0.35, mat);
    } else {
      for (let i = 0; i < 3; i++) this.box(group, -0.38 + i * 0.32, 0.009, 0.28 - i * 0.22, 0.25, 0.008, 0.1, mat);
      const arrow = new THREE.Mesh(this.arrowGeometry(), mat); arrow.scale.setScalar(0.65); arrow.position.set(0.28, 0.012, -0.3); arrow.rotation.y = Math.PI; group.add(arrow);
    }
    return group;
  }

  private buildFoundry() {
    // A shared service trunk runs below the fall-recovery plane, tying the decks into one installation.
    const trunk = this.cylinder(this.root, 32, -6.4, 8, 0.5, 88, this.copper); trunk.rotation.z = Math.PI / 2;
    for (let x = -8; x <= 73; x += 8) {
      const collar = this.cylinder(this.root, x, -6.4, 8, 0.61, 0.22, this.steel); collar.rotation.z = Math.PI / 2;
    }
    // The bell assembly is beyond the north edge, not in the court's movement or attack volume.
    const machine = new THREE.Group(); machine.name = 'clapper-machinery'; machine.position.set(0, 0, -14.2); this.root.add(machine);
    for (const side of [-1, 1]) {
      this.box(machine, side * 2.9, 2.6, 0, 0.7, 7.0, 0.8, this.iron);
      this.wire(machine, { x: side * 2.9, y: -0.8, z: 0 }, { x: 0, y: 5.8, z: 0 }, 0.07, this.copper);
    }
    this.box(machine, 0, 5.9, 0, 6.6, 0.6, 1.1, this.steel);
    machine.add(this.bell); this.bell.position.y = 3.8;
    const shell = new THREE.Mesh(this.geo('bell-shell', () => new THREE.CylinderGeometry(0.65, 1.65, 2.3, 12, 1, true)), this.copper);
    this.bell.add(shell);
    const lip = new THREE.Mesh(this.geo('bell-lip', () => new THREE.TorusGeometry(1.65, 0.16, 6, 24)), this.steel);
    lip.rotation.x = Math.PI / 2; lip.position.y = -1.15; this.bell.add(lip);
    this.bell.add(this.clapper);
    this.cylinder(this.clapper, 0, -0.55, 0, 0.12, 1.5, this.iron);
    const end = new THREE.Mesh(this.geo('ico', () => new THREE.IcosahedronGeometry(1, 0)), this.bellLamp);
    end.scale.setScalar(0.35); end.position.y = -1.35; this.clapper.add(end);
    // A resonance rig beyond the last platform makes the paired wave beats visible at their source.
    const resonator = new THREE.Group(); resonator.name = 'double-wave-resonator'; resonator.position.set(64, 3.5, -12.4); this.root.add(resonator);
    for (const side of [-1, 1]) this.box(resonator, side * 2.3, -0.6, 0, 0.6, 6.7, 0.7, this.iron);
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: PALETTE.violet }); this.waveLamps.push(mat);
      const hoop = new THREE.Mesh(this.geo('resonator-ring', () => new THREE.TorusGeometry(1.7, 0.1, 6, 40)), mat);
      hoop.position.z = -i * 0.6; hoop.rotation.y = i * Math.PI / 3; resonator.add(hoop); this.waveRings.push(hoop);
      this.box(resonator, -0.6 + i * 1.2, 2.5, 0, 0.75, 0.35, 0.4, mat);
    }
    this.box(resonator, 0, 2.0, 0, 5.1, 0.4, 0.8, this.steel);
    // Vent pipes stand behind the optional maintenance deck, outside its walkable outline.
    for (let i = 0; i < 3; i++) {
      const x = 11 + i * 5.8, y = 2 + i % 2;
      this.cylinder(this.root, x, y / 2 - 0.8, 22.8, 0.42, y + 1.6, this.copper);
      this.cylinder(this.root, x, y + 0.1, 22.8, 0.66, 0.2, this.steel);
      this.box(this.root, x, y - 0.2, 22.8, 0.9, 0.09, 0.9, this.iron);
    }
  }

  private buildPressureGauges() {
    const specs = [
      { collider: 'throat-0-left', id: 'bar-0', rotated: false },
      { collider: 'throat-1-left', id: 'bar-1', rotated: false },
    ];
    const maintenance = this.model.colliders.find(c => /maintenance/.test(c.id) && /roof/.test(c.id));
    if (maintenance) specs.push({ collider: maintenance.id, id: 'maintenance-pressure', rotated: true });
    for (const spec of specs) {
      const source = this.solids.find(s => s.id === spec.collider); if (!source) continue;
      const collider = this.model.colliders.find(c => c.id === spec.collider)!;
      const panel = new THREE.Group(); panel.name = `pressure-gauge:${spec.id}`;
      if (spec.rotated) { panel.position.set(-collider.h.x - 0.025, 0, 0); panel.rotation.y = -Math.PI / 2; }
      else panel.position.set(collider.h.x - 0.6, 0, collider.h.z + 0.025);
      source.mesh.add(panel); this.cladding.push({ detail: panel, solid: source });
      this.box(panel, 0, 0, 0, 0.5, 2.0, 0.018, this.iron);
      this.box(panel, -0.16, 0, 0.018, 0.035, 1.8, 0.018, this.steel);
      this.box(panel, 0.16, 0, 0.018, 0.035, 1.8, 0.018, this.steel);
      const mat = new THREE.MeshBasicMaterial({ color: PALETTE.teal });
      const shuttle = this.box(panel, 0, -0.65, 0.045, 0.3, 0.24, 0.025, mat);
      const lamp = this.box(panel, 0, 1.2, 0.03, 0.32, 0.24, 0.025, mat);
      this.gauges.push({ id: spec.id, shuttle, lamp, mat, originY: -0.65 });
    }
  }

  private buildScaffoldSilhouette() {
    const masts = [{ x: 44, z: 26 }, { x: 74, z: 26 }, { x: 78, z: -9 }];
    for (const mast of masts) {
      this.box(this.root, mast.x, 3.3, mast.z, 0.55, 17.5, 0.55, this.iron);
      this.box(this.root, mast.x, 11.7, mast.z, 1.6, 0.25, 1.6, this.steel);
      const lamp = new THREE.Mesh(this.geo('ico', () => new THREE.IcosahedronGeometry(1, 0)), this.paint(PALETTE.violet));
      lamp.position.set(mast.x, 12.2, mast.z); lamp.scale.setScalar(0.3); this.root.add(lamp);
    }
    this.wire(this.root, { x: 44, y: 11.5, z: 26 }, { x: 74, y: 11.5, z: 26 }, 0.045, this.steel);
    this.wire(this.root, { x: 74, y: 11.5, z: 26 }, { x: 78, y: 11.5, z: -9 }, 0.045, this.steel);
    const flagGeometry = this.geo('pennant', () => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1.2, -0.35, 0, 0, -0.75, 0], 3));
      geo.computeVertexNormals(); return geo;
    });
    for (let i = 0; i < 6; i++) {
      const flag = new THREE.Mesh(flagGeometry, this.paint(i % 2 ? PALETTE.violet : PALETTE.amber));
      flag.position.set(46 + i * 4.6, 11.3, 26); this.root.add(flag); this.pennants.push(flag);
    }
  }

  private makeRetryPad(group: THREE.Group, material: THREE.MeshBasicMaterial) {
    this.ring(group, 1.18, material); this.ring(group, 0.85, material, 0.006);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const tick = this.box(group, Math.cos(a) * 1.3, 0.012, Math.sin(a) * 1.3, 0.32, 0.012, 0.08, material); tick.rotation.y = -a;
    }
    // Floating light is an interaction glyph, with no solid pedestal in the route.
    const diamond = new THREE.Mesh(this.geo('ico', () => new THREE.IcosahedronGeometry(1, 0)), material);
    diamond.scale.setScalar(0.18); diamond.position.y = 1.35; group.add(diamond); return diamond;
  }

  private buildTells() {
    for (const tell of this.model.tells ?? []) {
      if (tell.kind !== 'warning') continue;
      const y = surfaceBelow(this.model.colliders, tell.pos.x, tell.pos.y + 0.8, tell.pos.z, 2);
      if (y === null) continue;
      const group = new THREE.Group(); group.name = `environmental-tell:${tell.id}`;
      group.position.set(tell.pos.x, y + 0.03, tell.pos.z); this.root.add(group);
      const mat = this.paint(tell.color);
      this.ring(group, 0.45, mat);
      this.box(group, 0, 0.01, -0.08, 0.09, 0.01, 0.33, mat);
      this.box(group, 0, 0.01, 0.22, 0.09, 0.01, 0.09, mat);
    }
  }

  private makeSteam(hazard: Hazard): Steam {
    const root = new THREE.Group(); root.name = `pressure-steam:${hazard.id}`;
    const mat = new THREE.MeshBasicMaterial({ color: PALETTE.amber, transparent: true, opacity: 0.12, depthWrite: false });
    const particles: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) { const particle = new THREE.Mesh(this.geo('ico', () => new THREE.IcosahedronGeometry(1, 0)), mat); root.add(particle); particles.push(particle); }
    this.root.add(root); return { root, particles, mat };
  }

  update(time: number) {
    for (const { detail, solid } of this.cladding) detail.visible = solid.mesh.visible && solid.material.opacity > 0.5;
    for (const { sprite, range } of this.labels) sprite.visible = sprite.position.distanceTo(new THREE.Vector3(this.model.player.pos.x, this.model.player.pos.y, this.model.player.pos.z)) < range;
    for (const route of this.model.routes ?? []) {
      const mesh = this.routePaint.get(route.id); if (mesh) (mesh.material as THREE.MeshBasicMaterial).color.setHex(route.complete ? PALETTE.mint : route.color);
    }
    const retry = this.model.retryPoint;
    if (retry) {
      const ground = surfaceBelow(this.model.colliders, retry.pos.x, retry.pos.y + 0.1, retry.pos.z, 2);
      this.activeRetry.position.set(retry.pos.x, (ground ?? retry.pos.y - 0.55) + 0.055, retry.pos.z);
      const active = retry.id === 'service' && retry.activated;
      const nearby = Math.hypot(this.model.player.pos.x - this.retryPad.position.x, this.model.player.pos.z - this.retryPad.position.z) < 17;
      this.retryGlow.color.setHex(active ? PALETTE.mint : PALETTE.amber);
      this.retryWaiting.visible = nearby && !active; this.retrySaved.visible = nearby && active;
      this.retryDiamond.rotation.y = time * 0.8; this.retryDiamond.position.y = 1.35 + Math.sin(time * 2.5) * 0.08;
    }
    const highReady = this.model.routes?.find(route => route.id === 'scaffold')?.complete ?? false;
    this.highGlow.color.setHex(highReady ? PALETTE.mint : PALETTE.violet); this.highGlow.opacity = highReady ? 1 : 0.4;
    const highState = !highReady ? 0 : retry?.id === 'high-perch' ? 2 : 1;
    const nearHigh = Math.hypot(this.model.player.pos.x - this.highPad.position.x, this.model.player.pos.z - this.highPad.position.z) < 17;
    this.highLabels.forEach((sprite, i) => { sprite.visible = nearHigh && i === highState; });
    const clapperState = this.model.states[0], clapperActive = this.model.active === 0 && !clapperState.complete && this.model.player.pos.z < 6;
    const clapperProgress = Math.min(1, clapperState.phaseTime / clapperState.duration);
    this.bell.rotation.z = clapperActive && clapperState.phase === 'warning' ? Math.sin(clapperProgress * Math.PI * 3) * 0.16 * clapperProgress : 0;
    this.clapper.rotation.z = clapperActive && clapperState.phase === 'slam' ? Math.sin(clapperProgress * Math.PI) * 0.9 : this.bell.rotation.z * -1.4;
    this.bellLamp.color.setHex(clapperState.complete || clapperState.phase === 'recovery' ? PALETTE.mint : clapperState.phase === 'slam' ? PALETTE.red : PALETTE.amber);
    const wave = this.model.states[2], waveActive = this.model.active === 2 && !wave.complete && this.model.player.pos.z < 6;
    for (let i = 0; i < this.waveRings.length; i++) {
      const warn = waveActive && wave.phase === 'warning', beat = warn && Math.floor(wave.phaseTime / (wave.duration / 4)) % 2 === i;
      this.waveLamps[i].color.setHex(wave.complete || wave.phase === 'recovery' ? PALETTE.mint : waveActive && wave.phase === 'waves' ? PALETTE.red : beat ? PALETTE.amber : 0x665481);
      this.waveRings[i].rotation.y = i * Math.PI / 3 + (warn ? Math.sin(wave.phaseTime * 5) * 0.13 : Math.sin(time * 0.2) * 0.05);
    }
    for (const gauge of this.gauges) {
      const h = this.model.hazards.find(h => h.id === gauge.id);
      const press = h ? h.state === 'active' ? 1 : h.progress : 0;
      gauge.shuttle.position.y = gauge.originY + Math.min(1, press) * 1.3;
      gauge.mat.color.setHex(h ? h.state === 'active' ? PALETTE.red : PALETTE.amber : PALETTE.mint);
    }
    for (let i = 0; i < this.pennants.length; i++) {
      this.pennants[i].rotation.y = 0.25 + Math.sin(time * 1.4 + i * 0.7) * 0.16;
      this.pennants[i].rotation.z = Math.sin(time * 1.1 + i) * 0.06;
    }
    for (const steam of this.steam.values()) steam.root.visible = false;
    for (const h of this.model.hazards) {
      if (h.kind !== 'box' || !/bar|pressure/.test(h.id)) continue;
      let steam = this.steam.get(h.id); if (!steam) { steam = this.makeSteam(h); this.steam.set(h.id, steam); }
      steam.root.visible = true; steam.root.position.set(h.pos.x, h.pos.y, h.pos.z);
      const active = h.state === 'active'; steam.mat.color.setHex(active ? PALETTE.red : PALETTE.amber); steam.mat.opacity = active ? 0.17 : 0.045;
      steam.particles.forEach((particle, i) => {
        const t = (time * 0.6 + i / steam.particles.length) % 1;
        const size = Math.min(0.18, h.halfX * 0.25, h.halfZ * 0.25);
        particle.scale.set(size * 1.4, size, size * 1.4);
        particle.position.set(Math.sin(i * 2.4) * Math.max(0, h.halfX - size * 1.4),
          size + t * Math.max(0, h.height - size * 2), Math.cos(i * 2.4) * Math.max(0, h.halfZ - size * 1.4));
      });
    }
  }
}
