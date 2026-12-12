import * as THREE from 'three/webgpu';
import { COURT_HOUSEHOLD as C, COURT_MENDING_SEAM as SEAM } from '../sim/necropolis-court-household';
import { lerp, v3, type V3 } from '../sim/math';
import { at, box, cyl, merge, paint, sph } from './geo';

export const FITTING_JOINT = { support: v3(.64, .944, -.82), parkedNeedle: v3(.68, .97, -1.20) } as const;
export const mendingNeedleGrip = (tip: V3) => v3(tip.x + .086, tip.y + .158, tip.z - .002);
const pale = 0xdfc393, lining = 0x9b8266, stitch = 0xc06c48;
const up = new THREE.Vector3(0, 1, 0);
const direction = new THREE.Vector3();

export function alignMendingSegment(mesh: THREE.Object3D, a: V3, b: V3) {
  direction.set(b.x - a.x, b.y - a.y, b.z - a.z);
  const length = direction.length();
  mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  mesh.scale.y = length;
  if (length > 0) mesh.quaternion.setFromUnitVectors(up, direction.divideScalar(length));
}

function needleHole(z: number) {
  return v3(C.cuff.x + SEAM.x, C.cuff.y + SEAM.y, C.cuff.z + z);
}

function cloth(material: THREE.MeshLambertMaterial) {
  const face = new THREE.Shape();
  face.moveTo(-.34, .236);
  face.lineTo(.228, .258);
  face.lineTo(.337, .191);
  face.lineTo(.332, -.243);
  face.lineTo(.203, -.280);
  face.lineTo(-.33, -.238);
  face.closePath();
  for (const z of SEAM.holes) {
    const hole = new THREE.Path();
    hole.absellipse(SEAM.x, -z, .018, .015, 0, Math.PI * 2, true, 0);
    face.holes.push(hole);
  }
  return new THREE.Mesh(merge([
    at(paint(new THREE.ExtrudeGeometry(face, { depth: .041, bevelEnabled: false, curveSegments: 5 }), pale, lining),
      0, .011, 0, -Math.PI / 2),
    at(box(.058, .055, .45, 0xa0765c), .299, .034, -.007, 0, .015),
    at(box(.54, .013, .033, 0xb38e69), -.035, .058, -.226, 0, .018),
    at(box(.54, .013, .033, 0xb38e69), -.035, .058, .236, 0, -.031),
    at(box(.17, .026, .22, 0xa37b62), -.15, .052, .013, 0, .13),
    at(box(.15, .021, .19, 0xb88d70), -.145, .061, .012, 0, .13),
  ]), material);
}

export class MendingCuffView {
  readonly group = new THREE.Group();
  private readonly fabric: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly stitches: THREE.Mesh[] = [];
  private readonly tail: THREE.Mesh;
  private readonly knot: THREE.Mesh;
  private readonly shade = new THREE.Color(0xb6a693);
  private readonly lit = new THREE.Color(0xffefcb);

  constructor() {
    this.group.name = 'Cuff with reused needle holes';
    this.fabric = cloth(new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.fabric.position.set(C.cuff.x, C.cuff.y, C.cuff.z);
    const thread = new THREE.MeshBasicMaterial({ vertexColors: true });
    const strand = cyl(.009, .009, 1, 6, stitch);
    for (let i = 1; i < SEAM.holes.length; i++) {
      const from = needleHole(SEAM.holes[i - 1]), to = needleHole(SEAM.holes[i]);
      const seam = new THREE.Mesh(strand, thread);
      alignMendingSegment(seam, v3(from.x, from.y + .007, from.z), v3(to.x, to.y + .007, to.z));
      seam.visible = false;
      this.stitches.push(seam);
    }
    this.tail = new THREE.Mesh(strand, thread);
    this.tail.visible = false;
    this.knot = new THREE.Mesh(sph(.023, stitch), thread);
    const end = needleHole(SEAM.holes[SEAM.holes.length - 1]);
    this.knot.position.set(end.x, end.y + .015, end.z);
    this.knot.visible = false;
    this.group.add(this.fabric, this.tail, this.knot, ...this.stitches);
  }

  update(done: boolean, light: number, progress: number, reduced: boolean): V3 {
    this.fabric.material.color.copy(this.shade).lerp(this.lit, light);
    const work = progress * this.stitches.length;
    const stitched = Math.min(Math.floor(work), this.stitches.length);
    const from = SEAM.holes[stitched], to = SEAM.holes[Math.min(stitched + 1, this.stitches.length)];
    const tip = done ? needleHole(reduced ? from : lerp(from, to, work - stitched)) : { ...FITTING_JOINT.parkedNeedle };
    if (done) tip.y += progress >= 1 ? .037 : reduced ? .020 : Math.sin(Math.PI * (work - stitched)) * .10;
    for (const [i, seam] of this.stitches.entries()) seam.visible = done && i < stitched;
    this.knot.visible = done && progress >= 1;
    this.tail.visible = done && stitched > 0;
    if (this.tail.visible) {
      const lastHole = needleHole(from);
      const grip = mendingNeedleGrip(tip);
      alignMendingSegment(this.tail, v3(lastHole.x, lastHole.y + .008, lastHole.z),
        v3(lerp(tip.x, grip.x, .5), lerp(tip.y, grip.y, .5), lerp(tip.z, grip.z, .5)));
    }
    return tip;
  }
}
