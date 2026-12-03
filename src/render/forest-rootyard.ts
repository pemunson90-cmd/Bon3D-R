import * as THREE from 'three/webgpu';
import {at,box,cyl,sph,cone,merge} from './geo';
import type {Game} from '../sim/game';
import {ROOT_CART,ROOT_CAST,ROOT_LOADED} from '../sim/forest-rootyard';
const mk=(p:THREE.BufferGeometry[],m:THREE.Material)=>new THREE.Mesh(merge(p),m);
export class RootyardView {
  readonly group=new THREE.Group();private cart:THREE.Group;private ghost:THREE.Group;private beetle:THREE.Group;private feelers:THREE.Group;
  static ownsNpc(id:string){return ROOT_CAST.some(n=>n.id===id);}
  constructor(){
    const mat=new THREE.MeshLambertMaterial({vertexColors:true});this.cart=new THREE.Group();
    this.cart.add(mk([box(1.2,1.2,1.2,0x826342),at(box(1.24,.09,1.24,0xb59a6c),0,.48,0),
      ...[-.45,.45].flatMap(x=>[-.4,.4].map(z=>at(cyl(.13,.13,.09,8,0x494b3e),x,-.51,z,0,0,Math.PI/2))),
      ...[-.3,0,.3].map((x,i)=>at(cone(.12,.45,6,0x84965f),x,.72,Math.sin(i)*.2)),
    ],mat));this.group.add(this.cart);
    this.ghost=new THREE.Group();this.ghost.add(mk([at(cone(.55,1.25,10,0xc4ceb0),0,.67,0),at(sph(.36,0xdfe4c9),0,1.35,0),
      at(box(.42,.23,.15,0x526d65),0,1.7,0),at(box(.14,.09,.035,0xdfe4c9),0,1.72,.1),
      ...[-.12,.12].map(x=>at(sph(.055,0x313d32),x,1.4,.32)),at(box(.12,.035,.03,0x313d32),0,1.2,.34),
      at(box(.4,.55,.08,0xa9946c),.42,.7,.15,0,0,-.3)],mat));
    this.beetle=new THREE.Group();this.feelers=new THREE.Group();
    this.beetle.add(mk([at(sph(.58,0x6b7552),0,.55,0,0,0,0,1,.75,1.25),at(box(.04,.06,.9,0x343f2e),0,.97,0),at(sph(.34,0x9b985e),0,.72,.61),
      ...[-1,1].flatMap(s=>[...[-.35,0,.35].map(z=>at(cyl(.045,.06,.65,5,0x88754f),s*.52,.25,z,0,0,s*.9)),at(sph(.08,0xd7d6a7),s*.14,.83,.88),at(sph(.035,0x262c25),s*.14,.83,.95)]),
      at(box(.38,.08,.32,0xb59a6c),0,1,.08)],mat));
    for(const s of [-1,1])this.feelers.add(mk([at(cyl(.025,.035,.6,5,0xa9a072),s*.2,1.12,.68,0,0,-s*.3),at(sph(.07,0xa9a072),s*.29,1.41,.68)],mat));
    this.beetle.add(this.feelers);
    [this.ghost,this.beetle].forEach((rig,i)=>{const n=ROOT_CAST[i];rig.position.set(n.pos.x,n.pos.y,n.pos.z);rig.rotation.y=n.yaw;this.group.add(rig);});
  }
  update(g:Game,time:number){
    const cart=g.blocks.find(b=>b.def.id===ROOT_CART)!;this.cart.position.set(cart.col.c.x,cart.col.c.y,cart.col.c.z);
    const done=g.flags.has(ROOT_LOADED);this.ghost.position.y=2+Math.sin(time*1.2)*.08;
    this.ghost.rotation.z=done ? Math.sin(time)*.025 : -.06;this.feelers.rotation.x=done ? -.18 : Math.sin(time*4)*.1;
  }
}
