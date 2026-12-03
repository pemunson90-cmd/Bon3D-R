import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { HN_LINEN_TAKEN,HN_LINEN_DONE,HN_LINEN_RACK,HN_LINEN_GUEST,HN_LINEN_VENT } from '../sim/heights-nile-linen';
import { at,box,cyl,sph,torus,merge } from './geo';
import { playerCameraOpacity } from './characters';

const linen=0xe9dab0,ink=0x3d5862,wood=0x8d6244;
function roll() {return merge([at(cyl(.27,.27,.75,10,linen),0,0,0,0,0,Math.PI/2),at(torus(.18,.038,0xc4ae7d),.38,0,0,0,Math.PI/2),at(box(.11,.57,.56,0xc6627a),0,0,0)]);}
export function hnLinenProp(type:string):THREE.BufferGeometry[]|undefined {
  if(type==='hn_linen_rack') return [at(box(1.6,.15,.9,wood),0,.65,0),...[-.65,.65].map(x=>at(box(.12,.65,.7,wood),x,.325,0))];
  if(type==='hn_linen_slot') return [...[-2.7,2.7].map(z=>at(box(.18,1.2,.18,wood),0,.6,z)),at(box(.22,.15,5.7,wood),0,1.27,0),...[-2,-1,0,1,2].map(z=>at(box(.08,2.4,.9,linen),0,2.55,z))];
  if(type==='hn_linen_hanger') return [at(box(3.3,.12,.12,wood),0,3.4,0),...[-1.5,1.5].map(x=>at(box(.1,3.4,.1,wood),x,1.7,0)),at(box(1.7,2.3,.045,linen),-.35,2.2,.1),at(box(.55,1.2,.045,0xc3a98b),1,2.75,.1)];
  if(type==='hn_linen_bed') return [at(box(2.1,.7,3.6,wood),0,.35,0),at(box(2,.35,3.5,0xab9484),0,.87,0),at(box(1.5,.26,.7,linen),0,1.15,-1.1)];
  if(type==='hn_linen_guest') {
    const parts=[at(cyl(.37,.45,1.3,9,0xc0b39c),0,1,0),at(sph(.42,linen),0,1.95,0),at(box(.62,.15,.17,ink),0,2,.34),at(box(.8,.5,.5,0x6d99a7),0,1.2,.12)];
    for(let i=0;i<7;i++)parts.push(at(torus(.4,.035,linen,Math.PI*1.8,4,9),0,.48+i*.18,0,Math.PI/2,0,i*.3));
    for(const s of [-1,1])parts.push(at(box(.22,.5,.34,linen),s*.24,.25,.08),at(box(.16,.8,.18,linen),s*.4,1.23,.28,0,0,s*.45),at(sph(.055,0xf2c56e),s*.13,2,.44));
    return parts;
  }
}
export class HnLinenView {
  readonly group=new THREE.Group();
  private readonly guest=new THREE.Group();
  private readonly guestBody:THREE.Mesh;
  private readonly waiting:THREE.Mesh;
  private readonly carried:THREE.Mesh;
  private readonly delivered:THREE.Mesh;
  private readonly vanes:THREE.Mesh[]=[];
  private readonly flap:THREE.Mesh;
  constructor() {
    const mat=new THREE.MeshBasicMaterial({vertexColors:true});
    this.guestBody=new THREE.Mesh(merge(hnLinenProp('hn_linen_guest')!),mat);
    this.guest.position.set(HN_LINEN_GUEST.x,HN_LINEN_GUEST.y,HN_LINEN_GUEST.z);
    this.guest.add(this.guestBody);this.group.add(this.guest);
    this.waiting=new THREE.Mesh(roll(),mat);this.waiting.position.set(HN_LINEN_RACK.x,4.99,HN_LINEN_RACK.z);
    this.carried=new THREE.Mesh(roll(),new THREE.MeshBasicMaterial({vertexColors:true,alphaHash:true}));
    this.delivered=new THREE.Mesh(merge([at(box(.96,.8,.08,linen),0,1.4,.5),at(box(.96,.16,.66,linen),0,1.83,.15)]),mat);
    this.guest.add(this.delivered);
    this.flap=new THREE.Mesh(box(2,.12,1.7,ink),mat);this.flap.position.set(HN_LINEN_VENT.x,.34,HN_LINEN_VENT.z);
    this.group.add(this.waiting,this.carried,this.flap);
    for(let i=0;i<5;i++) {
      const vane=new THREE.Mesh(box(.15,.85,.035,linen),mat);vane.position.set(HN_LINEN_VENT.x+(i%2?2.7:-2.7),1.3+i*1.55,HN_LINEN_VENT.z);
      this.vanes.push(vane);this.group.add(vane);
    }
  }
  update(game:Game,time:number) {
    const done=game.flags.has(HN_LINEN_DONE);
    this.waiting.visible=!game.flags.has(HN_LINEN_TAKEN)&&!done;
    this.delivered.visible=done;
    const dx=game.player.pos.x-HN_LINEN_GUEST.x,dz=game.player.pos.z-HN_LINEN_GUEST.z;
    this.guest.rotation.y=Math.hypot(dx,dz)<8?Math.atan2(dx,dz):0;
    // Before the roll, the cold guest visibly shivers. Dry cloth settles the pose.
    this.guestBody.position.x=done?0:Math.sin(time*24)*.024;
    this.guestBody.rotation.z=done?Math.sin(time*1.6)*.012:Math.sin(time*24)*.024;
    this.guestBody.position.y=done?Math.sin(time*1.6)*.018:0;
    this.delivered.position.y=this.guestBody.position.y;
    this.delivered.rotation.z=this.guestBody.rotation.z;
    this.flap.rotation.x=done?Math.PI*.46:0;
    for(const [i,v] of this.vanes.entries())v.rotation.x=done?.35+Math.sin(time*7+i)*.38:0;
  }
  followPlayer(root:THREE.Object3D,game:Game,distance:number) {
    this.carried.visible=game.flags.has(HN_LINEN_TAKEN)&&!game.flags.has(HN_LINEN_DONE)&&root.visible&&!game.cart.riding;
    this.carried.position.copy(root.position);
    this.carried.position.y+=game.player.form==='upright'?1.0:.14;
    this.carried.rotation.set(0,root.rotation.y,0);
    this.carried.position.x+=Math.sin(root.rotation.y)*.57;this.carried.position.z+=Math.cos(root.rotation.y)*.57;
    (this.carried.material as THREE.MeshBasicMaterial).opacity=playerCameraOpacity(distance,game.player.form==='upright');
  }
}
