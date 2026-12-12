import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { allotmentFittingPose } from '../sim/dead-end-allotment-fittings';
import { at, box, cyl, merge, torus } from './geo';

const oak = 0x8d6849, endwood = 0x4d4135, iron = 0x465654, brass = 0xb1894e, chalk = 0xe4d9b7;
const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

export class AllotmentFittingsView {
  readonly group = new THREE.Group();
  private readonly trailBench = new THREE.Group();
  private readonly leaf = new THREE.Group();
  private readonly slats = new THREE.Group();
  private readonly mechanism = new THREE.Group();
  private readonly spindle = new THREE.Group();
  private readonly pin = new THREE.Group();
  private readonly load = new THREE.Group();

  constructor() {
    this.leaf.add(this.slats);
    this.mechanism.add(mesh([
      at(cyl(.105,.105,.64,9,iron),0,.14,0,0,0,Math.PI/2),
      at(box(.95,.098,.19,endwood),0,.03,.08),
      at(box(.07,.12,.17,chalk),.37,.09,.08),
      at(box(.13,.08,.15,brass),-.18,.08,.08),
    ]));
    this.spindle.add(mesh([
      at(torus(.19,.035,brass),0,0,0,0,Math.PI/2),
      at(box(.055,.34,.052,iron),0,0,0), at(box(.065,.052,.33,iron),0,0,0),
      at(cyl(.073,.073,.14,9,brass),0,0,0,0,0,Math.PI/2),
    ]));
    this.mechanism.add(this.spindle);
    this.pin.add(mesh([at(cyl(.047,.047,.26,7,iron),0,.09,0),at(torus(.089,.023,brass),0,.25,0)]));
    this.trailBench.add(mesh([
      at(box(2.44,.09,.28,oak),0,.08,0),
      ...[-.98,.98].flatMap(x=>[at(box(.082,1.56,.10,iron),x,.83,0),
        at(box(.20,.05,.36,brass),x,.12,0)]),
      at(box(2.16,.09,.18,iron),0,1.59,0),
      ...[-.65,-.32,0,.32,.65].map((x,i)=>at(box(.029,.06+i*.014,.022,chalk),x,1.54,.1)),
      at(box(.66,.075,.114,oak),.24,.31,.09),
    ]));
    this.load.add(mesh([
      at(box(.88,.16,.51,oak),0,.11,0),
      at(box(.66,.11,.42,oak),-.08,.245,.035,0,-.13),
      at(box(.48,.105,.32,endwood),.09,.34,.025,0,.16),
      at(box(.062,.39,.052,brass),.34,.18,.22),
    ]));
    this.group.add(this.trailBench,this.leaf,this.mechanism,this.pin,this.load);
    this.group.visible=false;
  }

  update(game:Game,title:boolean) {
    const pose=allotmentFittingPose(game);
    this.group.visible=!title&&!!pose;
    if (!pose||title) return;
    const {yard,pinned,long}=pose;
    const solid=pinned?yard.leaf:yard.folded;
    this.leaf.position.set(solid.c.x,solid.c.y,solid.c.z);
    this.leaf.rotation.set(solid.pitch,solid.yaw,0,'YXZ');
    // Reuse an authored thin plank model across both exact collision envelopes.
    if (this.slats.children.length===0) {
      const panel=mesh([
        box(2,2,2,oak),
        ...[-.77,-.39,0,.39,.77].map(x=>at(box(.026,.028,1.97,endwood),x,1.001,0)),
        ...[-.825,.825].map(z=>at(box(1.91,.023,.06,iron),0,1.018,z)),
        ...[-.75,-.46,.46,.75].map(x=>at(box(.135,.015,.12,chalk),x,1.026,.74)),
      ]);
      this.slats.add(panel);
    }
    this.slats.scale.set(solid.h.x,solid.h.y,solid.h.z);
    if (!pinned) {
      this.slats.rotation.x=-Math.PI/2;
      this.slats.scale.set(solid.h.x,solid.h.z,solid.h.y);
    } else this.slats.rotation.x=0;

    this.trailBench.position.set(118.84,yard.deck+1.07,47.39);
    this.mechanism.position.set(yard.screw.x,yard.deck+1.02,yard.screw.z+.65);
    this.spindle.position.set(pinned || long ? .36 : -.22,.15,.08);
    this.spindle.rotation.x=pinned||long?1.15:0;
    this.pin.position.set(pinned?117.64:yard.pin.x,pinned?yard.deck+.56:yard.deck+1,
      pinned?52.72:yard.pin.z+.64);
    this.pin.rotation.x=pinned?Math.PI/2:0;
    this.load.position.set(pinned?120.52:120.03,pinned?yard.apron:yard.deck,pinned?56.83:47.88);
  }
}
