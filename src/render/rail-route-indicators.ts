import * as THREE from 'three/webgpu';
import { surfaceBelow } from '../sim/colliders';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { v3 } from '../sim/math';
import { railPos, STATIONS, TERRACE_SPUR, TERRACE_STATION, type RailGraph } from '../sim/rail';

interface Approach {
  segment: string;
  direction: 1 | -1;
  node: string;
  heading: string;
  left: string;
  right: string;
  normal: string;
  lead: number;
  side: 1 | -1;
}

// Directions are those of the approaching cart. Each pair is ordered as in Game.forkFor.
const APPROACHES: readonly Approach[] = [
  {
    segment: 'seg_a', direction: 1, node: 'junction', heading: 'TO BELFRY WORKS',
    left: 'seg_direct', right: 'seg_scenic', normal: 'seg_direct', lead: 10, side: 1,
  },
  {
    segment: 'seg_b', direction: -1, node: 'merge', heading: 'TO DEAD END',
    left: 'seg_scenic', right: 'seg_direct', normal: 'seg_direct', lead: 3.2, side: -1,
  },
  {
    segment: 'seg_post', direction: 1, node: 'postPoints', heading: 'POSTAL POINTS',
    left: 'seg_post_central', right: TERRACE_SPUR, normal: 'seg_post_central', lead: 9.5, side: 1,
  },
  {
    segment: 'si_approach', direction: 1, node: 'si_fork', heading: 'FRIGHT RIDE',
    left: 'si_drop', right: 'si_fright', normal: 'si_fright', lead: 10.5, side: 1,
  },
  {
    segment: 'si_unload_spur', direction: -1, node: 'si_merge', heading: 'TO FRIGHT BOARDING',
    left: 'si_fright', right: 'si_drop', normal: 'si_fright', lead: 7, side: 1,
  },
];

interface StandPlacement {
  x: number;
  z: number;
  railY: number;
  ground: number;
  yaw: number;
}

// Horizontal allowance covers a pitched/yawed cart body, axle overhang and the rail throat.
// Measure against the complete sample spans, including neighboring routes.
const CART_SWEEP = 2.05;
function clearance(rail: RailGraph, x: number, z: number): number {
  let closest = Infinity;
  for (const seg of Object.values(rail.segs)) {
    for (let i = 1; i < seg.samples.length; i++) {
      const a = seg.samples[i - 1], b = seg.samples[i];
      const dx = b.x - a.x, dz = b.z - a.z;
      const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      closest = Math.min(closest, Math.hypot(x - a.x - u * dx, z - a.z - u * dz));
    }
  }
  return closest;
}

function place(
  level: Level, id: string, direction: number, lead: number, side: number, radius: number, before: boolean,
): StandPlacement | undefined {
  const seg = level.rail.segs[id];
  if (!seg) return;
  const p = v3(), t = v3();
  let pier: StandPlacement | undefined;
  for (const shift of [0, 0.8, -0.8, 1.6, -1.6]) {
    const distance = Math.max(1, Math.min(seg.length - 1, lead + shift));
    const fromStart = before ? direction < 0 : direction > 0;
    railPos(seg, fromStart ? distance : seg.length - distance, p, t);
    const flat = Math.hypot(t.x, t.z) || 1;
    const hx = direction * t.x / flat, hz = direction * t.z / flat;
    for (const offset of [radius + 2.5, radius + 3.1, -radius - 2.5, -radius - 3.1, radius + 4, -radius - 4]) {
      const x = p.x - hz * side * offset, z = p.z + hx * side * offset;
      if (clearance(level.rail, x, z) < CART_SWEEP + radius) continue;
      const ground = surfaceBelow(level.colliders, x, p.y + 1.1, z, 32);
      // Face the line a few metres upstream, where the chase camera can see both route blades.
      const yaw = Math.atan2(p.x - 8 * hx - x, p.z - 8 * hz - z);
      const placement = { x, z, railY: p.y, ground: ground ?? p.y - 14, yaw };
      if (ground !== null && ground > p.y - 3.5) return placement;
      pier ??= placement;
    }
  }
  return pier;
}

function plate(text: string, w: number, h: number, fill: string, ink: string, face = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, 246, 54);

  if (face) {
    const tip = face === 'left' ? 17 : 239;
    const stem = face === 'left' ? 36 : 220;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(tip, 32);
    ctx.lineTo(stem, 20);
    ctx.lineTo(stem, 44);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = ink;
  ctx.font = 'bold 29px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const inset = face === 'left' ? 9 : face === 'right' ? -9 : 0;
  ctx.fillText(text, 128 + inset, 33, face ? 196 : 230);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map }),
  );
}

const iron = new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.95 });
const enamel = new THREE.MeshStandardMaterial({ color: 0x68605a, roughness: 0.8 });
const ivory = new THREE.MeshBasicMaterial({ color: 0xffe8a6 });
const dark = '#272623', cream = '#fff1ca';

function block(w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function pedestal(group: THREE.Group, at: StandPlacement, top: number) {
  group.position.set(at.x, at.railY, at.z);
  group.rotation.y = at.yaw;
  const base = at.ground - at.railY;
  group.add(
    block(0.55, 0.18, 0.54, 0, base + 0.08, 0, enamel),
    block(0.23, top - base, 0.26, 0, (top + base) / 2, 0, iron),
    block(0.37, 0.2, 0.42, 0, top - 0.14, 0, enamel),
  );
}

interface RouteBlades {
  booked: THREE.Object3D;
  confirmed: THREE.Object3D;
}

function exitBlade(level: Level, a: Approach, id: string) {
  const seg = level.rail.segs[id];
  const direction = seg.from === a.node ? 1 : -1;
  const placement = place(level, id, direction, 10, 1, 0.75, false);
  if (!placement) return;
  const holder = new THREE.Group();
  pedestal(holder, placement, 2.1);
  holder.add(block(1.39, 0.43, 0.24, 0, 1.91, 0, iron));
  const proof = plate('ROUTE SET', 1.31, 0.36, cream, dark);
  proof.position.set(0, 1.91, 0.126);
  proof.visible = false;
  holder.add(proof);
  return { holder, proof };
}

function destination(rail: RailGraph, id: string): string {
  if (id === 'seg_post_central') return STATIONS.central.name.toUpperCase();
  if (id === TERRACE_SPUR) return STATIONS[TERRACE_STATION].name.toUpperCase();
  return rail.segs[id].label.toUpperCase();
}

class SwitchStand {
  readonly group = new THREE.Group();
  private readonly rows = new Map<string, RouteBlades>();
  private readonly exitProofs = new Map<string, THREE.Object3D>();
  private readonly pointer = new THREE.Group();
  private traversing = false;
  private dispatched: string | undefined;

  constructor(level: Level, readonly approach: Approach, at: StandPlacement) {
    const body = new THREE.Group();
    this.group.name = 'Route stand at ' + approach.node;
    this.group.add(body);
    pedestal(body, at, 3.42);

    const title = plate(approach.heading, 2.64, 0.48, cream, dark);
    title.position.set(0, 3.39, 0.105);
    body.add(title, block(2.76, 0.55, 0.2, 0, 3.39, 0, iron));
    for (const [side, id] of [['left', approach.left], ['right', approach.right]] as const) {
      const y = side === 'left' ? 2.76 : 1.99;
      const name = plate(destination(level.rail, id), 2.55, 0.47, dark, cream, side);
      name.position.set(0.13, y, 0.105);
      body.add(name, block(2.65, 0.52, 0.2, 0.13, y, 0, enamel));

      const initial = plate('DEFAULT', 0.95, 0.29, dark, cream);
      initial.position.set(-0.68, y - 0.355, 0.12);
      initial.visible = id === approach.normal;
      const booked = plate('BOOKED', 0.95, 0.29, cream, dark);
      booked.position.set(0.31, y - 0.355, 0.12);
      booked.visible = false;
      const confirmed = plate('SET', 0.74, 0.29, cream, dark);
      confirmed.position.set(1.17, y - 0.355, 0.12);
      confirmed.visible = false;
      this.rows.set(id, { booked, confirmed });
      body.add(initial, booked, confirmed);

      const exit = exitBlade(level, approach, id);
      if (exit) {
        this.group.add(exit.holder);
        this.exitProofs.set(id, exit.proof);
      }
    }
    // Throwing arm and pale arrowhead on one pivot. Its endpoint meets the selected row.
    const arm = block(0.63, 0.08, 0.11, 0.28, 0, 0, ivory);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.108, 0.28, 3), ivory);
    head.position.x = 0.62;
    head.rotation.z = -Math.PI / 2;
    this.pointer.add(arm, head);
    this.pointer.position.set(-1.65, 2.375, 0.19);
    this.pointer.rotation.z = approach.normal === approach.left ? 0.62 : -0.62;
    body.add(this.pointer, block(0.23, 0.85, 0.22, -1.55, 2.375, 0.05, iron));
    body.add(block(0.13, 0.13, 0.1, -1.65, 2.375, 0.24, enamel));
  }

  update(game: Game, bookedBranch: string | undefined, dt: number, title: boolean, reducedMotion: boolean) {
    const c = game.cart, a = this.approach, fork = c.fork;
    const book = bookedBranch && this.rows.has(bookedBranch) ? bookedBranch : undefined;
    const riding = !title && c.riding;
    const approaching = riding && c.seg === a.segment && c.dir === a.direction;
    if (approaching) {
      this.traversing = true;
      this.dispatched = undefined;
    } else if (this.traversing) {
      // Only the actual transition establishes a committed route, including a last-step input.
      this.dispatched = riding && this.rows.has(c.seg) ? c.seg : undefined;
      this.traversing = false;
    } else if (!riding || c.seg !== this.dispatched) {
      this.dispatched = undefined;
    }
    const choice = approaching && fork?.choice ? fork[fork.choice] : undefined;
    const booked = approaching || this.dispatched ? book : undefined;
    const selected = this.dispatched ?? choice ?? booked ?? a.normal;
    const angle = selected === a.left ? 0.62 : -0.62;
    if (reducedMotion || (!approaching && !this.dispatched)) this.pointer.rotation.z = angle;
    else this.pointer.rotation.z += (angle - this.pointer.rotation.z) * Math.min(1, dt * 20);
    for (const [id, row] of this.rows) {
      row.booked.visible = id === booked;
      row.confirmed.visible = id === this.dispatched;
    }
    for (const [id, proof] of this.exitProofs) proof.visible = id === this.dispatched;
  }
}

export class RailRouteIndicatorsView {
  readonly group = new THREE.Group();
  private readonly stands: SwitchStand[] = [];
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(level: Level) {
    this.group.name = 'Franken Line route indicators';
    for (const a of APPROACHES) {
      if (!level.rail.segs[a.left] || !level.rail.segs[a.right]) continue;
      const at = place(level, a.segment, a.direction, a.lead, a.side, 1.8, true);
      if (!at) continue;
      const stand = new SwitchStand(level, a, at);
      this.stands.push(stand);
      this.group.add(stand.group);
    }
  }

  update(game: Game, dt: number, title: boolean, bookedBranch: string | undefined) {
    this.group.visible = !title;
    const reducedMotion = this.reducedMotion?.matches ?? false;
    for (const stand of this.stands) stand.update(game, bookedBranch, dt, title, reducedMotion);
  }
}
