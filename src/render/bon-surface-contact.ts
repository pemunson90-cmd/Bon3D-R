import * as THREE from 'three';
import { surfaceBelow, type Collider } from '../sim/colliders';
import type { Game } from '../sim/game';
import type { Terrain } from '../sim/terrain';

type Surface = 'snow' | 'plank' | 'shop';
type Mark = 'skid' | 'brace';
type Ribbon = readonly [x: number, start: number, end: number, width: number];

const STYLE: Record<Surface, { color: number; opacity: number; life: number; ribs: readonly Ribbon[] }> = {
  snow: { color: 0xa8d5e4, opacity: .64, life: .48, ribs: [[-.09, -.48, .14, .12], [.085, -.3, .17, .1], [.21, -.31, -.07, .038]] },
  plank: { color: 0xe1ba85, opacity: .68, life: .36, ribs: [[-.063, -.43, .13, .045], [.047, -.28, .19, .028], [.118, -.22, .08, .028]] },
  shop: { color: 0x37333c, opacity: .72, life: .43, ribs: [[-.062, -.42, .16, .072], [.06, -.38, .12, .055]] },
};
const SURFACES: Surface[] = ['snow', 'plank', 'shop'];
const SLOT_COUNT = 12;

function makeMark(surface: Surface, mark: Mark) {
  const positions: number[] = [];
  const ribbons = STYLE[surface].ribs;
  for (const foot of mark === 'brace' ? [-.16, .16] : [0]) {
    for (const [side, start, end, width] of ribbons) {
      // Local +Z follows travel. The mark tapers away from the contact.
      const x = foot + (mark === 'brace' ? side * .45 : side);
      const z = mark === 'brace' ? (foot < 0 ? .095 : -.055) : 0;
      const length = mark === 'brace' ? .44 : 1;
      const tail = z + start * length;
      const nose = z + end * length;
      const waist = nose - (nose - tail) * .26;
      const w = width * (mark === 'brace' ? .65 : 1);
      positions.push(x, 0, tail, x - w, 0, waist, x + w, 0, waist,
        x - w, 0, waist, x, 0, nose, x + w, 0, waist);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

// The collider probe has already selected the top intersection. Read the authored
// material of that same face from the terrain's 4-unit collision cells.
function terrainMaterial(t: Terrain, x: number, y: number, z: number) {
  const faces = t.cells.get(`${Math.floor(x / 4)},${Math.floor(z / 4)}`);
  if (!faces) return undefined;
  let best = -Infinity;
  let material: string | undefined;
  for (const f of faces) {
    if (f.n.y <= .2) continue;
    const dx = x - f.a.x, dz = z - f.a.z;
    const det = f.ab.x * f.ac.z - f.ab.z * f.ac.x;
    const u = (dx * f.ac.z - dz * f.ac.x) / det;
    const v = (f.ab.x * dz - f.ab.z * dx) / det;
    if (u < -1e-7 || v < -1e-7 || u + v > 1 + 1e-7) continue;
    const height = f.a.y + u * f.ab.y + v * f.ac.y;
    if (height > best) { best = height; material = f.mat; }
  }
  return Math.abs(best - y) <= .001 ? material : undefined;
}

function surfaceStyle(zone: string, floor: Collider, x: number, y: number, z: number): Surface | undefined {
  if (zone === 'hn_heights') {
    const mat = floor.id === 'hn_mountain' && floor.terrain ? terrainMaterial(floor.terrain, x, y, z) : floor.mat;
    if ((mat === 'hn_snow' || mat === 'hn_packed' || mat === 'hn_worked') && (floor.kind !== 'terrain' || floor.id === 'hn_mountain')) return 'snow';
  }
  if (zone === 'ck_pair' && floor.mat === 'plank') return 'plank';
  // The dry casting floors are yard slabs. Iron belts and catch machinery already have motion cues.
  if ((zone === 'industrial' || zone === 'si_factory') && floor.mat === 'yard') return 'shop';
  return undefined;
}

export class BonSurfaceContactView {
  readonly group = new THREE.Group();
  private readonly marks = {
    snow: { skid: makeMark('snow', 'skid'), brace: makeMark('snow', 'brace') },
    plank: { skid: makeMark('plank', 'skid'), brace: makeMark('plank', 'brace') },
    shop: { skid: makeMark('shop', 'skid'), brace: makeMark('shop', 'brace') },
  };
  private readonly slots;
  private readonly support = { collider: null as Collider | null };
  private readonly normal = new THREE.Vector3();
  private readonly forward = new THREE.Vector3();
  private readonly across = new THREE.Vector3();
  private readonly orientation = new THREE.Matrix4();
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private clock: number | undefined;
  private x = 0;
  private y = 0;
  private z = 0;
  private vx = 0;
  private vz = 0;
  private eligible = false;
  private zone = '';
  private form = '';
  private cursor = 0;
  private nextMark = 0;

  constructor() {
    this.group.name = 'Bon ground contact marks';
    this.slots = Array.from({ length: SLOT_COUNT }, () => {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(this.marks.snow.skid, mat);
      mesh.visible = false;
      this.group.add(mesh);
      return { mesh, mat, start: 0, life: 0, opacity: 0 };
    });
  }

  reset() {
    for (const slot of this.slots) slot.mesh.visible = false;
    this.clock = undefined;
    this.eligible = false;
    this.nextMark = 0;
  }

  update(game: Game, title: boolean) {
    const p = game.player;
    const zone = game.zone;
    if (title || game.mode !== 'play' || game.deadT > 0 || game.cart.riding || p.frozen || p.diveState
      || (zone !== 'hn_heights' && zone !== 'ck_pair' && zone !== 'industrial' && zone !== 'si_factory')) {
      if (this.clock !== undefined) this.reset();
      return;
    }

    const now = game.time;
    const dt = this.clock === undefined ? 0 : now - this.clock;
    const dx = p.pos.x - this.x, dy = p.pos.y - this.y, dz = p.pos.z - this.z;
    const brokeContinuity = this.clock === undefined || zone !== this.zone || dt < 0 || dt > .12
      || Math.hypot(dx, dy, dz) > Math.max(.5, dt * 18);
    if (brokeContinuity) this.reset();
    else if (dt === 0) return;

    for (const slot of this.slots) {
      if (!slot.mesh.visible) continue;
      const remaining = 1 - (now - slot.start) / slot.life;
      if (remaining <= 0) slot.mesh.visible = false;
      else slot.mat.opacity = slot.opacity * Math.min(1, remaining * 1.7);
    }

    const vx = p.vel.x, vz = p.vel.z;
    const speed = Math.hypot(vx, vz), previousSpeed = Math.hypot(this.vx, this.vz);
    const eligible = p.grounded && !p.charging && !p.isRamming() && !p.gliding && !p.landedGliding
      && !game.grips.hold && p.knockT <= 0 && p.thrustT <= 0 && p.heelImpactT <= 0 && p.landSquash <= 0;
    const continuousContact = this.eligible && eligible && p.form === this.form && !brokeContinuity;
    const speedLoss = dt > 0 ? (previousSpeed - speed) / dt : 0;
    const straight = this.vx * vx + this.vz * vz > previousSpeed * speed * .92;

    this.clock = now;
    this.zone = zone;
    this.form = p.form;
    this.x = p.pos.x;
    this.y = p.pos.y;
    this.z = p.pos.z;
    this.vx = vx;
    this.vz = vz;
    this.eligible = eligible;
    if (!continuousContact || now < this.nextMark || speed < .9 || dx * vx + dz * vz < speed * speed * dt * .55) return;

    // A brake is visible only while Bon really slows and still travels. A lateral
    // skid requires either sideways carry relative to the body or downhill motion.
    const upright = p.form === 'upright';
    const braking = straight && previousSpeed > 2.6
      && speedLoss > (upright ? 43 : 22.5) && speedLoss < (upright ? 58 : 34);
    const lateral = vx * Math.cos(p.yaw) - vz * Math.sin(p.yaw);
    const downhill = p.gny < .985 && (vx * p.gnx + vz * p.gnz) > speed * .13;
    const skid = p.form === 'torso' && speed > 2.5 && (Math.abs(lateral) > speed * .32 || downhill);
    if (!braking && !skid) return;
    // Probe at most once per mark interval even on paving this pass does not mark.
    this.nextMark = now + .1;

    // The lower sphere's tangent point stays close to the real slope contact.
    // Include competing floors in the probe so a plank or snow mark cannot print through another deck.
    const x = p.pos.x - p.r * p.gnx, z = p.pos.z - p.r * p.gnz;
    const y = p.pos.y - p.r * p.gny;
    const floorY = surfaceBelow(game.level.colliders, x, y, z, .12, this.normal, this.support);
    const floor = this.support.collider;
    if (!floor || floorY === null || Math.abs(floorY - y) > .12 || this.normal.y < .67
      || this.normal.x * p.gnx + this.normal.y * p.gny + this.normal.z * p.gnz < .95) return;
    const water = p.diveAdapter?.volumeAt(x, z);
    if (water && floorY < water.surfaceY && floorY >= water.bottomY - .12) return;
    const surface = surfaceStyle(zone, floor, x, floorY, z);
    if (!surface) return;

    const reduced = this.reducedMotion?.matches ?? false;
    const mark = upright ? 'brace' : 'skid';
    this.forward.set(dx, 0, dz).addScaledVector(this.normal, -(dx * this.normal.x + dz * this.normal.z)).normalize();
    this.across.crossVectors(this.normal, this.forward).normalize();
    this.orientation.makeBasis(this.across, this.normal, this.forward);
    // Set a single grounded scuff in reduced motion with the same geometry and no moving dust.
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % SLOT_COUNT;
    slot.mesh.geometry = this.marks[surface][mark];
    slot.mesh.position.set(x, floorY, z).addScaledVector(this.normal, .023);
    slot.mesh.quaternion.setFromRotationMatrix(this.orientation);
    slot.mesh.scale.set(1, 1, mark === 'skid' && braking && !reduced ? 1.22 : 1);
    const style = STYLE[surface];
    slot.mat.color.setHex(style.color);
    slot.opacity = style.opacity * (reduced ? .72 : 1);
    slot.mat.opacity = slot.opacity;
    slot.start = now;
    slot.life = reduced ? .25 : style.life;
    slot.mesh.visible = true;
    this.nextMark = now + (reduced ? .42 : braking ? .23 : .12);
  }
}
