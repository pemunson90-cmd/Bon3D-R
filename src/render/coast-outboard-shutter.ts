import * as THREE from 'three/webgpu';
import { OUTBOARD_SHUTTER as L, outboardShutterOpen } from '../sim/coast-outboard-shutter';
import { at, box, merge } from './geo';

const dark = 0x3e595a;
const metal = 0x6d8584;
const pale = 0xe9dfb2;
const ochre = 0xb68141;

export class OutboardShutterView {
  readonly group = new THREE.Group();
  private readonly blade: THREE.Mesh;
  private readonly signal: THREE.Mesh;
  private readonly rod: THREE.Mesh;

  constructor() {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    // The face of the lower cabinet looks into the room, away from the retainer.
    const frame = mesh([
      box(.12, 1.44, 1.34, dark),
      ...[-.60, .60].map(z => at(box(.22, 1.48, .12, metal), .06, 0, z)),
      ...[-.50, .50].map(y => at(box(.13, .114, 1.12, pale), .083, y * .57, 0)),
      at(box(.23, .11, .43, ochre), .13, -.38, .80, 0, 0, -.35),
    ]);
    frame.position.set(L.frame.x, L.frame.y, L.frame.z);
    this.blade = mesh([
      at(box(.095, 1.02, 1.06, dark), .172, 0, 0),
      at(box(.019, .72, .115, ochre), .23, 0, -.19, .47),
      at(box(.019, .72, .115, ochre), .23, 0, .17, .47),
    ]);
    frame.add(this.blade);

    // This fixed target faces the boardwalk. The same moving blade covers both pale bars.
    const mast = mesh([
      at(box(.22, 2.95, .22, metal), 0, -1.97, 0),
      at(box(1.43, 1.37, .14, dark), 0, 0, 0),
      ...[-.62, .62].map(x => at(box(.13, 1.52, .22, metal), x, 0, .02)),
      ...[-.25, .25].map(y => at(box(.95, .135, .025, pale), 0, y, .085)),
    ]);
    mast.position.set(L.mast.x, L.mast.y, L.mast.z);
    this.signal = mesh([
      at(box(1.11, 1.02, .12, dark), 0, 0, .18),
      at(box(.14, .76, .03, ochre), -.23, 0, .25, 0, 0, -.44),
      at(box(.14, .76, .03, ochre), .23, 0, .25, 0, 0, -.44),
    ]);
    mast.add(this.signal);

    const rodHeight = L.mast.y - L.frame.y;
    this.rod = mesh([box(.083, rodHeight, .083, metal)]);
    // A rim on the existing tide rail frames the view. Its feet remain outside the walking strip.
    const sight = mesh([
      ...[-.26, .26].map(x => at(box(.105, 1.39, .095, dark), x, .695, 0)),
      ...[.95, 1.36].map(y => at(box(.62, .095, .095, metal), 0, y, 0)),
      at(box(.09, .09, .17, pale), 0, .99, 0),
    ]);
    sight.position.set(L.sight.x, L.sight.y, L.sight.z);
    sight.rotation.y = Math.atan2(L.mast.x - L.sight.x, L.mast.z - L.sight.z);

    this.group.add(frame, mast, this.rod, sight);
    this.update(new Set());
  }

  update(flags: ReadonlySet<string>) {
    const lift = outboardShutterOpen(flags) ? L.travel : 0;
    this.blade.position.y = lift;
    this.signal.position.y = lift;
    this.rod.position.set(L.frame.x + .24, (L.frame.y + L.mast.y) / 2 + lift, L.frame.z - .48);
  }
}
