import * as THREE from 'three/webgpu';
import { TributaryView } from './tributary';
import { PARCEL_DISPATCH_ACTIVITY_ID } from '../sim/necropolis-parcel-depot';
import { POSTAL_ORDERS } from '../sim/civic';
import type { Game } from '../sim/game';
import type { ActivityDef, DoorDef } from '../sim/expansion-types';
import { surfaceBelow } from '../sim/colliders';
import { at, box, merge } from './geo';
import { guestLaunchDeck } from '../sim/coast-guest-launch';
import { isResortGuestLift } from './coast-lift-landings';
import { hasInspectionPortal } from './scareground-industrial';

interface DoorView { def: DoorDef; frame: THREE.Mesh; lock: THREE.Mesh }
interface StageView { group: THREE.Group; ring: THREE.Mesh; signal: THREE.Mesh }
interface RouteView { def: ActivityDef; stages: StageView[]; check: THREE.Mesh; lock: THREE.Mesh }

// MeshBasicMaterial keeps the landmarks readable under the town and interior lighting.
const material = (color: number) => new THREE.MeshBasicMaterial({ color });

export class ActivityView {
  readonly group = new THREE.Group();
  private readonly tributary: TributaryView;
  private readonly envelopes: { flag: string; mesh: THREE.Mesh }[] = [];
  private readonly doors: DoorView[] = [];
  private readonly routes: RouteView[] = [];
  private readonly colors = {
    entrance: material(0xffb867), lockedDoor: material(0xb57560), lock: material(0xf9b574),
    lift: material(0xf0bf6b), draft: material(0x97deeb),
    start: material(0x80dedb), active: material(0xffda81), next: material(0x818bd4),
    missing: material(0xdc9ab6), done: material(0x81e1a5),
  };

  constructor(game: Game) {
    this.tributary = new TributaryView(game);
    this.group.add(this.tributary.group);
    const paper = material(0xffe7b6), ink = material(0x805157);
    const envelope = box(0.94, 0.60, 0.11, 0xffffff);
    const flap = merge([
      at(box(0.57, 0.055, 0.035, 0xffffff), -0.23, 0.07, 0.065, 0, 0, -0.5),
      at(box(0.57, 0.055, 0.035, 0xffffff), 0.23, 0.07, 0.065, 0, 0, 0.5),
    ]);
    for (const order of POSTAL_ORDERS) {
      const mesh = new THREE.Mesh(envelope, paper);
      mesh.add(new THREE.Mesh(flap, ink));
      const back = new THREE.Mesh(flap, ink); back.rotation.y = Math.PI; mesh.add(back);
      mesh.position.set(order.pos.x, order.pos.y + 0.60, order.pos.z);
      this.group.add(mesh); this.envelopes.push({ flag: order.flag, mesh });
    }
    const lockGeometry = merge([
      at(new THREE.TorusGeometry(0.15, 0.035, 4, 10), 0, 0.09, 0),
      box(0.40, 0.26, 0.13, 0xffffff),
    ]);
    const entranceGeometry = merge([
      at(box(0.065, 1.96, 0.11, 0xffffff), -0.74, 1.02, 0),
      at(box(0.065, 1.96, 0.11, 0xffffff), 0.74, 1.02, 0),
      at(box(1.55, 0.08, 0.11, 0xffffff), 0, 2.02, 0),
      at(box(1.55, 0.04, 0.32, 0xffffff), 0, 0.035, 0),
    ]);
    const upArrow = (y: number, s: number) => [
      at(box(0.33 * s, 0.07 * s, 0.10 * s, 0xffffff), -0.12 * s, y, 0, 0, 0, Math.PI / 4),
      at(box(0.33 * s, 0.07 * s, 0.10 * s, 0xffffff), 0.12 * s, y, 0, 0, 0, -Math.PI / 4),
    ];
    const liftGeometry = merge([
      at(new THREE.TorusGeometry(0.66, 0.055, 4, 12), 0, 0.07, 0, -Math.PI / 2),
      ...upArrow(0.64, 1), ...upArrow(0.94, 1),
    ]);
    const draftGeometry = merge([
      at(new THREE.TorusGeometry(0.53, 0.045, 4, 12), 0, 0.40, 0, -Math.PI / 2),
      at(new THREE.TorusGeometry(0.42, 0.035, 4, 12), 0, 0.83, 0, -Math.PI / 2),
      ...upArrow(1.28, 0.85),
    ]);
    for (const def of game.level.doors) {
      if (hasInspectionPortal(def.id) || isResortGuestLift(def.id) || guestLaunchDeck(game.level, def.id)) continue;
      const doorway = new THREE.Group();
      doorway.position.set(def.at.x, def.at.y, def.at.z);
      const frame = new THREE.Mesh(def.marker === 'lift' ? liftGeometry : def.marker === 'draft' ? draftGeometry : entranceGeometry, this.colors.entrance);
      const lock = new THREE.Mesh(lockGeometry, this.colors.lock);
      lock.position.set(0, def.marker ? 1.72 : 2.30, 0);
      doorway.add(frame, lock);
      this.group.add(doorway);
      this.doors.push({ def, frame, lock });
    }

    const flatRing = new THREE.TorusGeometry(1, 0.041, 4, 24);
    const signalGeometry = new THREE.OctahedronGeometry(0.25);
    const checkGeometry = merge([
      at(new THREE.TorusGeometry(0.29, 0.04, 4, 12), 0, 0, 0),
      at(box(0.18, 0.065, 0.07, 0xffffff), -0.067, -0.039, 0, 0, 0, -0.9),
      at(box(0.28, 0.065, 0.07, 0xffffff), 0.062, 0.017, 0, 0, 0, 0.8),
    ]);
    for (const def of game.level.activities) {
      if (def.id === PARCEL_DISPATCH_ACTIVITY_ID) continue;
      const stages: StageView[] = [];
      for (const [i, stage] of def.stages.entries()) {
        const group = new THREE.Group();
        group.position.set(stage.pos.x, stage.pos.y, stage.pos.z);
        const ring = new THREE.Mesh(flatRing, this.colors.start);
        const floor = surfaceBelow(game.level.colliders, stage.pos.x, stage.pos.y, stage.pos.z, 0.72);
        if (floor !== null) {
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = floor - stage.pos.y + 0.075;
        } else {
          const prev = def.stages[Math.max(0, i - 1)].pos;
          ring.rotation.y = Math.atan2(stage.pos.x - prev.x, stage.pos.z - prev.z);
        }
        ring.scale.setScalar(Math.max(0.65, Math.min(1.75, stage.radius * 0.83)));
        const signal = new THREE.Mesh(signalGeometry, this.colors.start);
        group.add(ring, signal);
        this.group.add(group);
        stages.push({ group, ring, signal });
      }
      if (!stages.length) continue;
      const check = new THREE.Mesh(checkGeometry, this.colors.done);
      const lock = new THREE.Mesh(lockGeometry, this.colors.lock);
      stages[0].group.add(check, lock);
      this.routes.push({ def, stages, check, lock });
    }
  }

  update(game: Game, time: number) {
    this.tributary.update(game.flags);
    for (const order of this.envelopes) {
      order.mesh.visible = !game.flags.has(order.flag);
      order.mesh.rotation.y = time * 0.7;
    }
    const p = game.player;
    for (const door of this.doors) {
      const locked = (!!door.def.needFlag && !game.flags.has(door.def.needFlag))
        || (!!door.def.needCapability && !p.caps.has(door.def.needCapability));
      door.frame.material = locked ? this.colors.lockedDoor : this.colors[door.def.marker ?? 'entrance'];
      door.lock.visible = locked;
    }
    for (const { def, stages, check, lock } of this.routes) {
      const current = game.activity?.id === def.id ? game.activity.stage : -1;
      const done = current < 0 && game.flags.has(def.flag);
      const available = !def.needCapability || p.caps.has(def.needCapability);
      check.visible = done;
      lock.visible = !done && !available;
      check.position.y = 0.72 + Math.sin(time * 2.1) * 0.09;
      check.rotation.y = time * 0.95;
      lock.position.y = 0.72;
      for (let i = 0; i < stages.length; i++) {
        const { group, ring, signal } = stages[i];
        group.visible = done || current < 0 ? i === 0 : i === current || i === current + 1;
        if (!group.visible) continue;
        const stage = def.stages[i];
        const match = (!stage.form || stage.form === p.form) && (!stage.capability || p.caps.has(stage.capability)) && (!stage.gliding || p.gliding) && (!stage.grounded || p.grounded);
        const color = done ? this.colors.done
          : !available || (i === current && !match) ? this.colors.missing
          : current < 0 ? this.colors.start : i === current ? this.colors.active : this.colors.next;
        ring.material = signal.material = color;
        signal.visible = !done && available;
        signal.rotation.y = time * 1.75;
        signal.position.y = 0.64 + Math.sin(time * 3.2) * 0.10;
        signal.scale.setScalar(i === current ? 1.15 + Math.sin(time * 5) * 0.15 : current < 0 ? 0.92 : 0.64);
      }
    }
  }
}
