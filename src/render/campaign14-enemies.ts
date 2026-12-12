import * as THREE from 'three/webgpu';
import type { EnemyState } from '../sim/game';
import {
  campaign14EnemyGuarded, campaign14EnemyTell, campaign14SweepTip, type Campaign14EnemyKind,
} from '../sim/campaign14-enemies';
import { lerp } from '../sim/math';
import { EnemyView, type Mats } from './characters';
import { at, box, cyl, merge, torus } from './geo';

const steel = 0x75848a;
const rust = 0xa4563f;
const bone = 0xffdb9b;
const amber = 0xffc969;
const warning = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Reuse the original dentures, with distinct silhouettes for the fitted plates. */
export class Campaign14EnemyView {
  readonly root: THREE.Group;
  private readonly jaw: EnemyView;
  private readonly plate = new THREE.Group();
  private readonly toe: THREE.Mesh;
  private readonly marks: readonly THREE.Mesh[];

  constructor(private readonly kind: Campaign14EnemyKind, mats: Mats) {
    this.jaw = new EnemyView('biter', mats);
    this.root = this.jaw.root;
    const make = (pieces: THREE.BufferGeometry[]) => new THREE.Mesh(merge(pieces), mats.vc);
    if (kind === 'heel') {
      this.plate.add(make([
        at(box(.91, .37, .16, steel), 0, 0, .34, -.18),
        at(box(.89, .085, .18, rust), 0, .12, .355),
        ...[-.32, .32].map(x => at(cyl(.044, .044, .16, 7, bone), x, -.045, .40, Math.PI / 2)),
      ]));
      this.toe = make([at(box(.89, .12, .15, steel), 0, 0, .20)]);
    } else {
      this.plate.add(make([
        ...[-1, 1].flatMap(side => [
          at(box(.17, .41, .33, steel), side * .39, 0, .20, 0, side * .46),
          at(cyl(.108, .108, .08, 8, rust), side * .48, -.02, .22, 0, 0, Math.PI / 2),
        ]),
        at(box(.51, .13, .12, steel), 0, -.11, .35),
        at(torus(.46, .063, steel, Math.PI * 2, 6, 10), 0, -.15, 0, Math.PI / 2),
      ]));
      this.toe = make([
        at(torus(.25, .095, rust, Math.PI, 5, 10), 0, 0, 0, Math.PI / 2),
        ...[-.16, 0, .16].map(x => at(box(.075, .15, .075, bone), x, -.055, .17)),
      ]);
    }
    this.marks = Array.from({ length: 17 }, () => new THREE.Mesh(
      kind === 'heel' ? box(.91, .023, .095, amber) : cyl(.104, .104, .026, 7, amber),
      warning,
    ));
    this.root.add(this.plate, this.toe, ...this.marks);
  }

  update(e: EnemyState, visible: boolean, _time: number, alpha = 1) {
    this.root.visible = visible && e.alive;
    if (!this.root.visible) return;
    this.root.position.set(lerp(e.prev.x, e.pos.x, alpha), lerp(e.prev.y, e.pos.y, alpha), lerp(e.prev.z, e.pos.z, alpha));
    this.root.rotation.y = e.yaw;
    const heel = this.kind === 'heel', guarded = campaign14EnemyGuarded(e, this.kind);
    const primed = e.state === 'tele';
    this.plate.position.y = guarded ? .39 : .63;
    this.plate.rotation.x = guarded ? 0 : -.50;
    this.jaw.upper.rotation.x = e.state === 'recover' || e.state === 'return' ? -1.00 : primed ? -.73 : -.26;

    const c = Math.cos(e.yaw), s = Math.sin(e.yaw);
    const place = (obj: THREE.Object3D, x: number, y: number, z: number) => {
      const dx = x - this.root.position.x, dz = z - this.root.position.z;
      obj.position.set(dx * c - dz * s, y - this.root.position.y, dx * s + dz * c);
    };

    const tip = heel ? undefined : campaign14SweepTip(e);
    this.toe.visible = heel ? e.state === 'lunge' : !!tip;
    if (heel) {
      this.toe.position.set(0, .29, .31);
    } else if (tip) {
      place(this.toe, tip.x, tip.y, tip.z);
      this.toe.rotation.y = Math.atan2(this.toe.position.x, this.toe.position.z);
    }

    const points = campaign14EnemyTell(e);
    this.marks.forEach((mark, i) => {
      const point = points[i];
      mark.visible = !!point;
      if (point) place(mark, point.x, point.y + .053, point.z);
    });
  }
}
