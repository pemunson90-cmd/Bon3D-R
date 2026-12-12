import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Collider } from '../sim/colliders';
import { GB_ANCHOR, GB_ANCHOR_POS, GB_MANTLE, GB_MANTLE_GRIP, GB_TETHER, GB_HEART_POS,
  GB_DEFEATED, GB_WEAK } from '../sim/great-beyond-finale';
import { at, box, cyl, merge, sph, torus } from './geo';

const iron = 0x36394b, steel = 0x71818a, brass = 0xc19252, ivory = 0xf0dfba, pink = 0xdd7892;
const material = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
const up = new THREE.Vector3(0, 1, 0), forward = new THREE.Vector3(0, 0, 1);

class Cable {
  readonly mesh = new THREE.Mesh(cyl(.034, .034, 1, 6, 0x888b94), material);
  private readonly direction = new THREE.Vector3();

  span(a: THREE.Vector3, b: THREE.Vector3) {
    this.direction.subVectors(b, a);
    const length = this.direction.length();
    this.mesh.visible = length > .001;
    if (!this.mesh.visible) return;
    this.mesh.position.copy(a).lerp(b, .5);
    this.mesh.scale.y = length;
    this.mesh.quaternion.setFromUnitVectors(up, this.direction.divideScalar(length));
  }
}

export function finaleDeckGeometry(c: Collider) {
  const base = box(c.h.x * 2, c.h.y * 2, c.h.z * 2, c.mat === 'metal' ? 0x7c8e99 : 0xb3a993);
  if (c.id === 'gb_clasp_plate') {
    return merge([base, ...[-1,1].flatMap(side => [
      at(box(.08,.015,c.h.z * 1.62,iron),side * (c.h.x - .21),c.h.y+.008,0),
      at(box(.44,.015,.065,ivory),side*.18,c.h.y+.008,-.49,0,side*.63),
    ])]);
  }
  if (c.id === 'gb_west_bridge' || c.id === 'gb_front_ramp') {
    return merge([base, ...[-1,1].map(side =>
      at(box(.14,.016,c.h.z * 1.92,brass),side * (c.h.x - .21),c.h.y+.008,0))]);
  }
  return base;
}

export class FinaleEquipmentView {
  readonly group = new THREE.Group();
  private readonly anchor = new THREE.Group();
  private readonly spool = mesh([
    at(cyl(.55, .55, .94, 12, brass), 0, .51, 0),
    ...[.1, 1.02].map(y=>at(torus(.62, .073, ivory), 0, y, 0, Math.PI / 2)),
    ...[-1,1].map(s=>at(box(.18,.62,.065,iron),s*.21,.51,.52,0,0,-.4)),
  ]);
  private readonly brokenSpool = mesh([
    at(cyl(.43,.49,.16,9,iron),0,.08,0), at(box(.5,.095,.145,brass),-.35,.095,.2,0,.43),
    at(box(.28,.15,.15,ivory),.39,.135,-.18,0,-.4),
  ]);
  private readonly guard = new THREE.Group();
  private readonly haul = new THREE.Group();
  private readonly haulCable = new Cable();
  private readonly haulReel = new THREE.Vector3();
  private readonly haulEye = new THREE.Vector3();
  private readonly tether = new THREE.Group();
  private readonly tetherRing = mesh([torus(.47,.1,pink),at(box(.17,.34,.09,steel),0,.56,0)]);
  private readonly linkA = new Cable();
  private readonly linkB = new Cable();
  private readonly tetherMount = new THREE.Vector3(.82,2.39,-.77);
  private readonly tetherKnee = new THREE.Vector3();
  private readonly tetherEye = new THREE.Vector3();
  private readonly clasp = new THREE.Group();
  private readonly jaws = [-1,1].map(side=>mesh([
    at(box(.42,.91,.18,iron),side*.23,0,0),
    at(box(.10,.65,.23,brass),side*.12,0,.018),
  ]));
  private readonly core = mesh([torus(.42,.08,brass),at(sph(.19,pink),0,0,0)]);

  constructor() {
    this.anchor.position.set(GB_ANCHOR_POS.x,GB_ANCHOR_POS.y,GB_ANCHOR_POS.z);
    this.anchor.add(this.spool,this.brokenSpool);

    this.guard.position.set(2230,1,400);
    this.guard.add(mesh([
      at(box(6,4,.22,iron),0,2,0),
      ...[-2.7,2.7].map(x=>at(box(.19,3.9,.24,steel),x,2,.03)),
      at(box(5.8,.21,.28,steel),0,3.88,.02),
      at(box(.56,.49,.13,brass),-2.32,2.79,.15),
    ]));

    const grip = GB_MANTLE_GRIP;
    const { x,y,z } = grip.start;
    this.haul.add(mesh([
      at(box(1.22,.74,.42,steel),0,.38,0),
      at(box(.89,.18,.19,iron),0,.86,0),
      ...[-.47,.47].flatMap(s=>[at(box(.10,.41,.1,brass),s,.92,0),at(torus(.165,.046,ivory),s,1.15,0)]),
      at(box(.16,.16,.19,brass),-.51,.49,-.16),
    ]));
    const rails = [-.68,.68].map(dx=>at(box(.115,.09,grip.length+.71,iron),x+dx,y+.055,z+grip.length/2));
    const ties = [0,1,2,3].map(mark=>at(box(1.53,.038,.145,mark===3?brass:steel),x,y+.025,z+mark));
    this.haulReel.set(x-.65,y+.54,z-.41);
    this.group.add(mesh([...rails,...ties,
      at(cyl(.24,.24,.18,9,iron),this.haulReel.x,this.haulReel.y,this.haulReel.z,0,0,Math.PI / 2)]));

    this.tether.position.set(GB_HEART_POS.x,GB_HEART_POS.y,GB_HEART_POS.z);
    this.tether.add(mesh([
      at(box(.48,.22,.37,iron),.82,.12,-.77),
      at(box(.19,2.22,.21,steel),.82,1.23,-.77),
      at(cyl(.23,.23,.18,10,brass),this.tetherMount.x,this.tetherMount.y,this.tetherMount.z,Math.PI / 2),
    ]),this.tetherRing,this.linkA.mesh,this.linkB.mesh);

    this.clasp.position.set(GB_WEAK.x,GB_WEAK.y,GB_WEAK.z);
    this.clasp.add(mesh([
      ...[-1,1].map(s=>at(box(.14,.30,.52,steel),s*.72,-.83,-.13)),
      at(box(1.58,.18,.24,iron),0,-.63,-.12),
      ...[-1,1].map(s=>at(box(.155,1.4,.23,steel),s*.71,.02,-.18)),
      at(box(1.59,.13,.25,brass),0,.69,-.18),
    ]),...this.jaws,this.core);
    this.group.add(this.anchor,this.guard,this.haul,this.haulCable.mesh,this.tether,this.clasp);
  }

  update(game: Game) {
    const flags = game.flags;
    const anchored = !flags.has(GB_ANCHOR), drawn = flags.has(GB_MANTLE);
    const released = flags.has(GB_TETHER), done = flags.has(GB_DEFEATED);
    this.spool.visible = anchored;
    this.brokenSpool.visible = !anchored;
    this.guard.position.y = drawn ? -4 : 1;
    this.guard.rotation.z = drawn ? .8 : 0;

    const grip = GB_MANTLE_GRIP;
    const handle = game.grips.handle(grip);
    this.haul.position.set(handle.x, handle.y - 1.15, handle.z);
    this.haulEye.set(handle.x-.51, this.haul.position.y+.49, handle.z-.16);
    this.haulCable.span(this.haulReel,this.haulEye);
    this.tetherRing.position.set(released ? .58 : 0, released ? .44 : 1.2, released ? -.38 : 0);
    this.tetherRing.rotation.z = released ? -.88 : 0;
    this.tetherRing.visible = drawn;
    this.tetherEye.copy(this.tetherRing.position).add(
      this.tetherKnee.set(0,.60,0).applyAxisAngle(forward,this.tetherRing.rotation.z));
    this.tetherKnee.copy(this.tetherMount).lerp(this.tetherEye,.58);
    if (released) this.tetherKnee.y -= .42;
    this.linkA.span(this.tetherMount,this.tetherKnee);
    this.linkB.span(this.tetherKnee,this.tetherEye);
    if (!drawn) {
      this.linkA.mesh.visible = false;
      this.linkB.mesh.visible = false;
    }
    this.core.visible = released && !done;
    for (const [i,jaw] of this.jaws.entries()) {
      const side = i === 0 ? -1 : 1;
      jaw.position.x = side * (done ? .64 : released ? .49 : 0);
      jaw.position.z = released ? -.16 : .17;
      jaw.rotation.z = done ? side * .36 : 0;
    }
  }
}
