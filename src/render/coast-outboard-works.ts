import * as THREE from 'three/webgpu';
import { at, box, cyl, merge, plane, torus } from './geo';
import type { Collider } from '../sim/colliders';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { OUTBOARD_SCENIC_OPENING, OUTBOARD_SECTION_ROWS, SALVAGE_EXPANSION as L, hasOutboardWorks, outboardCrossingColliders } from '../sim/coast-outboard-works';
import { outboardSheaveState } from '../sim/coast-outboard-salvage';

import { OutboardShutterView } from './coast-outboard-shutter';

export interface SeaOpening { west: number; east: number; south: number; north: number }

/** Keep the scenic bay and wave clips in the same west-to-east order. */
export function outboardSeaOpenings(level: Level, baseline: readonly SeaOpening[]): readonly SeaOpening[] {
  return hasOutboardWorks(level) ? [OUTBOARD_SCENIC_OPENING, ...baseline] : baseline;
}

const iron = 0x516e6b;
const brass = 0xb69050;
const pale = 0xe9dfb2;
const timber = 0x775f4d;
const darker = 0x3b4441;

function guideIron() {
  const pieces: THREE.BufferGeometry[] = [];
  // Brass stripe edges run down the west floor. Pale double stripes lead over the open east rise.
  for (let i = 2; i < OUTBOARD_SECTION_ROWS.length; i++) {
    const a = OUTBOARD_SECTION_ROWS[i - 1], b = OUTBOARD_SECTION_ROWS[i];
    for (const edge of [0, 3]) {
      const start = a[edge], finish = b[edge], west = edge === 0;
      const angle = -Math.atan2(finish.y - start.y, finish.z - start.z);
      for (const f of [.23, .65]) {
        const y = start.y + (finish.y - start.y) * f + .048;
        const z = start.z + (finish.z - start.z) * f;
        const x = west ? start.x + 3.7 : start.x - 3.5;
        for (const side of [-1, 1]) {
          pieces.push(at(box(.58, .034, .16, west ? brass : pale), x + side * 1.7, y, z, angle));
          if (!west) pieces.push(at(box(.54, .034, .09, pale), x + side * 1.7, y + .016, z + .17, angle));
        }
      }
    }
  }
  // Broken bent iron over the western descent, visible from the dry boardwalk.
  pieces.push(at(box(.33, 3.05, .30, iron), 1094.01, -1.08, 231.37),
    at(box(1.86, .24, .32, iron), 1094.84, .22, 231.37, 0, 0, -.16),
    at(box(.43, .23, .36, brass), 1095.70, .04, 231.37));
  // The two pale arms of the recovery fork stand clear of the open grade.
  pieces.push(at(box(.29, 2.37, .27, iron), 1109.365, -.82, 232.13));
  for (const side of [-1, 1]) {
    pieces.push(at(box(.19, .77, .34, pale), 1109.365 + side * .18, .53, 232.13, 0, 0, side * -.56));
  }
  // A checked shaft on the fore frame and two bent locker rails bracket the two distinct rooms.
  pieces.push(at(box(.61, .51, .105, darker), 1096.78, -6.7, 208.97),
    at(box(.37, .35, .045, brass), 1096.78, -6.7, 209.03),
    at(box(.14, .14, .048, darker), 1096.78, -6.7, 209.057),
    at(box(.2, .68, .10, timber), 1106.55, -7.24, 207.55),
    at(box(.19, .68, .105, timber), 1108.37, -7.24, 207.55));
  for (const z of [214.5, 220.35, 226.7]) {
    const index = OUTBOARD_SECTION_ROWS.findIndex(row => row[3].z >= z);
    const low = OUTBOARD_SECTION_ROWS[index - 1], high = OUTBOARD_SECTION_ROWS[index];
    const f = (z - low[3].z) / (high[3].z - low[3].z);
    const y = low[3].y + (high[3].y - low[3].y) * f;
    pieces.push(at(box(.14, 1.06, .14, iron), 1109.15, y + .53, z),
      at(box(.24, .23, .24, pale), 1109.15, y + 1.07, z));
  }
  pieces.push(at(box(.61, .71, .16, iron), L.pedestal.x, L.pedestal.y + 1.17, L.pedestal.z),
    at(box(.185, .185, .48, brass), L.pedestal.x, L.pedestal.y + 1.32, L.pedestal.z + .24),
    at(box(.58, .38, .08, timber), L.shoreView.x, L.shoreView.y + .91, L.shoreView.z - .18),
    at(box(.085, .78, .11, iron), L.shoreView.x, L.shoreView.y + .39, L.shoreView.z - .18),
    at(box(.18, .115, .034, brass), L.shoreView.x - .13, L.shoreView.y + .95, L.shoreView.z - .128),
    at(box(.19, .115, .034, pale), L.shoreView.x + .13, L.shoreView.y + .95, L.shoreView.z - .128));
  return merge(pieces);
}

function sheaveGeometry() {
  const outline = [torus(.25, .076, brass, Math.PI * 2, 5, 12),
    at(torus(.234, .031, iron, Math.PI * 2, 5, 12), 0, 0, -.045)];
  for (const side of [-1, 1]) {
    outline.push(at(box(.075, .26, .102, iron), side * .099, 0, 0),
      at(box(.19, .052, .104, iron), 0, side * .096, 0));
  }
  return merge(outline);
}

export class OutboardWorksView {
  readonly group = new THREE.Group();
  private readonly sheave: THREE.Mesh;
  private readonly enabled: boolean;
  private readonly shutter: OutboardShutterView | undefined;
  private readonly driven: { obj: THREE.Mesh; col: Collider }[] = [];

  constructor(level: Level) {
    const work = outboardCrossingColliders(level);
    this.enabled = !!work;
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.sheave = new THREE.Mesh(sheaveGeometry(), mat);
    if (!work) return;
    this.shutter = new OutboardShutterView();
    const { west, east, south, north } = L.bounds;
    const surface = new THREE.Mesh(plane(east - west, north - south, 0x548e92),
      new THREE.MeshBasicMaterial({ vertexColors: true, opacity: .41, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    surface.rotation.x = -Math.PI / 2;
    surface.position.set((west + east) / 2, L.volume.surfaceY, (south + north) / 2);
    const append = (c: Collider, color: number) => {
      const obj = new THREE.Mesh(box(c.h.x * 2, c.h.y * 2, c.h.z * 2, color), mat);
      obj.position.set(c.c.x, c.c.y, c.c.z);
      obj.rotation.set(c.pitch, c.yaw, 0, 'YXZ');
      this.group.add(obj);
      this.driven.push({ obj, col: c });
    };
    for (const col of work.crossing) append(col, col === work.crossing[0] ? timber : iron);
    for (const col of work.closed) append(col, iron);
    this.group.add(surface, new THREE.Mesh(guideIron(), mat), this.sheave, this.shutter.group);
  }

  update(game: Game, title = false) {
    this.group.visible = this.enabled && !title;
    if (!this.group.visible) return;
    this.shutter?.update(game.flags);
    for (const { obj, col } of this.driven) obj.visible = col.on;
    const state = outboardSheaveState(game.flags);
    this.sheave.visible = state !== 'carried' || game.zone === 'ck_pair';
    this.sheave.scale.setScalar(state === 'carried' ? .78 : 1);
    if (state === 'installed') {
      this.sheave.position.set(L.pedestal.x, L.pedestal.y + 1.32, L.pedestal.z + .48);
      this.sheave.rotation.set(0, 0, 0);
    } else if (state === 'carried') {
      const p = game.player, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      this.sheave.position.set(p.pos.x + .61 * c + .15 * s, p.pos.y + .17, p.pos.z - .61 * s + .15 * c);
      this.sheave.rotation.set(.16, p.yaw, 0);
    } else {
      this.sheave.position.set(L.part.x, L.part.y + .94, L.part.z);
      this.sheave.rotation.set(-.67, 0, .13);
    }
  }
}
